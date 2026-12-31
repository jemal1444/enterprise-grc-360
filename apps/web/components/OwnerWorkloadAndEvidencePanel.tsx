"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  FileCheck2,
  FileWarning,
  RefreshCw,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import SlaBadge, { computeSlaCountdown } from "@/components/SlaBadge";
import type { EnterpriseRiskItem } from "@/components/EnterpriseRiskMatrix";
import { refreshClientSession } from "@/lib/client-session";

interface EvidenceRequestItem {
  id: number;
  reqCode: string;
  quarter: string;
  controlCode: string;
  title: string;
  framework: string;
  owner: string;
  department: string;
  dueDate: string;
  submittedAt: string | null;
  evidenceRef: string;
  status: "REQUESTED" | "SUBMITTED" | "ACCEPTED" | "OVERDUE" | "REJECTED";
  notes: string;
}

interface UploadedEvidenceFile {
  id: number;
  entity_type: string;
  entity_id: number;
  original_filename: string;
  classification: string;
  version_label: string;
  uploaded_by: string;
  uploaded_at: string;
}

interface OwnerWorkloadRow {
  owner: string;
  shortOwner: string;
  overdue: number;
  dueSoon: number;
  active: number;
  closed: number;
  total: number;
  highCrit: number;
}

interface Props {
  apiBase: string;
  token: string;
  risks: EnterpriseRiskItem[];
  selectedOwner: string;
  canEdit: boolean;
  onSelectOwner: (owner: string) => void;
  onNotify: (msg: string) => void;
}

type EvidenceFilterKey = "ALL" | "OVERDUE" | "EXPIRING" | "PENDING" | "VERIFIED";

const emptySubscribe = () => () => {};

function shortenOwnerLabel(name: string): string {
  if (name.length <= 18) return name;
  return `${name.slice(0, 16).trimEnd()}…`;
}

function classifyEvidenceBucket(
  item: EvidenceRequestItem
): Exclude<EvidenceFilterKey, "ALL"> {
  const status = String(item.status || "REQUESTED").toUpperCase();
  if (status === "ACCEPTED") return "VERIFIED";
  const sla = computeSlaCountdown(item.dueDate, status === "SUBMITTED" ? "IN_PROGRESS" : "OPEN");
  if (status === "OVERDUE" || status === "REJECTED" || sla.tone === "overdue") {
    return "OVERDUE";
  }
  if (sla.daysDiff !== null && sla.daysDiff <= 14) {
    return "EXPIRING";
  }
  return "PENDING";
}

export default function OwnerWorkloadAndEvidencePanel({
  apiBase,
  token,
  risks,
  selectedOwner,
  canEdit,
  onSelectOwner,
  onNotify,
}: Props) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [evidenceRequests, setEvidenceRequests] = useState<EvidenceRequestItem[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedEvidenceFile[]>([]);
  const [loadingEv, setLoadingEv] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [evFilter, setEvFilter] = useState<EvidenceFilterKey>("ALL");

  const loadEvidenceData = useCallback(async () => {
    if (!token) return;
    setLoadingEv(true);
    try {
      const fetchPair = (bearer: string) =>
        Promise.all([
          fetch(`${apiBase}/it-grc/evidence-requests`, {
            headers: { Authorization: `Bearer ${bearer}` },
          }),
          fetch(`${apiBase}/evidence`, {
            headers: { Authorization: `Bearer ${bearer}` },
          }),
        ]);
      let [reqRes, fileRes] = await fetchPair(token);
      if (reqRes.status === 401 || fileRes.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          [reqRes, fileRes] = await fetchPair(refreshed.accessToken);
        }
      }
      if (reqRes.ok) {
        const json = await reqRes.json().catch(() => null);
        setEvidenceRequests(Array.isArray(json?.items) ? json.items : []);
      }
      if (fileRes.ok) {
        const json = await fileRes.json().catch(() => null);
        setUploadedFiles(Array.isArray(json) ? json : []);
      }
    } finally {
      setLoadingEv(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadEvidenceData();
    }, 0);
    return () => window.clearTimeout(t);
  }, [loadEvidenceData]);

  const ownerWorkload = useMemo<OwnerWorkloadRow[]>(() => {
    const map = new Map<string, OwnerWorkloadRow>();
    for (const r of risks) {
      const owner = r.owner?.trim() || "Unassigned";
      const existing = map.get(owner) ?? {
        owner,
        shortOwner: shortenOwnerLabel(owner),
        overdue: 0,
        dueSoon: 0,
        active: 0,
        closed: 0,
        total: 0,
        highCrit: 0,
      };
      existing.total += 1;
      const st = String(r.status || "OPEN").toUpperCase();
      const resScore = (r.residual_likelihood ?? r.inherent_likelihood ?? 2) *
        (r.residual_impact ?? r.inherent_impact ?? 2);
      if (resScore >= 10 && st !== "CLOSED") existing.highCrit += 1;

      if (st === "CLOSED" || st === "MITIGATED") {
        existing.closed += 1;
      } else {
        const sla = computeSlaCountdown(r.remediation_target_date, st);
        const hasOverdueMilestone = (r.remediation_milestones ?? []).some((m) => {
          if (m.status === "COMPLETED") return false;
          return computeSlaCountdown(m.target_date, m.status).tone === "overdue";
        });
        if (sla.tone === "overdue" || hasOverdueMilestone) {
          existing.overdue += 1;
        } else if (sla.tone === "due-soon") {
          existing.dueSoon += 1;
        } else {
          existing.active += 1;
        }
      }
      map.set(owner, existing);
    }

    return Array.from(map.values())
      .sort(
        (a, b) =>
          b.overdue - a.overdue ||
          b.dueSoon - a.dueSoon ||
          b.total - a.total ||
          a.owner.localeCompare(b.owner)
      )
      .slice(0, 8);
  }, [risks]);

  const workloadSummary = useMemo(() => {
    return ownerWorkload.reduce(
      (acc, row) => ({
        overdue: acc.overdue + row.overdue,
        dueSoon: acc.dueSoon + row.dueSoon,
        active: acc.active + row.active,
        closed: acc.closed + row.closed,
        total: acc.total + row.total,
      }),
      { overdue: 0, dueSoon: 0, active: 0, closed: 0, total: 0 }
    );
  }, [ownerWorkload]);

  const evidenceBuckets = useMemo(() => {
    const counts = { ALL: evidenceRequests.length, OVERDUE: 0, EXPIRING: 0, PENDING: 0, VERIFIED: 0 };
    for (const item of evidenceRequests) {
      counts[classifyEvidenceBucket(item)] += 1;
    }
    const readinessPct =
      counts.ALL > 0 ? Math.round((counts.VERIFIED / counts.ALL) * 100) : 0;
    return { counts, readinessPct };
  }, [evidenceRequests]);

  const filteredEvidence = useMemo(() => {
    return evidenceRequests
      .filter((item) => {
        if (evFilter === "ALL") return true;
        return classifyEvidenceBucket(item) === evFilter;
      })
      .sort((a, b) => {
        const order: Record<Exclude<EvidenceFilterKey, "ALL">, number> = {
          OVERDUE: 0,
          EXPIRING: 1,
          PENDING: 2,
          VERIFIED: 3,
        };
        const ba = classifyEvidenceBucket(a);
        const bb = classifyEvidenceBucket(b);
        return order[ba] - order[bb] || (a.dueDate || "").localeCompare(b.dueDate || "");
      });
  }, [evidenceRequests, evFilter]);

  async function handleQuickEvidenceStatus(
    item: EvidenceRequestItem,
    nextStatus: EvidenceRequestItem["status"]
  ) {
    if (!canEdit || !token) return;
    setUpdatingId(item.id);
    try {
      const doPatch = (bearer: string) =>
        fetch(`${apiBase}/it-grc/evidence-requests`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${bearer}`,
          },
          body: JSON.stringify({ id: item.id, status: nextStatus }),
        });
      let res = await doPatch(token);
      if (res.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          res = await doPatch(refreshed.accessToken);
        }
      }
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        onNotify(json?.message || "Failed to update evidence status.");
        return;
      }
      setEvidenceRequests((prev) =>
        prev.map((row) =>
          row.id === item.id
            ? {
                ...row,
                status: nextStatus,
                submittedAt:
                  nextStatus === "SUBMITTED" && !row.submittedAt
                    ? new Date().toISOString()
                    : row.submittedAt,
              }
            : row
        )
      );
      onNotify(`${item.reqCode} marked ${nextStatus}.`);
    } catch {
      onNotify("Network error while updating evidence request.");
    } finally {
      setUpdatingId(null);
    }
  }

  const totalPct = (value: number, total: number) =>
    total > 0 ? Math.max(0, Math.round((value / total) * 100)) : 0;

  return (
    <section
      className="owe-grid"
      aria-label="Owner workload and evidence readiness overview"
    >
      {/* Left Card: Owner Workload & Overdue SLA Chart */}
      <div className="owe-card">
        <div className="owe-card-head">
          <div className="owe-title">
            <span className="owe-icon blue">
              <Users size={15} />
            </span>
            <div>
              <b>Owner Workload &amp; Overdue SLA</b>
              <small>Click any owner bar or chip to filter the 5×5 risk matrix above</small>
            </div>
          </div>

          {selectedOwner !== "ALL" && (
            <button
              type="button"
              className="owe-clear-btn"
              onClick={() => onSelectOwner("ALL")}
              title="Clear active owner filter"
            >
              <span>{selectedOwner}</span>
              <X size={12} />
            </button>
          )}
        </div>

        {workloadSummary.total > 0 && (
          <div className="owe-status-bar-wrap" aria-label="Portfolio SLA distribution">
            <div className="owe-status-bar">
              {workloadSummary.overdue > 0 && (
                <i
                  className="seg-overdue"
                  style={{ width: `${totalPct(workloadSummary.overdue, workloadSummary.total)}%` }}
                  title={`${workloadSummary.overdue} overdue`}
                />
              )}
              {workloadSummary.dueSoon > 0 && (
                <i
                  className="seg-soon"
                  style={{ width: `${totalPct(workloadSummary.dueSoon, workloadSummary.total)}%` }}
                  title={`${workloadSummary.dueSoon} due soon`}
                />
              )}
              {workloadSummary.active > 0 && (
                <i
                  className="seg-active"
                  style={{ width: `${totalPct(workloadSummary.active, workloadSummary.total)}%` }}
                  title={`${workloadSummary.active} on track`}
                />
              )}
              {workloadSummary.closed > 0 && (
                <i
                  className="seg-closed"
                  style={{ width: `${totalPct(workloadSummary.closed, workloadSummary.total)}%` }}
                  title={`${workloadSummary.closed} mitigated / closed`}
                />
              )}
            </div>
            <div className="owe-status-legend tabular-nums">
              <span><b className="dot overdue" /> {workloadSummary.overdue} Overdue</span>
              <span><b className="dot soon" /> {workloadSummary.dueSoon} Due ≤7d</span>
              <span><b className="dot active" /> {workloadSummary.active} On Track</span>
              <span><b className="dot closed" /> {workloadSummary.closed} Mitigated</span>
            </div>
          </div>
        )}

        {ownerWorkload.length === 0 ? (
          <div className="ev-empty">
            <Users size={22} />
            <b>No assigned risk owners yet</b>
            <small>Log enterprise risks with owners and target dates to track SLA workload balance.</small>
          </div>
        ) : (
          <>
            <div className="owe-chart-wrap">
              {isClient ? (
                <ResponsiveContainer width="100%" height={Math.max(200, ownerWorkload.length * 32 + 44)}>
                  <BarChart
                    data={ownerWorkload}
                    layout="vertical"
                    margin={{ top: 6, right: 18, left: 6, bottom: 2 }}
                    onClick={(state) => {
                      const label = state?.activeLabel;
                      if (!label) return;
                      const match = ownerWorkload.find(
                        (r) => r.shortOwner === String(label) || r.owner === String(label)
                      );
                      if (match) {
                        onSelectOwner(selectedOwner === match.owner ? "ALL" : match.owner);
                      }
                    }}
                    style={{ cursor: "pointer" }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#edf1f5" />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 10.5, fill: "#64748b" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortOwner"
                      width={120}
                      tick={{ fontSize: 10.5, fill: "#334155", fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 10,
                        border: "1px solid #dbe4ee",
                        fontSize: 11.5,
                        boxShadow: "0 10px 26px rgba(15,23,42,0.10)",
                      }}
                      labelFormatter={(label) => {
                        const match = ownerWorkload.find((r) => r.shortOwner === String(label));
                        return match ? `${match.owner} (${match.total} risks)` : String(label);
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 10.5, paddingTop: 4 }} />
                    <Bar dataKey="overdue" stackId="a" name="Overdue SLA" fill="#dc2626" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="dueSoon" stackId="a" name="Due ≤7d" fill="#f59e0b" />
                    <Bar dataKey="active" stackId="a" name="On Track" fill="#0a46c6" />
                    <Bar dataKey="closed" stackId="a" name="Mitigated" fill="#16a34a" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="chart-skeleton" style={{ height: 220 }} />
              )}
            </div>

            <div className="owe-owner-chips">
              {ownerWorkload.map((row) => {
                const isActive = selectedOwner === row.owner;
                return (
                  <button
                    key={row.owner}
                    type="button"
                    className={`owe-owner-chip${isActive ? " active" : ""}${row.overdue > 0 ? " has-overdue" : ""}`}
                    onClick={() => onSelectOwner(isActive ? "ALL" : row.owner)}
                  >
                    <span>{row.owner}</span>
                    {row.overdue > 0 ? (
                      <em className="tabular-nums">{row.overdue} overdue</em>
                    ) : (
                      <em className="ok tabular-nums">{row.total} total</em>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Right Card: Centralized Evidence Readiness & Expiry Tracker */}
      <div className="owe-card">
        <div className="owe-card-head">
          <div className="owe-title">
            <span className="owe-icon green">
              <FileCheck2 size={15} />
            </span>
            <div>
              <b>Evidence Readiness &amp; Expiry Vault</b>
              <small className="tabular-nums">
                {evidenceBuckets.readinessPct}% verified · {uploadedFiles.length} uploaded artifact{uploadedFiles.length === 1 ? "" : "s"}
              </small>
            </div>
          </div>

          <button
            type="button"
            className="mini-btn"
            onClick={() => void loadEvidenceData()}
            disabled={loadingEv}
            title="Refresh evidence readiness status"
          >
            <RefreshCw size={12} className={loadingEv ? "spin" : ""} /> Refresh
          </button>
        </div>

        <div className="owe-status-bar-wrap" aria-label="Evidence readiness progress">
          <div className="owe-status-bar">
            {evidenceBuckets.counts.VERIFIED > 0 && (
              <i
                className="seg-closed"
                style={{ width: `${totalPct(evidenceBuckets.counts.VERIFIED, evidenceBuckets.counts.ALL)}%` }}
                title={`${evidenceBuckets.counts.VERIFIED} verified`}
              />
            )}
            {evidenceBuckets.counts.PENDING > 0 && (
              <i
                className="seg-active"
                style={{ width: `${totalPct(evidenceBuckets.counts.PENDING, evidenceBuckets.counts.ALL)}%` }}
                title={`${evidenceBuckets.counts.PENDING} pending`}
              />
            )}
            {evidenceBuckets.counts.EXPIRING > 0 && (
              <i
                className="seg-soon"
                style={{ width: `${totalPct(evidenceBuckets.counts.EXPIRING, evidenceBuckets.counts.ALL)}%` }}
                title={`${evidenceBuckets.counts.EXPIRING} expiring within 14 days`}
              />
            )}
            {evidenceBuckets.counts.OVERDUE > 0 && (
              <i
                className="seg-overdue"
                style={{ width: `${totalPct(evidenceBuckets.counts.OVERDUE, evidenceBuckets.counts.ALL)}%` }}
                title={`${evidenceBuckets.counts.OVERDUE} overdue / rejected`}
              />
            )}
          </div>
          <div className="ev-filter-chips tabular-nums" role="tablist" aria-label="Filter evidence requests">
            {(
              [
                ["ALL", "All", evidenceBuckets.counts.ALL, ""],
                ["OVERDUE", "Overdue", evidenceBuckets.counts.OVERDUE, "warn"],
                ["EXPIRING", "Due ≤14d", evidenceBuckets.counts.EXPIRING, "soon"],
                ["PENDING", "Pending", evidenceBuckets.counts.PENDING, ""],
                ["VERIFIED", "Verified", evidenceBuckets.counts.VERIFIED, "ok"],
              ] as const
            ).map(([key, label, count, tone]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={evFilter === key}
                className={`ev-chip ${tone}${evFilter === key ? " active" : ""}`}
                onClick={() => setEvFilter(key)}
              >
                {label} <b>{count}</b>
              </button>
            ))}
          </div>
        </div>

        {loadingEv && evidenceRequests.length === 0 ? (
          <div className="ev-empty">
            <RefreshCw size={20} className="spin" />
            <b>Loading evidence vault...</b>
            <small>Checking quarterly control artifacts and expiration dates.</small>
          </div>
        ) : filteredEvidence.length === 0 ? (
          <div className="ev-empty">
            <FileWarning size={22} />
            <b>
              {evFilter === "ALL"
                ? "No evidence requests tracked yet"
                : `No ${evFilter.toLowerCase()} evidence items`}
            </b>
            <small>
              {evFilter === "ALL"
                ? "Create quarterly control evidence requests in IT GRC to track readiness and expiry."
                : "Switch filter chips to inspect other control evidence artifacts."}
            </small>
            {evFilter !== "ALL" && (
              <button type="button" className="mini-btn" onClick={() => setEvFilter("ALL")}>
                Show all ({evidenceBuckets.counts.ALL})
              </button>
            )}
          </div>
        ) : (
          <div className="ev-list">
            {filteredEvidence.slice(0, 7).map((item) => {
              const bucket = classifyEvidenceBucket(item);
              const isBusy = updatingId === item.id;
              return (
                <article
                  key={item.id}
                  className={`ev-row bucket-${bucket.toLowerCase()}`}
                >
                  <div className="ev-row-main">
                    <div className="ev-row-top">
                      <span className="ev-code tabular-nums">{item.reqCode}</span>
                      <span className="ev-ctrl">{item.controlCode}</span>
                      <span className={`ev-status-pill ${bucket.toLowerCase()}`}>
                        {bucket === "OVERDUE" ? (
                          <AlertTriangle size={10} />
                        ) : bucket === "VERIFIED" ? (
                          <CheckCircle2 size={10} />
                        ) : (
                          <Clock3 size={10} />
                        )}
                        {item.status}
                      </span>
                    </div>
                    <b className="ev-title">{item.title}</b>
                    <div className="ev-meta">
                      <span>{item.owner}</span>
                      <span>{item.framework}</span>
                      <span>Due {item.dueDate}</span>
                    </div>
                  </div>
                  <div className="ev-row-side">
                    <SlaBadge
                      dueDate={item.dueDate}
                      status={item.status === "ACCEPTED" ? "VERIFIED" : item.status === "SUBMITTED" ? "IN_PROGRESS" : "OPEN"}
                    />
                    {canEdit && item.status !== "ACCEPTED" && (
                      <button
                        type="button"
                        className="ev-action-btn"
                        disabled={isBusy}
                        onClick={() =>
                          void handleQuickEvidenceStatus(
                            item,
                            item.status === "SUBMITTED" ? "ACCEPTED" : "SUBMITTED"
                          )
                        }
                      >
                        <ShieldCheck size={11} />
                        {isBusy
                          ? "..."
                          : item.status === "SUBMITTED"
                            ? "Verify"
                            : "Mark Submitted"}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
            {filteredEvidence.length > 7 && (
              <div className="ev-more-note tabular-nums">
                Showing 7 of {filteredEvidence.length} evidence requests. Use filter chips to narrow by urgency.
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
