"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Layers,
  Link2,
  RotateCcw,
  Scale,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  computeIso42001CoverageMetrics,
  exportIso42001ClauseMappingCsv,
  exportIso42001ClauseMappingExcel,
  exportIso42001ClauseMappingPdf,
  type Iso42001ComplianceCoverageContext,
} from "@/lib/ai-audit-export";
import {
  AI_AUDIT_CAPABILITIES_9,
  AI_GOVERNANCE_FRAMEWORK_PILLARS,
  GRC_MARKET_CATEGORIES_2026,
  GRC_PLATFORM_DEEP_DIVES,
  ISO_42001_CLAUSE_MATRIX,
  LEADING_GRC_PLATFORMS,
  PRACTICAL_NEXT_STEPS,
  PRICING_TIMELINE_MATRIX,
  RECOMMENDATION_PATHS,
  RFI_REQUIREMENTS_CHECKLIST,
  type Iso42001ClauseMappingRow,
} from "@/lib/ai-governance-grc-seed";
import type { IsAuditFindingSeed } from "@/lib/is-audit-ai-seed";

const EASE = [0.16, 1, 0.3, 1] as const;

export interface LiveFindingSummary {
  finding_code: string;
  severity: string;
  status: string;
  owner?: string | null;
  iso_42001_clauses?: string[] | null;
  nbe_requirements?: string[] | null;
  linked_control_refs?: string[] | null;
}

interface Iso42001ClauseMappingPanelProps {
  findingsSeed: IsAuditFindingSeed[];
  liveFindings: LiveFindingSummary[];
  controlStatusByRef: Map<string, { result: string; comment: string }>;
  searchQuery: string;
  categoryFilter: "ALL" | "GOVERNANCE_POLICY" | "DATA_THIRD_PARTY" | "RISK_AWARENESS";
  onSearchChange: (q: string) => void;
  onSelectFindingInTable: (findingCode: string) => void;
  onOpenMapModal: (findingCode: string) => void;
  onVerifyControls: (findingCode: string) => void;
  onNotify?: (msg: string) => void;
}

export function Iso42001ClauseMappingPanel({
  findingsSeed,
  liveFindings,
  controlStatusByRef,
  searchQuery,
  categoryFilter,
  onSearchChange,
  onSelectFindingInTable,
  onOpenMapModal,
  onVerifyControls,
  onNotify,
}: Iso42001ClauseMappingPanelProps) {
  const [clauseGroupFilter, setClauseGroupFilter] = useState<
    "ALL" | "MANAGEMENT_CLAUSES" | "ANNEX_A_CONTROLS"
  >("ALL");

  const seedByCode = useMemo(
    () => new Map(findingsSeed.map((f) => [f.findingCode, f])),
    [findingsSeed]
  );
  const liveByCode = useMemo(
    () => new Map(liveFindings.map((f) => [f.finding_code, f])),
    [liveFindings]
  );

  // Merge any dynamically mapped ISO 42001 clauses from live findings onto clause rows
  const dynamicClausesByRow = useMemo(() => {
    const rows: Iso42001ClauseMappingRow[] = ISO_42001_CLAUSE_MATRIX.map((row) => {
      const extraFindingCodes = new Set(row.findingCodes);
      for (const live of liveFindings) {
        const clauses = live.iso_42001_clauses || [];
        if (clauses.some((c) => c.toLowerCase().includes(row.clauseId.toLowerCase()))) {
          extraFindingCodes.add(live.finding_code);
        }
      }
      return {
        ...row,
        findingCodes: Array.from(extraFindingCodes),
      };
    });
    return rows;
  }, [liveFindings]);

  const filteredClauses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dynamicClausesByRow.filter((row) => {
      if (clauseGroupFilter !== "ALL" && row.clauseGroup !== clauseGroupFilter) return false;
      if (categoryFilter !== "ALL" && row.mappingCategory !== categoryFilter) return false;
      if (!q) return true;
      const hay = `${row.clauseId} ${row.clauseTitle} ${row.requirementSummary} ${row.findingCodes.join(
        " "
      )} ${row.nbeAlignment.join(" ")} ${row.iso27001Alignment.join(" ")} ${row.linkedControlRefs.join(
        " "
      )} ${row.targetEvidence}`.toLowerCase();
      return hay.includes(q);
    });
  }, [dynamicClausesByRow, clauseGroupFilter, categoryFilter, searchQuery]);

  const exportContext = useMemo<Iso42001ComplianceCoverageContext>(() => {
    const mergedFindings = findingsSeed.map((seed) => {
      const live = liveByCode.get(seed.findingCode);
      return {
        findingCode: seed.findingCode,
        title: seed.title,
        severity: (live?.severity || seed.severity).toUpperCase(),
        status: live?.status || "OPEN",
        owner: live?.owner || seed.owner,
        scopeAreaCode: seed.scopeAreaCode,
        iso42001Clauses: live?.iso_42001_clauses?.length
          ? live.iso_42001_clauses
          : seed.iso42001Clauses,
        nbeRequirements: live?.nbe_requirements?.length
          ? live.nbe_requirements
          : seed.nbeRequirements,
        iso27001Refs: seed.iso27001Refs,
        linkedControlRefs: live?.linked_control_refs?.length
          ? live.linked_control_refs
          : seed.linkedControlRefs,
      };
    });
    const filterParts = [
      clauseGroupFilter === "ALL" ? "All Clauses" : clauseGroupFilter,
      categoryFilter === "ALL" ? "All Domains" : categoryFilter,
      searchQuery.trim() ? `Search="${searchQuery.trim()}"` : "No Text Filter",
    ];
    return {
      assessmentCode: "AUD-2026-AI-01",
      title: "AI Usage, Awareness and Readiness IS Audit Assessment Control",
      generatedAt: "2026-12-22",
      filterSummary: filterParts.join(" · "),
      clauses: filteredClauses,
      findings: mergedFindings,
      controlStatusByRef,
    };
  }, [
    findingsSeed,
    liveByCode,
    filteredClauses,
    controlStatusByRef,
    clauseGroupFilter,
    categoryFilter,
    searchQuery,
  ]);

  const coverageMetrics = useMemo(
    () => computeIso42001CoverageMetrics(exportContext),
    [exportContext]
  );

  const fullMatrixCounts = useMemo(() => {
    const total = dynamicClausesByRow.length;
    const mgmtCount = dynamicClausesByRow.filter(
      (r) => r.clauseGroup === "MANAGEMENT_CLAUSES"
    ).length;
    const annexCount = dynamicClausesByRow.filter(
      (r) => r.clauseGroup === "ANNEX_A_CONTROLS"
    ).length;
    return { total, mgmtCount, annexCount };
  }, [dynamicClausesByRow]);

  function handleExportMapping(format: "CSV" | "XLSX" | "PDF") {
    const dateStamp = "2026-12-22";
    if (format === "CSV") {
      exportIso42001ClauseMappingCsv(exportContext, dateStamp);
      onNotify?.("Exported ISO/IEC 42001 Clause Mapping Matrix & Coverage Metrics (.csv)");
    } else if (format === "XLSX") {
      exportIso42001ClauseMappingExcel(exportContext, dateStamp);
      onNotify?.("Exported ISO/IEC 42001 Clause Mapping & Compliance Coverage Workbook (.xlsx)");
    } else {
      exportIso42001ClauseMappingPdf(exportContext, dateStamp);
      onNotify?.("Exported ISO/IEC 42001 Clause Mapping & Coverage Report (.pdf)");
    }
  }

  return (
    <div className="ia-iso-clause-matrix">
      <div className="ia-iso-matrix-head">
        <div>
          <div className="eyebrow">ISO/IEC 42001:2023 CLAUSE-TO-FINDING TRACEABILITY MATRIX</div>
          <h4>
            ISO/IEC 42001 Clauses &amp; Annex A Controls Mapped Directly to AI IS Audit Findings (
            {filteredClauses.length}/{fullMatrixCounts.total})
          </h4>
          <p>
            Inspect exact clause coverage across Clauses 4.1–8.3 and Annex A.2–A.10, click any mapped
            finding code to highlight it in the Findings Table, or export coverage metrics.
          </p>
        </div>
        <div className="ia-iso-matrix-actions no-print">
          <div className="segmented-control" role="group" aria-label="Filter ISO 42001 clause group">
            <button
              type="button"
              className={clauseGroupFilter === "ALL" ? "seg-btn active" : "seg-btn"}
              onClick={() => setClauseGroupFilter("ALL")}
            >
              All Clauses ({fullMatrixCounts.total})
            </button>
            <button
              type="button"
              className={clauseGroupFilter === "MANAGEMENT_CLAUSES" ? "seg-btn active" : "seg-btn"}
              onClick={() => setClauseGroupFilter("MANAGEMENT_CLAUSES")}
            >
              Clauses 4–8 ({fullMatrixCounts.mgmtCount})
            </button>
            <button
              type="button"
              className={clauseGroupFilter === "ANNEX_A_CONTROLS" ? "seg-btn active" : "seg-btn"}
              onClick={() => setClauseGroupFilter("ANNEX_A_CONTROLS")}
            >
              Annex A ({fullMatrixCounts.annexCount})
            </button>
          </div>
          <button
            type="button"
            className="secondary"
            onClick={() => handleExportMapping("CSV")}
          >
            <Download size={13} /> Export CSV
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => handleExportMapping("XLSX")}
          >
            <FileSpreadsheet size={13} /> Export Coverage Excel
          </button>
          <button
            type="button"
            className="primary ia-navy-btn"
            onClick={() => handleExportMapping("PDF")}
          >
            <FileText size={13} /> Export Coverage PDF
          </button>
        </div>
      </div>

      <div className="ia-iso-kpi-strip">
        <motion.div
          key={`kpi-clauses-${coverageMetrics.totalClauses}`}
          initial={{ opacity: 0, y: 6, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.24, ease: EASE }}
          className="ia-iso-kpi-cell"
        >
          <span>ISO/IEC 42001 Mapped Clauses</span>
          <b className="tabular-nums">
            {coverageMetrics.totalClauses} ({coverageMetrics.managementClauses} Cl. ·{" "}
            {coverageMetrics.annexAClauses} Annex A)
          </b>
        </motion.div>
        <motion.div
          key={`kpi-ctl-${coverageMetrics.controlCompliancePct}`}
          initial={{ opacity: 0, y: 6, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.24, delay: 0.04, ease: EASE }}
          className="ia-iso-kpi-cell"
        >
          <span>Control Verification Coverage</span>
          <b className="tabular-nums">
            {coverageMetrics.controlCompliancePct}% ({coverageMetrics.controlPass} Pass ·{" "}
            {coverageMetrics.controlFail} Fail)
          </b>
        </motion.div>
        <motion.div
          key={`kpi-rem-${coverageMetrics.clauseRemediationPct}`}
          initial={{ opacity: 0, y: 6, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.24, delay: 0.08, ease: EASE }}
          className="ia-iso-kpi-cell"
        >
          <span>Clause Remediation &amp; Open Gaps</span>
          <b className="tabular-nums">
            {coverageMetrics.clauseRemediationPct}% Closed · {coverageMetrics.clausesWithOpenFindings}{" "}
            Open
          </b>
        </motion.div>
        <motion.div
          key={`kpi-align-${coverageMetrics.nbeAlignmentCount}`}
          initial={{ opacity: 0, y: 6, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.24, delay: 0.12, ease: EASE }}
          className="ia-iso-kpi-cell"
        >
          <span>Cross-Framework Coverage</span>
          <b className="tabular-nums">
            {coverageMetrics.nbeAlignmentCount} NBE · {coverageMetrics.iso27001AlignmentCount} ISO
            27k
          </b>
        </motion.div>
      </div>

      <div className="ia-is-findings-table-wrap">
        <table className="ia-is-findings-table ia-iso-clause-table">
          <thead>
            <tr>
              <th>ISO/IEC 42001 CLAUSE</th>
              <th>CLAUSE REQUIREMENT &amp; TARGET EVIDENCE</th>
              <th>MAPPED AI IS AUDIT FINDINGS</th>
              <th>NBE &amp; ISO 27001 ALIGNMENT</th>
              <th>CHECKLIST CONTROLS &amp; COVERAGE</th>
            </tr>
          </thead>
          <tbody>
            <AnimatePresence mode="popLayout" initial={false}>
              {filteredClauses.map((row, rowIdx) => {
                const perClause = coverageMetrics.perClauseById.get(row.clauseId);
                return (
                  <motion.tr
                    key={row.clauseId}
                    layout="position"
                    initial={{ opacity: 0, y: 8, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.985 }}
                    transition={{
                      duration: 0.22,
                      delay: Math.min(rowIdx * 0.025, 0.22),
                      ease: EASE,
                    }}
                  >
                    <td className="ia-iso-id-cell">
                      <button
                        type="button"
                        className="ia-map-req-btn iso"
                        title="Filter findings & clauses by this ISO/IEC 42001 clause"
                        onClick={() => onSearchChange(row.clauseId)}
                      >
                        {row.clauseId}
                      </button>
                      <b>{row.clauseTitle}</b>
                      <span className="ia-iso-group-meta">
                        {row.clauseGroup === "MANAGEMENT_CLAUSES"
                          ? "Management Clause"
                          : "Annex A Control"}
                      </span>
                    </td>
                    <td>
                      <div className="ia-iso-req-col">
                        <p>{row.requirementSummary}</p>
                        <small>
                          <strong>Expected Proof:</strong> {row.targetEvidence}
                        </small>
                      </div>
                    </td>
                    <td>
                      <div className="ia-iso-finding-links">
                        {row.findingCodes.map((code) => {
                          const seed = seedByCode.get(code);
                          const live = liveByCode.get(code);
                          const sev = (live?.severity || seed?.severity || "HIGH").toUpperCase();
                          const status = live?.status || "OPEN";
                          return (
                            <div key={code} className="ia-iso-finding-link-item">
                              <div className="ia-iso-finding-link-top">
                                <span className="ia-code">{code}</span>
                                <motion.span
                                  key={`${code}-${sev}`}
                                  initial={{ opacity: 0, scale: 0.86 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  whileHover={{ scale: 1.05 }}
                                  transition={{ duration: 0.18, ease: EASE }}
                                  className={`priority ${sev.toLowerCase()}`}
                                >
                                  {sev}
                                </motion.span>
                                <motion.span
                                  key={`${code}-${status}`}
                                  initial={{ opacity: 0, scale: 0.9 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  transition={{ duration: 0.18, ease: EASE }}
                                  className="ia-iso-status-text"
                                >
                                  {status}
                                </motion.span>
                              </div>
                              {seed && <p>{seed.title}</p>}
                              <div className="ia-iso-finding-link-actions no-print">
                                <button
                                  type="button"
                                  className="mini-btn"
                                  onClick={() => onSelectFindingInTable(code)}
                                >
                                  <ExternalLink size={11} /> Findings Table
                                </button>
                                <button
                                  type="button"
                                  className="mini-btn"
                                  onClick={() => onOpenMapModal(code)}
                                >
                                  <Link2 size={11} /> Edit Mapping
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </td>
                    <td>
                      <div className="ia-iso-align-col">
                        <div className="ia-iso-align-block">
                          <small>NBE Directives</small>
                          <ul>
                            {row.nbeAlignment.map((n) => (
                              <li key={n}>{n}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="ia-iso-align-block">
                          <small>ISO/IEC 27001 / 27002</small>
                          <ul>
                            {row.iso27001Alignment.map((ref) => (
                              <li key={ref}>{ref}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="ia-obj-status-cell">
                        <motion.div
                          key={`${row.clauseId}-${perClause?.clauseCoveragePct ?? 0}`}
                          initial={{ opacity: 0, scale: 0.92 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.2, ease: EASE }}
                          className="ia-iso-group-meta tabular-nums"
                        >
                          Coverage: <strong>{perClause?.clauseCoveragePct ?? 0}%</strong> (
                          {perClause?.controlPass ?? 0} Pass · {perClause?.controlFail ?? 0} Fail)
                        </motion.div>
                        <div className="ia-obj-ctl-list">
                          {row.linkedControlRefs.map((ref) => {
                            const res = controlStatusByRef.get(ref)?.result || "PENDING";
                            return (
                              <motion.div
                                key={`${ref}-${res}`}
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                whileHover={{ scale: 1.04 }}
                                transition={{ duration: 0.18, ease: EASE }}
                                className="ia-obj-ctl-chip"
                              >
                                <span className="ia-code">{ref}</span>
                                <span className={`result-tag ${res.toLowerCase().replace("/", "")}`}>
                                  {res}
                                </span>
                              </motion.div>
                            );
                          })}
                        </div>
                        {row.findingCodes[0] && (
                          <button
                            type="button"
                            className="ia-link-btn no-print"
                            onClick={() => onVerifyControls(row.findingCodes[0])}
                          >
                            Verify Controls
                          </button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
              {filteredClauses.length === 0 && (
                <motion.tr
                  key="empty-clauses"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <td colSpan={5} className="muted" style={{ textAlign: "center", padding: 24 }}>
                    No ISO/IEC 42001 clauses match the active search or category filter.
                  </td>
                </motion.tr>
              )}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface AiGovernanceGrcWorkspaceProps {
  onOpenMappingTab: () => void;
  onJumpToFinding: (findingCode: string) => void;
  onNotify: (msg: string) => void;
}

type GrcWorkspaceSubTab =
  | "FRAMEWORK"
  | "MARKET"
  | "DEEP_DIVE"
  | "RFI_CHECKLIST"
  | "PRICING_TIMELINE";

export default function AiGovernanceGrcWorkspace({
  onOpenMappingTab,
  onJumpToFinding,
  onNotify,
}: AiGovernanceGrcWorkspaceProps) {
  const [subTab, setSubTab] = useState<GrcWorkspaceSubTab>("FRAMEWORK");

  // Market filter
  const [tierFilter, setTierFilter] = useState<string>("ALL");

  // Platform Deep Dive selection
  const [selectedDeepDiveId, setSelectedDeepDiveId] = useState<string>("logicgate");

  // Practical Next Steps checklist
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({
    1: true,
    2: false,
    3: false,
    4: false,
    5: false,
  });

  // RFI Checklist filter & vendor scoring
  const [rfiQuery, setRfiQuery] = useState("");
  const [rfiDomain, setRfiDomain] = useState<string>("ALL");
  const [rfiVendorName, setRfiVendorName] = useState("Shortlisted GRC Vendor");
  const [rfiRatings, setRfiRatings] = useState<Record<string, "PENDING" | "MET" | "PARTIAL" | "GAP">>({});

  // Bank Sizing & TCO / Rollout Estimator
  const [bankScale, setBankScale] = useState<"LARGE" | "MIDSIZE" | "FAST_CERT">("MIDSIZE");
  const [hasServiceNow, setHasServiceNow] = useState<"NO" | "YES">("NO");
  const [priorityFocus, setPriorityFocus] = useState<"AI_WORKFLOW" | "FULL_IRM" | "ISO_EVIDENCE">(
    "AI_WORKFLOW"
  );

  const filteredPlatforms = useMemo(() => {
    if (tierFilter === "ALL") return LEADING_GRC_PLATFORMS;
    return LEADING_GRC_PLATFORMS.filter((p) => p.tier === tierFilter);
  }, [tierFilter]);

  const activeDeepDive = useMemo(
    () => GRC_PLATFORM_DEEP_DIVES.find((p) => p.id === selectedDeepDiveId) || GRC_PLATFORM_DEEP_DIVES[0],
    [selectedDeepDiveId]
  );

  const filteredRfi = useMemo(() => {
    const q = rfiQuery.trim().toLowerCase();
    return RFI_REQUIREMENTS_CHECKLIST.filter((item) => {
      if (rfiDomain !== "ALL" && item.domain !== rfiDomain) return false;
      if (!q) return true;
      const hay = `${item.id} ${item.domain} ${item.requirement} ${item.rfiQuestion} ${item.linkedFindings.join(
        " "
      )} ${item.iso42001Ref}`.toLowerCase();
      return hay.includes(q);
    });
  }, [rfiQuery, rfiDomain]);

  const rfiScoreSummary = useMemo(() => {
    const total = RFI_REQUIREMENTS_CHECKLIST.length;
    let met = 0;
    let partial = 0;
    let gap = 0;
    for (const item of RFI_REQUIREMENTS_CHECKLIST) {
      const val = rfiRatings[item.id] || "PENDING";
      if (val === "MET") met++;
      else if (val === "PARTIAL") partial++;
      else if (val === "GAP") gap++;
    }
    const evaluated = met + partial + gap;
    const scorePct = evaluated > 0 ? Math.round(((met + partial * 0.5) / total) * 100) : 0;
    return { total, met, partial, gap, evaluated, scorePct };
  }, [rfiRatings]);

  const tailoredShortlist = useMemo(() => {
    if (hasServiceNow === "YES" && (bankScale === "LARGE" || priorityFocus === "FULL_IRM")) {
      return {
        primary: "ServiceNow IRM",
        secondary: "Hyperproof (optional ISO 42001 evidence accelerator)",
        tierLabel: "Enterprise Tier (Existing ServiceNow Footprint)",
        timeline: "4 – 9 months (faster because CMDB/ITSM is already live)",
        tco: "$250K – $750K 3-year incremental IRM TCO",
        admins: "1 – 2 FTE (shared with existing ServiceNow platform team)",
        reason:
          "Leverages existing ServiceNow CMDB, change gates, and SecOps for continuous monitoring without buying a disconnected standalone suite.",
      };
    }
    if (bankScale === "LARGE" || priorityFocus === "FULL_IRM") {
      return {
        primary: "MetricStream or Archer",
        secondary: "LogicGate Risk Cloud (if fast standalone AI workflow agility is preferred)",
        tierLabel: "Enterprise IRM Suite",
        timeline: "6 – 18 months phased enterprise rollout",
        tco: "$600K – $2.0M+ 3-year TCO",
        admins: "2 – 4 dedicated GRC administrators",
        reason:
          "Matches multi-entity banking complexity with full ERM, Internal Audit, regulatory content libraries, and mature TPRM.",
      };
    }
    if (bankScale === "FAST_CERT" || priorityFocus === "ISO_EVIDENCE") {
      return {
        primary: "Hyperproof or Drata / Vanta",
        secondary: "LogicGate Risk Cloud (when expanding into full AI risk & ERM)",
        tierLabel: "Compliance Automation / Rapid Evidence Tier",
        timeline: "4 – 10 weeks to ISO/IEC 27001 & ISO/IEC 42001 readiness",
        tco: "$65K – $240K 3-year TCO",
        admins: "0.25 – 0.5 FTE InfoSec / Compliance lead",
        reason:
          "Fastest path to continuous evidence collection and ISO 42001 / ISO 27001 / NBE multi-framework mapping.",
      };
    }
    return {
      primary: "LogicGate Risk Cloud & Hyperproof",
      secondary: "Compyl (for bundled mid-size financial cross-mapping)",
      tierLabel: "Configurable / No-Code Mid-Market Tier",
      timeline: "8 – 14 weeks for AI Governance, Inventory, Risk & Vendor Workflows",
      tco: "$150K – $450K 3-year TCO",
      admins: "0.5 – 1.5 FTE GRC / IS Security analyst",
      reason:
        "No-code flexibility deploys custom AI risk assessment, AI inventory, acceptable-use tracking, and third-party AI due diligence rapidly.",
    };
  }, [bankScale, hasServiceNow, priorityFocus]);

  function exportRfiCsv() {
    const headers = [
      "RFI ID",
      "Capability Domain",
      "Priority",
      "Requirement",
      "RFI / RFP Evaluation Question",
      "Addressed Audit Findings",
      "ISO/IEC 42001 Reference",
      "Demo / Verification Method",
      `${rfiVendorName} Rating`,
    ];
    const escapeCsv = (val: string) => `"${val.replaceAll('"', '""')}"`;
    const lines = [
      headers.map(escapeCsv).join(","),
      ...RFI_REQUIREMENTS_CHECKLIST.map((r) =>
        [
          r.id,
          r.domain,
          r.priority,
          r.requirement,
          r.rfiQuestion,
          r.linkedFindings.join("; "),
          r.iso42001Ref,
          r.verificationMethod,
          rfiRatings[r.id] || "PENDING",
        ]
          .map(escapeCsv)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "bank-is-ai-governance-grc-rfi-checklist-2026.csv";
    link.click();
    URL.revokeObjectURL(url);
    onNotify("Exported tailored Bank IS AI Governance GRC RFI Checklist (.csv)");
  }

  return (
    <div className="ia-ai-grc-suite">
      <div className="panel ia-section-card">
        <div className="panel-head">
          <div>
            <div className="eyebrow">
              AI GOVERNANCE FRAMEWORK &amp; GRC SOFTWARE SOLUTIONS INVESTIGATION (2026)
            </div>
            <h3>
              Target Bank AI Governance Operating Model &amp; 2026 GRC Platform Selection Workbench
            </h3>
            <p>
              Structured ISO/IEC 42001 + NBE AI Governance Framework mapped to findings
              FND-2026-AI-01–10, alongside 2026 GRC market comparison, platform deep-dives
              (LogicGate, MetricStream, ServiceNow, Hyperproof), tailored RFI checklist, and TCO/timeline
              benchmarks.
            </p>
          </div>
          <div className="ia-header-actions no-print">
            <button type="button" className="secondary" onClick={onOpenMappingTab}>
              <Link2 size={14} /> ISO 42001 Clause Mapping
            </button>
            <button type="button" className="primary ia-navy-btn" onClick={exportRfiCsv}>
              <Download size={14} /> Export RFI Checklist CSV
            </button>
          </div>
        </div>

        <div className="ia-plan-subtabs no-print" style={{ marginTop: 12, marginBottom: 0 }}>
          <div className="segmented-control" role="tablist" aria-label="AI Governance & GRC Views">
            <button
              type="button"
              role="tab"
              aria-selected={subTab === "FRAMEWORK"}
              className={subTab === "FRAMEWORK" ? "seg-btn active" : "seg-btn"}
              onClick={() => setSubTab("FRAMEWORK")}
            >
              <ShieldCheck size={13} /> AI Governance Framework (6 Pillars)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === "MARKET"}
              className={subTab === "MARKET" ? "seg-btn active" : "seg-btn"}
              onClick={() => setSubTab("MARKET")}
            >
              <Layers size={13} /> 2026 Market &amp; Recommendation Path
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === "DEEP_DIVE"}
              className={subTab === "DEEP_DIVE" ? "seg-btn active" : "seg-btn"}
              onClick={() => setSubTab("DEEP_DIVE")}
            >
              <Scale size={13} /> Platform Deep-Dive (4 Leaders)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === "RFI_CHECKLIST"}
              className={subTab === "RFI_CHECKLIST" ? "seg-btn active" : "seg-btn"}
              onClick={() => setSubTab("RFI_CHECKLIST")}
            >
              <ClipboardCheck size={13} /> Tailored RFI Checklist ({RFI_REQUIREMENTS_CHECKLIST.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === "PRICING_TIMELINE"}
              className={subTab === "PRICING_TIMELINE" ? "seg-btn active" : "seg-btn"}
              onClick={() => setSubTab("PRICING_TIMELINE")}
            >
              <SlidersHorizontal size={13} /> Pricing Models &amp; Timelines
            </button>
          </div>
        </div>
      </div>

      {subTab === "FRAMEWORK" && (
        <motion.div
          key="subtab-framework"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="ia-grc-stack"
        >
          <div className="panel ia-section-card">
            <div className="panel-head">
              <div>
                <h3>Bank AI Governance Target Operating Framework (ISO/IEC 42001 + NBE)</h3>
                <p>
                  Six core governance pillars closing all 10 findings from the AI Usage, Awareness &amp;
                  Readiness Assessment
                </p>
              </div>
              <span className="ia-code">6 Pillars · 10 Findings Addressed</span>
            </div>

            <div className="ia-aigf-grid">
              {AI_GOVERNANCE_FRAMEWORK_PILLARS.map((pillar) => (
                <div className="ia-aigf-card" key={pillar.code}>
                  <div className="ia-aigf-top">
                    <span className="ia-code">{pillar.code}</span>
                    <b>{pillar.title}</b>
                  </div>
                  <div className="ia-aigf-meta">
                    <span>{pillar.isoClauses}</span>
                    <span aria-hidden="true">·</span>
                    <span>{pillar.nbeMandate}</span>
                  </div>
                  <p className="ia-aigf-desc">{pillar.operatingStandard}</p>
                  <div className="ia-aigf-owner">
                    <small>Accountable Owner:</small> <strong>{pillar.accountableOwner}</strong>
                  </div>
                  <ul className="ia-ref-list">
                    {pillar.keyDeliverables.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                  <div className="ia-aigf-foot no-print">
                    <span>Remediation Link:</span>
                    <div className="ia-aigf-finding-btns">
                      {pillar.linkedFindings.map((code) => (
                        <button
                          key={code}
                          type="button"
                          className="mini-btn"
                          onClick={() => onJumpToFinding(code)}
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel ia-section-card">
            <div className="panel-head">
              <div>
                <h3>9 Key Platform Capabilities Required by AI Audit Findings</h3>
                <p>
                  Direct mapping from IS Audit deficiencies to mandatory GRC software platform
                  capabilities
                </p>
              </div>
            </div>
            <div className="ia-gen-table-wrap">
              <table className="ia-gen-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>REQUIRED GRC CAPABILITY</th>
                    <th>BANK IS SECURITY REQUIREMENT</th>
                    <th>ISO/IEC 42001 LINKAGE</th>
                    <th>AUDIT FINDINGS ADDRESSED</th>
                  </tr>
                </thead>
                <tbody>
                  {AI_AUDIT_CAPABILITIES_9.map((cap) => (
                    <tr key={cap.no}>
                      <td className="tabular-nums">
                        <b>{cap.no}</b>
                      </td>
                      <td>
                        <b>{cap.capability}</b>
                      </td>
                      <td>{cap.description}</td>
                      <td>{cap.iso42001Ref}</td>
                      <td>
                        <div className="ia-aigf-finding-btns">
                          {cap.addressesFindings.map((code) => (
                            <button
                              key={code}
                              type="button"
                              className="mini-btn"
                              onClick={() => onJumpToFinding(code)}
                            >
                              {code}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>
      )}

      {subTab === "MARKET" && (
        <motion.div
          key="subtab-market"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="ia-grc-stack"
        >
          <div className="panel ia-section-card">
            <div className="panel-head">
              <div>
                <h3>GRC Software Market Categories (2026)</h3>
                <p>Comparative strengths, limitations, and representative platforms across all four tiers</p>
              </div>
            </div>
            <div className="ia-gen-table-wrap">
              <table className="ia-gen-table">
                <thead>
                  <tr>
                    <th>CATEGORY</th>
                    <th>TYPICAL USERS</th>
                    <th>STRENGTHS</th>
                    <th>LIMITATIONS</th>
                    <th>EXAMPLE PLATFORMS</th>
                  </tr>
                </thead>
                <tbody>
                  {GRC_MARKET_CATEGORIES_2026.map((cat) => (
                    <tr key={cat.id}>
                      <td>
                        <b>{cat.category}</b>
                      </td>
                      <td>{cat.typicalUsers}</td>
                      <td>{cat.strengths}</td>
                      <td>{cat.limitations}</td>
                      <td>{cat.examplePlatforms.join(", ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel ia-section-card">
            <div className="panel-head">
              <div>
                <h3>Leading Platforms — Bank / IS Security Quick Comparison</h3>
                <p>Evaluate Tier-1 Enterprise, Mid-Market Flexible, and Compliance Automation platforms</p>
              </div>
              <div className="segmented-control no-print">
                {(
                  [
                    "ALL",
                    "Enterprise Tier",
                    "Mid-Market / Flexible Tier",
                    "Compliance Automation Tier",
                  ] as const
                ).map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={tierFilter === t ? "seg-btn active" : "seg-btn"}
                    onClick={() => setTierFilter(t)}
                  >
                    {t === "ALL" ? "All Tiers" : t.replace(" Tier", "")}
                  </button>
                ))}
              </div>
            </div>

            <div className="ia-aigf-grid">
              {filteredPlatforms.map((plat) => (
                <div className="ia-aigf-card" key={plat.name}>
                  <div className="ia-aigf-top">
                    <span className="ia-code">{plat.tier}</span>
                    <b>{plat.name}</b>
                  </div>
                  <p className="ia-aigf-desc">{plat.positioning}</p>
                  <div className="ia-grc-kv">
                    <div>
                      <small>Strengths</small>
                      <p>{plat.strengths}</p>
                    </div>
                    <div>
                      <small>Considerations</small>
                      <p>{plat.caveat}</p>
                    </div>
                    <div>
                      <small>Bank AI Governance Fit</small>
                      <p>{plat.bankAiFit}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="ia-ref-grid">
            <div className="panel ia-section-card">
              <div className="panel-head">
                <div>
                  <h3>High-Level Recommendation Path for a Bank IS Security Team</h3>
                  <p>Decision tracks based on existing complexity, speed, and certification urgency</p>
                </div>
              </div>
              <div className="ia-grc-path-list">
                {RECOMMENDATION_PATHS.map((p) => (
                  <div className="ia-grc-path-card" key={p.id}>
                    <b>{p.scenario}</b>
                    <div className="ia-grc-shortlist">
                      Shortlist: <strong>{p.shortlist.join(" · ")}</strong>
                    </div>
                    <p>{p.rationale}</p>
                    <small>Focus: {p.focusControls}</small>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel ia-section-card">
              <div className="panel-head">
                <div>
                  <h3>Practical Next Steps (Procurement &amp; Implementation Tracker)</h3>
                  <p>Track completion of the 5-step Bank IS Security GRC acquisition roadmap</p>
                </div>
              </div>
              <div className="ia-grc-steps-list">
                {PRACTICAL_NEXT_STEPS.map((s) => {
                  const checked = Boolean(completedSteps[s.step]);
                  return (
                    <label key={s.step} className={`ia-grc-step-row ${checked ? "done" : ""}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCompletedSteps((prev) => ({ ...prev, [s.step]: !prev[s.step] }))
                        }
                      />
                      <div>
                        <b>
                          Step {s.step}: {s.title}
                        </b>
                        <p>{s.detail}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {subTab === "DEEP_DIVE" && (
        <motion.div
          key="subtab-deep-dive"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="ia-grc-stack"
        >
          <div className="panel ia-section-card">
            <div className="panel-head">
              <div>
                <h3>Platform Deep-Dive: LogicGate, MetricStream, ServiceNow IRM &amp; Hyperproof</h3>
                <p>
                  Detailed capability evaluation across ISO/IEC 42001, NBE cross-mapping, AI inventory,
                  third-party AI risk, and operational overhead
                </p>
              </div>
            </div>

            <div className="ia-prog-selector no-print">
              {GRC_PLATFORM_DEEP_DIVES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`ia-prog-tab ${selectedDeepDiveId === p.id ? "active" : ""}`}
                  onClick={() => setSelectedDeepDiveId(p.id)}
                >
                  {p.name}
                </button>
              ))}
            </div>

            <div className="ia-grc-deep-focus">
              <div className="ia-grc-deep-head">
                <div>
                  <span className="ia-code">{activeDeepDive.tier}</span>
                  <h4>{activeDeepDive.name}</h4>
                  <p>
                    <strong>Best When:</strong> {activeDeepDive.bestWhen}
                  </p>
                </div>
                <div className="ia-grc-verdict">
                  <small>Bank IS Security Verdict</small>
                  <p>{activeDeepDive.verdict}</p>
                </div>
              </div>

              <div className="ia-grc-deep-grid">
                <div>
                  <small>AI Governance &amp; ISO/IEC 42001</small>
                  <p>{activeDeepDive.aiGovernanceAndIso42001}</p>
                </div>
                <div>
                  <small>Multi-Framework Control Mapping</small>
                  <p>{activeDeepDive.multiFrameworkMapping}</p>
                </div>
                <div>
                  <small>AI Inventory &amp; Approval Workflows</small>
                  <p>{activeDeepDive.aiInventoryAndWorkflow}</p>
                </div>
                <div>
                  <small>Third-Party AI Provider Risk</small>
                  <p>{activeDeepDive.thirdPartyAiRisk}</p>
                </div>
                <div>
                  <small>Continuous Monitoring &amp; Evidence</small>
                  <p>{activeDeepDive.continuousMonitoring}</p>
                </div>
                <div>
                  <small>Administration &amp; NBE Residency</small>
                  <p>
                    <strong>Admin Overhead:</strong> {activeDeepDive.adminOverhead}
                    <br />
                    <strong>Residency:</strong> {activeDeepDive.residencyAndDeployment}
                  </p>
                </div>
              </div>
            </div>

            <div className="ia-gen-table-wrap" style={{ marginTop: 14 }}>
              <table className="ia-gen-table">
                <thead>
                  <tr>
                    <th>EVALUATION CRITERION</th>
                    {GRC_PLATFORM_DEEP_DIVES.map((p) => (
                      <th key={p.id}>{p.name.toUpperCase()}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <b>Tier &amp; Deployment Profile</b>
                    </td>
                    {GRC_PLATFORM_DEEP_DIVES.map((p) => (
                      <td key={p.id}>{p.tier}</td>
                    ))}
                  </tr>
                  <tr>
                    <td>
                      <b>ISO 42001 &amp; AI Governance</b>
                    </td>
                    {GRC_PLATFORM_DEEP_DIVES.map((p) => (
                      <td key={p.id}>{p.aiGovernanceAndIso42001}</td>
                    ))}
                  </tr>
                  <tr>
                    <td>
                      <b>Third-Party AI Due Diligence</b>
                    </td>
                    {GRC_PLATFORM_DEEP_DIVES.map((p) => (
                      <td key={p.id}>{p.thirdPartyAiRisk}</td>
                    ))}
                  </tr>
                  <tr>
                    <td>
                      <b>Continuous Control Monitoring</b>
                    </td>
                    {GRC_PLATFORM_DEEP_DIVES.map((p) => (
                      <td key={p.id}>{p.continuousMonitoring}</td>
                    ))}
                  </tr>
                  <tr>
                    <td>
                      <b>Admin Overhead</b>
                    </td>
                    {GRC_PLATFORM_DEEP_DIVES.map((p) => (
                      <td key={p.id}>{p.adminOverhead}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>
      )}

      {subTab === "RFI_CHECKLIST" && (
        <motion.div
          key="subtab-rfi"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="ia-grc-stack"
        >
          <div className="panel ia-section-card">
            <div className="panel-head">
              <div>
                <h3>Tailored RFI / RFP Requirements Checklist (Mapped to AI Audit Findings)</h3>
                <p>
                  Evaluate vendors against mandatory AI governance, ISO/IEC 42001, NBE residency, and
                  production vendor verification scenarios
                </p>
              </div>
              <div className="ia-header-actions no-print">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setRfiRatings({});
                    setRfiQuery("");
                    setRfiDomain("ALL");
                  }}
                >
                  <RotateCcw size={13} /> Reset Scores
                </button>
                <button type="button" className="primary ia-navy-btn" onClick={exportRfiCsv}>
                  <Download size={13} /> Export RFI CSV
                </button>
              </div>
            </div>

            <div className="ia-rfi-toolbar no-print">
              <div className="ia-is-search">
                <Search size={13} />
                <input
                  type="search"
                  placeholder="Search RFI question, FND-2026-AI, ISO 42001 clause..."
                  value={rfiQuery}
                  onChange={(e) => setRfiQuery(e.target.value)}
                />
              </div>
              <select value={rfiDomain} onChange={(e) => setRfiDomain(e.target.value)}>
                <option value="ALL">All Domains ({RFI_REQUIREMENTS_CHECKLIST.length})</option>
                <option value="AI Governance & Policy">AI Governance &amp; Policy</option>
                <option value="AI Risk & Inventory">AI Risk &amp; Inventory</option>
                <option value="Third-Party AI & Residency">Third-Party AI &amp; Residency</option>
                <option value="Multi-Framework & Monitoring">Multi-Framework &amp; Monitoring</option>
                <option value="Demo & Commercial">Demo &amp; Commercial</option>
              </select>
              <label className="ia-rfi-vendor-input">
                <span>Evaluating Vendor:</span>
                <input
                  value={rfiVendorName}
                  onChange={(e) => setRfiVendorName(e.target.value)}
                  placeholder="Vendor name"
                />
              </label>
            </div>

            <div className="ia-iso-kpi-strip">
              <div className="ia-iso-kpi-cell">
                <span>RFI Items Scored</span>
                <b className="tabular-nums">
                  {rfiScoreSummary.evaluated} / {rfiScoreSummary.total}
                </b>
              </div>
              <div className="ia-iso-kpi-cell">
                <span>Met</span>
                <b className="tabular-nums">{rfiScoreSummary.met}</b>
              </div>
              <div className="ia-iso-kpi-cell">
                <span>Partial / Gap</span>
                <b className="tabular-nums">
                  {rfiScoreSummary.partial} Partial · {rfiScoreSummary.gap} Gap
                </b>
              </div>
              <div className="ia-iso-kpi-cell">
                <span>Vendor Fit Score</span>
                <b className="tabular-nums">{rfiScoreSummary.scorePct}%</b>
              </div>
            </div>

            <div className="ia-gen-table-wrap">
              <table className="ia-gen-table">
                <thead>
                  <tr>
                    <th>ID &amp; PRIORITY</th>
                    <th>REQUIREMENT &amp; RFI QUESTION</th>
                    <th>FINDINGS &amp; ISO 42001</th>
                    <th>DEMO / PROOF SCRIPT</th>
                    <th>VENDOR SCORE</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRfi.map((item) => {
                    const currentScore = rfiRatings[item.id] || "PENDING";
                    return (
                      <tr key={item.id}>
                        <td className="ia-is-no-cell">
                          <span className="ia-code">{item.id}</span>
                          <span
                            className={`priority ${
                              item.priority === "MANDATORY" ? "critical" : "high"
                            }`}
                          >
                            {item.priority}
                          </span>
                          <small>{item.domain}</small>
                        </td>
                        <td>
                          <b>{item.requirement}</b>
                          <p style={{ margin: "4px 0 0", fontSize: 10, color: "#334155" }}>
                            {item.rfiQuestion}
                          </p>
                        </td>
                        <td>
                          <div className="ia-aigf-finding-btns" style={{ marginBottom: 4 }}>
                            {item.linkedFindings.map((code) => (
                              <button
                                key={code}
                                type="button"
                                className="mini-btn"
                                onClick={() => onJumpToFinding(code)}
                              >
                                {code}
                              </button>
                            ))}
                          </div>
                          <small style={{ color: "#475569" }}>{item.iso42001Ref}</small>
                        </td>
                        <td>{item.verificationMethod}</td>
                        <td>
                          <select
                            className="ia-inline-select"
                            aria-label={`Vendor score for ${item.id}`}
                            value={currentScore}
                            onChange={(e) =>
                              setRfiRatings((prev) => ({
                                ...prev,
                                [item.id]: e.target.value as "PENDING" | "MET" | "PARTIAL" | "GAP",
                              }))
                            }
                          >
                            <option value="PENDING">PENDING</option>
                            <option value="MET">MET (100%)</option>
                            <option value="PARTIAL">PARTIAL (50%)</option>
                            <option value="GAP">GAP (0%)</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>
      )}

      {subTab === "PRICING_TIMELINE" && (
        <motion.div
          key="subtab-pricing"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="ia-grc-stack"
        >
          <div className="panel ia-section-card">
            <div className="panel-head">
              <div>
                <h3>Interactive Bank Shortlist, Pricing Tier &amp; Implementation Estimator</h3>
                <p>
                  Model shortlist fit, typical rollout timeline, admin staffing, and 3-year TCO profile
                  for your Bank IS Security profile
                </p>
              </div>
            </div>

            <div className="ia-score-calc">
              <div className="ia-score-factors">
                <div className="ia-score-factor-row">
                  <div>
                    <b>Bank Institution Scale</b>
                    <small>Entity count, regulatory complexity &amp; assurance scope</small>
                  </div>
                  <span aria-hidden="true">·</span>
                  <select
                    value={bankScale}
                    onChange={(e) =>
                      setBankScale(e.target.value as "LARGE" | "MIDSIZE" | "FAST_CERT")
                    }
                  >
                    <option value="LARGE">Large / Multi-Entity Bank</option>
                    <option value="MIDSIZE">Mid-Size / Growing Bank</option>
                    <option value="FAST_CERT">Certification-First Team</option>
                  </select>
                </div>

                <div className="ia-score-factor-row">
                  <div>
                    <b>Existing ServiceNow ITSM / CMDB?</b>
                    <small>Determines standalone vs embedded ServiceNow IRM viability</small>
                  </div>
                  <span aria-hidden="true">·</span>
                  <select
                    value={hasServiceNow}
                    onChange={(e) => setHasServiceNow(e.target.value as "NO" | "YES")}
                  >
                    <option value="NO">No (Standalone GRC Selection)</option>
                    <option value="YES">Yes (ServiceNow Already Deployed)</option>
                  </select>
                </div>

                <div className="ia-score-factor-row">
                  <div>
                    <b>Primary Remediation Priority</b>
                    <small>Speed to close FND-2026-AI-01..10 vs full enterprise IRM</small>
                  </div>
                  <span aria-hidden="true">·</span>
                  <select
                    value={priorityFocus}
                    onChange={(e) =>
                      setPriorityFocus(
                        e.target.value as "AI_WORKFLOW" | "FULL_IRM" | "ISO_EVIDENCE"
                      )
                    }
                  >
                    <option value="AI_WORKFLOW">Fast AI Governance, Inventory &amp; TPRM Workflows</option>
                    <option value="FULL_IRM">Full Bank-Wide ERM + Audit + Compliance Suite</option>
                    <option value="ISO_EVIDENCE">ISO 27001 / ISO 42001 / NBE Automated Evidence</option>
                  </select>
                </div>
              </div>

              <div className="ia-score-summary">
                <span className="ia-code">{tailoredShortlist.tierLabel}</span>
                <div className="ia-grc-shortlist-res">
                  <b>Recommended Primary: {tailoredShortlist.primary}</b>
                  <small>Alternative: {tailoredShortlist.secondary}</small>
                </div>
                <div className="ia-grc-est-metrics">
                  <div>
                    <span>Typical Timeline</span>
                    <strong className="tabular-nums">{tailoredShortlist.timeline}</strong>
                  </div>
                  <div>
                    <span>3-Year TCO Band</span>
                    <strong className="tabular-nums">{tailoredShortlist.tco}</strong>
                  </div>
                  <div>
                    <span>Admin Staffing</span>
                    <strong className="tabular-nums">{tailoredShortlist.admins}</strong>
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: 10, color: "#334155", lineHeight: 1.5 }}>
                  {tailoredShortlist.reason}
                </p>
              </div>
            </div>

            <div className="ia-gen-table-wrap">
              <table className="ia-gen-table">
                <thead>
                  <tr>
                    <th>MARKET TIER</th>
                    <th>PLATFORMS</th>
                    <th>LICENSING MODEL</th>
                    <th>ANNUAL SOFTWARE</th>
                    <th>IMPLEMENTATION EFFORT</th>
                    <th>TYPICAL TIMELINE</th>
                    <th>ADMIN FTE</th>
                    <th>3-YEAR TCO PROFILE</th>
                  </tr>
                </thead>
                <tbody>
                  {PRICING_TIMELINE_MATRIX.map((row) => (
                    <tr key={row.tier}>
                      <td>
                        <b>{row.tier}</b>
                      </td>
                      <td>{row.platforms}</td>
                      <td>{row.licenseModel}</td>
                      <td className="tabular-nums">{row.annualSoftwareBand}</td>
                      <td>{row.implementationEffort}</td>
                      <td className="tabular-nums">{row.typicalTimeline}</td>
                      <td className="tabular-nums">{row.dedicatedAdmins}</td>
                      <td className="tabular-nums">
                        <b>{row.threeYearTcoProfile}</b>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="ia-ack-note" style={{ marginTop: 12 }}>
              <CheckCircle2 size={15} />
              <span>
                Note: License bands are indicative 2026 market ranges for banking scoping; exact quotes
                depend on named user counts, regulatory content feeds, and NBE data residency hosting
                selections.
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
