"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileCheck2,
  Filter,
  GitBranch,
  Inbox,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import PrintableFindingCardsModal, {
  type FindingSummaryCardItem,
} from "@/components/PrintableFindingCardsModal";

function authHeaders(token: string): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const TRACEABILITY_GAPS_VIEW_KEY = "Traceability & Gaps";

type CoverageTier = "COVERED" | "PARTIAL" | "GAP";

interface DomainCoverageCell {
  domainCode: string;
  domainName: string;
  totalControls: number;
  mappedControls: number;
  approvedControls: number;
  coveragePct: number;
  tier: CoverageTier;
}

interface FrameworkMatrixRow {
  frameworkId: number;
  frameworkCode: string;
  frameworkName: string;
  category: string;
  conditional: boolean;
  totalMappings: number;
  mappedControlsCount: number;
  approvedControlsCount: number;
  verifiedControlsCount: number;
  evidenceBackedCount: number;
  linkedRisksCount: number;
  openFindingsCount: number;
  obligationsCount: number;
  unmappedObligationsCount: number;
  coveragePct: number;
  tier: CoverageTier;
  domainCoverage: DomainCoverageCell[];
}

interface DomainSummaryRow {
  domainCode: string;
  domainName: string;
  totalControls: number;
  mappedControls: number;
  approvedControls: number;
  verifiedControls: number;
  evidenceBackedControls: number;
  unmappedControls: number;
  coveragePct: number;
  tier: CoverageTier;
}

interface UnmappedObligationItem {
  id: string;
  numericId: number;
  sourceType: "OBLIGATION" | "NBE_REQUIREMENT";
  code: string;
  title: string;
  framework: string;
  owner: string;
  dueDate: string | null;
  daysLeft: number | null;
  status: string;
  linkedControl: string | null;
  gapReason: string;
  targetView: string;
}

interface ControlGapItem {
  id: number;
  controlCode: string;
  title: string;
  domainCode: string;
  domain: string;
  criticality: string;
  owner: string;
  hasAnyMapping: boolean;
  hasApprovedMapping: boolean;
  hasFreshEvidence: boolean;
  gapLabel: string;
}

interface MyWorkItem {
  id: string;
  numericId: number;
  kind: "WORK_ITEM" | "FINDING" | "EVIDENCE_REQUEST" | "ATTESTATION" | "NBE_FOLLOWUP";
  code: string;
  title: string;
  module: string;
  owner: string;
  assignedToMe: boolean;
  status: string;
  priority: string;
  dueDate: string | null;
  daysLeft: number | null;
  targetView: string;
}

interface PolicyAttestationItem {
  id: number;
  attCode: string;
  policyCode: string;
  policyTitle: string;
  version: string;
  department: string;
  targetHeadcount: number;
  attestedCount: number;
  dueDate: string;
  owner: string;
  status: string;
  lastReminderAt: string | null;
}

interface TraceabilityPayload {
  summary: {
    frameworksCount: number;
    domainsCount: number;
    totalControls: number;
    mappedControls: number;
    approvedControls: number;
    evidenceBackedControls: number;
    overallCoveragePct: number;
    overallTier: CoverageTier;
    unmappedObligationsCount: number;
    controlGapsCount: number;
    openFindingsCount: number;
    internalFindingsCount: number;
    nbeFindingsCount: number;
    myWorkAssignedCount: number;
    myWorkTotalCount: number;
  };
  currentUser: { username: string; displayName: string };
  frameworks: FrameworkMatrixRow[];
  domains: DomainSummaryRow[];
  unmappedObligations: UnmappedObligationItem[];
  controlGaps: ControlGapItem[];
  findingCards: FindingSummaryCardItem[];
  myWorkQueue: MyWorkItem[];
  policyAttestations: PolicyAttestationItem[];
  policiesCount: number;
}

interface TraceabilityGapsWorkspaceProps {
  apiBase: string;
  token: string;
  canEdit: boolean;
  onNavigate: (view: string) => void;
  onNotify: (message: string) => void;
}

function dotClass(tier: CoverageTier): string {
  if (tier === "COVERED") return "tg-dot-covered";
  if (tier === "PARTIAL") return "tg-dot-partial";
  return "tg-dot-gap";
}

function tierLabel(tier: CoverageTier): string {
  if (tier === "COVERED") return "Covered";
  if (tier === "PARTIAL") return "Partial";
  return "Gap";
}

function safeCsv(value: unknown): string {
  const s = String(value ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

export default function TraceabilityGapsWorkspace({
  apiBase,
  token,
  canEdit,
  onNavigate,
  onNotify,
}: TraceabilityGapsWorkspaceProps) {
  const [data, setData] = useState<TraceabilityPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"MATRIX" | "GAPS" | "MY_WORK" | "ATTESTATIONS">("MATRIX");

  const [tierFilter, setTierFilter] = useState<"ALL" | CoverageTier>("ALL");
  const [search, setSearch] = useState("");
  const [onlyMine, setOnlyMine] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [drilldown, setDrilldown] = useState<{
    framework: FrameworkMatrixRow;
    domainCode?: string;
  } | null>(null);
  const [printOpen, setPrintOpen] = useState(false);

  const [showNewCampaign, setShowNewCampaign] = useState(false);
  const [newPolicyCode, setNewPolicyCode] = useState("POL-IT-SEC");
  const [newPolicyTitle, setNewPolicyTitle] = useState("");
  const [newDepartment, setNewDepartment] = useState("Information Technology");
  const [newHeadcount, setNewHeadcount] = useState(40);
  const [newDueDate, setNewDueDate] = useState(
    new Date(Date.now() + 21 * 86_400_000).toISOString().slice(0, 10)
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${apiBase}/traceability-gaps`, {
        headers: authHeaders(token),
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Failed to load traceability matrix (${res.status})`);
      const json = (await res.json()) as TraceabilityPayload;
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load traceability matrix.");
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredFrameworks = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.frameworks.filter((f) => {
      if (tierFilter !== "ALL" && f.tier !== tierFilter) return false;
      if (!q) return true;
      return (
        f.frameworkCode.toLowerCase().includes(q) ||
        f.frameworkName.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  }, [data, tierFilter, search]);

  const filteredObligations = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.unmappedObligations.filter((o) => {
      if (!q) return true;
      return (
        o.code.toLowerCase().includes(q) ||
        o.title.toLowerCase().includes(q) ||
        o.framework.toLowerCase().includes(q) ||
        o.gapReason.toLowerCase().includes(q)
      );
    });
  }, [data, search]);

  const filteredControlGaps = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.controlGaps.filter((c) => {
      if (!q) return true;
      return (
        c.controlCode.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.domain.toLowerCase().includes(q) ||
        c.gapLabel.toLowerCase().includes(q)
      );
    });
  }, [data, search]);

  const visibleWorkItems = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.myWorkQueue.filter((w) => {
      if (onlyMine && !w.assignedToMe) return false;
      if (!q) return true;
      return (
        w.code.toLowerCase().includes(q) ||
        w.title.toLowerCase().includes(q) ||
        w.module.toLowerCase().includes(q) ||
        w.owner.toLowerCase().includes(q)
      );
    });
  }, [data, onlyMine, search]);

  const drilldownObligations = useMemo(() => {
    if (!data || !drilldown) return [];
    const fwCode = drilldown.framework.frameworkCode.toUpperCase();
    return data.unmappedObligations.filter(
      (o) =>
        o.framework.toUpperCase().includes(fwCode) ||
        (fwCode.includes("NBE") && o.sourceType === "NBE_REQUIREMENT")
    );
  }, [data, drilldown]);

  const drilldownControlGaps = useMemo(() => {
    if (!data || !drilldown) return [];
    return data.controlGaps.filter((c) =>
      drilldown.domainCode ? c.domainCode === drilldown.domainCode : true
    );
  }, [data, drilldown]);

  const handleExportCsv = () => {
    if (!data) return;
    const header = [
      "Framework Code",
      "Framework Name",
      "Category",
      "Coverage %",
      "Tier",
      "Mapped Controls",
      "Approved Controls",
      "Evidence-Backed",
      "Linked Risks",
      "Open Findings",
      "Unmapped Obligations",
    ];
    const rows = data.frameworks.map((f) => [
      f.frameworkCode,
      f.frameworkName,
      f.category,
      f.coveragePct,
      f.tier,
      f.mappedControlsCount,
      f.approvedControlsCount,
      f.evidenceBackedCount,
      f.linkedRisksCount,
      f.openFindingsCount,
      f.unmappedObligationsCount,
    ]);
    const csv = [header.map(safeCsv).join(","), ...rows.map((r) => r.map(safeCsv).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hijra-grc-traceability-gaps-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify("Exported control traceability matrix CSV.");
  };

  const handleQuickWorkAction = async (item: MyWorkItem) => {
    setBusyId(item.id);
    try {
      let res: Response;
      if (item.kind === "WORK_ITEM") {
        res = await fetch(`${apiBase}/work-items/${item.numericId}`, {
          method: "PUT",
          headers: { ...authHeaders(token), "Content-Type": "application/json" },
          body: JSON.stringify({ status: item.status === "In Progress" ? "Done" : "In Progress" }),
        });
      } else if (item.kind === "FINDING") {
        res = await fetch(`${apiBase}/findings/${item.numericId}`, {
          method: "PATCH",
          headers: { ...authHeaders(token), "Content-Type": "application/json" },
          body: JSON.stringify({ status: "SUBMITTED_FOR_VERIFICATION" }),
        });
      } else if (item.kind === "EVIDENCE_REQUEST") {
        res = await fetch(`${apiBase}/it-grc/evidence-requests`, {
          method: "PATCH",
          headers: { ...authHeaders(token), "Content-Type": "application/json" },
          body: JSON.stringify({ id: item.numericId, status: "SUBMITTED" }),
        });
      } else if (item.kind === "ATTESTATION") {
        res = await fetch(`${apiBase}/it-grc/policy-attestations`, {
          method: "PATCH",
          headers: { ...authHeaders(token), "Content-Type": "application/json" },
          body: JSON.stringify({ id: item.numericId, action: "INCREMENT", delta: 1 }),
        });
      } else {
        res = await fetch(`${apiBase}/nbe/follow-ups/${item.numericId}`, {
          method: "PATCH",
          headers: { ...authHeaders(token), "Content-Type": "application/json" },
          body: JSON.stringify({ status: "SUBMITTED_FOR_VERIFICATION" }),
        });
      }
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || `Action failed (${res.status})`);
      }
      onNotify(`Updated ${item.code} successfully.`);
      await loadData();
    } catch (e) {
      onNotify(e instanceof Error ? e.message : "Could not complete quick action.");
    } finally {
      setBusyId(null);
    }
  };

  const handleAttestationAction = async (
    att: PolicyAttestationItem,
    action: "INCREMENT" | "REMIND" | "COMPLETE"
  ) => {
    setBusyId(`ATT-${att.id}-${action}`);
    try {
      const res = await fetch(`${apiBase}/it-grc/policy-attestations`, {
        method: "PATCH",
        headers: { ...authHeaders(token), "Content-Type": "application/json" },
        body: JSON.stringify({ id: att.id, action, delta: 1 }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || `Update failed (${res.status})`);
      }
      onNotify(
        action === "REMIND"
          ? `Sent attestation reminder for ${att.attCode}.`
          : action === "COMPLETE"
          ? `Marked ${att.attCode} 100% completed.`
          : `Recorded sign-off on ${att.attCode}.`
      );
      await loadData();
    } catch (e) {
      onNotify(e instanceof Error ? e.message : "Could not update attestation campaign.");
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPolicyTitle.trim() || !newDepartment.trim()) return;
    setBusyId("NEW_CAMPAIGN");
    try {
      const res = await fetch(`${apiBase}/it-grc/policy-attestations`, {
        method: "POST",
        headers: { ...authHeaders(token), "Content-Type": "application/json" },
        body: JSON.stringify({
          policyCode: newPolicyCode.trim() || "POL-IT",
          policyTitle: newPolicyTitle.trim(),
          department: newDepartment.trim(),
          targetHeadcount: Number(newHeadcount) || 25,
          dueDate: newDueDate,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || `Failed to create campaign (${res.status})`);
      }
      setNewPolicyTitle("");
      setShowNewCampaign(false);
      onNotify("Launched new policy attestation campaign.");
      await loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Could not launch campaign.");
    } finally {
      setBusyId(null);
    }
  };

  const summary = data?.summary;

  return (
    <section className="tg-workspace">
      <div className="tg-hero-card">
        <div className="tg-hero-left">
          <div className="tg-eyebrow">
            <GitBranch size={13} /> HIJRA BANK ASSURANCE &amp; TRACEABILITY
          </div>
          <h2>Control Traceability &amp; Compliance Gap Matrix</h2>
          <p>
            Unified crosswalk connecting regulatory obligations, baseline controls, evidence freshness,
            attestation campaigns, and audit findings.
          </p>
        </div>
        <div className="tg-hero-actions">
          <button type="button" className="tg-btn-emerald" onClick={() => setPrintOpen(true)}>
            <Printer size={15} /> Finding Cards
          </button>
          <button type="button" className="ghost" onClick={handleExportCsv} disabled={!data}>
            <Download size={15} /> Export CSV
          </button>
          <button type="button" className="ghost" onClick={() => void loadData()} disabled={loading}>
            <RefreshCw size={15} className={loading ? "spin" : ""} /> Refresh
          </button>
        </div>
      </div>

      {summary && (
        <div className="tg-kpi-strip">
          <div className="tg-kpi-card hijra-blue">
            <small>Overall Control Coverage</small>
            <div className="tg-kpi-val">
              <strong>{summary.overallCoveragePct}%</strong>
              <span className="tg-dot-label">
                <span className={`tg-status-dot ${dotClass(summary.overallTier)}`} />
                {tierLabel(summary.overallTier)}
              </span>
            </div>
            <span className="tg-kpi-sub">
              {summary.approvedControls}/{summary.totalControls} controls approved
            </span>
          </div>
          <div className="tg-kpi-card hijra-emerald">
            <small>Evidence-Backed Controls</small>
            <div className="tg-kpi-val">
              <strong>
                {summary.totalControls
                  ? Math.round((summary.evidenceBackedControls / summary.totalControls) * 100)
                  : 0}
                %
              </strong>
              <span className="tg-dot-label">
                <span className="tg-status-dot tg-dot-covered" /> Fresh
              </span>
            </div>
            <span className="tg-kpi-sub">
              {summary.evidenceBackedControls} with current evidence
            </span>
          </div>
          <div className="tg-kpi-card" onClick={() => setActiveTab("GAPS")} role="button" tabIndex={0}>
            <small>Unmapped Obligations</small>
            <div className="tg-kpi-val">
              <strong>{summary.unmappedObligationsCount}</strong>
              <span className="tg-dot-label">
                <span
                  className={`tg-status-dot ${
                    summary.unmappedObligationsCount > 0 ? "tg-dot-gap" : "tg-dot-covered"
                  }`}
                />
                {summary.unmappedObligationsCount > 0 ? "Action" : "Clear"}
              </span>
            </div>
            <span className="tg-kpi-sub">{summary.controlGapsCount} control gap(s) flagged</span>
          </div>
          <div className="tg-kpi-card" onClick={() => setPrintOpen(true)} role="button" tabIndex={0}>
            <small>Open Findings (IA + NBE)</small>
            <div className="tg-kpi-val">
              <strong>{summary.openFindingsCount}</strong>
              <span className="tg-dot-label">
                <span
                  className={`tg-status-dot ${
                    summary.openFindingsCount > 0 ? "tg-dot-partial" : "tg-dot-covered"
                  }`}
                />
                {summary.internalFindingsCount} IA · {summary.nbeFindingsCount} NBE
              </span>
            </div>
            <span className="tg-kpi-sub">Click for printable summary cards</span>
          </div>
          <div className="tg-kpi-card" onClick={() => setActiveTab("MY_WORK")} role="button" tabIndex={0}>
            <small>My Work Queue</small>
            <div className="tg-kpi-val">
              <strong>{summary.myWorkAssignedCount}</strong>
              <span className="tg-dot-label">
                <span className="tg-status-dot tg-dot-blue" /> Mine
              </span>
            </div>
            <span className="tg-kpi-sub">{summary.myWorkTotalCount} total open across bank</span>
          </div>
        </div>
      )}

      <div className="tg-subnav-bar">
        <div className="tg-tab-group" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "MATRIX"}
            className={activeTab === "MATRIX" ? "tg-tab active" : "tg-tab"}
            onClick={() => setActiveTab("MATRIX")}
          >
            <ShieldCheck size={14} /> Gap Matrix
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "GAPS"}
            className={activeTab === "GAPS" ? "tg-tab active" : "tg-tab"}
            onClick={() => setActiveTab("GAPS")}
          >
            <AlertTriangle size={14} /> Unmapped &amp; Gaps
            {summary && (
              <span className="tg-tab-count">
                {summary.unmappedObligationsCount + summary.controlGapsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "MY_WORK"}
            className={activeTab === "MY_WORK" ? "tg-tab active" : "tg-tab"}
            onClick={() => setActiveTab("MY_WORK")}
          >
            <Inbox size={14} /> My Work Queue
            {summary && <span className="tg-tab-count">{summary.myWorkTotalCount}</span>}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "ATTESTATIONS"}
            className={activeTab === "ATTESTATIONS" ? "tg-tab active" : "tg-tab"}
            onClick={() => setActiveTab("ATTESTATIONS")}
          >
            <ClipboardCheck size={14} /> Policy Attestations
            {data && <span className="tg-tab-count">{data.policyAttestations.length}</span>}
          </button>
        </div>

        <div className="tg-toolbar-right">
          <div className="tg-search-box">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search framework, control, owner..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {activeTab === "MATRIX" && (
            <div className="tg-chip-group">
              {(["ALL", "GAP", "PARTIAL", "COVERED"] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  className={tierFilter === tier ? "tg-chip active" : "tg-chip"}
                  onClick={() => setTierFilter(tier)}
                >
                  {tier === "ALL" ? (
                    <>
                      <Filter size={11} /> All
                    </>
                  ) : (
                    <>
                      <span className={`tg-status-dot ${dotClass(tier)}`} />
                      {tierLabel(tier)}
                    </>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      {loading && !data ? (
        <div className="tg-empty-state">
          <RefreshCw size={24} className="spin" />
          <strong>Loading control traceability matrix...</strong>
        </div>
      ) : null}

      {/* TAB 1: CROSS-FRAMEWORK CONTROL GAP MATRIX */}
      {data && activeTab === "MATRIX" && (
        <div className="tg-panel">
          <div className="tg-panel-head">
            <div>
              <h3>Cross-Framework Traceability Matrix</h3>
              <p>
                Click any coverage cell or framework row to inspect unmapped obligations, control gaps, and
                linked findings.
              </p>
            </div>
            <div className="tg-legend">
              <span className="tg-dot-label">
                <span className="tg-status-dot tg-dot-covered" /> ≥80% Covered
              </span>
              <span className="tg-dot-label">
                <span className="tg-status-dot tg-dot-partial" /> 40–79% Partial
              </span>
              <span className="tg-dot-label">
                <span className="tg-status-dot tg-dot-gap" /> &lt;40% Gap
              </span>
            </div>
          </div>

          <div className="tablewrap tg-matrix-wrap">
            <table className="tg-matrix-table">
              <thead>
                <tr>
                  <th className="tg-sticky-col">Framework</th>
                  <th>Overall</th>
                  <th>Controls</th>
                  <th>Evidence</th>
                  <th>Findings</th>
                  {data.domains.map((d) => (
                    <th key={d.domainCode} title={d.domainName}>
                      {d.domainCode}
                    </th>
                  ))}
                  <th>Drill</th>
                </tr>
              </thead>
              <tbody>
                {filteredFrameworks.length === 0 ? (
                  <tr>
                    <td colSpan={6 + data.domains.length}>
                      <div className="tg-inline-empty">No frameworks match the active filter.</div>
                    </td>
                  </tr>
                ) : (
                  filteredFrameworks.map((row) => (
                    <tr key={row.frameworkId}>
                      <td className="tg-sticky-col">
                        <div className="tg-fw-name">
                          <strong>{row.frameworkCode}</strong>
                          <span>{row.frameworkName}</span>
                        </div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="tg-pct-cell"
                          onClick={() => setDrilldown({ framework: row })}
                        >
                          <span className={`tg-status-dot ${dotClass(row.tier)}`} />
                          <strong>{row.coveragePct}%</strong>
                        </button>
                      </td>
                      <td>
                        <span className="tg-mono-cell">
                          {row.approvedControlsCount}/{row.mappedControlsCount}
                        </span>
                      </td>
                      <td>
                        <span className="tg-mono-cell">{row.evidenceBackedCount}</span>
                      </td>
                      <td>
                        <span
                          className={
                            row.openFindingsCount > 0 ? "tg-finding-count warn" : "tg-finding-count ok"
                          }
                        >
                          {row.openFindingsCount}
                        </span>
                      </td>
                      {row.domainCoverage.map((cell) => (
                        <td key={cell.domainCode}>
                          <button
                            type="button"
                            className={`tg-domain-cell ${cell.tier.toLowerCase()}`}
                            title={`${row.frameworkCode} × ${cell.domainName}: ${cell.approvedControls}/${cell.totalControls} controls approved (${cell.coveragePct}%)`}
                            onClick={() =>
                              setDrilldown({ framework: row, domainCode: cell.domainCode })
                            }
                          >
                            <span className={`tg-status-dot ${dotClass(cell.tier)}`} />
                            <span>{cell.coveragePct}%</span>
                          </button>
                        </td>
                      ))}
                      <td>
                        <button
                          type="button"
                          className="tg-link-btn"
                          onClick={() => setDrilldown({ framework: row })}
                        >
                          Inspect <ArrowRight size={12} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: UNMAPPED OBLIGATIONS & CONTROL GAPS */}
      {data && activeTab === "GAPS" && (
        <div className="tg-two-col">
          <div className="tg-panel">
            <div className="tg-panel-head">
              <div>
                <h3>Unmapped &amp; Gap Obligations</h3>
                <p>Obligations and NBE clauses lacking valid control mapping or marked non-compliant.</p>
              </div>
              <span className="tg-count-badge">{filteredObligations.length}</span>
            </div>
            {filteredObligations.length === 0 ? (
              <div className="tg-empty-state compact">
                <CheckCircle2 size={24} />
                <strong>All regulatory obligations are mapped</strong>
              </div>
            ) : (
              <div className="tg-list-stack">
                {filteredObligations.map((item) => (
                  <div key={item.id} className="tg-gap-item">
                    <div className="tg-gap-item-main">
                      <div className="tg-gap-meta">
                        <span
                          className={
                            item.sourceType === "NBE_REQUIREMENT"
                              ? "tg-source-badge nbe"
                              : "tg-source-badge ia"
                          }
                        >
                          {item.sourceType === "NBE_REQUIREMENT" ? "NBE" : "Obligation"}
                        </span>
                        <strong>{item.code}</strong>
                        <span className="tg-muted">{item.framework}</span>
                      </div>
                      <h4>{item.title}</h4>
                      <div className="tg-gap-reason">
                        <span className="tg-status-dot tg-dot-gap" />
                        <span>{item.gapReason}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="tg-link-btn"
                      onClick={() => onNavigate(item.targetView)}
                    >
                      Open <ExternalLink size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="tg-panel">
            <div className="tg-panel-head">
              <div>
                <h3>Control Coverage &amp; Evidence Gaps</h3>
                <p>Active baseline controls missing approved mapping or current evidence.</p>
              </div>
              <span className="tg-count-badge">{filteredControlGaps.length}</span>
            </div>
            {filteredControlGaps.length === 0 ? (
              <div className="tg-empty-state compact">
                <CheckCircle2 size={24} />
                <strong>All baseline controls are mapped and backed by fresh evidence</strong>
              </div>
            ) : (
              <div className="tg-list-stack">
                {filteredControlGaps.slice(0, 60).map((ctrl) => (
                  <div key={ctrl.id} className="tg-gap-item">
                    <div className="tg-gap-item-main">
                      <div className="tg-gap-meta">
                        <span className="tg-ctrl-code">{ctrl.controlCode}</span>
                        <span className="tg-muted">{ctrl.domainCode}</span>
                        <span className="tg-muted">{ctrl.criticality}</span>
                      </div>
                      <h4>{ctrl.title}</h4>
                      <div className="tg-gap-reason">
                        <span
                          className={`tg-status-dot ${
                            ctrl.gapLabel === "Unmapped" ? "tg-dot-gap" : "tg-dot-partial"
                          }`}
                        />
                        <span>{ctrl.gapLabel}</span>
                        <span className="tg-muted">· Owner: {ctrl.owner}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="tg-link-btn"
                      onClick={() => onNavigate("Control Management")}
                    >
                      Map <ExternalLink size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PERSONAL MY WORK QUEUE */}
      {data && activeTab === "MY_WORK" && (
        <div className="tg-panel">
          <div className="tg-panel-head">
            <div>
              <h3>Personal My Work Queue</h3>
              <p>
                Actionable queue consolidating work items, audit findings, evidence requests, policy
                attestations, and NBE follow-ups for <strong>{data.currentUser.displayName}</strong>.
              </p>
            </div>
            <div className="tg-chip-group">
              <button
                type="button"
                className={onlyMine ? "tg-chip active" : "tg-chip"}
                onClick={() => setOnlyMine(true)}
              >
                Assigned to Me ({summary?.myWorkAssignedCount ?? 0})
              </button>
              <button
                type="button"
                className={!onlyMine ? "tg-chip active" : "tg-chip"}
                onClick={() => setOnlyMine(false)}
              >
                All Open ({summary?.myWorkTotalCount ?? 0})
              </button>
            </div>
          </div>

          {visibleWorkItems.length === 0 ? (
            <div className="tg-empty-state compact">
              <CheckCircle2 size={26} />
              <strong>{onlyMine ? "No open items assigned directly to you" : "No open items found"}</strong>
              {onlyMine && (
                <button type="button" className="ghost" onClick={() => setOnlyMine(false)}>
                  View all open items across the bank
                </button>
              )}
            </div>
          ) : (
            <div className="tablewrap">
              <table className="tg-work-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Ref &amp; Title</th>
                    <th>Owner</th>
                    <th>Status</th>
                    <th>SLA</th>
                    <th>Quick Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleWorkItems.map((item) => {
                    const isOverdue = item.daysLeft !== null && item.daysLeft < 0;
                    const quickLabel =
                      item.kind === "WORK_ITEM"
                        ? item.status === "In Progress"
                          ? "Mark Done"
                          : "Start"
                        : item.kind === "ATTESTATION"
                        ? "+1 Sign-off"
                        : item.kind === "EVIDENCE_REQUEST"
                        ? "Submit"
                        : "Submit Review";
                    return (
                      <tr key={item.id}>
                        <td>
                          <span className="tg-source-badge ia">
                            {item.kind.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td>
                          <div className="tg-fw-name">
                            <strong>{item.code}</strong>
                            <span>{item.title}</span>
                          </div>
                        </td>
                        <td>{item.owner}</td>
                        <td>
                          <span className="tg-dot-label">
                            <span
                              className={`tg-status-dot ${
                                isOverdue ? "tg-dot-gap" : "tg-dot-blue"
                              }`}
                            />
                            {item.status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td>
                          {item.daysLeft === null ? (
                            <span className="tg-muted">—</span>
                          ) : (
                            <span className={isOverdue ? "pfc-overdue" : "tg-muted"}>
                              {isOverdue ? `${Math.abs(item.daysLeft)}d overdue` : `${item.daysLeft}d left`}
                            </span>
                          )}
                        </td>
                        <td>
                          <div className="tg-row-actions">
                            {canEdit && (
                              <button
                                type="button"
                                className="tg-btn-mini"
                                disabled={busyId === item.id}
                                onClick={() => void handleQuickWorkAction(item)}
                              >
                                {busyId === item.id ? "Saving..." : quickLabel}
                              </button>
                            )}
                            <button
                              type="button"
                              className="tg-link-btn"
                              onClick={() => onNavigate(item.targetView)}
                            >
                              Open
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: POLICY ATTESTATION CAMPAIGN TRACKER */}
      {data && activeTab === "ATTESTATIONS" && (
        <div className="tg-panel">
          <div className="tg-panel-head">
            <div>
              <h3>Policy Attestation Campaign Tracker</h3>
              <p>
                Track staff acknowledgment completion rates across {data.policiesCount} registered
                policies and send one-click reminders.
              </p>
            </div>
            {canEdit && (
              <button
                type="button"
                className="tg-btn-emerald"
                onClick={() => setShowNewCampaign((v) => !v)}
              >
                <Plus size={14} /> Launch Campaign
              </button>
            )}
          </div>

          {showNewCampaign && (
            <form className="tg-campaign-form" onSubmit={(e) => void handleCreateCampaign(e)}>
              <input
                type="text"
                placeholder="Policy code (e.g. POL-IT-04)"
                value={newPolicyCode}
                onChange={(e) => setNewPolicyCode(e.target.value)}
                required
              />
              <input
                type="text"
                placeholder="Policy title"
                value={newPolicyTitle}
                onChange={(e) => setNewPolicyTitle(e.target.value)}
                required
              />
              <input
                type="text"
                placeholder="Target department"
                value={newDepartment}
                onChange={(e) => setNewDepartment(e.target.value)}
                required
              />
              <input
                type="number"
                min={1}
                max={10000}
                placeholder="Headcount"
                value={newHeadcount}
                onChange={(e) => setNewHeadcount(Number(e.target.value))}
                required
              />
              <input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                required
              />
              <button type="submit" className="primary" disabled={busyId === "NEW_CAMPAIGN"}>
                {busyId === "NEW_CAMPAIGN" ? "Launching..." : "Create"}
              </button>
            </form>
          )}

          {data.policyAttestations.length === 0 ? (
            <div className="tg-empty-state compact">
              <FileCheck2 size={26} />
              <strong>No active policy attestation campaigns yet</strong>
              <p>Launch a campaign above to start tracking staff acknowledgments.</p>
            </div>
          ) : (
            <div className="tg-att-grid">
              {data.policyAttestations.map((att) => {
                const pct =
                  att.targetHeadcount > 0
                    ? Math.min(100, Math.round((att.attestedCount / att.targetHeadcount) * 100))
                    : 0;
                const tier: CoverageTier = pct >= 80 ? "COVERED" : pct >= 40 ? "PARTIAL" : "GAP";
                const remaining = Math.max(0, att.targetHeadcount - att.attestedCount);
                return (
                  <article key={att.id} className="tg-att-card">
                    <div className="tg-att-head">
                      <div>
                        <span className="tg-ctrl-code">{att.policyCode}</span>
                        <h4>{att.policyTitle}</h4>
                        <small>
                          {att.department} · {att.version} · Due {att.dueDate}
                        </small>
                      </div>
                      <span className="tg-dot-label">
                        <span className={`tg-status-dot ${dotClass(tier)}`} />
                        <strong>{pct}%</strong>
                      </span>
                    </div>

                    <div className="tg-progress-track">
                      <div
                        className={`tg-progress-fill ${tier.toLowerCase()}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="tg-att-meta">
                      <span>
                        {att.attestedCount} / {att.targetHeadcount} attested
                        {remaining > 0 ? ` (${remaining} pending)` : " · Complete"}
                      </span>
                      <span>Owner: {att.owner}</span>
                    </div>

                    {canEdit && att.status !== "COMPLETED" && (
                      <div className="tg-att-actions">
                        <button
                          type="button"
                          className="tg-btn-mini"
                          disabled={busyId === `ATT-${att.id}-INCREMENT`}
                          onClick={() => void handleAttestationAction(att, "INCREMENT")}
                        >
                          +1 Sign-off
                        </button>
                        <button
                          type="button"
                          className="tg-btn-mini outline"
                          disabled={busyId === `ATT-${att.id}-REMIND`}
                          onClick={() => void handleAttestationAction(att, "REMIND")}
                        >
                          <Bell size={12} /> Remind
                        </button>
                        <button
                          type="button"
                          className="tg-btn-mini emerald"
                          disabled={busyId === `ATT-${att.id}-COMPLETE`}
                          onClick={() => void handleAttestationAction(att, "COMPLETE")}
                        >
                          Mark 100%
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* DRILL-DOWN SLIDE-OVER DRAWER */}
      {drilldown && (
        <div
          className="tg-drawer-backdrop"
          onClick={() => setDrilldown(null)}
          role="dialog"
          aria-modal="true"
        >
          <aside className="tg-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="tg-drawer-head">
              <div>
                <span className="tg-source-badge ia">
                  {drilldown.domainCode ? `Domain ${drilldown.domainCode}` : "Framework Drill-down"}
                </span>
                <h3>{drilldown.framework.frameworkCode} — {drilldown.framework.frameworkName}</h3>
                <p>
                  <span className={`tg-status-dot ${dotClass(drilldown.framework.tier)}`} />{" "}
                  {drilldown.framework.coveragePct}% coverage ·{" "}
                  {drilldown.framework.approvedControlsCount}/{drilldown.framework.mappedControlsCount}{" "}
                  controls approved · {drilldown.framework.evidenceBackedCount} with fresh evidence
                </p>
              </div>
              <button
                type="button"
                className="ghost"
                onClick={() => setDrilldown(null)}
                aria-label="Close drill-down"
              >
                <X size={16} />
              </button>
            </div>

            <div className="tg-drawer-body">
              <div className="tg-drawer-section">
                <h4>Unmapped / Non-Compliant Obligations ({drilldownObligations.length})</h4>
                {drilldownObligations.length === 0 ? (
                  <p className="tg-muted">No unmapped obligations flagged for this framework.</p>
                ) : (
                  <div className="tg-list-stack">
                    {drilldownObligations.slice(0, 20).map((ob) => (
                      <div key={ob.id} className="tg-gap-item compact">
                        <div className="tg-gap-item-main">
                          <strong>{ob.code}</strong>
                          <p>{ob.title}</p>
                          <small>{ob.gapReason}</small>
                        </div>
                        <button
                          type="button"
                          className="tg-link-btn"
                          onClick={() => onNavigate(ob.targetView)}
                        >
                          Open
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="tg-drawer-section">
                <h4>
                  Controls Missing Mapping or Fresh Evidence ({drilldownControlGaps.length})
                </h4>
                {drilldownControlGaps.length === 0 ? (
                  <p className="tg-muted">All controls in this scope are mapped with fresh evidence.</p>
                ) : (
                  <div className="tg-list-stack">
                    {drilldownControlGaps.slice(0, 25).map((ctrl) => (
                      <div key={ctrl.id} className="tg-gap-item compact">
                        <div className="tg-gap-item-main">
                          <strong>{ctrl.controlCode}</strong>
                          <p>{ctrl.title}</p>
                          <small>
                            {ctrl.gapLabel} · {ctrl.owner}
                          </small>
                        </div>
                        <button
                          type="button"
                          className="tg-link-btn"
                          onClick={() => onNavigate("Control Management")}
                        >
                          Map
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="tg-drawer-foot">
              <button
                type="button"
                className="tg-btn-emerald"
                onClick={() => {
                  setDrilldown(null);
                  setPrintOpen(true);
                }}
              >
                <Printer size={14} /> Open Printable Finding Cards
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() => {
                  setDrilldown(null);
                  onNavigate("Control Management");
                }}
              >
                Open Control Catalog
              </button>
            </div>
          </aside>
        </div>
      )}

      <PrintableFindingCardsModal
        open={printOpen}
        onClose={() => setPrintOpen(false)}
        cards={data?.findingCards || []}
      />
    </section>
  );
}
