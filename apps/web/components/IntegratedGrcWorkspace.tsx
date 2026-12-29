"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  Download,
  Edit3,
  FileText,
  History,
  Layers,
  Lock,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import {
  countAccountableRoles,
  hasAssuranceGap,
  type IntegratedCollectionKey,
  type IntegratedGrcStoreState,
} from "@/lib/integrated-grc-data";
import { IntegratedRecordModal } from "./IntegratedGrcModals";

interface ApiResponse {
  canViewConfidential: boolean;
  metrics: {
    openRegChanges: number;
    overdueRegChanges: number;
    totalRegChanges: number;
    openSpeakUp: number;
    totalSpeakUp: number;
    assuranceCount: number;
    assuranceGaps: number;
    raciCount: number;
    raciConflicts: number;
    lossEventCount: number;
    totalNetLossEtb: number;
    kpiCount: number;
    kriCount: number;
    kciCount: number;
    breachedIndicators: number;
  };
  lifecycle: {
    learn: { obligationsCount: number; regulatoryChangesCount: number; policiesCount: number };
    align: { charterCount: number; raciCount: number; appetiteCount: number; kpiCount: number };
    perform: { risksCount: number; controlsCount: number; kriKciCount: number; evidenceCount: number };
    review: { assuranceMapsCount: number; speakUpCount: number; lossEventsCount: number; findingsCount: number };
  };
  state: IntegratedGrcStoreState;
}

interface Props {
  apiBase: string;
  token: string;
  canEdit: boolean;
  canDelete: boolean;
  onNavigate?: (view: string) => void;
  onNotify?: (msg: string) => void;
}

type ActiveTab = "OVERVIEW" | IntegratedCollectionKey | "AUDIT";

function label(raw: string): string {
  return raw
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function tone(raw: string): string {
  const s = raw.toUpperCase();
  if (["COMPLIANT", "ASSURED", "APPROVED", "CLOSED", "REMEDIATED", "RECOVERY"].includes(s)) {
    return "rf-tone-good";
  }
  if (["OVERDUE", "CRITICAL", "GAP", "ACTUAL_LOSS", "REGULATORY_FINE", "ACTION_REQUIRED"].includes(s)) {
    return "rf-tone-bad";
  }
  if (["HIGH", "IMPACT_REVIEW", "IMPLEMENTING", "PARTIAL", "INVESTIGATING", "UNDER_REVIEW", "TRIAGED"].includes(s)) {
    return "rf-tone-warn";
  }
  return "rf-tone-muted";
}

function csvCell(v: unknown): string {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadCsv(filename: string, headers: string[], rows: unknown[][]) {
  const content = [headers.map(csvCell).join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\n");
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function IntegratedGrcWorkspace({
  apiBase,
  token,
  canEdit,
  canDelete,
  onNavigate,
  onNotify,
}: Props) {
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<ActiveTab>("OVERVIEW");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalCollection, setModalCollection] = useState<IntegratedCollectionKey | null>(null);
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    collection: IntegratedCollectionKey;
    id: number;
    label: string;
  } | null>(null);

  const authHeaders = useMemo(
    () => ({
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token]
  );

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`${apiBase}/integrated-grc`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        cache: "no-store",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || `Unable to load Integrated GRC (${res.status}).`);
      }
      setData((await res.json()) as ApiResponse);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load Integrated GRC Suite.");
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(`${apiBase}/integrated-grc`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          cache: "no-store",
        });
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.message || `Unable to load Integrated GRC (${res.status}).`);
        }
        const json = (await res.json()) as ApiResponse;
        if (active) {
          setData(json);
          setError("");
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Failed to load Integrated GRC Suite.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [apiBase, token]);

  const handleSave = async (
    collection: IntegratedCollectionKey,
    payload: Record<string, unknown>,
    id?: number
  ) => {
    const res = await fetch(`${apiBase}/integrated-grc/records`, {
      method: id ? "PATCH" : "POST",
      headers: authHeaders,
      body: JSON.stringify(id ? { collection, id, data: payload } : { collection, data: payload }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.message || "Failed to save record.");
    }
    await fetchData();
    onNotify?.(id ? "Record updated." : "Record saved to production register.");
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    const res = await fetch(
      `${apiBase}/integrated-grc/records?collection=${encodeURIComponent(pendingDelete.collection)}&id=${pendingDelete.id}`,
      { method: "DELETE", headers: token ? { Authorization: `Bearer ${token}` } : {} }
    );
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.message || "Unable to delete record.");
      setPendingDelete(null);
      return;
    }
    setPendingDelete(null);
    await fetchData();
    onNotify?.("Record removed.");
  };

  const exportCsv = () => {
    if (!data) return;
    const today = new Date().toISOString().slice(0, 10);
    if (activeTab === "regulatoryChanges") {
      downloadCsv(
        `hijra-regulatory-changes-${today}.csv`,
        ["Ref", "Regulator", "Circular", "Title", "Deadline", "Impact", "Status", "Owner"],
        data.state.regulatoryChanges.map((r) => [r.refCode, r.regulator, r.circularNumber, r.title, r.effectiveDeadline, r.impactLevel, r.status, r.owner])
      );
      return;
    }
    if (activeTab === "assuranceMaps") {
      downloadCsv(
        `hijra-3lines-assurance-${today}.csv`,
        ["Ref", "System/Domain", "Criticality", "1st Line", "2nd Line", "3rd Line", "Last Audit"],
        data.state.assuranceMaps.map((r) => [r.refCode, r.domainOrSystem, r.criticality, r.line1Status, r.line2Status, r.line3Status, r.lastAuditDate])
      );
      return;
    }
    if (activeTab === "raciDecisions") {
      downloadCsv(
        `hijra-raci-doa-${today}.csv`,
        ["Ref", "Domain", "Decision", "DoA Tier", "Board", "Exec", "1st Line", "2nd Line", "3rd Line", "Shariah/Legal", "Status"],
        data.state.raciDecisions.map((r) => [r.refCode, r.domain, r.decisionTitle, r.doaTier, r.boardRiskCommittee, r.executiveMgmt, r.firstLineItBiz, r.secondLineRiskComp, r.thirdLineAudit, r.shariahLegal, r.status])
      );
      return;
    }
    if (activeTab === "lossEvents") {
      downloadCsv(
        `hijra-oprisk-losses-${today}.csv`,
        ["Ref", "Type", "Category", "Date", "Gross ETB", "Recovered ETB", "Net ETB", "Risk Code", "Status"],
        data.state.lossEvents.map((r) => [r.refCode, r.eventType, r.riskCategory, r.eventDate, r.grossLossEtb, r.recoveredEtb, r.netLossEtb, r.linkedRiskCode, r.status])
      );
      return;
    }
    downloadCsv(
      `hijra-integrated-grc-audit-${today}.csv`,
      ["Timestamp", "Actor", "Role", "Collection", "Action", "Target", "Summary"],
      data.state.auditLog.map((e) => [e.timestamp, e.actor, e.actorRole, e.collection, e.action, e.targetRef, e.summary])
    );
  };

  const openCreate = (col: IntegratedCollectionKey) => {
    setEditing(null);
    setModalCollection(col);
  };

  const openEdit = (col: IntegratedCollectionKey, row: Record<string, unknown>) => {
    setEditing(row);
    setModalCollection(col);
  };

  if (loading && !data) {
    return (
      <div className="rf-root">
        <div className="rf-skel" style={{ height: 68 }} />
        <div className="rf-kpis">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rf-skel" style={{ height: 110 }} />
          ))}
        </div>
      </div>
    );
  }

  const q = search.trim().toLowerCase();

  const rowActions = (col: IntegratedCollectionKey, row: Record<string, unknown>, refLabel: string, allowEdit = canEdit) => (
    <td className="rf-act no-print">
      {allowEdit && (
        <button type="button" onClick={() => openEdit(col, row)} aria-label={`Edit ${refLabel}`} className="rf-icon-btn">
          <Edit3 size={13} />
        </button>
      )}
      {canDelete && (
        <button
          type="button"
          onClick={() => setPendingDelete({ collection: col, id: Number(row.id), label: refLabel })}
          aria-label={`Delete ${refLabel}`}
          className="rf-icon-btn del"
        >
          <Trash2 size={13} />
        </button>
      )}
    </td>
  );

  const empty = (col: IntegratedCollectionKey, title: string, desc: string, allowAdd = canEdit) => (
    <div className="rf-empty">
      <b>No {title} recorded yet</b>
      <p>{desc}</p>
      {allowAdd && (
        <button type="button" onClick={() => openCreate(col)} className="primary rf-btn-navy" style={{ marginTop: 12 }}>
          <Plus size={13} /> Add First Entry
        </button>
      )}
    </div>
  );

  return (
    <div className="rf-root">
      <div className="rf-head">
        <div>
          <div className="rf-kicker">Integrated GRC Operating Model · Learn · Align · Perform · Review</div>
          <h2 className="rf-title">Integrated GRC &amp; Assurance Suite</h2>
          <p className="rf-sub">
            Connect regulatory changes, confidential speak-up investigations, IIA Three Lines combined assurance, bank-wide RACI &amp; DoA decision rights, and operational loss events with live KPI / KRI / KCI traceability.
          </p>
        </div>
        <div className="rf-actions no-print">
          <button type="button" onClick={() => void fetchData()} className="secondary">
            <RefreshCw size={13} /> Refresh
          </button>
          <button type="button" onClick={exportCsv} className="secondary">
            <Download size={13} /> Export CSV
          </button>
          <button type="button" onClick={() => window.print()} className="primary rf-btn-navy">
            <Printer size={13} /> Print Report
          </button>
        </div>
      </div>

      {error && (
        <div className="rf-error">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <AlertTriangle size={14} /> {error}
          </span>
          <button type="button" onClick={() => void fetchData()} className="mini-btn">Retry</button>
        </div>
      )}

      <div className="rf-tabs no-print">
        {(
          [
            { key: "OVERVIEW", label: "Learn · Align · Perform · Review" },
            { key: "regulatoryChanges", label: "Regulatory Changes" },
            { key: "speakUpCases", label: "Speak-Up Cases" },
            { key: "assuranceMaps", label: "3 Lines Assurance Map" },
            { key: "raciDecisions", label: "RACI & DoA Matrix" },
            { key: "lossEvents", label: "OpRisk Loss Ledger" },
            { key: "AUDIT", label: "Audit Trail" },
          ] as { key: ActiveTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setActiveTab(tab.key);
              setSearch("");
              setStatusFilter("ALL");
            }}
            className={`rf-tab ${activeTab === tab.key ? "active" : ""}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {data && activeTab === "OVERVIEW" && (
        <motion.div
          key="ig-overview"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          <div className="rf-kpis">
            <div className="rf-kpi">
              <div className="rf-kpi-label">KPI · KRI · KCI Triad</div>
              <div className="rf-kpi-value tabular-nums">
                {data.metrics.kpiCount} · {data.metrics.kriCount} · {data.metrics.kciCount}
              </div>
              <div className="rf-kpi-sub tabular-nums">
                {data.metrics.breachedIndicators} RED threshold breaches
              </div>
            </div>
            <div className="rf-kpi">
              <div className="rf-kpi-label">Open Regulatory Changes</div>
              <div className="rf-kpi-value tabular-nums">{data.metrics.openRegChanges}</div>
              <div className="rf-kpi-sub tabular-nums">
                {data.metrics.overdueRegChanges} overdue · {data.metrics.totalRegChanges} total tracked
              </div>
            </div>
            <div className="rf-kpi">
              <div className="rf-kpi-label">3 Lines Assurance Gaps</div>
              <div className="rf-kpi-value tabular-nums">{data.metrics.assuranceGaps}</div>
              <div className="rf-kpi-sub tabular-nums">
                {data.metrics.assuranceCount} critical domains mapped
              </div>
            </div>
            <div className="rf-kpi">
              <div className="rf-kpi-label">Open Speak-Up / RACI Conflicts</div>
              <div className="rf-kpi-value tabular-nums">
                {data.metrics.openSpeakUp} / {data.metrics.raciConflicts}
              </div>
              <div className="rf-kpi-sub tabular-nums">
                Net OpRisk loss: {data.metrics.totalNetLossEtb.toLocaleString("en-US")} ETB
              </div>
            </div>
          </div>

          <div className="rf-panel">
            <div className="rf-panel-head">
              <div>
                <h4 style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                  <Layers size={15} color="#182e4b" />
                  Objectives &amp; Obligations → Risk → Control Evidence
                </h4>
                <p>Live cross-register traceability across the 4 integrated GRC capability components.</p>
              </div>
            </div>
            <div className="ig-lifecycle-grid">
              <div className="rf-guide-card">
                <div className="rf-guide-card-head">
                  <h5>1. Learn</h5>
                  <span className="rf-mono">Context</span>
                </div>
                <p>Monitor legal, NBE, INSA, PCI, SWIFT, and internal policy obligations.</p>
                <div className="rf-guide-check tabular-nums">
                  <b>{data.lifecycle.learn.obligationsCount}</b> obligations ·{" "}
                  <b>{data.lifecycle.learn.regulatoryChangesCount}</b> circulars ·{" "}
                  <b>{data.lifecycle.learn.policiesCount}</b> policies
                </div>
                <button type="button" className="rf-link no-print" onClick={() => setActiveTab("regulatoryChanges")}>
                  Open Regulatory Changes <ArrowRight size={12} />
                </button>
              </div>

              <div className="rf-guide-card">
                <div className="rf-guide-card-head">
                  <h5>2. Align</h5>
                  <span className="rf-mono">ISO 37000</span>
                </div>
                <p>Direct strategy, charters, DoA decision rights, risk appetite, and KPIs.</p>
                <div className="rf-guide-check tabular-nums">
                  <b>{data.lifecycle.align.charterCount}</b> mandates ·{" "}
                  <b>{data.lifecycle.align.raciCount}</b> RACI rows ·{" "}
                  <b>{data.lifecycle.align.kpiCount}</b> KPIs
                </div>
                <button type="button" className="rf-link no-print" onClick={() => setActiveTab("raciDecisions")}>
                  Open RACI &amp; DoA Matrix <ArrowRight size={12} />
                </button>
              </div>

              <div className="rf-guide-card">
                <div className="rf-guide-card-head">
                  <h5>3. Perform</h5>
                  <span className="rf-mono">ISO 31000</span>
                </div>
                <p>Manage risks, operate controls, track KRIs/KCIs, and retain evidence.</p>
                <div className="rf-guide-check tabular-nums">
                  <b>{data.lifecycle.perform.risksCount}</b> risks ·{" "}
                  <b>{data.lifecycle.perform.controlsCount}</b> controls ·{" "}
                  <b>{data.lifecycle.perform.evidenceCount}</b> evidence files
                </div>
                {onNavigate && (
                  <button type="button" className="rf-link no-print" onClick={() => onNavigate("KPI & KRI Management")}>
                    Open KPI / KRI / KCI <ArrowRight size={12} />
                  </button>
                )}
              </div>

              <div className="rf-guide-card">
                <div className="rf-guide-card-head">
                  <h5>4. Review</h5>
                  <span className="rf-mono">3 Lines · CMS</span>
                </div>
                <p>Validate independent assurance, investigate speak-up concerns, and learn from losses.</p>
                <div className="rf-guide-check tabular-nums">
                  <b>{data.lifecycle.review.assuranceMapsCount}</b> assurance maps ·{" "}
                  <b>{data.lifecycle.review.speakUpCount}</b> cases ·{" "}
                  <b>{data.lifecycle.review.findingsCount}</b> findings
                </div>
                <button type="button" className="rf-link no-print" onClick={() => setActiveTab("assuranceMaps")}>
                  Open 3 Lines Map <ArrowRight size={12} />
                </button>
              </div>
            </div>
          </div>

          <div className="rf-grid">
            {[
              { tab: "regulatoryChanges" as ActiveTab, icon: <FileText size={16} />, title: "Regulatory Change Tracker", desc: "Log NBE, INSA, PCI, SWIFT, and Shariah circulars with impact assessments and effective deadlines.", stat: `${data.metrics.totalRegChanges} circulars · ${data.metrics.openRegChanges} open` },
              { tab: "speakUpCases" as ActiveTab, icon: <Lock size={16} />, title: "Whistleblowing & Speak-Up", desc: "Confidential intake, anonymous reporting, non-retaliation safeguards, and investigation tracking (ISO 37002).", stat: `${data.metrics.totalSpeakUp} cases · ${data.metrics.openSpeakUp} active` },
              { tab: "assuranceMaps" as ActiveTab, icon: <ShieldCheck size={16} />, title: "Combined Assurance (3 Lines)", desc: "Map 1st, 2nd, and 3rd Line ownership and assurance status per critical banking system.", stat: `${data.metrics.assuranceCount} mapped · ${data.metrics.assuranceGaps} gaps` },
              { tab: "raciDecisions" as ActiveTab, icon: <Users size={16} />, title: "Bank-Wide RACI & DoA Matrix", desc: "Define decision rights across Board, Executive, 3LoD, and Shariah/Legal with single-Accountable enforcement.", stat: `${data.metrics.raciCount} decisions · ${data.metrics.raciConflicts} conflicts` },
              { tab: "lossEvents" as ActiveTab, icon: <ShieldAlert size={16} />, title: "Operational Loss & Near-Miss", desc: "Capture gross/recovered/net ETB loss events and link root causes directly back to enterprise risks.", stat: `${data.metrics.lossEventCount} events · ${data.metrics.totalNetLossEtb.toLocaleString("en-US")} ETB net` },
            ].map((card) => (
              <div key={card.tab} className="rf-card">
                <div>
                  <div className="rf-card-top">
                    <span className="rf-meta">{card.stat}</span>
                    <span style={{ color: "#64748b" }}>{card.icon}</span>
                  </div>
                  <h3 className="rf-card-title">{card.title}</h3>
                  <p className="rf-card-desc">{card.desc}</p>
                </div>
                <div className="rf-card-foot">
                  <span className="rf-card-owner">Production register</span>
                  <button type="button" onClick={() => setActiveTab(card.tab)} className="rf-link">
                    Open register <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {data && activeTab === "regulatoryChanges" && (
        <div className="rf-panel">
          <div className="rf-panel-head">
            <div>
              <h4>Regulatory Change &amp; Circular Tracker</h4>
              <p>Track incoming directives from NBE, INSA, PCI SSC, SWIFT, and Shariah governance with compliance deadlines.</p>
            </div>
            <div className="rf-tools no-print">
              <div className="rf-search">
                <Search size={13} />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search circulars, regulators..." />
              </div>
              <select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rf-select">
                <option value="ALL">All Statuses</option>
                <option value="NEW">New</option>
                <option value="IMPACT_REVIEW">Impact Review</option>
                <option value="IMPLEMENTING">Implementing</option>
                <option value="COMPLIANT">Compliant</option>
                <option value="OVERDUE">Overdue</option>
              </select>
              {canEdit && (
                <button type="button" onClick={() => openCreate("regulatoryChanges")} className="primary rf-btn-navy">
                  <Plus size={13} /> Log Circular
                </button>
              )}
            </div>
          </div>
          {(() => {
            const rows = data.state.regulatoryChanges.filter((r) => {
              if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
              return !q || r.title.toLowerCase().includes(q) || r.regulator.toLowerCase().includes(q) || r.circularNumber.toLowerCase().includes(q);
            });
            if (rows.length === 0) return empty("regulatoryChanges", "regulatory circulars", "Log new directives to assess impacted banking systems and enforce compliance deadlines.");
            return (
              <div className="rf-table-wrap">
                <table className="rf-table">
                  <thead>
                    <tr>
                      <th>Ref / Body</th>
                      <th>Circular &amp; Title</th>
                      <th>Affected Systems</th>
                      <th>Deadline</th>
                      <th>Impact</th>
                      <th>Status</th>
                      <th className="rf-act no-print">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <span className="rf-mono">{r.refCode}</span>
                          <small>{r.regulator.replace("_", " ")}</small>
                        </td>
                        <td>
                          <strong>{r.title}</strong>
                          <small>{r.circularNumber || "No circular no."} · {r.owner || "Unassigned"}</small>
                        </td>
                        <td>
                          <div>{r.affectedSystems || "—"}</div>
                          {r.linkedControlRef && <small className="rf-mono">{r.linkedControlRef}</small>}
                        </td>
                        <td className="rf-mono tabular-nums">{r.effectiveDeadline || "—"}</td>
                        <td className={tone(r.impactLevel)}>{label(r.impactLevel)}</td>
                        <td className={tone(r.status)}>{label(r.status)}</td>
                        {rowActions("regulatoryChanges", r as unknown as Record<string, unknown>, r.refCode)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </div>
      )}

      {data && activeTab === "speakUpCases" && (
        <div className="rf-panel">
          <div className="rf-panel-head">
            <div>
              <h4>Whistleblowing, Speak-Up &amp; Concerns Investigation</h4>
              <p>Confidential case management aligned with ISO 37301 Cl. 8.3–8.4 and ISO 37002. Narratives are restricted to Compliance, Internal Audit, and GRC Admin.</p>
            </div>
            <div className="rf-tools no-print">
              <div className="rf-search">
                <Search size={13} />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search case code, category..." />
              </div>
              {data.canViewConfidential && (
                <button type="button" onClick={() => openCreate("speakUpCases")} className="primary rf-btn-navy">
                  <Plus size={13} /> Log Case
                </button>
              )}
            </div>
          </div>
          {!data.canViewConfidential && (
            <div className="rf-note-box">
              Confidentiality active: You are viewing redacted case metadata. Full narratives and intake actions require Compliance Officer, Internal Auditor, or GRC Admin permissions.
            </div>
          )}
          {(() => {
            const rows = data.state.speakUpCases.filter(
              (r) => !q || r.caseCode.toLowerCase().includes(q) || r.category.toLowerCase().includes(q) || r.summary.toLowerCase().includes(q)
            );
            if (rows.length === 0) return empty("speakUpCases", "speak-up cases", "Confidential concerns and ethics investigations will appear here once logged.", data.canViewConfidential);
            return (
              <div className="rf-table-wrap">
                <table className="rf-table">
                  <thead>
                    <tr>
                      <th>Case</th>
                      <th>Category / Channel</th>
                      <th>Summary</th>
                      <th>Safeguard</th>
                      <th>Stage</th>
                      <th>Investigator</th>
                      <th className="rf-act no-print">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <span className="rf-mono">{r.caseCode}</span>
                          <small className={tone(r.severity)}>{label(r.severity)}</small>
                        </td>
                        <td>
                          <strong>{label(r.category)}</strong>
                          <small>{label(r.channel)}</small>
                        </td>
                        <td>
                          <div>{r.summary}</div>
                          <small>{r.reporterRef}</small>
                        </td>
                        <td className={r.nonRetaliationFlag ? "rf-tone-good" : "rf-tone-warn"}>
                          {r.nonRetaliationFlag ? "Protected" : "Review"}
                        </td>
                        <td className={tone(r.stage)}>{label(r.stage)}</td>
                        <td>
                          <div>{r.investigator || "Unassigned"}</div>
                          <small className="tabular-nums">Due: {r.targetCloseDate || "—"}</small>
                        </td>
                        {rowActions("speakUpCases", r as unknown as Record<string, unknown>, r.caseCode, data.canViewConfidential)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </div>
      )}

      {data && activeTab === "assuranceMaps" && (
        <div className="rf-panel">
          <div className="rf-panel-head">
            <div>
              <h4>Combined Assurance Map (IIA Three Lines Model)</h4>
              <p>Coordinate 1st Line (IT/Business control ownership), 2nd Line (Risk/Compliance challenge), and 3rd Line (Internal Audit assurance).</p>
            </div>
            <div className="rf-tools no-print">
              <div className="rf-search">
                <Search size={13} />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search system, owner..." />
              </div>
              {canEdit && (
                <button type="button" onClick={() => openCreate("assuranceMaps")} className="primary rf-btn-navy">
                  <Plus size={13} /> Map Domain
                </button>
              )}
            </div>
          </div>
          {(() => {
            const rows = data.state.assuranceMaps.filter(
              (r) => !q || r.domainOrSystem.toLowerCase().includes(q) || r.line1Owner.toLowerCase().includes(q)
            );
            if (rows.length === 0) return empty("assuranceMaps", "combined assurance mappings", "Map critical banking systems across all three lines to spot coverage gaps and duplicate testing.");
            return (
              <div className="rf-table-wrap">
                <table className="rf-table">
                  <thead>
                    <tr>
                      <th>Ref</th>
                      <th>System / Domain</th>
                      <th>1st Line (Own)</th>
                      <th>2nd Line (Challenge)</th>
                      <th>3rd Line (Audit)</th>
                      <th>Overall</th>
                      <th className="rf-act no-print">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const gap = hasAssuranceGap(r);
                      return (
                        <tr key={r.id}>
                          <td className="rf-mono">{r.refCode}</td>
                          <td>
                            <strong>{r.domainOrSystem}</strong>
                            <small>{label(r.criticality)} · {r.linkedRef || "—"}</small>
                          </td>
                          <td>
                            <div className={tone(r.line1Status)}>{label(r.line1Status)}</div>
                            <small>{r.line1Owner || "—"}</small>
                          </td>
                          <td>
                            <div className={tone(r.line2Status)}>{label(r.line2Status)}</div>
                            <small>{r.line2Owner || "—"}</small>
                          </td>
                          <td>
                            <div className={tone(r.line3Status)}>{label(r.line3Status)}</div>
                            <small>{r.line3Owner || "—"}</small>
                          </td>
                          <td className={gap ? "rf-tone-bad" : "rf-tone-good"}>
                            {gap ? "Gap Flagged" : "Aligned"}
                          </td>
                          {rowActions("assuranceMaps", r as unknown as Record<string, unknown>, r.refCode)}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </div>
      )}

      {data && activeTab === "raciDecisions" && (
        <div className="rf-panel">
          <div className="rf-panel-head">
            <div>
              <h4>Bank-Wide RACI &amp; Delegation of Authority (DoA) Matrix</h4>
              <p>Defines decision rights across committees and the Three Lines Model. Automatically flags rows with missing or multiple Accountable (A) owners.</p>
            </div>
            <div className="rf-tools no-print">
              <div className="rf-search">
                <Search size={13} />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search decisions, domain..." />
              </div>
              {canEdit && (
                <button type="button" onClick={() => openCreate("raciDecisions")} className="primary rf-btn-navy">
                  <Plus size={13} /> Add Decision Right
                </button>
              )}
            </div>
          </div>
          {(() => {
            const rows = data.state.raciDecisions.filter(
              (r) => !q || r.decisionTitle.toLowerCase().includes(q) || r.domain.toLowerCase().includes(q)
            );
            if (rows.length === 0) return empty("raciDecisions", "RACI / decision rights", "Record governance mandates and approval authorities across Board, Executives, 3LoD, and Shariah/Legal.");
            return (
              <div className="rf-table-wrap">
                <table className="rf-table" style={{ minWidth: 920 }}>
                  <thead>
                    <tr>
                      <th>Ref</th>
                      <th>Decision &amp; Domain</th>
                      <th className="ig-c">Board</th>
                      <th className="ig-c">Exec</th>
                      <th className="ig-c">1st Line</th>
                      <th className="ig-c">2nd Line</th>
                      <th className="ig-c">3rd Line</th>
                      <th className="ig-c">Shariah / Legal</th>
                      <th>Check</th>
                      <th className="rf-act no-print">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const aCount = countAccountableRoles(r);
                      const cell = (code: string) => (
                        <td className="ig-c">
                          <span className={`ia-raci-letter role-${code.toLowerCase()}`}>{code}</span>
                        </td>
                      );
                      return (
                        <tr key={r.id}>
                          <td className="rf-mono">{r.refCode}</td>
                          <td>
                            <strong>{r.decisionTitle}</strong>
                            <small>{r.domain} · {label(r.doaTier)} {r.thresholdEtb ? `· ${r.thresholdEtb}` : ""}</small>
                          </td>
                          {cell(r.boardRiskCommittee)}
                          {cell(r.executiveMgmt)}
                          {cell(r.firstLineItBiz)}
                          {cell(r.secondLineRiskComp)}
                          {cell(r.thirdLineAudit)}
                          {cell(r.shariahLegal)}
                          <td className={aCount === 1 ? "rf-tone-good" : "rf-tone-bad"}>
                            {aCount === 1 ? "Valid (1 A)" : `${aCount} A`}
                          </td>
                          {rowActions("raciDecisions", r as unknown as Record<string, unknown>, r.refCode)}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </div>
      )}

      {data && activeTab === "lossEvents" && (
        <div className="rf-panel">
          <div className="rf-panel-head">
            <div>
              <h4>Operational Loss &amp; Near-Miss Ledger</h4>
              <p>Record actual ETB losses, near misses, regulatory fines, and recoveries linked directly to risk register codes.</p>
            </div>
            <div className="rf-tools no-print">
              <div className="rf-search">
                <Search size={13} />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search events, risk code..." />
              </div>
              {canEdit && (
                <button type="button" onClick={() => openCreate("lossEvents")} className="primary rf-btn-navy">
                  <Plus size={13} /> Log Event
                </button>
              )}
            </div>
          </div>
          {(() => {
            const rows = data.state.lossEvents.filter(
              (r) => !q || r.description.toLowerCase().includes(q) || r.linkedRiskCode.toLowerCase().includes(q)
            );
            if (rows.length === 0) return empty("lossEvents", "operational loss events", "Track financial losses, fines, recoveries, and near misses to calibrate risk exposure.");
            return (
              <div className="rf-table-wrap">
                <table className="rf-table">
                  <thead>
                    <tr>
                      <th>Ref / Date</th>
                      <th>Event &amp; Category</th>
                      <th className="rf-num">Gross (ETB)</th>
                      <th className="rf-num">Recovered</th>
                      <th className="rf-num">Net (ETB)</th>
                      <th>Risk / Status</th>
                      <th className="rf-act no-print">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <span className="rf-mono">{r.refCode}</span>
                          <small className="tabular-nums">{r.eventDate}</small>
                        </td>
                        <td>
                          <strong>{r.description}</strong>
                          <small>{label(r.eventType)} · {label(r.riskCategory)}</small>
                        </td>
                        <td className="rf-num tabular-nums">{r.grossLossEtb.toLocaleString("en-US")}</td>
                        <td className="rf-num tabular-nums">{r.recoveredEtb.toLocaleString("en-US")}</td>
                        <td className={`rf-num tabular-nums ${r.netLossEtb > 0 ? "rf-tone-bad" : ""}`}>
                          {r.netLossEtb.toLocaleString("en-US")}
                        </td>
                        <td>
                          <div className="rf-mono">{r.linkedRiskCode || "—"}</div>
                          <small className={tone(r.status)}>{label(r.status)}</small>
                        </td>
                        {rowActions("lossEvents", r as unknown as Record<string, unknown>, r.refCode)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </div>
      )}

      {data && activeTab === "AUDIT" && (
        <div className="rf-panel">
          <div className="rf-panel-head">
            <h4 style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
              <History size={15} color="#182e4b" />
              Integrated GRC Audit Trail ({data.state.auditLog.length})
            </h4>
          </div>
          {data.state.auditLog.length === 0 ? (
            <div className="rf-empty">
              <b>No Integrated GRC activity recorded yet</b>
              <p>All creates, edits, and deletions across regulatory changes, speak-up cases, assurance maps, RACI, and loss events are logged automatically.</p>
            </div>
          ) : (
            <div className="rf-table-wrap">
              <table className="rf-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Actor</th>
                    <th>Register</th>
                    <th>Action</th>
                    <th>Target</th>
                    <th>Summary</th>
                  </tr>
                </thead>
                <tbody>
                  {data.state.auditLog.map((e) => (
                    <tr key={e.id}>
                      <td className="rf-mono tabular-nums">{e.timestamp.slice(0, 19).replace("T", " ")} UTC</td>
                      <td>
                        <strong style={{ display: "inline" }}>{e.actor}</strong>
                        <span style={{ color: "#64748b" }}> · {label(e.actorRole)}</span>
                      </td>
                      <td>{e.collection}</td>
                      <td style={{ fontWeight: 600 }}>{label(e.action)}</td>
                      <td className="rf-mono">{e.targetRef}</td>
                      <td>{e.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {modalCollection && (
        <IntegratedRecordModal
          key={`${modalCollection}-${editing ? String(editing.id) : "new"}`}
          collection={modalCollection}
          editing={editing}
          onClose={() => {
            setModalCollection(null);
            setEditing(null);
          }}
          onSave={handleSave}
        />
      )}

      {pendingDelete && (
        <div role="dialog" aria-modal="true" onClick={() => setPendingDelete(null)} className="rf-modal-backdrop">
          <div onClick={(e) => e.stopPropagation()} className="rf-modal rf-sm">
            <div className="rf-modal-head">
              <h3>Confirm Deletion</h3>
            </div>
            <div className="rf-modal-body">
              <p className="rf-sub" style={{ margin: 0 }}>
                Remove <strong>{pendingDelete.label}</strong> from the production register? This action is recorded in the audit trail.
              </p>
            </div>
            <div className="rf-modal-foot">
              <button type="button" onClick={() => setPendingDelete(null)} className="secondary">Cancel</button>
              <button type="button" onClick={() => void handleConfirmDelete()} className="primary rf-btn-danger">Delete Record</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
