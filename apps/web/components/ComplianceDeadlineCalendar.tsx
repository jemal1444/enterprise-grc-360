"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  RefreshCw,
  Search,
} from "lucide-react";
import { refreshClientSession } from "@/lib/client-session";
import { downloadCsvFile } from "@/components/IfbCatalogChartsAndReport";

interface DeadlineItem {
  id: string;
  source: "RISK" | "FINDING" | "FOLLOW_UP" | "WORK_ITEM" | "POLICY" | "APPROVAL" | "NBE_EXAM";
  code: string;
  title: string;
  owner: string;
  dueDate: string;
  status: string;
  severity: "OVERDUE" | "DUE_SOON" | "UPCOMING";
  daysDelta: number;
  targetModule: string;
}

interface DeadlinesPayload {
  asOfDate: string;
  counts: {
    total: number;
    overdue: number;
    dueSoon: number;
    due30: number;
    upcoming: number;
  };
  items: DeadlineItem[];
}

interface ComplianceDeadlineCalendarProps {
  apiBase: string;
  accessToken: string;
  onNavigateModule: (moduleKey: string) => void;
  onOpenApprovals: () => void;
}

const SOURCE_LABELS: Record<DeadlineItem["source"], string> = {
  RISK: "Risk Remediation",
  FINDING: "Audit Finding",
  FOLLOW_UP: "Follow-up Action",
  WORK_ITEM: "Work Item",
  POLICY: "Policy Review",
  APPROVAL: "Maker/Checker SLA",
  NBE_EXAM: "NBE Exam Request",
};

export default function ComplianceDeadlineCalendar({
  apiBase,
  accessToken,
  onNavigateModule,
  onOpenApprovals,
}: ComplianceDeadlineCalendarProps) {
  const [data, setData] = useState<DeadlinesPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [ownerQuery, setOwnerQuery] = useState("");
  const [viewMode, setViewMode] = useState<"timeline" | "owner" | "month">("timeline");
  const [activeMonth, setActiveMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const loadDeadlines = useCallback(async () => {
    setLoading(true);
    try {
      let res = await fetch(`${apiBase}/deadlines`, {
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      });
      if (res.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          res = await fetch(`${apiBase}/deadlines`, {
            headers: { Authorization: `Bearer ${refreshed.accessToken}` },
          });
        }
      }
      if (res.ok) {
        setData((await res.json()) as DeadlinesPayload);
      }
    } finally {
      setLoading(false);
    }
  }, [apiBase, accessToken]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadDeadlines();
    }, 0);
    return () => clearTimeout(t);
  }, [loadDeadlines]);

  const filtered = useMemo(() => {
    const list = data?.items || [];
    const q = ownerQuery.trim().toLowerCase();
    return list.filter((item) => {
      if (sourceFilter !== "ALL" && item.source !== sourceFilter) return false;
      if (severityFilter !== "ALL" && item.severity !== severityFilter) return false;
      if (
        q &&
        !item.owner.toLowerCase().includes(q) &&
        !item.title.toLowerCase().includes(q) &&
        !item.code.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data, sourceFilter, severityFilter, ownerQuery]);

  const groupedByOwner = useMemo(() => {
    const map = new Map<string, DeadlineItem[]>();
    for (const item of filtered) {
      const key = item.owner || "Unassigned";
      const arr = map.get(key) || [];
      arr.push(item);
      map.set(key, arr);
    }
    return Array.from(map.entries()).sort((a, b) => {
      const aOverdue = a[1].filter((i) => i.severity === "OVERDUE").length;
      const bOverdue = b[1].filter((i) => i.severity === "OVERDUE").length;
      return bOverdue - aOverdue || b[1].length - a[1].length;
    });
  }, [filtered]);

  const monthGridCells = useMemo(() => {
    const [yrStr, moStr] = activeMonth.split("-");
    const year = Number(yrStr) || 2026;
    const monthIdx = Math.max(0, Math.min(11, (Number(moStr) || 1) - 1));
    const firstDay = new Date(Date.UTC(year, monthIdx, 1));
    const daysInMonth = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
    const startWeekday = firstDay.getUTCDay();
    const byDate = new Map<string, DeadlineItem[]>();
    for (const item of filtered) {
      if (item.dueDate.startsWith(activeMonth)) {
        const list = byDate.get(item.dueDate) || [];
        list.push(item);
        byDate.set(item.dueDate, list);
      }
    }
    const cells: Array<{ key: string; day: number | null; iso: string; items: DeadlineItem[] }> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ key: `pad-${i}`, day: null, iso: "", items: [] });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${activeMonth}-${String(d).padStart(2, "0")}`;
      cells.push({ key: iso, day: d, iso, items: byDate.get(iso) || [] });
    }
    return cells;
  }, [activeMonth, filtered]);

  const shiftMonth = (delta: number) => {
    const [yrStr, moStr] = activeMonth.split("-");
    const dt = new Date(Date.UTC(Number(yrStr) || 2026, (Number(moStr) || 1) - 1 + delta, 1));
    setActiveMonth(`${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`);
  };

  const handleJump = (item: DeadlineItem) => {
    if (item.targetModule === "__APPROVALS__") {
      onOpenApprovals();
      return;
    }
    onNavigateModule(item.targetModule);
  };

  const handleExportCsv = () => {
    downloadCsvFile(
      `grc-sla-deadlines-${data?.asOfDate || "export"}.csv`,
      ["Source", "Code", "Title", "Owner", "Due Date", "SLA Status", "Days Delta", "Status"],
      filtered.map((i) => [
        SOURCE_LABELS[i.source],
        i.code,
        i.title,
        i.owner,
        i.dueDate,
        i.severity,
        i.daysDelta,
        i.status,
      ])
    );
  };

  const renderBadge = (item: DeadlineItem) => {
    if (item.severity === "OVERDUE") {
      return (
        <span
          className="tabular-nums"
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: "#991b1b",
            background: "#fee2e2",
            borderRadius: 5,
            padding: "2px 7px",
            display: "inline-flex",
            alignItems: "center",
            gap: 3,
          }}
        >
          <AlertTriangle size={10} /> {Math.abs(item.daysDelta)}d overdue
        </span>
      );
    }
    if (item.severity === "DUE_SOON") {
      return (
        <span
          className="tabular-nums"
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: "#92400e",
            background: "#fef3c7",
            borderRadius: 5,
            padding: "2px 7px",
            display: "inline-flex",
            alignItems: "center",
            gap: 3,
          }}
        >
          <Clock3 size={10} /> Due in {item.daysDelta}d
        </span>
      );
    }
    return (
      <span
        className="tabular-nums"
        style={{
          fontSize: 10,
          fontWeight: 700,
          color: "#0f766e",
          background: "#f0fdfa",
          borderRadius: 5,
          padding: "2px 7px",
          display: "inline-flex",
          alignItems: "center",
          gap: 3,
        }}
      >
        <CheckCircle2 size={10} /> In {item.daysDelta}d
      </span>
    );
  };

  return (
    <section style={{ display: "grid", gap: 14 }} aria-label="Cross-Module SLA and Compliance Deadlines">
      {/* Header banner */}
      <div className="panel" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", padding: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ width: 36, height: 36, borderRadius: 9, background: "#182e4b", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
            <CalendarClock size={18} />
          </span>
          <div>
            <h2 style={{ margin: 0, fontSize: 16, color: "#0f172a" }}>SLA &amp; Compliance Deadline Calendar</h2>
            <small className="muted">
              Unified timeline tracking NBE exam requests, risk remediations, audit findings, policy reviews &amp; Maker/Checker SLAs
            </small>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <div style={{ display: "inline-flex", border: "1px solid #cbd5e1", borderRadius: 8, overflow: "hidden" }}>
            {(
              [
                ["timeline", "Timeline"],
                ["month", "Month Grid"],
                ["owner", "By Owner"],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "5px 10px",
                  border: "none",
                  background: viewMode === mode ? "#182e4b" : "#fff",
                  color: viewMode === mode ? "#fff" : "#475569",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                {mode === "month" && <Calendar size={12} />}
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="secondary"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            style={{ fontSize: 11.5, padding: "6px 11px", display: "inline-flex", alignItems: "center", gap: 5 }}
          >
            <Download size={13} /> Export CSV
          </button>
          <button
            type="button"
            className="iconbtn"
            title="Refresh deadlines"
            onClick={() => void loadDeadlines()}
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 10 }}>
        {[
          ["Overdue SLAs", data?.counts.overdue ?? 0, "#b91c1c", "#fef2f2", "#fecaca"],
          ["Due ≤ 7 Days", data?.counts.dueSoon ?? 0, "#b45309", "#fffbeb", "#fde68a"],
          ["Due ≤ 30 Days", data?.counts.due30 ?? 0, "#1d4ed8", "#eff6ff", "#bfdbfe"],
          ["Total Open Deadlines", data?.counts.total ?? 0, "#0f766e", "#f0fdfa", "#99f6e4"],
        ].map(([lbl, val, fg, bg, bd]) => (
          <div
            key={String(lbl)}
            style={{
              background: String(bg),
              border: `1px solid ${String(bd)}`,
              borderRadius: 10,
              padding: "11px 14px",
            }}
          >
            <small style={{ color: "#475569", fontSize: 10.5, fontWeight: 700, textTransform: "uppercase" }}>{lbl}</small>
            <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: String(fg), marginTop: 2 }}>{val}</div>
          </div>
        ))}
      </div>

      {/* Filter toolbar */}
      <div className="panel" style={{ padding: 12, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
          <Search size={14} color="#64748b" style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }} />
          <input
            type="text"
            value={ownerQuery}
            onChange={(e) => setOwnerQuery(e.target.value)}
            placeholder="Filter by owner, code, or deadline title..."
            style={{ width: "100%", paddingLeft: 30, fontSize: 12 }}
          />
        </div>
        <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} style={{ fontSize: 12 }}>
          <option value="ALL">All SLA States</option>
          <option value="OVERDUE">Overdue Only</option>
          <option value="DUE_SOON">Due ≤ 7 Days</option>
          <option value="UPCOMING">Upcoming (&gt; 7d)</option>
        </select>
        <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} style={{ fontSize: 12 }}>
          <option value="ALL">All Modules</option>
          <option value="NBE_EXAM">NBE Exam Requests</option>
          <option value="RISK">Risk Remediations</option>
          <option value="FINDING">Audit Findings</option>
          <option value="FOLLOW_UP">Follow-up Actions</option>
          <option value="POLICY">Policy Reviews</option>
          <option value="APPROVAL">Maker/Checker SLAs</option>
          <option value="WORK_ITEM">Work Items</option>
        </select>
      </div>

      {/* Content */}
      <div className="panel" style={{ padding: 14 }}>
        {loading && !data ? (
          <div className="muted" style={{ textAlign: "center", padding: 30 }}>Loading cross-module deadlines...</div>
        ) : filtered.length === 0 ? (
          <div className="muted" style={{ textAlign: "center", padding: 30 }}>No matching deadlines found.</div>
        ) : viewMode === "month" ? (
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <button type="button" className="secondary" onClick={() => shiftMonth(-1)} style={{ padding: "4px 9px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 4 }}>
                <ChevronLeft size={13} /> Prev
              </button>
              <b className="tabular-nums" style={{ fontSize: 14, color: "#182e4b" }}>
                {activeMonth}
              </b>
              <button type="button" className="secondary" onClick={() => shiftMonth(1)} style={{ padding: "4px 9px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 4 }}>
                Next <ChevronRight size={13} />
              </button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4 }}>
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} style={{ textAlign: "center", fontSize: 10, fontWeight: 700, color: "#64748b", padding: "4px 0" }}>
                  {d}
                </div>
              ))}
              {monthGridCells.map((cell) => (
                <div
                  key={cell.key}
                  style={{
                    minHeight: 78,
                    border: cell.iso === data?.asOfDate ? "1.5px solid #0f766e" : "1px solid #e2e8f0",
                    borderRadius: 7,
                    padding: 5,
                    background: cell.day === null ? "#f8fafc" : "#fff",
                    display: "flex",
                    flexDirection: "column",
                    gap: 3,
                  }}
                >
                  {cell.day !== null && (
                    <>
                      <span className="tabular-nums" style={{ fontSize: 10, fontWeight: 700, color: cell.iso === data?.asOfDate ? "#0f766e" : "#475569" }}>
                        {cell.day}
                      </span>
                      {cell.items.slice(0, 3).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleJump(item)}
                          title={`${item.code}: ${item.title} (${item.owner})`}
                          style={{
                            textAlign: "left",
                            border: "none",
                            borderRadius: 4,
                            padding: "2px 4px",
                            fontSize: 9,
                            fontWeight: 700,
                            cursor: "pointer",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            background:
                              item.severity === "OVERDUE"
                                ? "#fee2e2"
                                : item.severity === "DUE_SOON"
                                ? "#fef3c7"
                                : "#e0f2fe",
                            color:
                              item.severity === "OVERDUE"
                                ? "#991b1b"
                                : item.severity === "DUE_SOON"
                                ? "#92400e"
                                : "#075985",
                          }}
                        >
                          {item.code}
                        </button>
                      ))}
                      {cell.items.length > 3 && (
                        <span style={{ fontSize: 8.5, color: "#64748b", fontWeight: 700 }}>
                          +{cell.items.length - 3} more
                        </span>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : viewMode === "owner" ? (
          <div style={{ display: "grid", gap: 12 }}>
            {groupedByOwner.map(([owner, list]) => {
              const overdueCount = list.filter((i) => i.severity === "OVERDUE").length;
              return (
                <div key={owner} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, background: "#f8fafc" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <b style={{ fontSize: 13, color: "#182e4b" }}>{owner}</b>
                    <span className="muted tabular-nums" style={{ fontSize: 11 }}>
                      {list.length} item{list.length === 1 ? "" : "s"} ·{" "}
                      <b style={{ color: overdueCount > 0 ? "#b91c1c" : "#0f766e" }}>{overdueCount} overdue</b>
                    </span>
                  </div>
                  <div style={{ display: "grid", gap: 6 }}>
                    {list.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleJump(item)}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 10,
                          width: "100%",
                          textAlign: "left",
                          padding: "8px 10px",
                          borderRadius: 7,
                          border: "1px solid #e2e8f0",
                          background: "#fff",
                          cursor: "pointer",
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <span style={{ fontFamily: "monospace", fontSize: 10.5, fontWeight: 700, color: "#182e4b", marginRight: 6 }}>{item.code}</span>
                          <b style={{ fontSize: 12, color: "#0f172a" }}>{item.title}</b>
                          <div className="muted" style={{ fontSize: 10.5 }}>{SOURCE_LABELS[item.source]} · Due {item.dueDate}</div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                          {renderBadge(item)}
                          <ArrowRight size={13} color="#64748b" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: "grid", gap: 7 }}>
            {filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleJump(item)}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  width: "100%",
                  textAlign: "left",
                  padding: "10px 12px",
                  borderRadius: 9,
                  border: item.severity === "OVERDUE" ? "1px solid #fca5a5" : "1px solid #e2e8f0",
                  background: item.severity === "OVERDUE" ? "#fffafa" : "#fff",
                  cursor: "pointer",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                  <div
                    className="tabular-nums"
                    style={{
                      width: 68,
                      textAlign: "center",
                      padding: "5px 4px",
                      borderRadius: 7,
                      background: item.severity === "OVERDUE" ? "#fee2e2" : "#f1f5f9",
                      color: item.severity === "OVERDUE" ? "#991b1b" : "#182e4b",
                      fontSize: 10.5,
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    {item.dueDate.slice(5)}
                    <div style={{ fontSize: 9, fontWeight: 600, opacity: 0.75 }}>{item.dueDate.slice(0, 4)}</div>
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 9.5, fontWeight: 800, padding: "2px 6px", borderRadius: 4, background: "#e2e8f0", color: "#334155" }}>
                        {SOURCE_LABELS[item.source]}
                      </span>
                      <span style={{ fontFamily: "monospace", fontSize: 11, fontWeight: 700, color: "#182e4b" }}>{item.code}</span>
                      <b style={{ fontSize: 12.5, color: "#0f172a" }}>{item.title}</b>
                    </div>
                    <small className="muted">Owner: {item.owner} · Status: {item.status}</small>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                  {renderBadge(item)}
                  <ArrowRight size={14} color="#64748b" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
