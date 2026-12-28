"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Download,
  FileWarning,
  Gauge,
  History,
  Plus,
  Presentation,
  Printer,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  X,
} from "lucide-react";
import { downloadCsvFile } from "@/components/IfbCatalogChartsAndReport";
import type { ItGrcSnapshotData } from "@/components/ItGrcModalsAndAnalytics";
import {
  DEFAULT_IT_GRC_THRESHOLDS,
  IT_GRC_COLLECTION_KEYS,
  type ItGrcAuditEvent,
  type ItGrcThresholds,
} from "@/lib/it-grc-data";
import type { GrcRole } from "@/lib/grc-store";

type ApiFetchFn = (path: string, init?: RequestInit) => Promise<Response>;

const THRESHOLD_ADMIN_ROLES = new Set<string>([
  "GRC_ADMIN",
  "IT_RISK_MANAGER",
  "COMPLIANCE_OFFICER",
]);

const RECALC_ROLES = new Set<string>([
  "GRC_ADMIN",
  "IT_RISK_MANAGER",
  "IS_SECURITY_OFFICER",
  "INTERNAL_AUDITOR",
]);

const QUICK_RISK_ROLES = new Set<string>(["GRC_ADMIN", "IT_RISK_MANAGER"]);
const QUICK_FINDING_ROLES = new Set<string>(["GRC_ADMIN", "INTERNAL_AUDITOR"]);

function actionBadgeStyle(action: string): { bg: string; fg: string; bd: string } {
  const a = action.toUpperCase();
  if (a === "DELETED" || a === "REJECTED") {
    return { bg: "#fef2f2", fg: "#991b1b", bd: "#fecaca" };
  }
  if (a === "RETURNED" || a === "RESTORED" || a === "IMPORTED") {
    return { bg: "#fffbeb", fg: "#92400e", bd: "#fde68a" };
  }
  if (a === "APPROVED" || a === "REVIEWED") {
    return { bg: "#f0fdf4", fg: "#166534", bd: "#bbf7d0" };
  }
  if (a === "SUBMITTED") {
    return { bg: "#eff6ff", fg: "#1e40af", bd: "#bfdbfe" };
  }
  return { bg: "#f1f5f9", fg: "#334155", bd: "#cbd5e1" };
}

function fmtShortTime(iso: string): string {
  if (!iso) return "—";
  return iso.replace("T", " ").slice(0, 19) + " UTC";
}

// =============================================================================
// 1. GLOBAL AUDIT TRAIL EXPLORER MODAL
// =============================================================================
export function ItGrcAuditExplorerModal({
  open,
  onClose,
  apiFetch,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  apiFetch: ApiFetchFn;
  onNotify: (msg: string) => void;
}) {
  const [events, setEvents] = useState<ItGrcAuditEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [actors, setActors] = useState<string[]>([]);
  const [actions, setActions] = useState<string[]>([]);
  const [collection, setCollection] = useState("ALL");
  const [action, setAction] = useState("ALL");
  const [actor, setActor] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);

  const loadTrail = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (collection !== "ALL") qs.set("collection", collection);
      if (action !== "ALL") qs.set("action", action);
      if (actor.trim()) qs.set("actor", actor.trim());
      if (q.trim()) qs.set("q", q.trim());
      qs.set("limit", "300");
      const res = await apiFetch(`/it-grc/audit-trail?${qs.toString()}`);
      if (!res.ok) {
        onNotify("Unable to load global audit trail.");
        return;
      }
      const payload = (await res.json()) as {
        events?: ItGrcAuditEvent[];
        total?: number;
        actors?: string[];
        actions?: string[];
      };
      setEvents(payload.events || []);
      setTotal(payload.total ?? 0);
      setActors(payload.actors || []);
      setActions(payload.actions || []);
    } catch {
      onNotify("Network error loading audit trail.");
    } finally {
      setLoading(false);
    }
  }, [apiFetch, collection, action, actor, q, onNotify]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      void loadTrail();
    }, 0);
    return () => clearTimeout(t);
  }, [open, loadTrail]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Audit Trail Explorer"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.52)",
        zIndex: 110,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 1120,
          maxHeight: "90vh",
          display: "grid",
          gridTemplateRows: "auto auto 1fr",
          background: "#fff",
          borderRadius: 14,
          overflow: "hidden",
          boxShadow: "0 24px 64px rgba(15,23,42,0.3)",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "14px 18px",
            background: "#0f172a",
            color: "#fff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <History size={18} color="#5eead4" />
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", opacity: 0.78 }}>
                HIJRA BANK · IMMUTABLE IT GRC CHANGE LOG
              </div>
              <h3 style={{ margin: 0, fontSize: 15.5, color: "#fff" }}>
                Global Audit Trail Explorer ({events.length} of {total} events)
              </h3>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button
              type="button"
              className="secondary"
              disabled={events.length === 0}
              onClick={() => {
                downloadCsvFile(
                  `hijra-it-grc-audit-trail-${new Date().toISOString().slice(0, 10)}.csv`,
                  ["Timestamp", "Collection", "Record Code", "Action", "Actor", "Role", "Comment", "Changes"],
                  events.map((e) => [
                    fmtShortTime(e.timestamp),
                    e.collection,
                    e.recordCode,
                    e.action,
                    e.actor,
                    e.actorRole,
                    e.comment,
                    (e.diffs || []).map((d) => `${d.field}: ${d.before} -> ${d.after}`).join(" | "),
                  ])
                );
                onNotify(`Exported ${events.length} audit trail events to CSV.`);
              }}
              style={{ fontSize: 11.5, background: "rgba(255,255,255,0.14)", color: "#fff", borderColor: "rgba(255,255,255,0.3)" }}
            >
              <Download size={13} /> Export CSV
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => void loadTrail()}
              style={{ fontSize: 11.5, background: "rgba(255,255,255,0.14)", color: "#fff", borderColor: "rgba(255,255,255,0.3)" }}
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
            <button
              type="button"
              className="iconbtn"
              onClick={onClose}
              aria-label="Close audit trail explorer"
              style={{ color: "#fff" }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <div
          style={{
            padding: "10px 18px",
            background: "#f8fafc",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <div className="search" style={{ flex: 1, minWidth: 200 }}>
            <Search size={14} />
            <input
              placeholder="Search code, actor, comment, or diff..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <select
            className="ia-inline-select"
            value={collection}
            onChange={(e) => setCollection(e.target.value)}
            aria-label="Filter by register"
          >
            <option value="ALL">All Registers</option>
            <option value="SYSTEM">SYSTEM (Thresholds / Recalc)</option>
            {IT_GRC_COLLECTION_KEYS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
          <select
            className="ia-inline-select"
            value={action}
            onChange={(e) => setAction(e.target.value)}
            aria-label="Filter by action"
          >
            <option value="ALL">All Actions</option>
            {Array.from(
              new Set([
                "CREATED",
                "UPDATED",
                "DELETED",
                "SUBMITTED",
                "REVIEWED",
                "RETURNED",
                "APPROVED",
                "REJECTED",
                "IMPORTED",
                "RESTORED",
                ...actions,
              ])
            ).map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <select
            className="ia-inline-select"
            value={actor}
            onChange={(e) => setActor(e.target.value)}
            aria-label="Filter by actor"
          >
            <option value="">All Actors</option>
            {actors.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
          {(collection !== "ALL" || action !== "ALL" || actor || q) && (
            <button
              type="button"
              className="mini-btn"
              onClick={() => {
                setCollection("ALL");
                setAction("ALL");
                setActor("");
                setQ("");
              }}
            >
              Reset
            </button>
          )}
        </div>

        {/* Table */}
        <div style={{ overflowY: "auto", padding: "12px 18px" }}>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>TIMESTAMP</th>
                  <th>REGISTER</th>
                  <th>RECORD</th>
                  <th>ACTION</th>
                  <th>ACTOR</th>
                  <th>SUMMARY &amp; FIELD DIFFS</th>
                </tr>
              </thead>
              <tbody>
                {events.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "#64748b" }}>
                      {loading ? "Loading audit trail..." : "No audit trail events match the selected filters."}
                    </td>
                  </tr>
                ) : (
                  events.map((evt) => {
                    const st = actionBadgeStyle(evt.action);
                    return (
                      <tr key={evt.id}>
                        <td className="mono-cell" style={{ whiteSpace: "nowrap", fontSize: 10.5 }}>
                          {fmtShortTime(evt.timestamp)}
                        </td>
                        <td className="mono-cell" style={{ fontSize: 10.5 }}>{evt.collection}</td>
                        <td className="mono-cell" style={{ fontWeight: 700 }}>{evt.recordCode}</td>
                        <td>
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              padding: "2px 7px",
                              borderRadius: 5,
                              background: st.bg,
                              color: st.fg,
                              border: `1px solid ${st.bd}`,
                              whiteSpace: "nowrap",
                            }}
                          >
                            {evt.action}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, fontSize: 11.5 }}>{evt.actor}</div>
                          <div style={{ fontSize: 10, color: "#64748b" }}>{evt.actorRole}</div>
                        </td>
                        <td style={{ maxWidth: 420 }}>
                          <div style={{ fontSize: 11.5, color: "#0f172a" }}>{evt.comment}</div>
                          {evt.diffs && evt.diffs.length > 0 && (
                            <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 4 }}>
                              {evt.diffs.slice(0, 6).map((d, i) => (
                                <span
                                  key={`${evt.id}-${d.field}-${i}`}
                                  style={{
                                    fontSize: 9.5,
                                    background: "#f8fafc",
                                    border: "1px solid #cbd5e1",
                                    borderRadius: 4,
                                    padding: "1px 5px",
                                    color: "#334155",
                                  }}
                                >
                                  <b>{d.field}:</b> {d.before || "∅"} → {d.after || "∅"}
                                </span>
                              ))}
                              {evt.diffs.length > 6 && (
                                <span style={{ fontSize: 9.5, color: "#64748b" }}>
                                  +{evt.diffs.length - 6} more
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 2. RISK APPETITE & KRI THRESHOLD BREACH PANEL (+ DYNAMIC RECALCULATION)
// =============================================================================
interface RecalcResponse {
  recalculatedAt: string;
  driversSummary: {
    openCritHighCves: number;
    overdueIamSod: number;
    overdueDr: number;
    overdueFindings: number;
    overdueFirewallRules: number;
  };
  adjustedCount: number;
  adjustments: Array<{
    riskId: number;
    riskCode: string;
    title: string;
    beforeScore: number;
    afterScore: number;
    drivers: string[];
  }>;
}

export function ItGrcRiskAppetitePanel({
  data,
  role,
  apiFetch,
  onOpenThresholds,
  onRecalculated,
  onNotify,
}: {
  data: ItGrcSnapshotData;
  role: GrcRole;
  apiFetch: ApiFetchFn;
  onOpenThresholds: () => void;
  onRecalculated: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [recalculating, setRecalculating] = useState(false);
  const [recalcResult, setRecalcResult] = useState<RecalcResponse | null>(null);

  const th: ItGrcThresholds = useMemo(
    () => ({ ...DEFAULT_IT_GRC_THRESHOLDS, ...(data.itGrc.thresholds || {}) }),
    [data.itGrc.thresholds]
  );

  const openCriticalCves = data.itGrc.vulnerabilities.filter(
    (v) => v.severity === "CRITICAL" && v.status !== "PATCHED" && v.status !== "RISK_ACCEPTED"
  ).length;

  const gauges = useMemo(() => {
    const evalMax = (val: number, max: number) => {
      if (val > max) return { state: "BREACH" as const, fg: "#991b1b", bg: "#fef2f2", bd: "#fecaca" };
      if (val === max && max > 0) return { state: "NEAR LIMIT" as const, fg: "#92400e", bg: "#fffbeb", bd: "#fde68a" };
      return { state: "WITHIN" as const, fg: "#166534", bg: "#f0fdf4", bd: "#bbf7d0" };
    };
    const evalMin = (val: number, min: number, warnBuffer: number) => {
      if (val < min) return { state: "BREACH" as const, fg: "#991b1b", bg: "#fef2f2", bd: "#fecaca" };
      if (val < min + warnBuffer) return { state: "NEAR LIMIT" as const, fg: "#92400e", bg: "#fffbeb", bd: "#fde68a" };
      return { state: "WITHIN" as const, fg: "#166534", bg: "#f0fdf4", bd: "#bbf7d0" };
    };
    return [
      {
        label: "Open Critical CVEs",
        value: `${openCriticalCves}`,
        limit: `Max ≤ ${th.maxOpenCriticalCves}`,
        pct: Math.min(100, (openCriticalCves / Math.max(1, th.maxOpenCriticalCves + 1)) * 100),
        ...evalMax(openCriticalCves, th.maxOpenCriticalCves),
      },
      {
        label: "Control Effectiveness",
        value: `${data.summary.controlCompliancePct}%`,
        limit: `Min ≥ ${th.minControlEffectivenessPct}%`,
        pct: Math.min(100, Math.max(0, data.summary.controlCompliancePct)),
        ...evalMin(data.summary.controlCompliancePct, th.minControlEffectivenessPct, 5),
      },
      {
        label: "Framework Readiness",
        value: `${data.summary.avgFrameworkCompliancePct}%`,
        limit: `Min ≥ ${th.minFrameworkReadinessPct}%`,
        pct: Math.min(100, Math.max(0, data.summary.avgFrameworkCompliancePct)),
        ...evalMin(data.summary.avgFrameworkCompliancePct, th.minFrameworkReadinessPct, 5),
      },
      {
        label: "Overdue CAPA Actions",
        value: `${data.summary.overdueCapaCount}`,
        limit: `Max ≤ ${th.maxOverdueCapa}`,
        pct: Math.min(100, (data.summary.overdueCapaCount / Math.max(1, th.maxOverdueCapa + 2)) * 100),
        ...evalMax(data.summary.overdueCapaCount, th.maxOverdueCapa),
      },
      {
        label: "Avg System Uptime",
        value: `${data.summary.avgUptimePct}%`,
        limit: `Min ≥ ${th.minUptimePct}%`,
        pct: Math.min(100, Math.max(0, (data.summary.avgUptimePct - 90) * 10)),
        ...evalMin(data.summary.avgUptimePct, th.minUptimePct, 0.25),
      },
    ];
  }, [data, openCriticalCves, th]);

  const breachCount = gauges.filter((g) => g.state === "BREACH").length;
  const canEditThresholds = THRESHOLD_ADMIN_ROLES.has(role);
  const canRecalc = RECALC_ROLES.has(role);

  const handleRecalculate = async () => {
    setRecalculating(true);
    try {
      const res = await apiFetch("/it-grc/recalculate-risks", { method: "POST" });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        onNotify(err?.message || "Unable to recalculate risk scores.");
        return;
      }
      const payload = (await res.json()) as RecalcResponse;
      setRecalcResult(payload);
      onNotify(
        `Dynamic risk recalculation updated ${payload.adjustedCount} IT risk${payload.adjustedCount === 1 ? "" : "s"}.`
      );
      await onRecalculated();
    } catch {
      onNotify("Network error recalculating IT risk scores.");
    } finally {
      setRecalculating(false);
    }
  };

  return (
    <div className="panel" style={{ padding: 14, display: "grid", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <Gauge size={18} color={breachCount > 0 ? "#b91c1c" : "#0f766e"} />
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <b style={{ fontSize: 13.5, color: "#0f172a" }}>Risk Appetite &amp; KRI Threshold Tracking</b>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  padding: "2px 8px",
                  borderRadius: 999,
                  background: breachCount > 0 ? "#fef2f2" : "#f0fdf4",
                  color: breachCount > 0 ? "#991b1b" : "#166534",
                  border: `1px solid ${breachCount > 0 ? "#fecaca" : "#bbf7d0"}`,
                }}
              >
                {breachCount > 0 ? `${breachCount} BREACH${breachCount === 1 ? "" : "ES"}` : "ALL WITHIN APPETITE"}
              </span>
            </div>
            <div className="muted" style={{ fontSize: 11 }}>
              SLA warning window: <b>{th.slaWarningDays} days</b> · High risk ≥ <b>{th.highRiskScoreMin}/25</b> · Critical risk ≥ <b>{th.criticalRiskScoreMin}/25</b>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {canRecalc && (
            <button
              type="button"
              className="secondary whitespace-nowrap"
              disabled={recalculating}
              onClick={() => void handleRecalculate()}
              style={{ fontSize: 11.5 }}
            >
              <Calculator size={13} /> {recalculating ? "Recalculating..." : "Recalculate Risk Scores"}
            </button>
          )}
          {canEditThresholds && (
            <button
              type="button"
              className="secondary whitespace-nowrap"
              onClick={onOpenThresholds}
              style={{ fontSize: 11.5 }}
            >
              <Sliders size={13} /> Configure Thresholds
            </button>
          )}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10 }}>
        {gauges.map((g) => (
          <div
            key={g.label}
            style={{
              padding: "10px 12px",
              borderRadius: 9,
              border: `1px solid ${g.bd}`,
              background: g.bg,
              display: "grid",
              gap: 5,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
              <small style={{ fontSize: 10, fontWeight: 700, color: "#334155" }}>{g.label}</small>
              <span style={{ fontSize: 9, fontWeight: 800, color: g.fg }}>{g.state}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 6 }}>
              <span className="tabular-nums" style={{ fontSize: 20, fontWeight: 800, color: g.fg }}>
                {g.value}
              </span>
              <small style={{ fontSize: 10, color: "#475569", fontWeight: 600 }}>{g.limit}</small>
            </div>
            <div style={{ height: 5, borderRadius: 999, background: "rgba(15,23,42,0.08)", overflow: "hidden" }}>
              <div style={{ width: `${g.pct}%`, height: "100%", background: g.fg }} />
            </div>
          </div>
        ))}
      </div>

      {/* Dynamic Recalculation Summary Modal */}
      {recalcResult && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Dynamic Risk Score Recalculation Results"
          onClick={() => setRecalcResult(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.48)",
            zIndex: 115,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 700,
              maxHeight: "85vh",
              overflowY: "auto",
              background: "#fff",
              borderRadius: 12,
              padding: 18,
              display: "grid",
              gap: 12,
              boxShadow: "0 20px 56px rgba(15,23,42,0.28)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#0f766e", letterSpacing: "0.06em" }}>
                  DYNAMIC RISK ENGINE
                </div>
                <h3 style={{ margin: "2px 0 0", fontSize: 15.5 }}>
                  Recalculation Complete — {recalcResult.adjustedCount} IT Risk
                  {recalcResult.adjustedCount === 1 ? "" : "s"} Adjusted
                </h3>
              </div>
              <button type="button" className="iconbtn" onClick={() => setRecalcResult(null)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", fontSize: 11 }}>
              {[
                `Critical/High CVEs: ${recalcResult.driversSummary.openCritHighCves}`,
                `IAM/SoD Exceptions: ${recalcResult.driversSummary.overdueIamSod}`,
                `Uncertified DR: ${recalcResult.driversSummary.overdueDr}`,
                `Overdue Findings: ${recalcResult.driversSummary.overdueFindings}`,
                `Firewall Exceptions: ${recalcResult.driversSummary.overdueFirewallRules}`,
              ].map((lbl) => (
                <span
                  key={lbl}
                  style={{
                    background: "#f1f5f9",
                    border: "1px solid #cbd5e1",
                    borderRadius: 6,
                    padding: "3px 8px",
                    fontWeight: 600,
                    color: "#334155",
                  }}
                >
                  {lbl}
                </span>
              ))}
            </div>
            {recalcResult.adjustments.length === 0 ? (
              <div style={{ padding: 14, borderRadius: 8, background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", fontSize: 12 }}>
                All residual IT risk scores are already aligned with current CVEs, IAM/SoD exceptions, DR gaps, and overdue findings.
              </div>
            ) : (
              <div className="tablewrap">
                <table>
                  <thead>
                    <tr>
                      <th>RISK</th>
                      <th>BEFORE</th>
                      <th>AFTER</th>
                      <th>LIVE DRIVERS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recalcResult.adjustments.map((adj) => {
                      const up = adj.afterScore > adj.beforeScore;
                      return (
                        <tr key={adj.riskId}>
                          <td>
                            <div className="mono-cell" style={{ fontWeight: 700 }}>{adj.riskCode}</div>
                            <div style={{ fontSize: 11, color: "#475569" }}>{adj.title}</div>
                          </td>
                          <td className="tabular-nums">{adj.beforeScore} / 25</td>
                          <td className="tabular-nums" style={{ fontWeight: 800, color: up ? "#b91c1c" : "#166534" }}>
                            {adj.afterScore} / 25
                          </td>
                          <td style={{ fontSize: 11 }}>{adj.drivers.join(" · ") || "Baseline realignment"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="button" className="primary" onClick={() => setRecalcResult(null)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// 3. ADMIN PANEL: SLA WARNING DAYS & RISK APPETITE THRESHOLDS MODAL
// =============================================================================
export function ItGrcThresholdsModal({
  open,
  thresholds,
  onClose,
  apiFetch,
  onSaved,
  onNotify,
}: {
  open: boolean;
  thresholds?: ItGrcThresholds;
  onClose: () => void;
  apiFetch: ApiFetchFn;
  onSaved: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [draft, setDraft] = useState<ItGrcThresholds>({ ...DEFAULT_IT_GRC_THRESHOLDS });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      setDraft({ ...DEFAULT_IT_GRC_THRESHOLDS, ...(thresholds || {}) });
    }, 0);
    return () => clearTimeout(t);
  }, [open, thresholds]);

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch("/it-grc/thresholds", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        onNotify(err?.message || "Unable to update thresholds — check role permissions.");
        return;
      }
      onNotify("SLA warning days and risk appetite thresholds updated.");
      onClose();
      await onSaved();
    } catch {
      onNotify("Network error saving thresholds.");
    } finally {
      setSaving(false);
    }
  };

  const fields: Array<{ key: keyof ItGrcThresholds; label: string; min: number; max: number; step?: number; hint: string }> = [
    { key: "slaWarningDays", label: "SLA Warning Window (days)", min: 1, max: 90, hint: "Alerts trigger when due dates are within this window" },
    { key: "highRiskScoreMin", label: "High Risk Score Min (/25)", min: 6, max: 20, hint: "Residual score threshold for HIGH rating" },
    { key: "criticalRiskScoreMin", label: "Critical Risk Score Min (/25)", min: 12, max: 25, hint: "Residual score threshold for CRITICAL rating" },
    { key: "maxOpenCriticalCves", label: "Max Open Critical CVEs", min: 0, max: 50, hint: "KRI breach above this count" },
    { key: "minControlEffectivenessPct", label: "Min Control Effectiveness (%)", min: 10, max: 100, hint: "KRI breach below this percentage" },
    { key: "minFrameworkReadinessPct", label: "Min Framework Readiness (%)", min: 10, max: 100, hint: "Average readiness target across 15 frameworks" },
    { key: "maxOverdueCapa", label: "Max Overdue CAPA Actions", min: 0, max: 50, hint: "KRI breach above this count" },
    { key: "minUptimePct", label: "Min System Availability (%)", min: 90, max: 99.99, step: 0.05, hint: "Core/channel average uptime floor" },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Configure SLA and Risk Appetite Thresholds"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.5)",
        zIndex: 112,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 640,
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#fff",
          borderRadius: 12,
          padding: 18,
          display: "grid",
          gap: 14,
          boxShadow: "0 22px 60px rgba(15,23,42,0.28)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <Settings size={18} color="#182e4b" />
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#0f766e", letterSpacing: "0.06em" }}>
                GOVERNANCE CONFIGURATION
              </div>
              <h3 style={{ margin: 0, fontSize: 15.5 }}>SLA Warning Days &amp; Risk Thresholds</h3>
            </div>
          </div>
          <button type="button" className="iconbtn" onClick={onClose} aria-label="Close thresholds modal">
            <X size={16} />
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 11 }}>
          {fields.map((f) => (
            <label key={f.key} style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 700, color: "#334155" }}>
              <span>{f.label}</span>
              <input
                type="number"
                min={f.min}
                max={f.max}
                step={f.step ?? 1}
                value={draft[f.key]}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    [f.key]: Number(e.target.value),
                  }))
                }
              />
              <small style={{ fontWeight: 400, fontSize: 10, color: "#64748b" }}>{f.hint}</small>
            </label>
          ))}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 8, borderTop: "1px solid #e2e8f0", flexWrap: "wrap", gap: 8 }}>
          <button
            type="button"
            className="mini-btn"
            onClick={() => setDraft({ ...DEFAULT_IT_GRC_THRESHOLDS })}
          >
            Reset Defaults
          </button>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={saving}>
              {saving ? "Saving..." : "Save Thresholds"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

// =============================================================================
// 4. INTERACTIVE BOARD COMMITTEE PRESENTATION MODE (6-SLIDE KEYBOARD DECK)
// =============================================================================
export function ItGrcBoardDeckModal({
  open,
  data,
  onClose,
}: {
  open: boolean;
  data: ItGrcSnapshotData | null;
  onClose: () => void;
}) {
  const [slideIdx, setSlideIdx] = useState(0);
  const totalSlides = 6;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        setSlideIdx((i) => Math.min(totalSlides - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setSlideIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => setSlideIdx(0), 0);
    return () => clearTimeout(t);
  }, [open]);

  if (!open || !data) return null;

  const s = data.summary;
  const th = { ...DEFAULT_IT_GRC_THRESHOLDS, ...(data.itGrc.thresholds || {}) };
  const topRisks = [...(data.shared.itRisks || [])]
    .sort((a, b) => {
      const sa = (a.residual_likelihood ?? a.inherent_likelihood ?? 3) * (a.residual_impact ?? a.inherent_impact ?? 3);
      const sb = (b.residual_likelihood ?? b.inherent_likelihood ?? 3) * (b.residual_impact ?? b.inherent_impact ?? 3);
      return sb - sa;
    })
    .slice(0, 6);
  const regTargets = ["NBE-IT", "INSA", "SWIFT-CSP", "PCI-DSS"].map((code) => {
    const fw = data.itGrc.itFrameworks.find((f) => f.code === code);
    return { code, name: fw?.name || code, pct: fw?.compliancePct ?? 0, status: fw?.legalStatus || "MANDATORY" };
  });
  const drCertified = data.itGrc.bcpDrPlans.filter((p) => p.status === "CERTIFIED").length;
  const drTotal = Math.max(1, data.itGrc.bcpDrPlans.length);
  const openFindings = data.shared.findings
    .filter((f) => !["CLOSED", "VERIFIED"].includes(String(f.status || "").toUpperCase()))
    .slice(0, 6);

  const slideLabels = [
    "Executive Overview",
    "Top IT Risks",
    "Regulatory Compliance",
    "Cyber & Vulnerability",
    "Resilience & DR",
    "Audit & Priorities",
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Board Committee Presentation Mode"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 130,
        background: "linear-gradient(135deg, #0b1526 0%, #152b47 65%, #0d4f4a 100%)",
        color: "#f8fafc",
        display: "grid",
        gridTemplateRows: "auto 1fr auto",
        padding: "20px 28px",
        gap: 18,
      }}
    >
      {/* Top Deck Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Presentation size={20} color="#5eead4" />
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.78 }}>
              HIJRA BANK · BOARD TECHNOLOGY &amp; RISK COMMITTEE PACK
            </div>
            <div style={{ fontSize: 14, fontWeight: 700 }}>
              Slide {slideIdx + 1} / {totalSlides}: {slideLabels[slideIdx]}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            type="button"
            className="secondary"
            onClick={() => window.print()}
            style={{ fontSize: 11.5, background: "rgba(255,255,255,0.12)", color: "#fff", borderColor: "rgba(255,255,255,0.28)" }}
          >
            <Printer size={13} /> Print Deck
          </button>
          <button
            type="button"
            className="secondary"
            onClick={onClose}
            style={{ fontSize: 11.5, background: "rgba(255,255,255,0.18)", color: "#fff", borderColor: "rgba(255,255,255,0.34)" }}
          >
            <X size={14} /> Exit (Esc)
          </button>
        </div>
      </div>

      {/* Main Slide Surface */}
      <div
        style={{
          background: "rgba(255,255,255,0.98)",
          color: "#0f172a",
          borderRadius: 16,
          padding: "28px 34px",
          overflowY: "auto",
          display: "grid",
          alignContent: "start",
          gap: 20,
          boxShadow: "0 28px 70px rgba(0,0,0,0.45)",
        }}
      >
        {slideIdx === 0 && (
          <>
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#0f766e", letterSpacing: "0.08em" }}>
                AS OF {data.asOfDate}
              </div>
              <h2 style={{ margin: "4px 0 6px", fontSize: 28, color: "#0f172a" }}>
                Technology &amp; IT GRC Executive Posture
              </h2>
              <p className="muted" style={{ margin: 0, fontSize: 14 }}>
                Consolidated oversight across 16 IT GRC registers, 15 regulatory frameworks, and enterprise risk &amp; audit links.
              </p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 16 }}>
              {[
                { label: "Open IT Risks", value: s.itRisksCount, sub: `${s.totalEnterpriseRisks} total enterprise risks`, color: "#182e4b" },
                { label: "Control Effectiveness", value: `${s.controlCompliancePct}%`, sub: `Target ≥ ${th.minControlEffectivenessPct}%`, color: s.controlCompliancePct >= th.minControlEffectivenessPct ? "#0f766e" : "#b91c1c" },
                { label: "Framework Readiness", value: `${s.avgFrameworkCompliancePct}%`, sub: `Target ≥ ${th.minFrameworkReadinessPct}%`, color: s.avgFrameworkCompliancePct >= th.minFrameworkReadinessPct ? "#1d4ed8" : "#b45309" },
                { label: "Overdue CAPA Actions", value: s.overdueCapaCount, sub: `Appetite ≤ ${th.maxOverdueCapa}`, color: s.overdueCapaCount > th.maxOverdueCapa ? "#b91c1c" : "#166534" },
                { label: "Avg System Uptime", value: `${s.avgUptimePct}%`, sub: `Floor ≥ ${th.minUptimePct}%`, color: s.avgUptimePct >= th.minUptimePct ? "#0f766e" : "#b91c1c" },
                { label: "Change Success Rate", value: `${s.changeSuccessRate}%`, sub: `${s.evidenceCount} SHA-256 evidence files`, color: "#166534" },
              ].map((k) => (
                <div key={k.label} style={{ padding: 18, borderRadius: 12, border: "1px solid #e2e8f0", background: "#f8fafc" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>{k.label}</div>
                  <div className="tabular-nums" style={{ fontSize: 34, fontWeight: 800, color: k.color, marginTop: 6 }}>{k.value}</div>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>{k.sub}</div>
                </div>
              ))}
            </div>
          </>
        )}

        {slideIdx === 1 && (
          <>
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#b91c1c", letterSpacing: "0.08em" }}>RISK EXPOSURE</div>
              <h2 style={{ margin: "4px 0 0", fontSize: 26 }}>Top Residual Technology &amp; Cyber Risks</h2>
            </div>
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>RISK CODE</th>
                    <th>RISK TITLE</th>
                    <th>CATEGORY</th>
                    <th>OWNER</th>
                    <th>RESIDUAL SCORE</th>
                    <th>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {topRisks.map((r) => {
                    const sc =
                      (r.residual_likelihood ?? r.inherent_likelihood ?? 3) *
                      (r.residual_impact ?? r.inherent_impact ?? 3);
                    const high = sc >= th.criticalRiskScoreMin;
                    return (
                      <tr key={r.id}>
                        <td className="mono-cell" style={{ fontWeight: 700 }}>{r.risk_code}</td>
                        <td><b>{r.title}</b></td>
                        <td>{r.category}</td>
                        <td>{r.owner}</td>
                        <td className="tabular-nums" style={{ fontWeight: 800, color: high ? "#b91c1c" : "#b45309" }}>
                          {sc} / 25
                        </td>
                        <td>{r.status}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {slideIdx === 2 && (
          <>
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#1d4ed8", letterSpacing: "0.08em" }}>REGULATORY ASSURANCE</div>
              <h2 style={{ margin: "4px 0 0", fontSize: 26 }}>NBE, INSA, SWIFT CSP &amp; PCI DSS Readiness</h2>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
              {regTargets.map((t) => {
                const c = t.pct >= 85 ? "#0f766e" : t.pct >= 75 ? "#b45309" : "#b91c1c";
                return (
                  <div key={t.code} style={{ padding: 20, borderRadius: 12, border: "1px solid #cbd5e1", background: "#f8fafc", display: "grid", gap: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: "#475569" }}>{t.code} · {t.status}</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a" }}>{t.name}</div>
                    <div className="tabular-nums" style={{ fontSize: 36, fontWeight: 800, color: c }}>{t.pct}%</div>
                    <div style={{ height: 8, borderRadius: 999, background: "#e2e8f0", overflow: "hidden" }}>
                      <div style={{ width: `${Math.min(100, t.pct)}%`, height: "100%", background: c }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {slideIdx === 3 && (
          <>
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#991b1b", letterSpacing: "0.08em" }}>CYBERSECURITY &amp; EXPOSURE</div>
              <h2 style={{ margin: "4px 0 0", fontSize: 26 }}>Vulnerability, SOC &amp; Network Security Posture</h2>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
              {[
                { icon: ShieldAlert, label: "Critical/High Open CVEs", value: s.criticalVulnsOpen, color: "#b91c1c" },
                { icon: Activity, label: "Active SOC Alerts", value: s.socAlertsActive, color: "#1d4ed8" },
                { icon: AlertTriangle, label: "Overdue Firewall Rules", value: s.overdueFirewallRules, color: "#b45309" },
                { icon: ShieldCheck, label: "EOL / Extended Assets", value: s.eolAssetsCount, color: "#475569" },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <div key={m.label} style={{ padding: 18, borderRadius: 12, border: "1px solid #e2e8f0", background: "#f8fafc", display: "grid", gap: 6 }}>
                    <Icon size={20} color={m.color} />
                    <div className="tabular-nums" style={{ fontSize: 32, fontWeight: 800, color: m.color }}>{m.value}</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>{m.label}</div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {slideIdx === 4 && (
          <>
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#0f766e", letterSpacing: "0.08em" }}>RESILIENCE &amp; CONTINUITY</div>
              <h2 style={{ margin: "4px 0 0", fontSize: 26 }}>DR Certification, RTO/RPO &amp; Availability</h2>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
              <div style={{ padding: 18, borderRadius: 12, background: "#f0fdfa", border: "1px solid #99f6e4" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#0f766e" }}>DR PLANS CERTIFIED</div>
                <div className="tabular-nums" style={{ fontSize: 34, fontWeight: 800, color: "#0f766e", marginTop: 4 }}>
                  {drCertified} / {drTotal}
                </div>
                <div style={{ fontSize: 12, color: "#334155" }}>{Math.round((drCertified / drTotal) * 100)}% of critical plans tested</div>
              </div>
              <div style={{ padding: 18, borderRadius: 12, background: "#eff6ff", border: "1px solid #bfdbfe" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#1d4ed8" }}>AVERAGE UPTIME</div>
                <div className="tabular-nums" style={{ fontSize: 34, fontWeight: 800, color: "#1d4ed8", marginTop: 4 }}>
                  {s.avgUptimePct}%
                </div>
                <div style={{ fontSize: 12, color: "#334155" }}>Threshold floor ≥ {th.minUptimePct}%</div>
              </div>
              <div style={{ padding: 18, borderRadius: 12, background: "#fffbeb", border: "1px solid #fde68a" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#92400e" }}>SINGLE POINTS OF FAILURE</div>
                <div className="tabular-nums" style={{ fontSize: 34, fontWeight: 800, color: "#92400e", marginTop: 4 }}>
                  {s.spofCount}
                </div>
                <div style={{ fontSize: 12, color: "#334155" }}>Tracked for architectural remediation</div>
              </div>
            </div>
          </>
        )}

        {slideIdx === 5 && (
          <>
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#182e4b", letterSpacing: "0.08em" }}>AUDIT &amp; BOARD DECISIONS</div>
              <h2 style={{ margin: "4px 0 0", fontSize: 26 }}>Open Audit Findings &amp; Remediation Priorities</h2>
            </div>
            {openFindings.length === 0 ? (
              <div style={{ padding: 20, borderRadius: 10, background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", display: "flex", alignItems: "center", gap: 8 }}>
                <CheckCircle2 size={18} /> No open IT audit findings at this time.
              </div>
            ) : (
              <div className="tablewrap">
                <table>
                  <thead>
                    <tr>
                      <th>CODE</th>
                      <th>FINDING</th>
                      <th>SEVERITY</th>
                      <th>OWNER</th>
                      <th>DUE DATE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {openFindings.map((f, i) => (
                      <tr key={String(f.id ?? i)}>
                        <td className="mono-cell" style={{ fontWeight: 700 }}>{String(f.finding_code || "—")}</td>
                        <td><b>{String(f.title || "—")}</b></td>
                        <td>{String(f.severity || "—")}</td>
                        <td>{String(f.owner || "—")}</td>
                        <td className="mono-cell">{String(f.due_date || "—")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Slide Navigation */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <button
          type="button"
          className="secondary"
          disabled={slideIdx === 0}
          onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
          style={{ background: "rgba(255,255,255,0.14)", color: "#fff", borderColor: "rgba(255,255,255,0.28)" }}
        >
          <ArrowLeft size={14} /> Previous
        </button>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
          {slideLabels.map((lbl, idx) => (
            <button
              key={lbl}
              type="button"
              onClick={() => setSlideIdx(idx)}
              style={{
                padding: "5px 11px",
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 700,
                border: idx === slideIdx ? "1px solid #5eead4" : "1px solid rgba(255,255,255,0.25)",
                background: idx === slideIdx ? "#0f766e" : "rgba(255,255,255,0.08)",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              {idx + 1}. {lbl}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="secondary"
          disabled={slideIdx === totalSlides - 1}
          onClick={() => setSlideIdx((i) => Math.min(totalSlides - 1, i + 1))}
          style={{ background: "rgba(255,255,255,0.14)", color: "#fff", borderColor: "rgba(255,255,255,0.28)" }}
        >
          Next <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}

// =============================================================================
// 5. QUICK-CREATE MENU MODAL (RISK | RFC | CVE | AUDIT FINDING)
// =============================================================================
type QuickCreateTab = "RISK" | "RFC" | "CVE" | "FINDING";

export function ItGrcQuickCreateModal({
  open,
  role,
  onClose,
  apiFetch,
  onOpenRfcModal,
  onCreated,
  onNotify,
}: {
  open: boolean;
  role: GrcRole;
  onClose: () => void;
  apiFetch: ApiFetchFn;
  onOpenRfcModal: () => void;
  onCreated: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [tab, setTab] = useState<QuickCreateTab>("CVE");
  const [saving, setSaving] = useState(false);

  const [riskDraft, setRiskDraft] = useState({
    riskCode: "RSK-IT-2026-",
    title: "",
    category: "Cybersecurity",
    owner: "CISO Office",
    inherentLikelihood: 4,
    inherentImpact: 4,
  });

  const [cveDraft, setCveDraft] = useState(() => ({
    cveId: "CVE-2026-",
    assetName: "",
    severity: "HIGH",
    cvss: 8.1,
    owner: "SecOps",
    slaDueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    status: "OPEN",
  }));

  const [findingDraft, setFindingDraft] = useState(() => ({
    findingCode: "FND-IT-2026-",
    title: "",
    severity: "HIGH",
    owner: "IT Control Owner",
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    description: "",
  }));

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === "RFC") {
      onClose();
      onOpenRfcModal();
      return;
    }
    setSaving(true);
    try {
      let res: Response;
      if (tab === "RISK") {
        res = await apiFetch("/risks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            riskCode: riskDraft.riskCode.trim(),
            title: riskDraft.title.trim(),
            category: riskDraft.category,
            owner: riskDraft.owner.trim(),
            inherentLikelihood: riskDraft.inherentLikelihood,
            inherentImpact: riskDraft.inherentImpact,
            residualLikelihood: riskDraft.inherentLikelihood,
            residualImpact: riskDraft.inherentImpact,
            status: "OPEN",
          }),
        });
      } else if (tab === "CVE") {
        res = await apiFetch("/it-grc", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            collection: "vulnerabilities",
            record: {
              cveId: cveDraft.cveId.trim(),
              assetName: cveDraft.assetName.trim(),
              severity: cveDraft.severity,
              cvss: cveDraft.cvss,
              owner: cveDraft.owner.trim(),
              slaDueDate: cveDraft.slaDueDate,
              status: cveDraft.status,
              patchVersion: "Pending",
              linkedControl: "ITG-005",
            },
          }),
        });
      } else {
        res = await apiFetch("/findings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            findingCode: findingDraft.findingCode.trim(),
            title: findingDraft.title.trim(),
            severity: findingDraft.severity,
            owner: findingDraft.owner.trim(),
            dueDate: findingDraft.dueDate,
            description: findingDraft.description.trim() || null,
            status: "OPEN",
          }),
        });
      }

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        onNotify(err?.message || `Unable to create ${tab} — check your role permissions.`);
        return;
      }
      onNotify(`Created new ${tab} record.`);
      onClose();
      await onCreated();
    } catch {
      onNotify(`Network error creating ${tab}.`);
    } finally {
      setSaving(false);
    }
  };

  const tabs: Array<{ id: QuickCreateTab; label: string; allowed: boolean }> = [
    { id: "RISK", label: "IT Risk", allowed: QUICK_RISK_ROLES.has(role) },
    { id: "RFC", label: "Change RFC", allowed: true },
    { id: "CVE", label: "CVE Vuln", allowed: true },
    { id: "FINDING", label: "Audit Finding", allowed: QUICK_FINDING_ROLES.has(role) },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick Create IT GRC Record"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.5)",
        zIndex: 112,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 580,
          background: "#fff",
          borderRadius: 12,
          padding: 18,
          display: "grid",
          gap: 13,
          boxShadow: "0 22px 60px rgba(15,23,42,0.28)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Plus size={18} color="#0f766e" />
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#0f766e", letterSpacing: "0.06em" }}>
                QUICK CREATE
              </div>
              <h3 style={{ margin: 0, fontSize: 15.5 }}>New Risk, RFC, CVE or Audit Finding</h3>
            </div>
          </div>
          <button type="button" className="iconbtn" onClick={onClose} aria-label="Close quick create modal">
            <X size={16} />
          </button>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                padding: "6px 12px",
                borderRadius: 7,
                fontSize: 11.5,
                fontWeight: 700,
                cursor: "pointer",
                border: tab === t.id ? "1px solid #182e4b" : "1px solid #cbd5e1",
                background: tab === t.id ? "#182e4b" : "#f8fafc",
                color: tab === t.id ? "#fff" : "#334155",
                opacity: t.allowed ? 1 : 0.65,
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "RISK" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 }}>
            {!QUICK_RISK_ROLES.has(role) && (
              <div style={{ gridColumn: "1 / -1", fontSize: 11, padding: "8px 10px", borderRadius: 7, background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", display: "flex", alignItems: "center", gap: 6 }}>
                <FileWarning size={14} /> Only GRC Admin or IT Risk Manager can create enterprise IT risks.
              </div>
            )}
            <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
              <span>Risk Code *</span>
              <input required value={riskDraft.riskCode} onChange={(e) => setRiskDraft((p) => ({ ...p, riskCode: e.target.value }))} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
              <span>Category</span>
              <select value={riskDraft.category} onChange={(e) => setRiskDraft((p) => ({ ...p, category: e.target.value }))}>
                <option value="Cybersecurity">Cybersecurity</option>
                <option value="IT Infrastructure">IT Infrastructure</option>
                <option value="IAM & Access">IAM &amp; Access</option>
                <option value="DR & Continuity">DR &amp; Continuity</option>
                <option value="Digital Banking & API">Digital Banking &amp; API</option>
                <option value="Third-Party IT">Third-Party IT</option>
              </select>
            </label>
            <label style={{ gridColumn: "1 / -1", display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
              <span>Risk Title *</span>
              <input required placeholder="Describe the technology or cyber risk..." value={riskDraft.title} onChange={(e) => setRiskDraft((p) => ({ ...p, title: e.target.value }))} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
              <span>Owner</span>
              <input value={riskDraft.owner} onChange={(e) => setRiskDraft((p) => ({ ...p, owner: e.target.value }))} />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
                <span>Likelihood (1-5)</span>
                <input type="number" min={1} max={5} value={riskDraft.inherentLikelihood} onChange={(e) => setRiskDraft((p) => ({ ...p, inherentLikelihood: Number(e.target.value) }))} />
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
                <span>Impact (1-5)</span>
                <input type="number" min={1} max={5} value={riskDraft.inherentImpact} onChange={(e) => setRiskDraft((p) => ({ ...p, inherentImpact: Number(e.target.value) }))} />
              </label>
            </div>
          </div>
        )}

        {tab === "RFC" && (
          <div style={{ padding: 14, borderRadius: 9, background: "#f8fafc", border: "1px solid #cbd5e1", fontSize: 12.5, color: "#334155" }}>
            Click <b>Open RFC Form</b> below to create a new Change Request with security gate clearance, CAB status, and IFB Shariah-impact referral tracking.
          </div>
        )}

        {tab === "CVE" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 }}>
            <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
              <span>CVE ID *</span>
              <input required value={cveDraft.cveId} onChange={(e) => setCveDraft((p) => ({ ...p, cveId: e.target.value }))} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
              <span>Affected Asset *</span>
              <input required placeholder="e.g. CBS-APP-01" value={cveDraft.assetName} onChange={(e) => setCveDraft((p) => ({ ...p, assetName: e.target.value }))} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
              <span>Severity</span>
              <select value={cveDraft.severity} onChange={(e) => setCveDraft((p) => ({ ...p, severity: e.target.value }))}>
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
              <span>CVSS Score</span>
              <input type="number" step="0.1" min={0} max={10} value={cveDraft.cvss} onChange={(e) => setCveDraft((p) => ({ ...p, cvss: Number(e.target.value) }))} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
              <span>Owner</span>
              <input value={cveDraft.owner} onChange={(e) => setCveDraft((p) => ({ ...p, owner: e.target.value }))} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
              <span>SLA Due Date</span>
              <input type="date" value={cveDraft.slaDueDate} onChange={(e) => setCveDraft((p) => ({ ...p, slaDueDate: e.target.value }))} />
            </label>
          </div>
        )}

        {tab === "FINDING" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 }}>
            {!QUICK_FINDING_ROLES.has(role) && (
              <div style={{ gridColumn: "1 / -1", fontSize: 11, padding: "8px 10px", borderRadius: 7, background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", display: "flex", alignItems: "center", gap: 6 }}>
                <FileWarning size={14} /> Only GRC Admin or Internal Auditor can create audit findings.
              </div>
            )}
            <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
              <span>Finding Code *</span>
              <input required value={findingDraft.findingCode} onChange={(e) => setFindingDraft((p) => ({ ...p, findingCode: e.target.value }))} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
              <span>Severity</span>
              <select value={findingDraft.severity} onChange={(e) => setFindingDraft((p) => ({ ...p, severity: e.target.value }))}>
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </label>
            <label style={{ gridColumn: "1 / -1", display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
              <span>Finding Title *</span>
              <input required placeholder="Describe the control gap or audit finding..." value={findingDraft.title} onChange={(e) => setFindingDraft((p) => ({ ...p, title: e.target.value }))} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
              <span>Owner</span>
              <input value={findingDraft.owner} onChange={(e) => setFindingDraft((p) => ({ ...p, owner: e.target.value }))} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
              <span>Target Due Date</span>
              <input type="date" value={findingDraft.dueDate} onChange={(e) => setFindingDraft((p) => ({ ...p, dueDate: e.target.value }))} />
            </label>
            <label style={{ gridColumn: "1 / -1", display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600 }}>
              <span>Description</span>
              <textarea rows={2} value={findingDraft.description} onChange={(e) => setFindingDraft((p) => ({ ...p, description: e.target.value }))} />
            </label>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 8, borderTop: "1px solid #e2e8f0" }}>
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary" disabled={saving}>
            {tab === "RFC" ? "Open RFC Form" : saving ? "Creating..." : `Create ${tab}`}
          </button>
        </div>
      </form>
    </div>
  );
}
