"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  ClipboardCheck,
  Clock,
  Compass,
  Download,
  Edit3,
  FileSpreadsheet,
  Filter,
  GitBranch,
  History,
  Lock,
  Plus,
  Printer,
  RefreshCw,
  Scale,
  Search,
  Shield,
  Target,
  Trash2,
  X,
} from "lucide-react";
import {
  computeRiskRatingLabel,
  FRAMEWORK_CATEGORY_LABELS,
  ISO_31000_GUIDELINES,
  ISO_37000_PRINCIPLES,
  ISO_37301_GUIDELINES,
  type BiaRecord,
  type CosoObjectiveLink,
  type FrameworkCategory,
  type IecTechniqueRef,
  type Iso27005RiskRecord,
  type Iso37000CharterRecord,
  type Iso37301ObligationRecord,
  type NistAiRiskRecord,
  type RequirementStatus,
  type RiskAppetiteStatement,
  type RiskFrameworkDefinition,
  type RiskFrameworkId,
  type RiskFrameworkRequirement,
  type RiskFrameworksStoreState,
} from "@/lib/risk-frameworks-data";
import {
  RegisterRecordModal,
  RequirementAssessModal,
  type RfCollectionKey,
} from "./RiskFrameworksModals";

interface FrameworkSummary {
  frameworkId: RiskFrameworkId;
  totalRequirements: number;
  applicableCount: number;
  assessedCount: number;
  implementedCount: number;
  partialCount: number;
  inProgressCount: number;
  gapCount: number;
  notStartedCount: number;
  readinessPct: number;
  avgMaturity: number;
  registerCount: number;
}

interface RiskFrameworksApiResponse {
  definitions: RiskFrameworkDefinition[];
  techniques: IecTechniqueRef[];
  summaries: FrameworkSummary[];
  overview: {
    frameworkCount: number;
    totalRequirements: number;
    totalAssessed: number;
    totalImplemented: number;
    totalGaps: number;
    overallReadinessPct: number;
    totalRegisterRecords: number;
    activeBreaches: number;
    criticalIso27005: number;
    biaMisaligned: number;
    highRiskAi: number;
    enterpriseRisksCount: number;
    itGrcControlTestsCount: number;
    bcpDrPlansCount: number;
  };
  state: RiskFrameworksStoreState;
}

interface Props {
  apiBase: string;
  token: string;
  canEdit: boolean;
  canDelete: boolean;
  onNavigate?: (view: string) => void;
  onNotify?: (msg: string) => void;
}

type ActiveTab = "OVERVIEW" | RiskFrameworkId | "COMPARE" | "AUDIT";

const FRAMEWORK_COLLECTION: Record<RiskFrameworkId, RfCollectionKey> = {
  ISO_31000: "appetiteStatements",
  IEC_31010: "techniqueAssessments",
  COSO_ERM: "cosoObjectives",
  ISO_27005: "iso27005Risks",
  ISO_22301: "biaRecords",
  NIST_AI_RMF: "aiRiskRecords",
  ISO_37000: "iso37000Charter",
  ISO_37301: "iso37301Obligations",
};

const FRAMEWORK_REGISTER_LABEL: Record<RiskFrameworkId, string> = {
  ISO_31000: "Risk Appetite Matrix",
  IEC_31010: "Applied Assessment Log",
  COSO_ERM: "Strategy & Risk Linkages",
  ISO_27005: "ATVC Risk Register",
  ISO_22301: "Business Impact Analysis",
  NIST_AI_RMF: "AI System Risk Register",
  ISO_37000: "Governance Charter & Mandate Register",
  ISO_37301: "Compliance Obligations & KCI Register",
};

function fwIcon(id: RiskFrameworkId, size = 17) {
  switch (id) {
    case "ISO_31000":
      return <Shield size={size} />;
    case "IEC_31010":
      return <GitBranch size={size} />;
    case "COSO_ERM":
      return <Target size={size} />;
    case "ISO_27005":
      return <Lock size={size} />;
    case "ISO_22301":
      return <Clock size={size} />;
    case "NIST_AI_RMF":
      return <BrainCircuit size={size} />;
    case "ISO_37000":
      return <Scale size={size} />;
    case "ISO_37301":
      return <ClipboardCheck size={size} />;
  }
}

function statusLabel(raw: string): string {
  return raw
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function toneClass(raw: string): string {
  const s = raw.toUpperCase();
  if (
    ["IMPLEMENTED", "WITHIN_APPETITE", "ON_TRACK", "PASS", "VERIFIED", "ACCEPTED", "CLOSED", "COMPLETED", "REVIEWED", "DOCUMENTED", "ON_PREM_ET", "ACTIVE", "COMPLIANT"].includes(s)
  ) {
    return "rf-tone-good";
  }
  if (
    ["GAP", "BREACHED", "OFF_TRACK", "FAIL", "CRITICAL", "UNACCEPTABLE", "ISSUE_FOUND", "OPAQUE", "NONE", "SEVERE", "NON_COMPLIANT"].includes(s)
  ) {
    return "rf-tone-bad";
  }
  if (
    ["PARTIAL", "NEAR_LIMIT", "AT_RISK", "HIGH", "PASS_WITH_GAPS", "IN_PROGRESS", "TESTING", "PENDING_ACCEPTANCE", "CROSS_BORDER_REVIEW", "UNDER_REVIEW"].includes(s)
  ) {
    return "rf-tone-warn";
  }
  return "rf-tone-muted";
}

function csvEscape(val: unknown): string {
  const s = String(val ?? "");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function triggerCsvDownload(filename: string, headers: string[], rows: unknown[][]) {
  const lines = [headers.map(csvEscape).join(","), ...rows.map((r) => r.map(csvEscape).join(","))];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

type ComplianceFilter =
  | "ALL"
  | "COMPLIANT"
  | "PARTIAL"
  | "NEEDS_FOCUS"
  | "NOT_STARTED"
  | "HAS_GAPS"
  | "HAS_ESCALATIONS";

type IsoGuideTab = "PRINCIPLES" | "FRAMEWORK" | "PROCESS" | "REFERENCE";

export default function RiskFrameworksWorkspace({
  apiBase,
  token,
  canEdit,
  canDelete,
  onNavigate,
  onNotify,
}: Props) {
  const [data, setData] = useState<RiskFrameworksApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<ActiveTab>("OVERVIEW");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | FrameworkCategory>("ALL");
  const [complianceFilter, setComplianceFilter] = useState<ComplianceFilter>("ALL");
  const [clauseStatusFilter, setClauseStatusFilter] = useState<"ALL" | RequirementStatus>("ALL");
  const [isoGuideTab, setIsoGuideTab] = useState<IsoGuideTab>("PRINCIPLES");
  const [isoGuideOpen, setIsoGuideOpen] = useState(true);
  const [techPhaseFilter, setTechPhaseFilter] = useState("ALL");
  const [techApproachFilter, setTechApproachFilter] = useState("ALL");

  const [assessTarget, setAssessTarget] = useState<RiskFrameworkRequirement | null>(null);
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Record<string, unknown> | null>(null);
  const [presetTech, setPresetTech] = useState<IecTechniqueRef | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    collection: RfCollectionKey;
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
    setError("");
    try {
      const res = await fetch(`${apiBase}/risk-frameworks`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        cache: "no-store",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || `Unable to load frameworks (${res.status}).`);
      }
      const json = (await res.json()) as RiskFrameworksApiResponse;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load risk frameworks.");
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(`${apiBase}/risk-frameworks`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          cache: "no-store",
        });
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.message || `Unable to load frameworks (${res.status}).`);
        }
        const json = (await res.json()) as RiskFrameworksApiResponse;
        if (active) {
          setData(json);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load risk frameworks.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [apiBase, token]);

  const handleSaveRequirement = async (id: string, payload: Record<string, unknown>) => {
    const res = await fetch(`${apiBase}/risk-frameworks/requirements/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: authHeaders,
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.message || "Failed to save assessment.");
    }
    await fetchData();
    onNotify?.("Framework requirement assessment saved.");
  };

  const handleSaveRecord = async (
    collection: RfCollectionKey,
    payload: Record<string, unknown>,
    id?: number
  ) => {
    const res = await fetch(`${apiBase}/risk-frameworks/records`, {
      method: id ? "PATCH" : "POST",
      headers: authHeaders,
      body: JSON.stringify(id ? { collection, id, data: payload } : { collection, data: payload }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.message || "Failed to save register record.");
    }
    await fetchData();
    onNotify?.(id ? "Record updated." : "Record added to production register.");
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    const res = await fetch(
      `${apiBase}/risk-frameworks/records?collection=${encodeURIComponent(pendingDelete.collection)}&id=${pendingDelete.id}`,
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

  const exportCurrentCsv = () => {
    if (!data) return;
    const today = new Date().toISOString().slice(0, 10);
    if (activeTab === "OVERVIEW" || activeTab === "COMPARE") {
      triggerCsvDownload(
        `hijra-risk-frameworks-summary-${today}.csv`,
        ["Code", "Standard", "Scope", "Readiness %", "Assessed", "Total", "Gaps", "Avg Maturity", "Register Records"],
        data.definitions.map((d) => {
          const s = data.summaries.find((x) => x.frameworkId === d.id)!;
          return [d.code, d.name, d.shortTitle, s.readinessPct, s.assessedCount, s.applicableCount, s.gapCount, s.avgMaturity, s.registerCount];
        })
      );
      return;
    }
    if (activeTab === "AUDIT") {
      triggerCsvDownload(
        `hijra-risk-frameworks-audit-${today}.csv`,
        ["Timestamp", "Actor", "Role", "Framework", "Action", "Target", "Summary"],
        data.state.auditLog.map((e) => [e.timestamp, e.actor, e.actorRole, e.frameworkId, e.action, e.targetRef, e.summary])
      );
      return;
    }
    const reqs = data.state.requirements.filter((r) => r.frameworkId === activeTab);
    triggerCsvDownload(
      `hijra-${activeTab.toLowerCase()}-assessment-${today}.csv`,
      ["Section", "Clause", "Title", "Status", "Maturity (0-5)", "Owner", "Target Date", "Evidence Ref", "Reviewer", "Notes", "Updated By"],
      reqs.map((r) => [r.section, r.clauseRef, r.title, r.status, r.maturityLevel, r.owner, r.targetDate, r.evidenceRef, r.reviewerName, r.notes, r.updatedBy])
    );
  };

  const activeDef =
    activeTab !== "OVERVIEW" && activeTab !== "COMPARE" && activeTab !== "AUDIT"
      ? data?.definitions.find((d) => d.id === activeTab) ?? null
      : null;

  const activeSummary = activeDef
    ? data?.summaries.find((s) => s.frameworkId === activeDef.id) ?? null
    : null;

  const getFrameworkEscalationCount = useCallback(
    (id: RiskFrameworkId): number => {
      if (!data) return 0;
      if (id === "ISO_31000") {
        return data.state.appetiteStatements.filter((r) => r.currentStatus === "BREACHED").length;
      }
      if (id === "ISO_27005") {
        return data.state.iso27005Risks.filter(
          (r) => r.residualScore >= 15 || r.inherentScore >= 15
        ).length;
      }
      if (id === "ISO_22301") {
        return data.state.biaRecords.filter((r) => r.rtoHours > r.mtpdHours).length;
      }
      if (id === "NIST_AI_RMF") {
        return data.state.aiRiskRecords.filter(
          (r) => r.riskTier === "HIGH" || r.riskTier === "UNACCEPTABLE"
        ).length;
      }
      if (id === "COSO_ERM") {
        return data.state.cosoObjectives.filter((r) => r.alignmentStatus === "OFF_TRACK").length;
      }
      if (id === "ISO_37000") {
        return (data.state.iso37000Charter || []).filter((r) => r.status === "GAP").length;
      }
      if (id === "ISO_37301") {
        return (data.state.iso37301Obligations || []).filter((r) => r.complianceStatus === "NON_COMPLIANT").length;
      }
      return 0;
    },
    [data]
  );

  const filteredDefinitions = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.definitions.filter((def) => {
      if (categoryFilter !== "ALL" && def.category !== categoryFilter) return false;
      const summary = data.summaries.find((s) => s.frameworkId === def.id);
      if (complianceFilter !== "ALL" && summary) {
        if (complianceFilter === "COMPLIANT" && summary.readinessPct < 80) return false;
        if (
          complianceFilter === "PARTIAL" &&
          (summary.readinessPct < 40 || summary.readinessPct >= 80)
        ) {
          return false;
        }
        if (
          complianceFilter === "NEEDS_FOCUS" &&
          (summary.readinessPct <= 0 || summary.readinessPct >= 40)
        ) {
          return false;
        }
        if (complianceFilter === "NOT_STARTED" && summary.assessedCount > 0) return false;
        if (complianceFilter === "HAS_GAPS" && summary.gapCount === 0) return false;
        if (complianceFilter === "HAS_ESCALATIONS" && getFrameworkEscalationCount(def.id) === 0) {
          return false;
        }
      }
      if (!q) return true;
      return (
        def.name.toLowerCase().includes(q) ||
        def.code.toLowerCase().includes(q) ||
        def.shortTitle.toLowerCase().includes(q) ||
        def.tagline.toLowerCase().includes(q) ||
        def.regulatoryAlignment.toLowerCase().includes(q) ||
        FRAMEWORK_CATEGORY_LABELS[def.category].toLowerCase().includes(q)
      );
    });
  }, [data, search, categoryFilter, complianceFilter, getFrameworkEscalationCount]);

  const activeReqs = useMemo(() => {
    if (!data || !activeDef) return [];
    const q = search.trim().toLowerCase();
    return data.state.requirements
      .filter((r) => r.frameworkId === activeDef.id)
      .filter((r) => clauseStatusFilter === "ALL" || r.status === clauseStatusFilter)
      .filter(
        (r) =>
          !q ||
          r.title.toLowerCase().includes(q) ||
          r.clauseRef.toLowerCase().includes(q) ||
          r.section.toLowerCase().includes(q) ||
          r.owner.toLowerCase().includes(q)
      );
  }, [data, activeDef, search, clauseStatusFilter]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    categoryFilter !== "ALL" ||
    complianceFilter !== "ALL" ||
    clauseStatusFilter !== "ALL";

  const clearAllFilters = () => {
    setSearch("");
    setCategoryFilter("ALL");
    setComplianceFilter("ALL");
    setClauseStatusFilter("ALL");
  };

  const filteredTechniques = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.techniques.filter((t) => {
      if (techPhaseFilter !== "ALL" && !t.phases.includes(techPhaseFilter as "IDENTIFY" | "ANALYZE" | "EVALUATE")) return false;
      if (techApproachFilter !== "ALL" && t.approach !== techApproachFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.bankingUseCases.some((u) => u.toLowerCase().includes(q))
      );
    });
  }, [data, search, techPhaseFilter, techApproachFilter]);

  const openCreateModal = (tech?: IecTechniqueRef) => {
    setEditingRecord(null);
    setPresetTech(tech ?? null);
    setRecordModalOpen(true);
  };

  const openEditModal = (row: Record<string, unknown>) => {
    setPresetTech(null);
    setEditingRecord(row);
    setRecordModalOpen(true);
  };

  if (loading && !data) {
    return (
      <div className="rf-root">
        <div className="rf-skel" style={{ height: 68 }} />
        <div className="rf-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rf-skel" style={{ height: 170 }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rf-root">
      <div className="rf-head">
        <div>
          <div className="rf-kicker">Enterprise GRC Governance · Eight Core Standards</div>
          <h2 className="rf-title">Risk, Governance &amp; Compliance Frameworks Hub</h2>
          <p className="rf-sub">
            Operationalize ISO 37000, ISO 31000, ISO 37301, IEC 31010, COSO ERM, ISO/IEC 27005, ISO 22301, and NIST AI RMF in one bank-ready workspace with live registers, clause assessments, and audit trail logging.
          </p>
        </div>
        <div className="rf-actions no-print">
          <button type="button" onClick={() => void fetchData()} className="secondary">
            <RefreshCw size={13} /> Refresh
          </button>
          <button type="button" onClick={exportCurrentCsv} className="secondary">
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
          <button type="button" onClick={() => void fetchData()} className="mini-btn">
            Retry
          </button>
        </div>
      )}

      <div className="rf-tabs no-print">
        {(
          [
            { key: "OVERVIEW", label: "Overview" },
            { key: "ISO_37000", label: "ISO 37000" },
            { key: "ISO_31000", label: "ISO 31000" },
            { key: "ISO_37301", label: "ISO 37301" },
            { key: "IEC_31010", label: "IEC 31010" },
            { key: "COSO_ERM", label: "COSO ERM" },
            { key: "ISO_27005", label: "ISO/IEC 27005" },
            { key: "ISO_22301", label: "ISO 22301" },
            { key: "NIST_AI_RMF", label: "NIST AI RMF" },
            { key: "COMPARE", label: "Compare Matrix" },
            { key: "AUDIT", label: "Audit Trail" },
          ] as { key: ActiveTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setActiveTab(tab.key);
              setSearch("");
              setClauseStatusFilter("ALL");
            }}
            className={`rf-tab ${activeTab === tab.key ? "active" : ""}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {data && activeTab !== "AUDIT" && (
        <div className="rf-filter-bar no-print" role="region" aria-label="Framework category and compliance filters">
          <div className="rf-filter-controls">
            <span className="rf-filter-label">
              <Filter size={12} /> Filter
            </span>
            <div className="rf-search">
              <Search size={13} />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  activeDef
                    ? `Search ${activeDef.code} clauses & records...`
                    : "Search frameworks, standards, regulators..."
                }
              />
            </div>

            {!activeDef && (
              <>
                <select
                  aria-label="Filter by framework category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as "ALL" | FrameworkCategory)}
                  className="rf-select"
                >
                  <option value="ALL">All Categories</option>
                  {(Object.keys(FRAMEWORK_CATEGORY_LABELS) as FrameworkCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {FRAMEWORK_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by compliance status"
                  value={complianceFilter}
                  onChange={(e) => setComplianceFilter(e.target.value as ComplianceFilter)}
                  className="rf-select"
                >
                  <option value="ALL">All Compliance Levels</option>
                  <option value="COMPLIANT">Compliant (≥80%)</option>
                  <option value="PARTIAL">Partial (40–79%)</option>
                  <option value="NEEDS_FOCUS">Needs Focus (1–39%)</option>
                  <option value="NOT_STARTED">Not Started (0%)</option>
                  <option value="HAS_GAPS">Has Open Gaps</option>
                  <option value="HAS_ESCALATIONS">Has Escalations</option>
                </select>
              </>
            )}

            {activeDef && (
              <select
                aria-label="Filter clauses by compliance status"
                value={clauseStatusFilter}
                onChange={(e) => setClauseStatusFilter(e.target.value as "ALL" | RequirementStatus)}
                className="rf-select"
              >
                <option value="ALL">All Clause Statuses</option>
                <option value="IMPLEMENTED">Implemented</option>
                <option value="PARTIAL">Partially Implemented</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="GAP">Gap Identified</option>
                <option value="NOT_STARTED">Not Started</option>
                <option value="NOT_APPLICABLE">Not Applicable</option>
              </select>
            )}
          </div>

          <div className="rf-filter-meta tabular-nums">
            <span>
              {activeDef ? (
                <>
                  Showing <strong>{activeReqs.length}</strong> of{" "}
                  {data.state.requirements.filter((r) => r.frameworkId === activeDef.id).length} clauses
                </>
              ) : (
                <>
                  Showing <strong>{filteredDefinitions.length}</strong> of {data.definitions.length} standards
                </>
              )}
            </span>
            {hasActiveFilters && (
              <button type="button" onClick={clearAllFilters} className="rf-filter-clear">
                <X size={12} /> Clear
              </button>
            )}
          </div>
        </div>
      )}

      {data && activeTab === "OVERVIEW" && (
        <motion.div
          key="rf-overview"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          <div className="rf-kpis">
            <div className="rf-kpi">
              <div className="rf-kpi-label">Overall Readiness</div>
              <div className="rf-kpi-value tabular-nums">{data.overview.overallReadinessPct}%</div>
              <div className="rf-kpi-sub tabular-nums">
                {data.overview.totalAssessed} of {data.overview.totalRequirements} clauses assessed
              </div>
            </div>
            <div className="rf-kpi">
              <div className="rf-kpi-label">Implemented / Gaps</div>
              <div className="rf-kpi-value tabular-nums">
                {data.overview.totalImplemented}
                <span className="rf-tone-bad" style={{ fontSize: 15, marginLeft: 8 }}>
                  / {data.overview.totalGaps} gaps
                </span>
              </div>
              <div className="rf-kpi-sub">Across 8 active standards</div>
            </div>
            <div className="rf-kpi">
              <div className="rf-kpi-label">Framework Register Records</div>
              <div className="rf-kpi-value tabular-nums">{data.overview.totalRegisterRecords}</div>
              <div className="rf-kpi-sub tabular-nums">
                {data.overview.enterpriseRisksCount} enterprise risks linked
              </div>
            </div>
            <div className="rf-kpi">
              <div className="rf-kpi-label">Governance Escalations</div>
              <div className="rf-kpi-value tabular-nums">
                {data.overview.activeBreaches +
                  data.overview.criticalIso27005 +
                  data.overview.biaMisaligned +
                  data.overview.highRiskAi}
              </div>
              <div className="rf-kpi-sub tabular-nums">
                {data.overview.activeBreaches} appetite breaches · {data.overview.biaMisaligned} RTO&gt;MTPD
              </div>
            </div>
          </div>

          {filteredDefinitions.length === 0 ? (
            <div className="rf-empty">
              <b>No risk frameworks match your active filters</b>
              <p>Adjust your search keyword, category, or compliance filter to view all eight standards.</p>
              <button type="button" onClick={clearAllFilters} className="secondary" style={{ marginTop: 12 }}>
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="rf-grid">
              {filteredDefinitions.map((def) => {
                const s = data.summaries.find((x) => x.frameworkId === def.id)!;
                const esc = getFrameworkEscalationCount(def.id);
                return (
                  <div key={def.id} className="rf-card">
                    <div>
                      <div className="rf-card-top">
                        <div className="rf-meta">
                          <span>{def.code}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{FRAMEWORK_CATEGORY_LABELS[def.category]}</span>
                        </div>
                        <span style={{ color: "#64748b" }}>{fwIcon(def.id)}</span>
                      </div>
                      <h3 className="rf-card-title">{def.shortTitle}</h3>
                      <p className="rf-card-desc">{def.tagline}</p>

                      <div className="rf-prog-head">
                        <span>Readiness</span>
                        <b className="tabular-nums">
                          {s.readinessPct}% · Maturity {s.avgMaturity}/5
                        </b>
                      </div>
                      <div className="rf-prog-track">
                        <div className="rf-prog-fill" style={{ width: `${s.readinessPct}%` }} />
                      </div>

                      <div className="rf-card-stats tabular-nums">
                        <span>{s.assessedCount}/{s.applicableCount} clauses assessed</span>
                        <span aria-hidden="true"> · </span>
                        <span>{s.registerCount} live records</span>
                        {s.gapCount > 0 && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="rf-tone-bad">{s.gapCount} gaps</span>
                          </>
                        )}
                        {esc > 0 && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="rf-tone-warn">{esc} escalations</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="rf-card-foot">
                      <span className="rf-card-owner">{def.keyOwnerRole}</span>
                      <button type="button" onClick={() => setActiveTab(def.id)} className="rf-link">
                        Open workspace <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="rf-ref-strip">
            <div className="rf-ref-strip-copy">
              <strong>ISO 31000:2018 Enterprise Risk Management Guidelines &amp; Reference Notes</strong>
              <p>
                Review the 8 core principles (Cl. 4), 6 framework elements (Cl. 5), 6 process stages (Cl. 6), and companion standards (ISO Guide 73, IEC 31010, ISO/IEC 27005, ISO 22301, NBE, IFSB-1).
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveTab("ISO_31000");
                setIsoGuideOpen(true);
              }}
              className="secondary no-print"
            >
              <BookOpen size={13} /> Open Guidelines
            </button>
          </div>

          {onNavigate && (
            <div className="rf-connected no-print">
              <span>
                <strong style={{ color: "#0f172a" }}>Connected bank registers: </strong>
                Link framework findings directly into live Risk, IT Control Testing, and DR modules.
              </span>
              <div className="rf-tools">
                {[
                  { label: "Enterprise Risk", view: "Enterprise Risk" },
                  { label: "IT Control Testing", view: "IT Control Testing" },
                  { label: "BCP / DR Plans", view: "BCP / DR" },
                  { label: "Internal Audit", view: "Internal Audit" },
                ].map((link) => (
                  <button key={link.label} type="button" onClick={() => onNavigate(link.view)} className="mini-btn" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    {link.label} <ArrowRight size={11} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {data && activeDef && activeSummary && (
        <motion.div
          key={`rf-${activeDef.id}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          <div className="rf-banner">
            <div className="rf-banner-top">
              <div style={{ maxWidth: 740 }}>
                <div className="rf-meta">
                  <span>{activeDef.name}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{activeDef.reviewCadence}</span>
                  <span aria-hidden="true"> · </span>
                  <span>Owner: {activeDef.keyOwnerRole}</span>
                </div>
                <h3 className="rf-title" style={{ fontSize: 20, marginTop: 4 }}>{activeDef.shortTitle}</h3>
                <p className="rf-sub">{activeDef.purpose}</p>
                <div className="rf-meta" style={{ marginTop: 8 }}>
                  <strong style={{ color: "#334155" }}>Regulatory alignment: </strong>
                  {activeDef.regulatoryAlignment}
                </div>
              </div>
              <div className="rf-banner-score tabular-nums">
                <span className="rf-meta">Readiness</span>
                <strong>{activeSummary.readinessPct}%</strong>
                <span className="rf-meta">
                  Maturity {activeSummary.avgMaturity}/5 · {activeSummary.gapCount} gaps
                </span>
              </div>
            </div>
            <div className="rf-lifecycle">
              <b>Lifecycle:</b>
              {activeDef.lifecyclePhases.map((phase, idx) => (
                <React.Fragment key={phase}>
                  {idx > 0 && <span aria-hidden="true" style={{ color: "#94a3b8" }}>→</span>}
                  <span>{phase}</span>
                </React.Fragment>
              ))}
            </div>
          </div>

          {activeDef.id === "ISO_31000" && (
            <div className="rf-panel">
              <div className="rf-panel-head">
                <div>
                  <h4 style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                    <BookOpen size={15} color="#182e4b" />
                    ISO 31000:2018 Guidelines &amp; Standard Reference Notes
                  </h4>
                  <p>
                    {ISO_31000_GUIDELINES.standardHeader.statusNote}
                  </p>
                </div>
                <div className="rf-tools no-print">
                  <button
                    type="button"
                    onClick={() => setIsoGuideOpen((v) => !v)}
                    className="mini-btn"
                  >
                    {isoGuideOpen ? "Collapse Reference" : "Expand Reference"}
                  </button>
                </div>
              </div>

              {isoGuideOpen && (
                <>
                  <div className="rf-guide-intro">
                    <div className="rf-guide-meta">
                      <strong>{ISO_31000_GUIDELINES.standardHeader.designation}</strong>
                      <span aria-hidden="true"> · </span>
                      <span>{ISO_31000_GUIDELINES.standardHeader.title}</span>
                    </div>
                    <div>
                      <strong>Core purpose: </strong>
                      {ISO_31000_GUIDELINES.standardHeader.corePrinciple}
                    </div>
                    <div>
                      <strong>Banking scope: </strong>
                      {ISO_31000_GUIDELINES.standardHeader.scopeNote}
                    </div>
                    <div>
                      <strong>Three Lines alignment: </strong>
                      {ISO_31000_GUIDELINES.standardHeader.threeLinesNote}
                    </div>
                  </div>

                  <div className="rf-subtabs no-print" role="tablist" aria-label="ISO 31000 guideline sections">
                    {(
                      [
                        { key: "PRINCIPLES", label: "Principles (Cl. 4)" },
                        { key: "FRAMEWORK", label: "Framework (Cl. 5)" },
                        { key: "PROCESS", label: "Process (Cl. 6)" },
                        { key: "REFERENCE", label: "Reference Notes & Standards" },
                      ] as { key: IsoGuideTab; label: string }[]
                    ).map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        role="tab"
                        aria-selected={isoGuideTab === t.key}
                        onClick={() => setIsoGuideTab(t.key)}
                        className={`rf-subtab ${isoGuideTab === t.key ? "active" : ""}`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {isoGuideTab !== "REFERENCE" ? (
                    <div className="rf-guide-grid">
                      {(isoGuideTab === "PRINCIPLES"
                        ? ISO_31000_GUIDELINES.principles
                        : isoGuideTab === "FRAMEWORK"
                          ? ISO_31000_GUIDELINES.frameworkElements
                          : ISO_31000_GUIDELINES.processStages
                      ).map((item) => (
                        <div key={item.ref} className="rf-guide-card">
                          <div className="rf-guide-card-head">
                            <h5>{item.title}</h5>
                            <span className="rf-mono">Cl. {item.ref}</span>
                          </div>
                          <p>{item.guidance}</p>
                          <div className="rf-guide-check">
                            <b>Banking checkpoint: </b>
                            {item.bankingCheckpoint}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rf-table-wrap">
                      <table className="rf-table" style={{ minWidth: 680 }}>
                        <thead>
                          <tr>
                            <th>Standard / Guideline</th>
                            <th>Role</th>
                            <th>Title</th>
                            <th>Reference Note for Banking Teams</th>
                          </tr>
                        </thead>
                        <tbody>
                          {ISO_31000_GUIDELINES.referenceNotes.map((note) => (
                            <tr key={note.code}>
                              <td className="rf-mono">{note.code}</td>
                              <td>{note.role}</td>
                              <td><strong>{note.title}</strong></td>
                              <td>{note.detail}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeDef.id === "ISO_37000" && (
            <div className="rf-panel">
              <div className="rf-panel-head">
                <div>
                  <h4 style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                    <Scale size={15} color="#182e4b" />
                    ISO 37000:2021 — 11 Principles of Governance
                  </h4>
                  <p>Board direction, accountability, ethics, data-driven decisions, and long-term banking viability.</p>
                </div>
              </div>
              <div className="rf-guide-grid">
                {ISO_37000_PRINCIPLES.map((item) => (
                  <div key={item.ref} className="rf-guide-card">
                    <div className="rf-guide-card-head">
                      <h5>{item.title}</h5>
                      <span className="rf-mono">{item.ref}</span>
                    </div>
                    <p>{item.guidance}</p>
                    <div className="rf-guide-check">
                      <b>Banking checkpoint: </b>
                      {item.bankingCheckpoint}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeDef.id === "ISO_37301" && (
            <div className="rf-panel">
              <div className="rf-panel-head">
                <div>
                  <h4 style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                    <ClipboardCheck size={15} color="#182e4b" />
                    ISO 37301:2021 — Compliance Management System Guidelines
                  </h4>
                  <p>Certifiable CMS lifecycle connecting obligations, controls, KCIs, speak-up channels, and investigations.</p>
                </div>
              </div>
              <div className="rf-guide-grid">
                {ISO_37301_GUIDELINES.map((item) => (
                  <div key={item.ref} className="rf-guide-card">
                    <div className="rf-guide-card-head">
                      <h5>{item.title}</h5>
                      <span className="rf-mono">{item.ref}</span>
                    </div>
                    <p>{item.guidance}</p>
                    <div className="rf-guide-check">
                      <b>Banking checkpoint: </b>
                      {item.bankingCheckpoint}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeDef.id === "IEC_31010" && (
            <div className="rf-panel">
              <div className="rf-panel-head">
                <div>
                  <h4>Technique Selection Library ({filteredTechniques.length} methods)</h4>
                  <p>Filter by phase or analytical rigor, then click Log Assessment to launch a documented assessment record.</p>
                </div>
                <div className="rf-tools no-print">
                  <select aria-label="Filter by phase" value={techPhaseFilter} onChange={(e) => setTechPhaseFilter(e.target.value)} className="rf-select">
                    <option value="ALL">All Phases</option>
                    <option value="IDENTIFY">Identify</option>
                    <option value="ANALYZE">Analyze</option>
                    <option value="EVALUATE">Evaluate</option>
                  </select>
                  <select aria-label="Filter by approach" value={techApproachFilter} onChange={(e) => setTechApproachFilter(e.target.value)} className="rf-select">
                    <option value="ALL">All Approaches</option>
                    <option value="QUALITATIVE">Qualitative</option>
                    <option value="SEMI_QUANTITATIVE">Semi-Quantitative</option>
                    <option value="QUANTITATIVE">Quantitative</option>
                    <option value="HYBRID">Hybrid</option>
                  </select>
                </div>
              </div>
              <div className="rf-table-wrap">
                <table className="rf-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Technique</th>
                      <th>Approach</th>
                      <th>Complexity / Data</th>
                      <th>Primary Banking Use Cases</th>
                      <th className="rf-act no-print">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTechniques.map((t) => (
                      <tr key={t.code}>
                        <td className="rf-mono">{t.code}</td>
                        <td>
                          <strong>{t.name}</strong>
                          <small>{t.strength}</small>
                        </td>
                        <td>{statusLabel(t.approach)}</td>
                        <td>{statusLabel(t.complexity)} / {statusLabel(t.dataNeed)}</td>
                        <td>{t.bankingUseCases.join(" · ")}</td>
                        <td className="rf-act no-print">
                          {canEdit && (
                            <button type="button" onClick={() => openCreateModal(t)} className="mini-btn">
                              Log Assessment
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="rf-panel">
            <div className="rf-panel-head">
              <div>
                <h4>{FRAMEWORK_REGISTER_LABEL[activeDef.id]}</h4>
                <p>Production register — starts empty until your team records live bank entries.</p>
              </div>
              <div className="rf-tools no-print">
                {canEdit && (
                  <button type="button" onClick={() => openCreateModal()} className="primary rf-btn-navy">
                    <Plus size={13} /> Add Record
                  </button>
                )}
              </div>
            </div>
            {renderFrameworkRegister({
              frameworkId: activeDef.id,
              state: data.state,
              search,
              canEdit,
              canDelete,
              onEdit: openEditModal,
              onDelete: (collection, id, label) => setPendingDelete({ collection, id, label }),
              onAdd: () => openCreateModal(),
            })}
          </div>

          <div className="rf-panel">
            <div className="rf-panel-head">
              <div>
                <h4>Clause &amp; Principle Readiness Assessment ({activeReqs.length})</h4>
                <p>Record current status, maturity (0–5), evidence reference, and accountable owner for audit readiness.</p>
              </div>
            </div>
            <div className="rf-table-wrap">
              <table className="rf-table">
                <thead>
                  <tr>
                    <th>Clause</th>
                    <th>Requirement</th>
                    <th>Status</th>
                    <th className="rf-num">Maturity</th>
                    <th>Owner</th>
                    <th>Evidence</th>
                    <th className="rf-act no-print">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {activeReqs.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: "center", padding: "26px 14px", color: "#64748b" }}>
                        No clauses match the current search or status filter.{" "}
                        <button type="button" onClick={clearAllFilters} className="rf-filter-clear" style={{ display: "inline-flex" }}>
                          Reset filters
                        </button>
                      </td>
                    </tr>
                  ) : (
                    activeReqs.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <span className="rf-mono">{r.clauseRef}</span>
                          <small>{r.section}</small>
                        </td>
                        <td>
                          <strong>{r.title}</strong>
                          <small>{r.description}</small>
                        </td>
                        <td className={toneClass(r.status)}>{statusLabel(r.status)}</td>
                        <td className="rf-num tabular-nums">{r.maturityLevel}/5</td>
                        <td>{r.owner || "—"}</td>
                        <td>{r.evidenceRef || "—"}</td>
                        <td className="rf-act no-print">
                          <button type="button" onClick={() => setAssessTarget(r)} className="mini-btn">
                            {canEdit ? "Assess" : "View"}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>
      )}

      {data && activeTab === "COMPARE" && (
        <div className="rf-panel">
          <div className="rf-panel-head">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Compass size={16} color="#182e4b" />
              <h3>Cross-Framework Banking Comparison Matrix</h3>
            </div>
          </div>
          <div className="rf-table-wrap">
            <table className="rf-table" style={{ minWidth: 900 }}>
              <thead>
                <tr>
                  <th>Framework</th>
                  <th>Category</th>
                  <th>Focus</th>
                  <th>Primary Banking Scope</th>
                  <th>Regulatory Alignment</th>
                  <th>Core Outputs</th>
                  <th className="rf-num">Readiness</th>
                  <th className="rf-num">Records</th>
                </tr>
              </thead>
              <tbody>
                {filteredDefinitions.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", padding: "26px 14px", color: "#64748b" }}>
                      No frameworks match your current filters.{" "}
                      <button type="button" onClick={clearAllFilters} className="rf-filter-clear" style={{ display: "inline-flex" }}>
                        Reset filters
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredDefinitions.map((d) => {
                    const s = data.summaries.find((x) => x.frameworkId === d.id)!;
                    return (
                      <tr key={d.id}>
                        <td>
                          <strong>{d.name}</strong>
                          <small>{d.keyOwnerRole}</small>
                        </td>
                        <td>{FRAMEWORK_CATEGORY_LABELS[d.category]}</td>
                        <td>{d.shortTitle}</td>
                        <td>{d.bankingScope}</td>
                        <td>{d.regulatoryAlignment}</td>
                        <td>{d.primaryOutputs.join(" · ")}</td>
                        <td className="rf-num tabular-nums"><strong>{s.readinessPct}%</strong></td>
                        <td className="rf-num tabular-nums">{s.registerCount}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {data && activeTab === "AUDIT" && (
        <div className="rf-panel">
          <div className="rf-panel-head">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <History size={16} color="#182e4b" />
              <h3>Framework Governance Audit Trail ({data.state.auditLog.length})</h3>
            </div>
            <button type="button" onClick={exportCurrentCsv} className="secondary no-print">
              <FileSpreadsheet size={13} /> Export Log CSV
            </button>
          </div>
          {data.state.auditLog.length === 0 ? (
            <div className="rf-empty">
              <b>No governance activity recorded yet</b>
              <p>Clause assessments and register updates will appear here automatically.</p>
            </div>
          ) : (
            <div className="rf-table-wrap">
              <table className="rf-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Actor</th>
                    <th>Framework</th>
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
                        <span style={{ color: "#64748b" }}> · {statusLabel(e.actorRole)}</span>
                      </td>
                      <td>{e.frameworkId.replace(/_/g, " ")}</td>
                      <td style={{ fontWeight: 600 }}>{statusLabel(e.action)}</td>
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

      {assessTarget && (
        <RequirementAssessModal
          key={assessTarget.id}
          requirement={assessTarget}
          canEdit={canEdit}
          onClose={() => setAssessTarget(null)}
          onSave={handleSaveRequirement}
        />
      )}

      {data && activeDef && recordModalOpen && (
        <RegisterRecordModal
          key={`${activeDef.id}-${editingRecord ? String(editingRecord.id) : presetTech?.code || "new"}`}
          open={recordModalOpen}
          collection={FRAMEWORK_COLLECTION[activeDef.id]}
          editing={editingRecord}
          techniques={data.techniques}
          presetTechnique={presetTech}
          onClose={() => {
            setRecordModalOpen(false);
            setEditingRecord(null);
            setPresetTech(null);
          }}
          onSave={handleSaveRecord}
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
              <button type="button" onClick={() => setPendingDelete(null)} className="secondary">
                Cancel
              </button>
              <button type="button" onClick={() => void handleConfirmDelete()} className="primary rf-btn-danger">
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function renderFrameworkRegister({
  frameworkId,
  state,
  search,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
  onAdd,
}: {
  frameworkId: RiskFrameworkId;
  state: RiskFrameworksStoreState;
  search: string;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: (row: Record<string, unknown>) => void;
  onDelete: (collection: RfCollectionKey, id: number, label: string) => void;
  onAdd: () => void;
}) {
  const q = search.trim().toLowerCase();
  const collection = FRAMEWORK_COLLECTION[frameworkId];

  const emptyBlock = (label: string) => (
    <div className="rf-empty">
      <b>No {label} recorded yet</b>
      <p>Add your first live banking entry to start tracking operational posture.</p>
      {canEdit && (
        <button type="button" onClick={onAdd} className="primary rf-btn-navy" style={{ marginTop: 12 }}>
          <Plus size={13} /> Add First Entry
        </button>
      )}
    </div>
  );

  const rowActions = (row: Record<string, unknown>, label: string) => (
    <td className="rf-act no-print">
      {canEdit && (
        <button type="button" onClick={() => onEdit(row)} aria-label={`Edit ${label}`} className="rf-icon-btn">
          <Edit3 size={13} />
        </button>
      )}
      {canDelete && (
        <button type="button" onClick={() => onDelete(collection, Number(row.id), label)} aria-label={`Delete ${label}`} className="rf-icon-btn del">
          <Trash2 size={13} />
        </button>
      )}
    </td>
  );

  if (frameworkId === "ISO_31000") {
    const rows = state.appetiteStatements.filter(
      (r: RiskAppetiteStatement) => !q || r.domain.toLowerCase().includes(q) || r.statement.toLowerCase().includes(q)
    );
    if (rows.length === 0) return emptyBlock("risk appetite statements");
    return (
      <div className="rf-table-wrap">
        <table className="rf-table">
          <thead>
            <tr>
              <th>Domain</th>
              <th>Appetite Statement</th>
              <th>Metric / Limit</th>
              <th>Status</th>
              <th>Owner / Approved</th>
              <th className="rf-act no-print">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><strong>{r.domain}</strong></td>
                <td>{r.statement}</td>
                <td>
                  <div>{r.metricName || "—"}</div>
                  <small>{r.toleranceLimit}</small>
                </td>
                <td className={toneClass(r.currentStatus)}>{statusLabel(r.currentStatus)}</td>
                <td>
                  <div>{r.owner || "—"}</div>
                  <small className="tabular-nums">{r.boardApprovalDate || "Unapproved"}</small>
                </td>
                {rowActions(r as unknown as Record<string, unknown>, r.domain)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (frameworkId === "IEC_31010") {
    const rows = state.techniqueAssessments.filter(
      (r) => !q || r.techniqueName.toLowerCase().includes(q) || r.targetScope.toLowerCase().includes(q) || r.refCode.toLowerCase().includes(q)
    );
    if (rows.length === 0) return emptyBlock("applied technique assessments");
    return (
      <div className="rf-table-wrap">
        <table className="rf-table">
          <thead>
            <tr>
              <th>Ref</th>
              <th>Technique</th>
              <th>Target Scope</th>
              <th>Phase</th>
              <th className="rf-num">Findings</th>
              <th>Status</th>
              <th className="rf-act no-print">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="rf-mono">{r.refCode}</td>
                <td><strong>{r.techniqueCode} · {r.techniqueName}</strong></td>
                <td>{r.targetScope}</td>
                <td>{statusLabel(r.phase)}</td>
                <td className="rf-num tabular-nums">{r.findingsCount}</td>
                <td className={toneClass(r.status)}>{statusLabel(r.status)}</td>
                {rowActions(r as unknown as Record<string, unknown>, r.refCode)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (frameworkId === "COSO_ERM") {
    const rows = state.cosoObjectives.filter(
      (r: CosoObjectiveLink) => !q || r.strategicObjective.toLowerCase().includes(q) || r.keyRisk.toLowerCase().includes(q)
    );
    if (rows.length === 0) return emptyBlock("strategic objective linkages");
    return (
      <div className="rf-table-wrap">
        <table className="rf-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Strategic Objective</th>
              <th>KPI / Tolerance</th>
              <th>Primary Risk</th>
              <th>Alignment</th>
              <th className="rf-act no-print">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="rf-mono">{r.objCode}</td>
                <td>
                  <strong>{r.strategicObjective}</strong>
                  <small>{r.cosoComponent}</small>
                </td>
                <td>
                  <div>{r.kpiTarget || "—"}</div>
                  <small>{r.toleranceBand}</small>
                </td>
                <td>{r.keyRisk}</td>
                <td className={toneClass(r.alignmentStatus)}>{statusLabel(r.alignmentStatus)}</td>
                {rowActions(r as unknown as Record<string, unknown>, r.objCode)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (frameworkId === "ISO_27005") {
    const rows = state.iso27005Risks.filter(
      (r: Iso27005RiskRecord) => !q || r.assetName.toLowerCase().includes(q) || r.threatScenario.toLowerCase().includes(q) || r.refCode.toLowerCase().includes(q)
    );
    if (rows.length === 0) return emptyBlock("ISO/IEC 27005 risk records");
    return (
      <div className="rf-table-wrap">
        <table className="rf-table">
          <thead>
            <tr>
              <th>Ref</th>
              <th>Asset &amp; Criticality</th>
              <th>Threat / Vulnerability</th>
              <th className="rf-num">Inherent</th>
              <th className="rf-num">Residual</th>
              <th>Treatment / Status</th>
              <th className="rf-act no-print">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="rf-mono">{r.refCode}</td>
                <td>
                  <strong>{r.assetName}</strong>
                  <small>{statusLabel(r.assetCriticality)}</small>
                </td>
                <td>
                  <div>{r.threatScenario}</div>
                  {r.vulnerability && <small>{r.vulnerability}</small>}
                </td>
                <td className={`rf-num tabular-nums ${toneClass(computeRiskRatingLabel(r.inherentScore))}`}>
                  {r.inherentScore} ({statusLabel(computeRiskRatingLabel(r.inherentScore))})
                </td>
                <td className={`rf-num tabular-nums ${toneClass(computeRiskRatingLabel(r.residualScore))}`}>
                  {r.residualScore} ({statusLabel(computeRiskRatingLabel(r.residualScore))})
                </td>
                <td>
                  <div>{statusLabel(r.treatmentOption)}</div>
                  <small className={toneClass(r.acceptanceStatus)}>{statusLabel(r.acceptanceStatus)}</small>
                </td>
                {rowActions(r as unknown as Record<string, unknown>, r.refCode)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (frameworkId === "ISO_22301") {
    const rows = state.biaRecords.filter(
      (r: BiaRecord) => !q || r.processName.toLowerCase().includes(q) || r.businessUnit.toLowerCase().includes(q)
    );
    if (rows.length === 0) return emptyBlock("business impact analyses");
    return (
      <div className="rf-table-wrap">
        <table className="rf-table">
          <thead>
            <tr>
              <th>Ref</th>
              <th>Process / Service</th>
              <th className="rf-num">MTPD</th>
              <th className="rf-num">RTO</th>
              <th className="rf-num">RPO</th>
              <th>Impact (2h / 24h / 72h)</th>
              <th>Last Test</th>
              <th className="rf-act no-print">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const breach = r.rtoHours > r.mtpdHours;
              return (
                <tr key={r.id}>
                  <td className="rf-mono">{r.refCode}</td>
                  <td>
                    <strong>{r.processName}</strong>
                    <small>{statusLabel(r.tier)} · {r.businessUnit || "—"}</small>
                  </td>
                  <td className="rf-num tabular-nums">{r.mtpdHours}h</td>
                  <td className={`rf-num tabular-nums ${breach ? "rf-tone-bad" : ""}`}>
                    {r.rtoHours}h{breach ? " (>MTPD)" : ""}
                  </td>
                  <td className="rf-num tabular-nums">{r.rpoMinutes}m</td>
                  <td>{statusLabel(r.impact2h)} / {statusLabel(r.impact24h)} / {statusLabel(r.impact72h)}</td>
                  <td>
                    <span className={toneClass(r.testOutcome)}>{statusLabel(r.testOutcome)}</span>
                    <small className="tabular-nums">{r.lastTestDate || "—"}</small>
                  </td>
                  {rowActions(r as unknown as Record<string, unknown>, r.refCode)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  if (frameworkId === "ISO_37000") {
    const rows = (state.iso37000Charter || []).filter(
      (r: Iso37000CharterRecord) =>
        !q ||
        r.charterItem.toLowerCase().includes(q) ||
        r.bodyOrRole.toLowerCase().includes(q) ||
        r.refCode.toLowerCase().includes(q)
    );
    if (rows.length === 0) return emptyBlock("ISO 37000 governance charter records");
    return (
      <div className="rf-table-wrap">
        <table className="rf-table">
          <thead>
            <tr>
              <th>Ref / Principle</th>
              <th>Charter Mandate &amp; Body</th>
              <th>Decision Rights</th>
              <th>Strategic KPI</th>
              <th>Status</th>
              <th>Owner / Approved</th>
              <th className="rf-act no-print">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <span className="rf-mono">{r.refCode}</span>
                  <small>{r.principleRef}</small>
                </td>
                <td>
                  <strong>{r.charterItem}</strong>
                  <small>{r.bodyOrRole || "—"}</small>
                </td>
                <td>{r.decisionRights || "—"}</td>
                <td>{r.kpiMetric || "—"}</td>
                <td className={toneClass(r.status)}>{statusLabel(r.status)}</td>
                <td>
                  <div>{r.owner || "—"}</div>
                  <small className="tabular-nums">{r.approvalDate || "Pending"}</small>
                </td>
                {rowActions(r as unknown as Record<string, unknown>, r.refCode)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (frameworkId === "ISO_37301") {
    const rows = (state.iso37301Obligations || []).filter(
      (r: Iso37301ObligationRecord) =>
        !q ||
        r.obligationTitle.toLowerCase().includes(q) ||
        r.authority.toLowerCase().includes(q) ||
        r.refCode.toLowerCase().includes(q)
    );
    if (rows.length === 0) return emptyBlock("ISO 37301 compliance obligations");
    return (
      <div className="rf-table-wrap">
        <table className="rf-table">
          <thead>
            <tr>
              <th>Ref / Source</th>
              <th>Obligation &amp; Authority</th>
              <th>Linked KCI / Control</th>
              <th>Compliance</th>
              <th>Owner / Review</th>
              <th className="rf-act no-print">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <span className="rf-mono">{r.refCode}</span>
                  <small>{statusLabel(r.sourceType)}</small>
                </td>
                <td>
                  <strong>{r.obligationTitle}</strong>
                  <small>{r.authority || "—"}</small>
                </td>
                <td>
                  <div>{r.kciMetric || "—"}</div>
                  <small className="rf-mono">{r.controlRef || "Unmapped"}</small>
                </td>
                <td className={toneClass(r.complianceStatus)}>{statusLabel(r.complianceStatus)}</td>
                <td>
                  <div>{r.owner || "—"}</div>
                  <small className="tabular-nums">{r.nextReviewDate || "—"}</small>
                </td>
                {rowActions(r as unknown as Record<string, unknown>, r.refCode)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const rows = state.aiRiskRecords.filter(
    (r: NistAiRiskRecord) => !q || r.systemName.toLowerCase().includes(q) || r.vendorOrModel.toLowerCase().includes(q)
  );
  if (rows.length === 0) return emptyBlock("AI system risk profiles");
  return (
    <div className="rf-table-wrap">
      <table className="rf-table">
        <thead>
          <tr>
            <th>Ref</th>
            <th>AI System / Vendor</th>
            <th>Risk Tier / Stage</th>
            <th>Residency</th>
            <th>Oversight</th>
            <th>Bias / Explain.</th>
            <th className="rf-act no-print">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="rf-mono">{r.refCode}</td>
              <td>
                <strong>{r.systemName}</strong>
                <small>{r.vendorOrModel || "Internal"} · {r.businessUnit || "—"}</small>
              </td>
              <td>
                <div className={toneClass(r.riskTier)}>{statusLabel(r.riskTier)}</div>
                <small>{r.rmfStage}</small>
              </td>
              <td className={toneClass(r.dataResidency)}>{statusLabel(r.dataResidency)}</td>
              <td>{statusLabel(r.humanOversight)}</td>
              <td>
                <div className={toneClass(r.biasStatus)}>{statusLabel(r.biasStatus)}</div>
                <small>{statusLabel(r.explainabilityStatus)}</small>
              </td>
              {rowActions(r as unknown as Record<string, unknown>, r.refCode)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
