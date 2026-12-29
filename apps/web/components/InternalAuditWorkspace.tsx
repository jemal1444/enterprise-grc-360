"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock3,
  Compass,
  Cpu,
  Download,
  FileCheck2,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Globe2,
  Layers,
  Link2,
  ListChecks,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  UploadCloud,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import {
  exportAiAuditReportExcel,
  exportAiAuditReportPdf,
  exportAiIntroObjectivesPdf,
  exportIso42001ClauseMappingCsv,
  exportIso42001ClauseMappingExcel,
  exportIso42001ClauseMappingPdf,
  type AiAuditReportExportContext,
  type Iso42001ComplianceCoverageContext,
} from "@/lib/ai-audit-export";
import { ISO_42001_CLAUSE_MATRIX } from "@/lib/ai-governance-grc-seed";
import {
  AI_CONTROL_META,
  AI_IS_AUDIT_CHECKLIST_ITEMS,
  AI_IS_AUDIT_DOSSIER,
  AI_IS_AUDIT_FINDINGS,
  type ObjectivePillar,
} from "@/lib/is-audit-ai-seed";
import AuditCalendarWidget from "./AuditCalendarWidget";
import IsAuditPlanFramework, { type IsPlanSubTab } from "./IsAuditPlanFramework";
import AiGovernanceGrcWorkspace, { Iso42001ClauseMappingPanel } from "./AiGovernanceGrcWorkspace";
import {
  AiAcceptableUsePolicyView,
  AiGovernanceFrameworkDashboard,
  buildDefaultAiGovernancePayload,
  type AiGovernanceSyncPayload,
} from "./AiGovernanceAndAupViews";
import {
  normalizeArrayPayload,
  normalizeAuditDashboardData,
} from "@/lib/api-normalize";
import { refreshClientSession } from "@/lib/client-session";

const REPORT_EASE = [0.16, 1, 0.3, 1] as const;

const REPORT_SECTION_MOTION = {
  initial: { opacity: 0, y: 12, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -8, scale: 0.985 },
  transition: { duration: 0.28, ease: REPORT_EASE },
};

const REPORT_HEADER_MOTION = {
  initial: { opacity: 0, y: 8, scale: 0.975 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { duration: 0.26, ease: REPORT_EASE },
};

const REPORT_CARD_MOTION = (idx: number) => ({
  initial: { opacity: 0, y: 10, scale: 0.965 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: {
    duration: 0.26,
    delay: Math.min(idx * 0.04, 0.2),
    ease: REPORT_EASE,
  },
});

const ISO_42001_CLAUSE_CATALOG = Array.from(
  new Set([
    ...AI_IS_AUDIT_FINDINGS.flatMap((f) => f.iso42001Clauses),
    "Clause 4.1 (Organizational Context)",
    "Clause 5.2 (AI Policy)",
    "Clause 5.3 (Roles & Authorities)",
    "Clause 6.1.2 (AI Risk Assessment)",
    "Clause 6.1.3 (AI Risk Treatment)",
    "Clause 6.2 (AI Objectives & Planning)",
    "Clause 7.2 (Competence)",
    "Clause 7.3 (Awareness)",
    "Clause 7.5 (Documented Information)",
    "Clause 8.1 (Operational Planning & Control)",
    "Clause 8.2 (AI Risk Assessment Execution)",
    "Clause 8.3 (AI Risk Treatment Execution)",
    "Annex A.2.2 (AI Policy)",
    "Annex A.3.2 (AI Roles & Responsibilities)",
    "Annex A.4.2 (Resource Documentation)",
    "Annex A.4.4 (Tooling Resources)",
    "Annex A.5 (Impact & Ethical Principles)",
    "Annex A.7 (Data for AI Systems)",
    "Annex A.9 (Use of AI Systems)",
    "Annex A.10 (Third-Party & Customer Relationships)",
  ])
);

const NBE_STANDARD_CATALOG = Array.from(
  new Set([
    ...AI_IS_AUDIT_FINDINGS.flatMap((f) => f.nbeRequirements),
    "NBE/RISK/2024 Art. 14 (Access & Privileged Control)",
    "NBE/BCM/2023 Sec. 6 (Business Continuity & Resilience)",
  ])
);

export type InternalAuditView =
  | "Audit Dashboard"
  | "Audit Plan & Universe"
  | "IS Audit Assessments"
  | "AI Governance Framework"
  | "AI Acceptable-Use Policy"
  | "AI Compliance Checklist"
  | "Fieldwork & Checklists"
  | "Findings Register";

interface DashboardPayload {
  auditsCompleted: number;
  auditsPlanned: number;
  auditsInProgress: number;
  auditsPending: number;
  openFindingsCount: number;
  highRiskFindingsCount: number;
  actionsOverdueCount: number;
  overdueBreakdown: { findings: number; actions: number };
  overallRating: {
    summary: string;
    counts: {
      SATISFACTORY: number;
      NEEDS_IMPROVEMENT: number;
      UNSATISFACTORY: number;
      UNRATED: number;
    };
  };
  planProgress: {
    total: number;
    completed: number;
    inProgress: number;
    pending: number;
    completionPct: number;
  };
  findingsByRating: {
    CRITICAL: number;
    HIGH: number;
    MEDIUM: number;
    LOW: number;
  };
  findingsAging: {
    d0_30: number;
    d31_60: number;
    d61_90: number;
    d90_plus: number;
  };
  auditUniverse: {
    totalEntities: number;
    highRiskEntities: number;
    coveragePct: number;
  };
  recentActivity: AuditEngagement[];
  upcomingAudits: AuditEngagement[];
  priorityQueue: Array<{
    id: string;
    kind: "FINDING" | "FOLLOW_UP";
    ref: string;
    title: string;
    owner: string;
    priority: string;
    dueDate: string;
    status: string;
    overdue: boolean;
  }>;
}

interface AuditEngagement {
  id: number;
  audit_code: string;
  title: string;
  audit_type: string | null;
  entity_name: string | null;
  risk_rating: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  scope: string | null;
  objectives: string | null;
  audit_program: string | null;
  lead_auditor: string | null;
  start_date: string | null;
  end_date: string | null;
  status: string;
  overall_rating: "SATISFACTORY" | "NEEDS_IMPROVEMENT" | "UNSATISFACTORY" | "UNRATED";
  updated_at: string;
}

interface UniverseEntity {
  id: number;
  entity_code: string;
  name: string;
  business_unit: string;
  risk_rating: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  inherent_score: number;
  last_audit_date: string | null;
  audit_frequency: string;
  coverage_status: "COVERED" | "IN_PROGRESS" | "DUE" | "UNAUDITED";
  owner: string;
}

interface WorkingPaper {
  id: number;
  engagement_id: number;
  wp_code: string;
  title: string;
  procedure_type: "WALKTHROUGH" | "SAMPLING" | "CONTROL_TEST" | "SUBSTANTIVE";
  sample_size: string | null;
  testing_summary: string;
  reviewer_notes: string | null;
  status: "DRAFT" | "IN_REVIEW" | "APPROVED";
  prepared_by: string;
  reviewed_by: string | null;
  updated_at: string;
}

interface ChecklistItem {
  id: number;
  template_id: number;
  item_ref: string | null;
  question: string;
  expected_evidence: string | null;
  result: "PASS" | "FAIL" | "N/A" | "PENDING";
  auditor_comment: string | null;
  tested_by: string | null;
}

interface ChecklistTemplate {
  id: number;
  name: string;
  source_filename: string;
  status: string;
  engagement_id: number | null;
  item_count: number;
  pass_count: number;
  fail_count: number;
  tested_count: number;
  reviewed_by?: string | null;
  items?: ChecklistItem[];
}

interface FindingItem {
  id: number;
  finding_code: string;
  title: string;
  description: string | null;
  severity: string;
  root_cause: string | null;
  recommendation: string | null;
  engagement_id: number | null;
  status: string;
  owner: string | null;
  created_at: string;
  due_date: string | null;
  criteria?: string | null;
  iso_42001_clauses?: string[];
  nbe_requirements?: string[];
  iso_27001_refs?: string[];
  linked_control_refs?: string[];
  threat?: string | null;
  vulnerability?: string | null;
  impact?: string | null;
  management_response: string | null;
  action_plan: string | null;
  escalated: boolean;
  verification_status: string;
  verified_by: string | null;
  reopen_reason: string | null;
}

interface EvidenceItem {
  id: number;
  entity_type: string;
  entity_id: number;
  original_filename: string;
  byte_size: number;
  version_label?: string;
  uploaded_by: string;
  uploaded_at: string;
}

interface FollowUpItem {
  id: number;
  actionCode: string | null;
  actionTitle: string;
  actionOwner: string;
  dueDate: string | null;
  status: string;
}

interface Props {
  view: InternalAuditView;
  apiBase: string;
  token: string;
  username: string;
  onNavigate: (view: string) => void;
  onOpenReport: () => void;
  onNotify: (message: string) => void;
  onRefreshParent: () => void;
  canEdit?: boolean;
}

const emptySubscribe = () => () => {};

function computeAgeDays(iso: string): number {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return 0;
  return Math.max(0, Math.floor((Date.now() - ms) / (24 * 60 * 60 * 1000)));
}

function formatLabel(val: string | null | undefined): string {
  if (!val) return "—";
  return val.replaceAll("_", " ");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export default function InternalAuditWorkspace({
  view,
  apiBase,
  token,
  username,
  onNavigate,
  onOpenReport,
  onNotify,
  onRefreshParent,
  canEdit = true,
}: Props) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [engagements, setEngagements] = useState<AuditEngagement[]>([]);
  const [universe, setUniverse] = useState<UniverseEntity[]>([]);
  const [workingPapers, setWorkingPapers] = useState<WorkingPaper[]>([]);
  const [checklists, setChecklists] = useState<ChecklistTemplate[]>([]);
  const [findings, setFindings] = useState<FindingItem[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpItem[]>([]);
  const [evidenceList, setEvidenceList] = useState<EvidenceItem[]>([]);
  const [checklistEvidenceList, setChecklistEvidenceList] = useState<EvidenceItem[]>([]);

  // Modal & form states
  const [newAuditOpen, setNewAuditOpen] = useState(false);
  const [auditCode, setAuditCode] = useState("");
  const [auditTitle, setAuditTitle] = useState("");
  const [auditEntity, setAuditEntity] = useState("");
  const [auditType, setAuditType] = useState("IT Audit");
  const [auditRisk, setAuditRisk] = useState<"CRITICAL" | "HIGH" | "MEDIUM" | "LOW">("HIGH");
  const [auditLead, setAuditLead] = useState(username || "Internal Audit");
  const [auditStart, setAuditStart] = useState("");
  const [auditEnd, setAuditEnd] = useState("");
  const [auditScope, setAuditScope] = useState("");
  const [auditObjectives, setAuditObjectives] = useState("");
  const [auditProgram, setAuditProgram] = useState("");

  // Universe form & IS Audit Plan framework tab
  const [planSubTab, setPlanSubTab] = useState<"live" | IsPlanSubTab>("live");
  const [showUniverseForm, setShowUniverseForm] = useState(false);
  const [uniName, setUniName] = useState("");
  const [uniUnit, setUniUnit] = useState("");
  const [uniRisk, setUniRisk] = useState<"CRITICAL" | "HIGH" | "MEDIUM" | "LOW">("HIGH");
  const [uniOwner, setUniOwner] = useState("");
  const [uniFreq, setUniFreq] = useState("Annual");

  // Fieldwork state
  const [selectedEngagementId, setSelectedEngagementId] = useState<number>(1);
  const [selectedChecklistId, setSelectedChecklistId] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [wpTitle, setWpTitle] = useState("");
  const [wpType, setWpType] = useState<"WALKTHROUGH" | "SAMPLING" | "CONTROL_TEST" | "SUBSTANTIVE">("WALKTHROUGH");
  const [wpSample, setWpSample] = useState("");
  const [wpSummary, setWpSummary] = useState("");
  const [reviewerNoteDrafts, setReviewerNoteDrafts] = useState<Record<number, string>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<number, string>>({});

  // Findings Register state
  const [showFindingForm, setShowFindingForm] = useState(false);
  const [fndCode, setFndCode] = useState("");
  const [fndTitle, setFndTitle] = useState("");
  const [fndSeverity, setFndSeverity] = useState("HIGH");
  const [fndOwner, setFndOwner] = useState("");
  const [fndRootCause, setFndRootCause] = useState("");
  const [fndRec, setFndRec] = useState("");
  const [fndDue, setFndDue] = useState("");
  const [fndCriteria, setFndCriteria] = useState("");
  const [fndThreat, setFndThreat] = useState("");
  const [fndVulnerability, setFndVulnerability] = useState("");
  const [fndImpact, setFndImpact] = useState("");
  const [selectedFindingId, setSelectedFindingId] = useState<number | null>(null);
  const [mgmtResponseDraft, setMgmtResponseDraft] = useState("");
  const [actionPlanDraft, setActionPlanDraft] = useState("");
  const [reopenReasonDraft, setReopenReasonDraft] = useState("");
  const [findingFilter, setFindingFilter] = useState("ALL");
  const [findingEngagementFilter, setFindingEngagementFilter] = useState("ALL");
  const [selectedFindingIds, setSelectedFindingIds] = useState<number[]>([]);
  const [bulkFindingStatus, setBulkFindingStatus] = useState("IN_PROGRESS");
  const [bulkFindingBusy, setBulkFindingBusy] = useState(false);

  // Audit Dashboard top workspace tab switcher
  const [dashboardSubTab, setDashboardSubTab] = useState<
    "OVERVIEW" | "GOVERNANCE_FRAMEWORK" | "ACCEPTABLE_USE"
  >("OVERVIEW");
  const [aiGovernanceData, setAiGovernanceData] = useState<AiGovernanceSyncPayload>(() =>
    buildDefaultAiGovernancePayload()
  );

  // IS Audit Assessments dossier state
  const [isAuditSectionTab, setIsAuditSectionTab] = useState<
    | "ALL"
    | "OVERVIEW"
    | "INTRO"
    | "OBJECTIVES"
    | "SCOPE"
    | "SUMMARY"
    | "FINDINGS"
    | "MAPPING"
    | "GOVERNANCE_DASHBOARD"
    | "ACCEPTABLE_USE_POLICY"
    | "GOVERNANCE_FRAMEWORK"
    | "CHECKLIST"
    | "REPORT_PREVIEW"
  >("ALL");
  const [isAuditFindingsViewMode, setIsAuditFindingsViewMode] = useState<
    "TABLE" | "ISO_CLAUSE_MATRIX" | "COMPLIANCE_MAPPING"
  >("TABLE");
  const [isAuditMappingCategoryFilter, setIsAuditMappingCategoryFilter] = useState<
    "ALL" | "GOVERNANCE_POLICY" | "DATA_THIRD_PARTY" | "RISK_AWARENESS"
  >("ALL");
  const [isAuditObjPillarFilter, setIsAuditObjPillarFilter] = useState<"ALL" | ObjectivePillar>(
    "ALL"
  );
  const [isAuditFindingRiskFilter, setIsAuditFindingRiskFilter] = useState<
    "ALL" | "HIGH" | "MEDIUM"
  >("ALL");
  const [isAuditSearch, setIsAuditSearch] = useState("");
  const [aiChecklistFilter, setAiChecklistFilter] = useState<
    "ALL" | "FAIL" | "PASS" | "N/A" | "PENDING"
  >("ALL");
  const [aiChecklistSearch, setAiChecklistSearch] = useState("");

  // Control Mapping Action Modal state
  const [mappingModalOpen, setMappingModalOpen] = useState(false);
  const [mappingFindingId, setMappingFindingId] = useState<number | null>(null);
  const [mappingFindingCode, setMappingFindingCode] = useState<string>("FND-2026-AI-01");
  const [mappingIsoClauses, setMappingIsoClauses] = useState<string[]>([]);
  const [mappingNbeReqs, setMappingNbeReqs] = useState<string[]>([]);
  const [mappingControlRefs, setMappingControlRefs] = useState<string[]>([]);
  const [mappingCriteriaDraft, setMappingCriteriaDraft] = useState("");
  const [mappingCustomIso, setMappingCustomIso] = useState("");
  const [mappingCustomNbe, setMappingCustomNbe] = useState("");
  const [mappingSaving, setMappingSaving] = useState(false);

  // Interactive AI IS Audit report generator state
  const [reportClassification, setReportClassification] = useState<
    "PRELIMINARY" | "BOARD" | "MANAGEMENT"
  >("PRELIMINARY");
  const [reportPreparedBy, setReportPreparedBy] = useState(AI_IS_AUDIT_DOSSIER.auditTeam);
  const [reportAudience, setReportAudience] = useState(
    "Executive Management & Board Audit Committee"
  );
  const [reportFindingFilter, setReportFindingFilter] = useState<
    "ALL" | "HIGH" | "MEDIUM" | "OPEN_ONLY"
  >("ALL");
  const [reportSections, setReportSections] = useState({
    executiveSummary: true,
    introduction: true,
    objectives: true,
    methodology: true,
    scope: true,
    findingCriteria: true,
    complianceMapping: true,
    recommendations: true,
    controlChecklist: true,
  });
  const [reportGeneratedAt, setReportGeneratedAt] = useState("2026-12-17 09:00 UTC");

  const loadAll = useCallback(async () => {
    if (!token) return;
    let activeToken = token;
    const fetchSet = (t: string) => {
      const headers = { Authorization: `Bearer ${t}` };
      return Promise.all([
        fetch(`${apiBase}/audit/dashboard`, { headers }),
        fetch(`${apiBase}/audit/engagements`, { headers }),
        fetch(`${apiBase}/audit/universe`, { headers }),
        fetch(`${apiBase}/audit/working-papers`, { headers }),
        fetch(`${apiBase}/checklists/templates`, { headers }),
        fetch(`${apiBase}/findings`, { headers }),
        fetch(`${apiBase}/follow-ups`, { headers }),
        fetch(`${apiBase}/evidence?entityType=WORKING_PAPER`, { headers }),
        fetch(`${apiBase}/evidence?entityType=CHECKLIST_ITEM`, { headers }),
        fetch(`${apiBase}/audit/ai-governance`, { headers }),
      ]);
    };
    try {
      let [dRes, eRes, uRes, wRes, cRes, fRes, fuRes, evRes, chkEvRes, govRes] = await fetchSet(activeToken);
      if ([dRes, eRes, fRes].some((r) => r.status === 401)) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          activeToken = refreshed.accessToken;
          [dRes, eRes, uRes, wRes, cRes, fRes, fuRes, evRes, chkEvRes, govRes] = await fetchSet(activeToken);
        }
      }

      const nextEngagements = eRes.ok
        ? normalizeArrayPayload<AuditEngagement>(await eRes.json().catch(() => []))
        : engagements;
      if (eRes.ok) {
        setEngagements(nextEngagements);
        if (nextEngagements.length > 0 && !nextEngagements.some((x) => x.id === selectedEngagementId)) {
          setSelectedEngagementId(nextEngagements[0].id);
        }
      }

      const nextUniverse = uRes.ok
        ? normalizeArrayPayload<UniverseEntity>(await uRes.json().catch(() => []))
        : universe;
      if (uRes.ok) setUniverse(nextUniverse);

      if (wRes.ok) {
        setWorkingPapers(normalizeArrayPayload<WorkingPaper>(await wRes.json().catch(() => [])));
      }
      if (cRes.ok) {
        const tmpls = normalizeArrayPayload<ChecklistTemplate>(await cRes.json().catch(() => []));
        setChecklists(tmpls);
        if (tmpls.length > 0 && selectedChecklistId === null) {
          setSelectedChecklistId(tmpls[0].id);
        }
      }

      const nextFindings = fRes.ok
        ? normalizeArrayPayload<FindingItem>(await fRes.json().catch(() => []))
        : findings;
      if (fRes.ok) setFindings(nextFindings);

      const nextFollowUps = fuRes.ok
        ? normalizeArrayPayload<FollowUpItem>(await fuRes.json().catch(() => []))
        : followUps;
      if (fuRes.ok) setFollowUps(nextFollowUps);

      if (evRes.ok) {
        setEvidenceList(normalizeArrayPayload<EvidenceItem>(await evRes.json().catch(() => [])));
      }
      if (chkEvRes.ok) {
        setChecklistEvidenceList(normalizeArrayPayload<EvidenceItem>(await chkEvRes.json().catch(() => [])));
      }
      if (govRes.ok) {
        const govJson = await govRes.json().catch(() => null);
        if (govJson && typeof govJson === "object") {
          setAiGovernanceData(govJson as AiGovernanceSyncPayload);
        }
      }

      const rawDash = dRes.ok ? await dRes.json().catch(() => null) : null;
      setDashboard(
        normalizeAuditDashboardData(rawDash, {
          engagements: nextEngagements,
          findings: nextFindings,
          followUps: nextFollowUps,
          universe: nextUniverse,
        })
      );
    } catch {
      onNotify("Unable to load Internal Audit workspace data");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiBase, token, selectedEngagementId, selectedChecklistId, onNotify]);

  const persistAiGovernancePatch = useCallback(
    async (patch: Partial<AiGovernanceSyncPayload>, successMsg: string) => {
      setAiGovernanceData((prev) => ({ ...prev, ...patch }));
      try {
        const res = await fetch(`${apiBase}/audit/ai-governance`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(patch),
        });
        if (res.ok) {
          const updated = (await res.json()) as AiGovernanceSyncPayload;
          setAiGovernanceData(updated);
          onNotify(successMsg);
        } else {
          onNotify("Saved locally; server update was not accepted for this role.");
        }
      } catch {
        onNotify(successMsg);
      }
    },
    [apiBase, token, onNotify]
  );

  useEffect(() => {
    const id = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(id);
  }, [loadAll]);

  const ratingChartData = useMemo(() => {
    const r = dashboard?.findingsByRating;
    if (!r) return [];
    return [
      { key: "CRITICAL", label: "Critical", value: r.CRITICAL ?? 0, color: "#d34b59" },
      { key: "HIGH", label: "High", value: r.HIGH ?? 0, color: "#e27b36" },
      { key: "MEDIUM", label: "Medium", value: r.MEDIUM ?? 0, color: "#eab308" },
      { key: "LOW", label: "Low", value: r.LOW ?? 0, color: "#25a47e" },
    ];
  }, [dashboard]);

  const agingMax = useMemo(() => {
    const a = dashboard?.findingsAging;
    if (!a) return 1;
    return Math.max(1, a.d0_30 ?? 0, a.d31_60 ?? 0, a.d61_90 ?? 0, a.d90_plus ?? 0);
  }, [dashboard]);

  const activeChecklist = useMemo(
    () => checklists.find((c) => c.id === selectedChecklistId) || checklists[0] || null,
    [checklists, selectedChecklistId]
  );

  const selectedFinding = useMemo(
    () => findings.find((f) => f.id === selectedFindingId) || null,
    [findings, selectedFindingId]
  );

  const filteredFindings = useMemo(() => {
    return findings.filter((f) => {
      if (
        findingEngagementFilter !== "ALL" &&
        String(f.engagement_id ?? "") !== findingEngagementFilter
      ) {
        return false;
      }
      if (findingFilter === "OPEN") return !["VERIFIED", "CLOSED"].includes(f.status.toUpperCase());
      if (findingFilter === "HIGH_RISK") return ["CRITICAL", "HIGH"].includes(f.severity.toUpperCase());
      if (findingFilter === "VERIFIED") return ["VERIFIED", "CLOSED"].includes(f.status.toUpperCase());
      return true;
    });
  }, [findings, findingFilter, findingEngagementFilter]);

  function toggleFindingSelection(id: number) {
    setSelectedFindingIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleSelectAllFindings() {
    const visibleIds = filteredFindings.map((f) => f.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedFindingIds.includes(id));
    if (allSelected) {
      const visibleSet = new Set(visibleIds);
      setSelectedFindingIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedFindingIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }

  async function handleBulkFindingStatusUpdate() {
    if (!canEdit || selectedFindingIds.length === 0) return;
    setBulkFindingBusy(true);
    try {
      let activeToken = token;
      let updatedCount = 0;
      for (const id of selectedFindingIds) {
        const doPatch = (bearer: string) =>
          fetch(`${apiBase}/findings/${id}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
            },
            body: JSON.stringify({ status: bulkFindingStatus }),
          });
        let res = await doPatch(activeToken);
        if (res.status === 401) {
          const refreshed = await refreshClientSession(apiBase);
          if (refreshed?.accessToken) {
            activeToken = refreshed.accessToken;
            res = await doPatch(activeToken);
          }
        }
        if (!res.ok) {
          throw new Error(`Failed updating finding #${id}`);
        }
        updatedCount++;
      }
      setSelectedFindingIds([]);
      onNotify(`Updated ${updatedCount} finding${updatedCount === 1 ? "" : "s"} to ${formatLabel(bulkFindingStatus)}`);
      await loadAll();
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setBulkFindingBusy(false);
    }
  }

  async function handleRequestFindingApproval(finding: FindingItem) {
    try {
      const doPost = (bearer: string) =>
        fetch(`${apiBase}/approvals`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
          },
          body: JSON.stringify({
            entityType: "FINDING",
            entityId: finding.id,
            entityCode: finding.finding_code,
            entityTitle: finding.title,
            actionSummary: `Approve closure & verification of ${finding.finding_code}`,
            proposedChange: `Set status from ${finding.status} to VERIFIED`,
            proposedPayload: { status: "VERIFIED", verificationStatus: "VERIFIED" },
            dueDate: finding.due_date || null,
          }),
        });
      let res = await doPost(token);
      if (res.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          res = await doPost(refreshed.accessToken);
        }
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || "Could not submit finding approval request");
      }
      onNotify(`Submitted ${finding.finding_code} to Maker/Checker Approvals Inbox`);
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  const aiSeedByCode = useMemo(
    () => new Map(AI_IS_AUDIT_FINDINGS.map((s) => [s.findingCode, s])),
    []
  );

  const aiAuditEngagement = useMemo(
    () => engagements.find((e) => e.audit_code === AI_IS_AUDIT_DOSSIER.assessmentCode) || null,
    [engagements]
  );

  const aiEngagementFindings = useMemo(() => {
    const aiId = aiAuditEngagement?.id ?? 6;
    return findings.filter(
      (f) => f.engagement_id === aiId || f.finding_code.startsWith("FND-2026-AI-")
    );
  }, [findings, aiAuditEngagement]);

  const aiAuditChecklist = useMemo(
    () =>
      checklists.find((c) => c.engagement_id === (aiAuditEngagement?.id ?? 6)) ||
      checklists.find((c) => c.name.includes("AI Usage, Awareness and Readiness")) ||
      null,
    [checklists, aiAuditEngagement]
  );

  const aiControlStatusByRef = useMemo(() => {
    const map = new Map<string, { result: string; comment: string }>();
    const items = aiAuditChecklist?.items?.length ? aiAuditChecklist.items : null;
    if (items) {
      for (const item of items) {
        if (item.item_ref) {
          map.set(item.item_ref, {
            result: item.result,
            comment: item.auditor_comment || "",
          });
        }
      }
    } else {
      for (const seed of AI_IS_AUDIT_CHECKLIST_ITEMS) {
        map.set(seed.itemRef, {
          result: seed.result,
          comment: seed.auditorComment,
        });
      }
    }
    return map;
  }, [aiAuditChecklist]);

  const aiChecklistStats = useMemo(() => {
    const vals = Array.from(aiControlStatusByRef.values());
    const total = vals.length || AI_IS_AUDIT_CHECKLIST_ITEMS.length;
    const pass = vals.filter((v) => v.result === "PASS").length;
    const fail = vals.filter((v) => v.result === "FAIL").length;
    const na = vals.filter((v) => v.result === "N/A").length;
    const pending = vals.filter((v) => v.result === "PENDING").length;
    const applicable = pass + fail;
    const complianceRate = applicable > 0 ? Math.round((pass / applicable) * 100) : 0;
    const evaluatedPct = total > 0 ? Math.round(((total - pending) / total) * 100) : 0;
    return {
      total,
      pass,
      fail,
      na,
      pending,
      complianceRate,
      evaluatedPct,
    };
  }, [aiControlStatusByRef]);

  const filteredAiChecklistItems = useMemo(() => {
    const items = aiAuditChecklist?.items || [];
    const q = aiChecklistSearch.trim().toLowerCase();
    return items.filter((item) => {
      if (aiChecklistFilter !== "ALL" && item.result !== aiChecklistFilter) {
        return false;
      }
      if (!q) return true;
      const meta = item.item_ref ? AI_CONTROL_META[item.item_ref] : undefined;
      const hay = `${item.item_ref || ""} ${item.question} ${item.expected_evidence || ""} ${
        item.auditor_comment || ""
      } ${meta?.scopeCode || ""} ${meta?.scopeLabel || ""} ${meta?.isoRef || ""} ${
        meta?.findingCode || ""
      }`.toLowerCase();
      return hay.includes(q);
    });
  }, [aiAuditChecklist, aiChecklistFilter, aiChecklistSearch]);

  const filteredObjectiveTargets = useMemo(() => {
    if (isAuditObjPillarFilter === "ALL") return AI_IS_AUDIT_DOSSIER.objectiveTargets;
    return AI_IS_AUDIT_DOSSIER.objectiveTargets.filter(
      (o) => o.pillar === isAuditObjPillarFilter
    );
  }, [isAuditObjPillarFilter]);

  const aiAuditLiveFindings = useMemo(() => {
    const byCode = new Map(findings.map((f) => [f.finding_code, f]));
    const q = isAuditSearch.trim().toLowerCase();
    return AI_IS_AUDIT_FINDINGS.map((seed) => {
      const live = byCode.get(seed.findingCode) || null;
      const iso42001Clauses = live?.iso_42001_clauses?.length
        ? live.iso_42001_clauses
        : seed.iso42001Clauses;
      const nbeRequirements = live?.nbe_requirements?.length
        ? live.nbe_requirements
        : seed.nbeRequirements;
      const iso27001Refs = live?.iso_27001_refs?.length
        ? live.iso_27001_refs
        : seed.iso27001Refs;
      const linkedControlRefs = live?.linked_control_refs?.length
        ? live.linked_control_refs
        : seed.linkedControlRefs;
      return {
        seed: {
          ...seed,
          iso42001Clauses,
          nbeRequirements,
          iso27001Refs,
          linkedControlRefs,
        },
        live,
      };
    }).filter(({ seed, live }) => {
      const level = (live?.severity || seed.severity).toUpperCase();
      if (isAuditFindingRiskFilter !== "ALL" && level !== isAuditFindingRiskFilter) {
        return false;
      }
      if (
        isAuditMappingCategoryFilter !== "ALL" &&
        seed.mappingCategory !== isAuditMappingCategoryFilter
      ) {
        return false;
      }
      if (!q) return true;
      const hay = `${seed.findingCode} ${seed.scopeAreaCode} ${seed.findingStatement} ${
        live?.criteria || seed.criteria
      } ${seed.iso42001Clauses.join(" ")} ${seed.nbeRequirements.join(
        " "
      )} ${seed.iso27001Refs.join(" ")} ${seed.linkedControlRefs.join(" ")} ${
        seed.threat
      } ${seed.vulnerability} ${seed.impact} ${seed.recommendation} ${
        live?.owner || seed.owner
      }`.toLowerCase();
      return hay.includes(q);
    });
  }, [findings, isAuditFindingRiskFilter, isAuditMappingCategoryFilter, isAuditSearch]);

  function jumpToAiFieldwork() {
    const engId = aiAuditEngagement?.id ?? 6;
    setSelectedEngagementId(engId);
    const aiChecklist = checklists.find((c) => c.engagement_id === engId);
    if (aiChecklist) setSelectedChecklistId(aiChecklist.id);
    onNavigate("Fieldwork & Checklists");
  }

  function jumpToAiFindings(findingCode?: string) {
    const engId = aiAuditEngagement?.id ?? 6;
    setFindingEngagementFilter(String(engId));
    setFindingFilter("ALL");
    if (findingCode) {
      const matched = findings.find((f) => f.finding_code === findingCode);
      if (matched) openFindingDetail(matched);
    }
    onNavigate("Findings Register");
  }

  function handlePrintIsAuditDossier() {
    if (typeof window === "undefined") return;
    const prevTitle = document.title;
    document.title = `${AI_IS_AUDIT_DOSSIER.assessmentCode}-AI-Usage-Awareness-Readiness-IS-Audit`;
    document.body.classList.add("printing-is-audit");
    const restore = () => {
      document.title = prevTitle;
      document.body.classList.remove("printing-is-audit");
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
        setTimeout(restore, 1500);
      });
    });
    onNotify("Printer-friendly AI IS Audit Assessment report opened");
  }

  function handleExportIso42001Mapping(format: "CSV" | "XLSX" | "PDF") {
    const q = isAuditSearch.trim().toLowerCase();
    const filteredClauses = ISO_42001_CLAUSE_MATRIX.filter((row) => {
      if (
        isAuditMappingCategoryFilter !== "ALL" &&
        row.mappingCategory !== isAuditMappingCategoryFilter
      ) {
        return false;
      }
      if (!q) return true;
      const hay = `${row.clauseId} ${row.clauseTitle} ${row.requirementSummary} ${row.findingCodes.join(
        " "
      )} ${row.nbeAlignment.join(" ")} ${row.iso27001Alignment.join(
        " "
      )} ${row.linkedControlRefs.join(" ")} ${row.targetEvidence}`.toLowerCase();
      return hay.includes(q);
    });
    const ctx: Iso42001ComplianceCoverageContext = {
      assessmentCode: AI_IS_AUDIT_DOSSIER.assessmentCode,
      title: AI_IS_AUDIT_DOSSIER.title,
      generatedAt: "2026-12-22",
      filterSummary: [
        isAuditMappingCategoryFilter === "ALL" ? "All Domains" : isAuditMappingCategoryFilter,
        isAuditSearch.trim() ? `Search="${isAuditSearch.trim()}"` : "No Text Filter",
      ].join(" · "),
      clauses: filteredClauses,
      findings: aiAuditLiveFindings.map(({ seed, live }) => ({
        findingCode: seed.findingCode,
        title: seed.title,
        severity: (live?.severity || seed.severity).toUpperCase(),
        status: live?.status || "OPEN",
        owner: live?.owner || seed.owner,
        scopeAreaCode: seed.scopeAreaCode,
        iso42001Clauses: seed.iso42001Clauses,
        nbeRequirements: seed.nbeRequirements,
        iso27001Refs: seed.iso27001Refs,
        linkedControlRefs: seed.linkedControlRefs,
      })),
      controlStatusByRef: aiControlStatusByRef,
    };
    const dateStamp = "2026-12-22";
    if (format === "CSV") {
      exportIso42001ClauseMappingCsv(ctx, dateStamp);
      onNotify("Exported ISO/IEC 42001 Clause Mapping Matrix & Coverage Metrics (.csv)");
    } else if (format === "XLSX") {
      exportIso42001ClauseMappingExcel(ctx, dateStamp);
      onNotify("Exported ISO/IEC 42001 Clause Mapping & Compliance Coverage Workbook (.xlsx)");
    } else {
      exportIso42001ClauseMappingPdf(ctx, dateStamp);
      onNotify("Exported ISO/IEC 42001 Clause Mapping & Coverage Report (.pdf)");
    }
  }

  const reportFilteredFindings = useMemo(() => {
    const byCode = new Map(findings.map((f) => [f.finding_code, f]));
    return AI_IS_AUDIT_FINDINGS.map((seed) => {
      const live = byCode.get(seed.findingCode) || null;
      return {
        seed: {
          ...seed,
          iso42001Clauses:
            live?.iso_42001_clauses && live.iso_42001_clauses.length > 0
              ? live.iso_42001_clauses
              : seed.iso42001Clauses,
          nbeRequirements:
            live?.nbe_requirements && live.nbe_requirements.length > 0
              ? live.nbe_requirements
              : seed.nbeRequirements,
          iso27001Refs:
            live?.iso_27001_refs && live.iso_27001_refs.length > 0
              ? live.iso_27001_refs
              : seed.iso27001Refs,
          linkedControlRefs:
            live?.linked_control_refs && live.linked_control_refs.length > 0
              ? live.linked_control_refs
              : seed.linkedControlRefs,
        },
        live,
      };
    }).filter(({ seed, live }) => {
      const level = (live?.severity || seed.severity).toUpperCase();
      const status = (live?.status || "OPEN").toUpperCase();
      if (reportFindingFilter === "HIGH") return level === "HIGH" || level === "CRITICAL";
      if (reportFindingFilter === "MEDIUM") return level === "MEDIUM";
      if (reportFindingFilter === "OPEN_ONLY") return !["VERIFIED", "CLOSED"].includes(status);
      return true;
    });
  }, [findings, reportFindingFilter]);

  const reportEditionLabel =
    reportClassification === "BOARD"
      ? "Board Audit Committee Pack"
      : reportClassification === "MANAGEMENT"
      ? "Management CAPA Briefing"
      : "Preliminary IS Audit Report";

  function openIsAuditReportGenerator() {
    setIsAuditSectionTab("REPORT_PREVIEW");
    onNavigate("IS Audit Assessments");
  }

  function handleGenerateReportPreview() {
    const stamp = `${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`;
    setReportGeneratedAt(stamp);
    onNotify("AI IS Audit Assessment Control report preview generated");
  }

  function toggleReportSection(key: keyof typeof reportSections) {
    setReportSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function triggerBlobDownload(content: string, filename: string, mimeType: string) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function downloadAiAuditReportHtml() {
    const execHtml = reportSections.executiveSummary
      ? `<section>
          <h2>Executive Summary — Preliminary IS Audit Report</h2>
          ${AI_IS_AUDIT_DOSSIER.executiveSummaryIntro
            .map((p) => `<p>${escapeHtml(p)}</p>`)
            .join("")}
          <h3>Key Preliminary Assessment Gaps Identified (${AI_IS_AUDIT_DOSSIER.executiveKeyGaps.length})</h3>
          <ol>${AI_IS_AUDIT_DOSSIER.executiveKeyGaps
            .map((g) => `<li>${escapeHtml(g)}</li>`)
            .join("")}</ol>
          <p class="note">${escapeHtml(AI_IS_AUDIT_DOSSIER.acknowledgement)}</p>
        </section>`
      : "";

    const introHtml = reportSections.introduction
      ? `<section>
          <h2>I. Introduction</h2>
          ${AI_IS_AUDIT_DOSSIER.introduction.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
        </section>`
      : "";

    const objectivesHtml = reportSections.objectives
      ? `<section>
          <h2>II. Objective of the IS Audit Assessment &amp; Detailed Objectives Checklist</h2>
          <p>${escapeHtml(AI_IS_AUDIT_DOSSIER.objectiveIntro)}</p>
          <h3>Assessment Objectives Checklist (${AI_IS_AUDIT_DOSSIER.objectives.length} Specific Targets)</h3>
          <ol>${AI_IS_AUDIT_DOSSIER.objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}</ol>
          <table>
            <thead><tr><th>Target</th><th>Pillar</th><th>Objective &amp; Expected Outcome</th><th>Benchmark Reference</th><th>Linked Controls</th></tr></thead>
            <tbody>
              ${AI_IS_AUDIT_DOSSIER.objectiveTargets
                .map((t) => {
                  const ctlSummary = t.linkedControlRefs
                    .map((r) => `${r}: ${aiControlStatusByRef.get(r)?.result || "PENDING"}`)
                    .join(" | ");
                  return `<tr>
                    <td><code>${escapeHtml(t.id)}</code></td>
                    <td><strong>${escapeHtml(t.pillarLabel)}</strong></td>
                    <td><strong>${escapeHtml(t.targetArea)}</strong><br/>${escapeHtml(t.statement)}<br/><small><strong>Target Outcome:</strong> ${escapeHtml(t.expectedOutcome)}</small></td>
                    <td>${escapeHtml(t.benchmarkRef)}</td>
                    <td><code>${escapeHtml(ctlSummary)}</code></td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </section>`
      : "";

    const methodHtml = reportSections.methodology
      ? `<section>
          <h2>Executive Background &amp; RBIA Methodology</h2>
          <h3>Executive Background &amp; Mandate</h3>
          ${AI_IS_AUDIT_DOSSIER.sectionOverview.executiveBackground
            .map((p) => `<p>${escapeHtml(p)}</p>`)
            .join("")}
          <h3>Risk-Based Internal Audit (RBIA) Methodology</h3>
          ${AI_IS_AUDIT_DOSSIER.sectionOverview.methodologySummary
            .map((p) => `<p>${escapeHtml(p)}</p>`)
            .join("")}
          <h3>Scope Coverage Pillars (4-Pillar Architecture)</h3>
          <table>
            <thead><tr><th>Governance Pillar</th><th>Areas</th><th>Assurance Focus</th></tr></thead>
            <tbody>
              ${AI_IS_AUDIT_DOSSIER.sectionOverview.scopeHighlights
                .map(
                  (h) =>
                    `<tr><td><strong>${escapeHtml(h.pillar)}</strong></td><td><code>${escapeHtml(h.areas)}</code></td><td>${escapeHtml(h.summary)}</td></tr>`
                )
                .join("")}
            </tbody>
          </table>
          <p><strong>Criteria &amp; Standards:</strong> ${AI_IS_AUDIT_DOSSIER.standards
            .map((s) => escapeHtml(s))
            .join(" | ")}</p>
        </section>`
      : "";

    const scopeHtml = reportSections.scope
      ? `<section>
          <h2>III. Scope of the Assessment (AI-01 – AI-12)</h2>
          <p>${escapeHtml(AI_IS_AUDIT_DOSSIER.scopeIntro)}</p>
          <table>
            <thead><tr><th>Code</th><th>Control Area</th><th>Assessment Scope &amp; Focus</th></tr></thead>
            <tbody>
              ${AI_IS_AUDIT_DOSSIER.scopeAreas
                .map(
                  (a) =>
                    `<tr><td><code>${escapeHtml(a.code)}</code></td><td><strong>${escapeHtml(
                      a.title
                    )}</strong></td><td>${escapeHtml(a.description)}</td></tr>`
                )
                .join("")}
            </tbody>
          </table>
        </section>`
      : "";

    const criteriaHtml = reportSections.findingCriteria
      ? `<section>
          <h2>IV. Finding Criteria Analysis Table (${reportFilteredFindings.length} Findings)</h2>
          <table>
            <thead><tr><th>No. / Code</th><th>Finding Statement</th><th>Criteria (ISO/IEC 42001:2023)</th><th>Threat</th><th>Vulnerability</th><th>Impact</th><th>Risk Level</th></tr></thead>
            <tbody>
              ${reportFilteredFindings
                .map(({ seed, live }) => {
                  const sev = (live?.severity || seed.severity).toUpperCase();
                  return `<tr>
                    <td><strong>#${seed.no}</strong><br/><code>${escapeHtml(
                    seed.findingCode
                  )}</code></td>
                    <td>${escapeHtml(seed.findingStatement)}</td>
                    <td>${escapeHtml(seed.criteria)}</td>
                    <td>${escapeHtml(seed.threat)}</td>
                    <td>${escapeHtml(seed.vulnerability)}</td>
                    <td>${escapeHtml(seed.impact)}</td>
                    <td><strong>${escapeHtml(sev)}</strong></td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </section>`
      : "";

    const mappingHtml = reportSections.complianceMapping
      ? `<section>
          <h2>IV-B. ISO/IEC 42001 &amp; NBE Regulatory Compliance Mapping (${reportFilteredFindings.length} Findings)</h2>
          <table>
            <thead><tr><th>Code &amp; Scope</th><th>Finding</th><th>ISO/IEC 42001:2023 Clauses</th><th>NBE Regulatory Requirements</th><th>ISO 27001 / Controls</th><th>Risk</th></tr></thead>
            <tbody>
              ${reportFilteredFindings
                .map(({ seed, live }) => {
                  const sev = (live?.severity || seed.severity).toUpperCase();
                  return `<tr>
                    <td><code>${escapeHtml(seed.findingCode)}</code><br/><small>Scope ${escapeHtml(seed.scopeAreaCode)}</small></td>
                    <td>${escapeHtml(seed.findingStatement)}</td>
                    <td>${seed.iso42001Clauses.map((c) => escapeHtml(c)).join("<br/>")}</td>
                    <td>${seed.nbeRequirements.map((r) => escapeHtml(r)).join("<br/>")}</td>
                    <td>${seed.iso27001Refs.map((r) => escapeHtml(r)).join(", ")}<br/><code>${escapeHtml(seed.linkedControlRefs.join(", "))}</code></td>
                    <td><strong>${escapeHtml(sev)}</strong></td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </section>`
      : "";

    const recHtml = reportSections.recommendations
      ? `<section>
          <h2>V. Recommendation &amp; Management CAPA Roadmap Table (${reportFilteredFindings.length} Actions)</h2>
          <table>
            <thead><tr><th>Code &amp; Risk</th><th>Recommendation</th><th>Management Response</th><th>CAPA Action Plan</th><th>Owner</th><th>Target Due</th><th>Status</th></tr></thead>
            <tbody>
              ${reportFilteredFindings
                .map(({ seed, live }) => {
                  const sev = (live?.severity || seed.severity).toUpperCase();
                  const status = formatLabel(live?.status || "OPEN");
                  return `<tr>
                    <td><code>${escapeHtml(seed.findingCode)}</code><br/><strong>${escapeHtml(
                    sev
                  )}</strong></td>
                    <td>${escapeHtml(live?.recommendation || seed.recommendation)}</td>
                    <td>${escapeHtml(live?.management_response || seed.managementResponse)}</td>
                    <td>${escapeHtml(live?.action_plan || seed.actionPlan)}</td>
                    <td>${escapeHtml(live?.owner || seed.owner)}</td>
                    <td>${escapeHtml(live?.due_date || seed.dueDate)}</td>
                    <td>${escapeHtml(status)}</td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </section>`
      : "";

    const checklistHtml = reportSections.controlChecklist
      ? `<section>
          <h2>VI. AI Control Compliance Checklist Summary (AI-CTL-01 – AI-CTL-${String(
            AI_IS_AUDIT_CHECKLIST_ITEMS.length
          ).padStart(2, "0")})</h2>
          <table>
            <thead><tr><th>Control Ref</th><th>Scope &amp; Standard</th><th>Requirement</th><th>Result</th><th>Auditor Comment</th></tr></thead>
            <tbody>
              ${AI_IS_AUDIT_CHECKLIST_ITEMS.map((seedItem) => {
                const liveCtl = aiControlStatusByRef.get(seedItem.itemRef);
                const meta = AI_CONTROL_META[seedItem.itemRef];
                return `<tr>
                  <td><code>${escapeHtml(seedItem.itemRef)}</code></td>
                  <td>${escapeHtml(meta ? `${meta.scopeCode} · ${meta.scopeLabel}` : "AI Control")}<br/><small>${escapeHtml(
                  meta?.isoRef || ""
                )}</small></td>
                  <td>${escapeHtml(seedItem.question)}<br/><small><strong>Expected Evidence:</strong> ${escapeHtml(seedItem.expectedEvidence)}</small></td>
                  <td><strong>${escapeHtml(liveCtl?.result || seedItem.result)}</strong></td>
                  <td>${escapeHtml(liveCtl?.comment || seedItem.auditorComment)}</td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </section>`
      : "";

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(AI_IS_AUDIT_DOSSIER.assessmentCode)} - ${escapeHtml(
      AI_IS_AUDIT_DOSSIER.title
    )}</title>
<style>
  @page { size: A4 portrait; margin: 14mm 15mm; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; margin: 28px; line-height: 1.5; background: #fff; }
  header { border-bottom: 3px solid #182e4b; padding-bottom: 14px; margin-bottom: 18px; }
  .eyebrow { font-size: 11px; font-weight: 800; letter-spacing: 0.8px; color: #249d91; text-transform: uppercase; }
  h1 { margin: 4px 0; font-size: 21px; color: #182e4b; }
  .meta { font-size: 12px; color: #475569; margin-top: 6px; }
  h2 { font-size: 15px; color: #182e4b; border-left: 4px solid #249d91; padding-left: 9px; margin-top: 22px; }
  h3 { font-size: 13px; color: #182e4b; margin-top: 12px; }
  p, li { font-size: 11.5px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 10.5px; }
  th, td { border: 1px solid #cbd5e1; padding: 7px 8px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; color: #182e4b; font-weight: 700; }
  thead { display: table-header-group; }
  tr, .note, .signoff-box { break-inside: avoid; page-break-inside: avoid; }
  code { background: #eef3fa; color: #182e4b; padding: 1px 4px; border-radius: 3px; font-weight: 700; }
  .note { background: #f0fdf4; border: 1px solid #a7f3d0; padding: 9px 11px; border-radius: 6px; color: #065f46; }
  .signoff-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 22px; }
  .signoff-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; background: #f8fafd; }
  .signoff-box small { display: block; font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 700; }
  .signoff-box strong { display: block; font-size: 11px; color: #182e4b; margin: 4px 0 18px; }
  .signoff-line { border-top: 1px dashed #94a3b8; padding-top: 5px; font-size: 9.5px; color: #475569; }
  @media print { body { margin: 0; } }
</style>
</head>
<body>
  <header>
    <div class="eyebrow">${escapeHtml(AI_IS_AUDIT_DOSSIER.assessmentCode)} · ${escapeHtml(
      reportEditionLabel
    )}</div>
    <h1>${escapeHtml(AI_IS_AUDIT_DOSSIER.title)}</h1>
    <div class="meta">
      <strong>Prepared By:</strong> ${escapeHtml(reportPreparedBy)} &nbsp;|&nbsp;
      <strong>Audience:</strong> ${escapeHtml(reportAudience)} &nbsp;|&nbsp;
      <strong>Period:</strong> ${escapeHtml(AI_IS_AUDIT_DOSSIER.assessmentPeriod)} &nbsp;|&nbsp;
      <strong>Methodology:</strong> ${escapeHtml(AI_IS_AUDIT_DOSSIER.methodology)} &nbsp;|&nbsp;
      <strong>Generated:</strong> ${escapeHtml(reportGeneratedAt)}
    </div>
  </header>
  ${execHtml}
  ${introHtml}
  ${objectivesHtml}
  ${methodHtml}
  ${scopeHtml}
  ${criteriaHtml}
  ${mappingHtml}
  ${recHtml}
  ${checklistHtml}
  <section class="signoff-grid">
    <div class="signoff-box">
      <small>Prepared By · IS Audit</small>
      <strong>${escapeHtml(reportPreparedBy || AI_IS_AUDIT_DOSSIER.auditTeam)}</strong>
      <div class="signoff-line">Signature &amp; Date: ____________________</div>
    </div>
    <div class="signoff-box">
      <small>Reviewed By · Internal Audit</small>
      <strong>Chief Audit Executive</strong>
      <div class="signoff-line">Signature &amp; Date: ____________________</div>
    </div>
    <div class="signoff-box">
      <small>Governance Submission</small>
      <strong>${escapeHtml(reportAudience || "Executive Management & Board Audit Committee")}</strong>
      <div class="signoff-line">Acknowledgment &amp; Date: _____________</div>
    </div>
  </section>
</body>
</html>`;

    triggerBlobDownload(
      html,
      `${AI_IS_AUDIT_DOSSIER.assessmentCode}-${reportClassification.toLowerCase()}-report.html`,
      "text/html;charset=utf-8"
    );
    onNotify("AI IS Audit report exported as formatted HTML");
  }

  function downloadAiAuditReportMarkdown() {
    const lines: string[] = [
      `# ${AI_IS_AUDIT_DOSSIER.title}`,
      `**Assessment Code:** ${AI_IS_AUDIT_DOSSIER.assessmentCode} | **Edition:** ${reportEditionLabel}`,
      `**Prepared By:** ${reportPreparedBy} | **Target Audience:** ${reportAudience}`,
      `**Assessment Period:** ${AI_IS_AUDIT_DOSSIER.assessmentPeriod} | **Generated:** ${reportGeneratedAt}`,
      "",
    ];

    if (reportSections.executiveSummary) {
      lines.push("## Executive Summary — Preliminary IS Audit Report");
      lines.push(...AI_IS_AUDIT_DOSSIER.executiveSummaryIntro, "");
      lines.push("### Key Preliminary Assessment Gaps");
      AI_IS_AUDIT_DOSSIER.executiveKeyGaps.forEach((gap, idx) => {
        lines.push(`${idx + 1}. ${gap}`);
      });
      lines.push("", `> ${AI_IS_AUDIT_DOSSIER.acknowledgement}`, "");
    }

    if (reportSections.introduction) {
      lines.push("## I. Introduction");
      lines.push(...AI_IS_AUDIT_DOSSIER.introduction, "");
    }

    if (reportSections.objectives) {
      lines.push("## II. Objective of the IS Audit Assessment & Detailed Objectives Checklist");
      lines.push(AI_IS_AUDIT_DOSSIER.objectiveIntro, "");
      lines.push(`### Specific Assessment Objectives (${AI_IS_AUDIT_DOSSIER.objectives.length})`);
      AI_IS_AUDIT_DOSSIER.objectives.forEach((objText, idx) => {
        lines.push(`${idx + 1}. ${objText}`);
      });
      lines.push("", "| Target | Pillar | Objective & Expected Outcome | Benchmark | Linked Controls |");
      lines.push("| --- | --- | --- | --- | --- |");
      AI_IS_AUDIT_DOSSIER.objectiveTargets.forEach((t) => {
        const ctl = t.linkedControlRefs
          .map((r) => `${r}: ${aiControlStatusByRef.get(r)?.result || "PENDING"}`)
          .join(", ");
        lines.push(
          `| ${t.id} | ${t.pillarLabel} | **${t.targetArea}**: ${t.statement} *(Outcome: ${t.expectedOutcome})* | ${t.benchmarkRef} | ${ctl} |`
        );
      });
      lines.push("");
    }

    if (reportSections.methodology) {
      lines.push("## Executive Background & RBIA Methodology");
      lines.push("### Executive Background & Mandate");
      lines.push(...AI_IS_AUDIT_DOSSIER.sectionOverview.executiveBackground, "");
      lines.push("### Risk-Based Internal Audit (RBIA) Approach");
      lines.push(...AI_IS_AUDIT_DOSSIER.sectionOverview.methodologySummary, "");
      lines.push("### Governance & Scope Coverage Pillars");
      AI_IS_AUDIT_DOSSIER.sectionOverview.scopeHighlights.forEach((h) => {
        lines.push(`- **${h.pillar}** (${h.areas}): ${h.summary}`);
      });
      lines.push("", `**Standards & Criteria:** ${AI_IS_AUDIT_DOSSIER.standards.join("; ")}`, "");
    }

    if (reportSections.scope) {
      lines.push("## III. Scope of the Assessment (AI-01 – AI-12)");
      lines.push(AI_IS_AUDIT_DOSSIER.scopeIntro, "");
      lines.push("| Code | Control Area | Scope & Focus |");
      lines.push("| --- | --- | --- |");
      AI_IS_AUDIT_DOSSIER.scopeAreas.forEach((a) => {
        lines.push(`| ${a.code} | ${a.title} | ${a.description} |`);
      });
      lines.push("");
    }

    if (reportSections.findingCriteria) {
      lines.push("## IV. Finding Criteria Analysis Table");
      lines.push("| No. | Code | Finding | Criteria | Threat | Vulnerability | Impact | Risk |");
      lines.push("| --- | --- | --- | --- | --- | --- | --- | --- |");
      reportFilteredFindings.forEach(({ seed, live }) => {
        const sev = (live?.severity || seed.severity).toUpperCase();
        lines.push(
          `| ${seed.no} | ${seed.findingCode} | ${seed.findingStatement} | ${seed.criteria} | ${seed.threat} | ${seed.vulnerability} | ${seed.impact} | ${sev} |`
        );
      });
      lines.push("");
    }

    if (reportSections.complianceMapping) {
      lines.push("## IV-B. ISO/IEC 42001 & NBE Regulatory Compliance Mapping");
      lines.push(
        "| Code | Scope | Finding | ISO/IEC 42001:2023 Clauses | NBE Regulatory Requirements | ISO 27001 / Controls | Risk |"
      );
      lines.push("| --- | --- | --- | --- | --- | --- | --- |");
      reportFilteredFindings.forEach(({ seed, live }) => {
        const sev = (live?.severity || seed.severity).toUpperCase();
        lines.push(
          `| ${seed.findingCode} | ${seed.scopeAreaCode} | ${seed.findingStatement} | ${seed.iso42001Clauses.join(
            "; "
          )} | ${seed.nbeRequirements.join("; ")} | ${seed.iso27001Refs.join(
            ", "
          )} (${seed.linkedControlRefs.join(", ")}) | ${sev} |`
        );
      });
      lines.push("");
    }

    if (reportSections.recommendations) {
      lines.push("## V. Recommendation & Management CAPA Roadmap Table");
      lines.push(
        "| Code | Risk | Recommendation | Management Response | Action Plan | Owner | Due Date | Status |"
      );
      lines.push("| --- | --- | --- | --- | --- | --- | --- | --- |");
      reportFilteredFindings.forEach(({ seed, live }) => {
        const sev = (live?.severity || seed.severity).toUpperCase();
        const status = formatLabel(live?.status || "OPEN");
        lines.push(
          `| ${seed.findingCode} | ${sev} | ${
            live?.recommendation || seed.recommendation
          } | ${live?.management_response || seed.managementResponse} | ${
            live?.action_plan || seed.actionPlan
          } | ${live?.owner || seed.owner} | ${live?.due_date || seed.dueDate} | ${status} |`
        );
      });
      lines.push("");
    }

    if (reportSections.controlChecklist) {
      lines.push("## VI. Control Compliance Checklist Summary");
      lines.push("| Control Ref | Scope | Requirement & Expected Evidence | Result | Comment |");
      lines.push("| --- | --- | --- | --- | --- |");
      AI_IS_AUDIT_CHECKLIST_ITEMS.forEach((seedItem) => {
        const liveCtl = aiControlStatusByRef.get(seedItem.itemRef);
        const meta = AI_CONTROL_META[seedItem.itemRef];
        lines.push(
          `| ${seedItem.itemRef} | ${meta ? `${meta.scopeCode} ${meta.scopeLabel}` : "AI Control"} | ${
            seedItem.question
          } *(Expected Evidence: ${seedItem.expectedEvidence})* | ${liveCtl?.result || seedItem.result} | ${
            liveCtl?.comment || seedItem.auditorComment
          } |`
        );
      });
      lines.push("");
    }

    triggerBlobDownload(
      lines.join("\n"),
      `${AI_IS_AUDIT_DOSSIER.assessmentCode}-${reportClassification.toLowerCase()}-report.md`,
      "text/markdown;charset=utf-8"
    );
    onNotify("AI IS Audit report exported as Markdown");
  }

  function buildAiAuditExportContext(useAllFindings = false): AiAuditReportExportContext {
    const byCode = new Map(findings.map((f) => [f.finding_code, f]));
    const sourceRows = useAllFindings
      ? AI_IS_AUDIT_FINDINGS.map((seed) => ({
          seed,
          live: byCode.get(seed.findingCode) || null,
        }))
      : reportFilteredFindings;

    const filterLabel = useAllFindings
      ? "All 10 Preliminary Findings"
      : reportFindingFilter === "HIGH"
      ? "High Risk Findings Only"
      : reportFindingFilter === "MEDIUM"
      ? "Medium Risk Findings Only"
      : reportFindingFilter === "OPEN_ONLY"
      ? "Open / Unverified Findings Only"
      : "All 10 Preliminary Findings";

    return {
      assessmentCode: AI_IS_AUDIT_DOSSIER.assessmentCode,
      title: AI_IS_AUDIT_DOSSIER.title,
      subtitle: AI_IS_AUDIT_DOSSIER.subtitle,
      editionLabel: reportEditionLabel,
      preparedBy: reportPreparedBy || AI_IS_AUDIT_DOSSIER.auditTeam,
      audience: reportAudience || "Executive Management & Board Audit Committee",
      assessmentPeriod: AI_IS_AUDIT_DOSSIER.assessmentPeriod,
      auditeeUnits: AI_IS_AUDIT_DOSSIER.auditeeUnits,
      methodology: AI_IS_AUDIT_DOSSIER.methodology,
      engagementStatus: formatLabel(aiAuditEngagement?.status || "REPORTING"),
      overallRating: formatLabel(aiAuditEngagement?.overall_rating || "NEEDS_IMPROVEMENT"),
      generatedAt: reportGeneratedAt,
      findingFilterLabel: filterLabel,
      executiveBackground: AI_IS_AUDIT_DOSSIER.sectionOverview.executiveBackground,
      methodologySummary: AI_IS_AUDIT_DOSSIER.sectionOverview.methodologySummary,
      introduction: AI_IS_AUDIT_DOSSIER.introduction,
      executiveSummaryIntro: AI_IS_AUDIT_DOSSIER.executiveSummaryIntro,
      executiveKeyGaps: AI_IS_AUDIT_DOSSIER.executiveKeyGaps,
      acknowledgement: AI_IS_AUDIT_DOSSIER.acknowledgement,
      standards: AI_IS_AUDIT_DOSSIER.standards,
      scopeIntro: AI_IS_AUDIT_DOSSIER.scopeIntro,
      scopeHighlights: AI_IS_AUDIT_DOSSIER.sectionOverview.scopeHighlights,
      scopeAreas: AI_IS_AUDIT_DOSSIER.scopeAreas,
      objectiveIntro: AI_IS_AUDIT_DOSSIER.objectiveIntro,
      objectives: AI_IS_AUDIT_DOSSIER.objectives,
      objectiveTargets: AI_IS_AUDIT_DOSSIER.objectiveTargets.map((t) => ({
        id: t.id,
        pillarLabel: t.pillarLabel,
        targetArea: t.targetArea,
        statement: t.statement,
        benchmarkRef: t.benchmarkRef,
        expectedOutcome: t.expectedOutcome,
        linkedControlsSummary: t.linkedControlRefs
          .map((ref) => `${ref}: ${aiControlStatusByRef.get(ref)?.result || "PENDING"}`)
          .join(" | "),
      })),
      findings: sourceRows.map(({ seed, live }) => ({
        no: seed.no,
        findingCode: seed.findingCode,
        title: live?.title || seed.title,
        findingStatement: seed.findingStatement,
        criteria: live?.criteria || seed.criteria,
        scopeAreaCode: seed.scopeAreaCode,
        iso42001Clauses:
          live?.iso_42001_clauses && live.iso_42001_clauses.length > 0
            ? live.iso_42001_clauses
            : seed.iso42001Clauses,
        nbeRequirements:
          live?.nbe_requirements && live.nbe_requirements.length > 0
            ? live.nbe_requirements
            : seed.nbeRequirements,
        iso27001Refs:
          live?.iso_27001_refs && live.iso_27001_refs.length > 0
            ? live.iso_27001_refs
            : seed.iso27001Refs,
        linkedControlRefs:
          live?.linked_control_refs && live.linked_control_refs.length > 0
            ? live.linked_control_refs
            : seed.linkedControlRefs,
        threat: seed.threat,
        vulnerability: seed.vulnerability,
        impact: seed.impact,
        severity: (live?.severity || seed.severity).toUpperCase(),
        recommendation: live?.recommendation || seed.recommendation,
        managementResponse: live?.management_response || seed.managementResponse,
        actionPlan: live?.action_plan || seed.actionPlan,
        owner: live?.owner || seed.owner,
        dueDate: live?.due_date || seed.dueDate,
        status: formatLabel(live?.status || "OPEN"),
      })),
      controls: AI_IS_AUDIT_CHECKLIST_ITEMS.map((seedItem) => {
        const liveCtl = aiControlStatusByRef.get(seedItem.itemRef);
        const liveItemObj = aiAuditChecklist?.items?.find((i) => i.item_ref === seedItem.itemRef);
        const meta = AI_CONTROL_META[seedItem.itemRef];
        return {
          itemRef: seedItem.itemRef,
          scopeCode: meta?.scopeCode || "AI",
          scopeLabel: meta?.scopeLabel || "AI Control",
          isoRef: meta?.isoRef || "ISO/IEC 42001:2023",
          question: seedItem.question,
          expectedEvidence: seedItem.expectedEvidence,
          result: liveCtl?.result || seedItem.result,
          auditorComment: liveCtl?.comment || seedItem.auditorComment,
          testedBy: liveItemObj?.tested_by || "IS Audit Team",
        };
      }),
      checklistStats: aiChecklistStats,
    };
  }

  function buildAiAuditReportPlainText(): string {
    const lines: string[] = [
      `${AI_IS_AUDIT_DOSSIER.title.toUpperCase()} (${AI_IS_AUDIT_DOSSIER.assessmentCode})`,
      `${AI_IS_AUDIT_DOSSIER.subtitle}`,
      `Audit Team: ${reportPreparedBy || AI_IS_AUDIT_DOSSIER.auditTeam}`,
      `Distribution: ${reportAudience || "Executive Management & Board Audit Committee"}`,
      `Assessment Period: ${AI_IS_AUDIT_DOSSIER.assessmentPeriod} (Conducted November 2026)`,
      `Methodology: ${AI_IS_AUDIT_DOSSIER.methodology}`,
      `Auditee Units: ${AI_IS_AUDIT_DOSSIER.auditeeUnits}`,
      `Criteria & Standards: ${AI_IS_AUDIT_DOSSIER.standards.join(" | ")}`,
      "",
      "=== EXECUTIVE SUMMARY – PRELIMINARY IS AUDIT REPORT ===",
      ...AI_IS_AUDIT_DOSSIER.executiveSummaryIntro,
      "",
      "Key Preliminary Assessment Gaps Identified:",
      ...AI_IS_AUDIT_DOSSIER.executiveKeyGaps.map((g, i) => `${i + 1}. ${g}`),
      "",
      AI_IS_AUDIT_DOSSIER.acknowledgement,
      "",
      "=== I. INTRODUCTION ===",
      ...AI_IS_AUDIT_DOSSIER.introduction,
      "",
      "=== II. OBJECTIVE OF THE IS AUDIT ASSESSMENT ===",
      AI_IS_AUDIT_DOSSIER.objectiveIntro,
      "",
      ...AI_IS_AUDIT_DOSSIER.objectives.map((o, i) => `${i + 1}. ${o}`),
      "",
      "=== III. SCOPE OF THE ASSESSMENT ===",
      AI_IS_AUDIT_DOSSIER.scopeIntro,
      "",
      ...AI_IS_AUDIT_DOSSIER.scopeAreas.map((a) => `- ${a.code} (${a.title}): ${a.description}`),
      "",
      "=== IV. PRELIMINARY AUDIT FINDINGS, CRITERIA, THREAT, VULNERABILITY, IMPACT & RECOMMENDATIONS ===",
      ...reportFilteredFindings.map(({ seed, live }) => {
        const sev = (live?.severity || seed.severity).toUpperCase();
        return [
          `Finding ${seed.no} (${seed.findingCode}) [${sev} RISK]: ${seed.findingStatement}`,
          `  - Criteria (ISO/IEC 42001): ${seed.criteria}`,
          `  - NBE Standards: ${seed.nbeRequirements.join("; ")}`,
          `  - Threat: ${seed.threat}`,
          `  - Vulnerability: ${seed.vulnerability}`,
          `  - Root Cause: ${live?.root_cause || seed.rootCause}`,
          `  - Impact: ${seed.impact}`,
          `  - Recommendation: ${live?.recommendation || seed.recommendation}`,
          `  - Management Response: ${live?.management_response || seed.managementResponse}`,
          `  - CAPA Action Plan: ${live?.action_plan || seed.actionPlan} (Owner: ${live?.owner || seed.owner}, Due: ${live?.due_date || seed.dueDate})`,
        ].join("\n");
      }),
      "",
      "=== V. AI CONTROL COMPLIANCE CHECKLIST SUMMARY ===",
      ...AI_IS_AUDIT_CHECKLIST_ITEMS.map((item) => {
        const liveCtl = aiControlStatusByRef.get(item.itemRef);
        return `${item.itemRef} [${liveCtl?.result || item.result}]: ${item.question}\n  Observation: ${liveCtl?.comment || item.auditorComment}`;
      }),
    ];
    return lines.join("\n");
  }

  async function copyAiAuditReportText() {
    const text = buildAiAuditReportPlainText();
    try {
      await navigator.clipboard.writeText(text);
      onNotify("Complete AI IS Audit Assessment Control report text copied to clipboard");
    } catch {
      triggerBlobDownload(
        text,
        `${AI_IS_AUDIT_DOSSIER.assessmentCode}-complete-report-text.txt`,
        "text/plain;charset=utf-8"
      );
      onNotify("Complete AI IS Audit Assessment Control report text downloaded");
    }
  }

  function handleExportAiAuditPdf(useAllFindings = false) {
    const dateStamp = new Date().toISOString().slice(0, 10);
    exportAiAuditReportPdf(buildAiAuditExportContext(useAllFindings), dateStamp);
    onNotify("AI IS Audit Assessment Control PDF report downloaded");
  }

  function handleExportAiPreliminaryReportPdf() {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const ctx: AiAuditReportExportContext = {
      ...buildAiAuditExportContext(true),
      editionLabel: "Preliminary IS Audit Report",
      findingFilterLabel: "All 10 Preliminary Findings",
    };
    exportAiAuditReportPdf(
      ctx,
      dateStamp,
      `${AI_IS_AUDIT_DOSSIER.assessmentCode}-preliminary-is-audit-report-${dateStamp}.pdf`
    );
    onNotify("AI Usage, Awareness & Readiness Preliminary IS Audit Report PDF downloaded");
  }

  function handleExportAiIntroObjectivesPdf() {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const ctx: AiAuditReportExportContext = {
      ...buildAiAuditExportContext(true),
      editionLabel: "Preliminary IS Audit Report",
      findingFilterLabel: "Sections I & II — Introduction & Objectives",
    };
    exportAiIntroObjectivesPdf(
      ctx,
      dateStamp,
      `${AI_IS_AUDIT_DOSSIER.assessmentCode}-introduction-objectives-${dateStamp}.pdf`
    );
    onNotify("Introduction & Objectives PDF downloaded (Sections I & II)");
  }

  function handleExportAiAuditExcel(useAllFindings = false) {
    const dateStamp = new Date().toISOString().slice(0, 10);
    exportAiAuditReportExcel(buildAiAuditExportContext(useAllFindings), dateStamp);
    onNotify("AI IS Audit Assessment Control Excel workbook downloaded");
  }

  async function createEngagement(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) {
      onNotify("View-only access: Cannot modify Internal Audit records.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/audit/engagements`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          auditCode: auditCode || `AUD-2027-${Math.floor(10 + Math.random() * 89)}`,
          title: auditTitle,
          entityName: auditEntity || auditTitle,
          auditType,
          riskRating: auditRisk,
          leadAuditor: auditLead,
          startDate: auditStart || null,
          endDate: auditEnd || null,
          scope: auditScope,
          objectives: auditObjectives,
          auditProgram,
          status: "PLANNED",
        }),
      });
      if (!res.ok) throw new Error("Could not create audit engagement");
      setNewAuditOpen(false);
      setAuditCode("");
      setAuditTitle("");
      setAuditEntity("");
      setAuditScope("");
      setAuditObjectives("");
      setAuditProgram("");
      onNotify("Audit engagement added to annual plan");
      await loadAll();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function updateEngagement(id: number, patch: Record<string, unknown>) {
    if (!canEdit) {
      onNotify("View-only access: Cannot modify Internal Audit records.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/audit/engagements/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error("Failed to update engagement");
      onNotify("Audit engagement updated");
      await loadAll();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function createUniverseEntity(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) {
      onNotify("View-only access: Cannot modify Internal Audit records.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/audit/universe`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: uniName,
          businessUnit: uniUnit,
          riskRating: uniRisk,
          owner: uniOwner || username,
          auditFrequency: uniFreq,
          inherentScore: uniRisk === "CRITICAL" ? 21 : uniRisk === "HIGH" ? 16 : uniRisk === "MEDIUM" ? 10 : 5,
        }),
      });
      if (!res.ok) throw new Error("Failed to add audit universe entity");
      setUniName("");
      setUniUnit("");
      setUniOwner("");
      setShowUniverseForm(false);
      onNotify("Entity added to Audit Universe");
      await loadAll();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function updateUniverseCoverage(id: number, coverageStatus: string) {
    if (!canEdit) {
      onNotify("View-only access: Cannot modify Internal Audit records.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/audit/universe/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ coverageStatus }),
      });
      if (!res.ok) throw new Error("Failed to update coverage");
      await loadAll();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function uploadAuditChecklist(e: React.ChangeEvent<HTMLInputElement>) {
    if (!canEdit) {
      onNotify("View-only access: Cannot import checklists.");
      e.target.value = "";
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    form.append("name", file.name.replace(/\.(xlsx|csv)$/i, ""));
    form.append("engagementId", String(selectedEngagementId));
    setUploading(true);
    try {
      const res = await fetch(`${apiBase}/checklists/import`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Checklist import failed");
      onNotify(`Imported ${data.importedRows} checklist items (${data.rejectedRows} rejected)`);
      setSelectedChecklistId(data.templateId);
      await loadAll();
      onRefreshParent();
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function updateChecklistItem(itemId: number, result?: string) {
    if (!canEdit) {
      onNotify("View-only access: Cannot update checklist items.");
      return;
    }
    if (result) {
      setChecklists((prev) =>
        prev.map((tmpl) => ({
          ...tmpl,
          items: tmpl.items?.map((it) =>
            it.id === itemId ? { ...it, result: result as ChecklistItem["result"] } : it
          ),
        }))
      );
    }
    try {
      const body: Record<string, unknown> = {};
      if (result) body.result = result;
      if (commentDrafts[itemId] !== undefined) body.auditorComment = commentDrafts[itemId];
      const res = await fetch(`${apiBase}/checklists/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Could not update test result");
      onNotify("Checklist test result saved");
      await loadAll();
      onRefreshParent();
    } catch (err) {
      await loadAll();
      onNotify((err as Error).message);
    }
  }

  async function completeChecklist(id: number) {
    if (!canEdit) {
      onNotify("View-only access: Cannot complete checklists.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/checklists/templates/${id}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reviewedBy: username }),
      });
      if (!res.ok) throw new Error("Could not complete checklist");
      onNotify("Checklist marked completed and ready for summary report export");
      await loadAll();
      onRefreshParent();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function createWorkingPaper(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) {
      onNotify("View-only access: Cannot create working papers.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/audit/working-papers`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          engagementId: selectedEngagementId,
          title: wpTitle,
          procedureType: wpType,
          sampleSize: wpSample,
          testingSummary: wpSummary,
        }),
      });
      if (!res.ok) throw new Error("Failed to create working paper");
      setWpTitle("");
      setWpSample("");
      setWpSummary("");
      onNotify("Working paper recorded");
      await loadAll();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function updateWorkingPaper(id: number, status: string) {
    if (!canEdit) {
      onNotify("View-only access: Cannot modify working papers.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/audit/working-papers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          status,
          reviewerNotes: reviewerNoteDrafts[id],
        }),
      });
      if (!res.ok) throw new Error("Failed to update working paper");
      onNotify("Working paper updated");
      await loadAll();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function uploadWorkingPaperEvidence(wpId: number, e: React.ChangeEvent<HTMLInputElement>) {
    if (!canEdit) {
      onNotify("View-only access: Cannot upload evidence.");
      e.target.value = "";
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    form.append("entityType", "WORKING_PAPER");
    form.append("entityId", String(wpId));
    form.append("classification", "AUDIT_EVIDENCE");
    try {
      const res = await fetch(`${apiBase}/evidence`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      if (!res.ok) throw new Error("Evidence upload failed");
      onNotify(`Attached ${file.name} to working paper`);
      await loadAll();
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      e.target.value = "";
    }
  }

  async function uploadChecklistItemEvidence(
    itemId: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    if (!canEdit) {
      onNotify("View-only access: Cannot upload checklist evidence.");
      e.target.value = "";
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    form.append("entityType", "CHECKLIST_ITEM");
    form.append("entityId", String(itemId));
    form.append("classification", "AUDIT_EVIDENCE");
    try {
      const res = await fetch(`${apiBase}/evidence`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      if (!res.ok) throw new Error("Checklist evidence upload failed");
      onNotify(`Attached ${file.name} to AI control checklist item`);
      await loadAll();
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      e.target.value = "";
    }
  }

  async function createFinding(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) {
      onNotify("View-only access: Cannot create audit findings.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/findings`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          findingCode: fndCode || `FND-2026-${Math.floor(10 + Math.random() * 89)}`,
          title: fndTitle,
          severity: fndSeverity,
          owner: fndOwner || "Unassigned",
          rootCause: fndRootCause,
          recommendation: fndRec,
          criteria: fndCriteria || null,
          threat: fndThreat || null,
          vulnerability: fndVulnerability || null,
          impact: fndImpact || null,
          dueDate: fndDue || null,
          engagementId: selectedEngagementId,
        }),
      });
      if (!res.ok) throw new Error("Could not register finding");
      setShowFindingForm(false);
      setFndCode("");
      setFndTitle("");
      setFndOwner("");
      setFndRootCause("");
      setFndRec("");
      setFndCriteria("");
      setFndThreat("");
      setFndVulnerability("");
      setFndImpact("");
      setFndDue("");
      onNotify("Audit finding registered");
      await loadAll();
      onRefreshParent();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function updateFinding(id: number, patch: Record<string, unknown>, message: string) {
    if (!canEdit) {
      onNotify("View-only access: Cannot update audit findings.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/findings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error("Failed to update finding");
      onNotify(message);
      await loadAll();
      onRefreshParent();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  function openFindingDetail(f: FindingItem) {
    setSelectedFindingId(f.id);
    setMgmtResponseDraft(f.management_response || "");
    setActionPlanDraft(f.action_plan || "");
    setReopenReasonDraft(f.reopen_reason || "");
  }

  function loadMappingDraftForFinding(targetCodeOrFinding: string | FindingItem) {
    const targetFinding =
      typeof targetCodeOrFinding === "string"
        ? findings.find((f) => f.finding_code === targetCodeOrFinding) || null
        : targetCodeOrFinding;
    const code =
      typeof targetCodeOrFinding === "string"
        ? targetCodeOrFinding
        : targetCodeOrFinding.finding_code;
    const seed = aiSeedByCode.get(code);
    setMappingFindingId(targetFinding?.id ?? null);
    setMappingFindingCode(code);
    setMappingIsoClauses(
      targetFinding?.iso_42001_clauses?.length
        ? [...targetFinding.iso_42001_clauses]
        : seed
        ? [...seed.iso42001Clauses]
        : []
    );
    setMappingNbeReqs(
      targetFinding?.nbe_requirements?.length
        ? [...targetFinding.nbe_requirements]
        : seed
        ? [...seed.nbeRequirements]
        : []
    );
    setMappingControlRefs(
      targetFinding?.linked_control_refs?.length
        ? [...targetFinding.linked_control_refs]
        : seed
        ? [...seed.linkedControlRefs]
        : []
    );
    setMappingCriteriaDraft(
      targetFinding?.criteria ||
        (seed
          ? `${seed.criteria} | NBE Standards: ${seed.nbeRequirements.join("; ")}`
          : "")
    );
    setMappingCustomIso("");
    setMappingCustomNbe("");
  }

  function openControlMappingModal(targetCodeOrFinding?: string | FindingItem) {
    const defaultTarget =
      targetCodeOrFinding ||
      findings.find((f) => f.finding_code.startsWith("FND-2026-AI-")) ||
      findings[0] ||
      "FND-2026-AI-01";
    loadMappingDraftForFinding(defaultTarget);
    setMappingModalOpen(true);
  }

  function toggleMappedValue(
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    value: string
  ) {
    setter((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  }

  function addCustomMappingValue(
    raw: string,
    clearInput: () => void,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setter((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    clearInput();
  }

  function syncMappingCriteriaFromClauses() {
    const parts: string[] = [];
    if (mappingIsoClauses.length > 0) {
      parts.push(`ISO/IEC 42001:2023 (${mappingIsoClauses.join("; ")})`);
    }
    if (mappingNbeReqs.length > 0) {
      parts.push(`NBE Standards: ${mappingNbeReqs.join("; ")}`);
    }
    setMappingCriteriaDraft(parts.join(" | "));
  }

  async function saveControlMapping(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) {
      onNotify("View-only access: Cannot modify control mappings.");
      return;
    }
    const targetFinding =
      (mappingFindingId !== null
        ? findings.find((f) => f.id === mappingFindingId)
        : null) || findings.find((f) => f.finding_code === mappingFindingCode);
    if (!targetFinding) {
      onNotify("Finding record is not yet loaded; refresh and try again.");
      return;
    }
    setMappingSaving(true);
    try {
      const res = await fetch(`${apiBase}/findings/${targetFinding.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          iso42001Clauses: mappingIsoClauses,
          nbeRequirements: mappingNbeReqs,
          linkedControlRefs: mappingControlRefs,
          criteria: mappingCriteriaDraft,
        }),
      });
      if (!res.ok) throw new Error("Failed to save control mapping");
      setMappingModalOpen(false);
      onNotify(
        `Linked ${targetFinding.finding_code} to ${mappingIsoClauses.length} ISO/IEC 42001 and ${mappingNbeReqs.length} NBE clauses`
      );
      await loadAll();
      onRefreshParent();
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setMappingSaving(false);
    }
  }

  function renderAiComplianceChecklist() {
    const items = aiAuditChecklist?.items || [];
    const passPct = (aiChecklistStats.pass / aiChecklistStats.total) * 100;
    const failPct = (aiChecklistStats.fail / aiChecklistStats.total) * 100;
    const naPct = (aiChecklistStats.na / aiChecklistStats.total) * 100;

    return (
      <MotionConfig reducedMotion="user">
        <section className="panel ia-section-card ia-comp-panel">
          <div className="ia-comp-hero">
            <div className="ia-comp-hero-head">
              <div>
                <div className="ia-comp-badge-row">
                  <span className="ia-code">{AI_IS_AUDIT_DOSSIER.assessmentCode}</span>
                  <span
                    className={`status ${
                      aiAuditChecklist?.status === "COMPLETED" ? "closed" : "in_progress"
                    }`}
                  >
                    {aiAuditChecklist?.status || "COMPLETED"}
                  </span>
                  <span className="ia-comp-std-pill">
                    ISO/IEC 42001:2023 · NBE IT Risk · ISO 27001/27002
                  </span>
                </div>
                <h3>AI Usage, Awareness &amp; Readiness — Interactive Compliance Checklist</h3>
                <p>
                  Verify control compliance across all {aiChecklistStats.total} auditable AI
                  control areas (AI-CTL-01 to AI-CTL-
                  {String(aiChecklistStats.total).padStart(2, "0")}), record auditor observations,
                  attach supporting evidence, and jump directly to linked findings.
                </p>
              </div>
              <div className="ia-comp-actions no-print">
                {view !== "IS Audit Assessments" && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setIsAuditSectionTab("ALL");
                      onNavigate("IS Audit Assessments");
                    }}
                  >
                    <Cpu size={14} /> Open Report Dossier
                  </button>
                )}
                {aiAuditChecklist && aiAuditChecklist.status !== "COMPLETED" && canEdit && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => completeChecklist(aiAuditChecklist.id)}
                  >
                    <CheckCircle2 size={14} /> Complete Verification
                  </button>
                )}
                <button
                  type="button"
                  className="secondary"
                  onClick={() => handleExportAiAuditPdf(true)}
                >
                  <FileText size={14} /> Export PDF Report
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => handleExportAiAuditExcel(true)}
                >
                  <FileSpreadsheet size={14} /> Export Excel
                </button>
                <button type="button" className="primary ia-navy-btn" onClick={onOpenReport}>
                  <Download size={14} /> Summary Modal
                </button>
              </div>
            </div>

            <div className="ia-comp-kpis">
              <div className="ia-comp-kpi">
                <small>Applicable Compliance Rate</small>
                <strong className="tabular-nums">{aiChecklistStats.complianceRate}%</strong>
                <span>
                  {aiChecklistStats.pass} passing of {aiChecklistStats.pass + aiChecklistStats.fail}{" "}
                  applicable
                </span>
              </div>
              <div className="ia-comp-kpi pass">
                <small>Compliant (PASS)</small>
                <strong className="tabular-nums">{aiChecklistStats.pass}</strong>
                <span>Controls operating effectively</span>
              </div>
              <div className="ia-comp-kpi fail">
                <small>Control Gaps (FAIL)</small>
                <strong className="tabular-nums">{aiChecklistStats.fail}</strong>
                <span>Mapped to Findings 1–10</span>
              </div>
              <div className="ia-comp-kpi na">
                <small>Not Applicable / Pending</small>
                <strong className="tabular-nums">
                  {aiChecklistStats.na} / {aiChecklistStats.pending}
                </strong>
                <span>{aiChecklistStats.evaluatedPct}% assessment evaluated</span>
              </div>
            </div>

            <div className="ia-comp-progress-wrap">
              <div className="ia-comp-progress-label">
                <span>Control Verification Distribution ({aiChecklistStats.total} Controls)</span>
                <span className="tabular-nums">
                  {aiChecklistStats.pass} Pass · {aiChecklistStats.fail} Fail · {aiChecklistStats.na}{" "}
                  N/A · {aiChecklistStats.pending} Pending
                </span>
              </div>
              <div className="ia-comp-progress" aria-label="Checklist compliance breakdown">
                <motion.i
                  className="pass"
                  initial={false}
                  animate={{ width: `${passPct}%` }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.i
                  className="fail"
                  initial={false}
                  animate={{ width: `${failPct}%` }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.i
                  className="na"
                  initial={false}
                  animate={{ width: `${naPct}%` }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </div>
          </div>

          <div className="ia-comp-toolbar no-print">
            <div className="segmented-control" role="group" aria-label="Filter checklist by result">
              {(
                [
                  { key: "ALL", label: `All (${aiChecklistStats.total})` },
                  { key: "FAIL", label: `Fail (${aiChecklistStats.fail})` },
                  { key: "PASS", label: `Pass (${aiChecklistStats.pass})` },
                  { key: "N/A", label: `N/A (${aiChecklistStats.na})` },
                  { key: "PENDING", label: `Pending (${aiChecklistStats.pending})` },
                ] as const
              ).map((f) => (
                <motion.button
                  key={f.key}
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ duration: 0.14 }}
                  className={aiChecklistFilter === f.key ? "seg-btn active" : "seg-btn"}
                  onClick={() => setAiChecklistFilter(f.key)}
                >
                  {f.label}
                </motion.button>
              ))}
            </div>

            <div className="ia-is-search">
              <Search size={13} />
              <input
                type="search"
                aria-label="Search AI compliance controls"
                placeholder="Search AI-CTL, scope, ISO clause, finding..."
                value={aiChecklistSearch}
                onChange={(e) => setAiChecklistSearch(e.target.value)}
              />
            </div>
          </div>

          {items.length === 0 ? (
            <div className="ia-comp-empty">
              <ListChecks size={20} />
              <div>
                <b>Loading AI IS Audit compliance controls...</b>
                <p>
                  Controls AI-CTL-01 through AI-CTL-{String(AI_IS_AUDIT_CHECKLIST_ITEMS.length).padStart(2, "0")}{" "}
                  are synchronized with the Internal Audit checklist repository.
                </p>
              </div>
            </div>
          ) : (
            <div className="ia-comp-list">
              <AnimatePresence mode="popLayout" initial={true}>
                {filteredAiChecklistItems.map((item, idx) => {
                  const refCode = item.item_ref || `CHK-${item.id}`;
                  const meta = AI_CONTROL_META[refCode];
                  const itemEvidence = checklistEvidenceList.filter(
                    (ev) => ev.entity_id === item.id
                  );
                  const statusSlug = item.result.toLowerCase().replace("/", "");
                  return (
                    <motion.article
                      key={item.id}
                      layout="position"
                      initial={{ opacity: 0, y: 12, scale: 0.955 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      whileHover={{ scale: 1.005, y: -1 }}
                      transition={{
                        duration: 0.25,
                        delay: Math.min(idx * 0.025, 0.24),
                        ease: [0.16, 1, 0.3, 1],
                        layout: { duration: 0.22, ease: [0.16, 1, 0.3, 1] },
                      }}
                      className={`ia-comp-card status-${statusSlug}`}
                    >
                      <div className="ia-comp-card-top">
                        <div className="ia-comp-card-main">
                          <div className="ia-comp-meta">
                            <span className="ia-code">{refCode}</span>
                            <AnimatePresence mode="wait" initial={false}>
                              <motion.span
                                key={item.result}
                                initial={{ opacity: 0, scale: 0.65, y: -3 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.65, y: 3 }}
                                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                                className={`ia-comp-status-pill ${statusSlug}`}
                              >
                                {item.result}
                              </motion.span>
                            </AnimatePresence>
                            {meta && (
                              <span className="ia-comp-scope-tag">
                                {meta.scopeCode} · {meta.scopeLabel}
                              </span>
                            )}
                            {meta?.isoRef && (
                              <span className="ia-comp-iso-tag">{meta.isoRef}</span>
                            )}
                            {meta?.findingCode && (
                              <button
                                type="button"
                                className="ia-comp-finding-link no-print"
                                onClick={() => jumpToAiFindings(meta.findingCode)}
                              >
                                <AlertTriangle size={11} /> {meta.findingCode}
                              </button>
                            )}
                          </div>
                          <h4>{item.question}</h4>
                          {item.expected_evidence && (
                            <p className="ia-comp-evidence-req">
                              <b>Expected Evidence:</b> {item.expected_evidence}
                            </p>
                          )}
                        </div>

                        <div className="ia-comp-controls">
                          <div
                            className="ia-result-pills"
                            role="group"
                            aria-label={`Set result for ${refCode}`}
                          >
                            {(["PASS", "FAIL", "N/A", "PENDING"] as const).map((r) => {
                              const rKey = r.toLowerCase().replace("/", "");
                              const isSelected = item.result === r;
                              return (
                                <motion.button
                                  key={r}
                                  type="button"
                                  disabled={!canEdit}
                                  whileHover={canEdit ? { scale: 1.05 } : undefined}
                                  whileTap={canEdit ? { scale: 0.94 } : undefined}
                                  transition={{ duration: 0.14 }}
                                  className={`ia-res-btn ia-res-animated ${rKey} ${
                                    isSelected ? "selected" : ""
                                  }`}
                                  onClick={() => updateChecklistItem(item.id, r)}
                                >
                                  <AnimatePresence initial={false}>
                                    {isSelected && (
                                      <motion.span
                                        key={`ia-res-pill-bg-${item.id}-${rKey}`}
                                        layoutId={`ia-res-pill-bg-${item.id}`}
                                        initial={{ opacity: 0, scale: 0.84 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.84 }}
                                        transition={{
                                          type: "spring",
                                          stiffness: 460,
                                          damping: 30,
                                          opacity: { duration: 0.15 },
                                        }}
                                        className={`ia-res-pill-bg ${rKey}`}
                                      />
                                    )}
                                  </AnimatePresence>
                                  <motion.span
                                    className="ia-res-pill-label"
                                    animate={{ scale: isSelected ? 1.03 : 1 }}
                                    transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                                  >
                                    {r}
                                  </motion.span>
                                </motion.button>
                              );
                            })}
                          </div>
                          <small className="ia-comp-tested-by">
                            Tested by: {item.tested_by || "IS Audit Team"}
                          </small>
                        </div>
                      </div>

                      <div className="ia-comp-card-foot">
                        <div className="ia-comment-row" style={{ flex: 1 }}>
                          <input
                            placeholder="Record auditor observation, gap details, or remediation verification note..."
                            disabled={!canEdit}
                            value={
                              commentDrafts[item.id] !== undefined
                                ? commentDrafts[item.id]
                                : item.auditor_comment || ""
                            }
                            onChange={(e) =>
                              setCommentDrafts((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            className="mini-btn no-print"
                            disabled={!canEdit}
                            onClick={() => updateChecklistItem(item.id)}
                          >
                            Save Note
                          </button>
                        </div>

                        <div className="ia-comp-evidence-bar">
                          {canEdit && (
                            <label className="mini-btn no-print" style={{ cursor: "pointer" }}>
                              <UploadCloud size={12} /> Attach Evidence
                              <input
                                type="file"
                                hidden
                                onChange={(e) => uploadChecklistItemEvidence(item.id, e)}
                              />
                            </label>
                          )}
                          {itemEvidence.map((ev) => (
                            <span key={ev.id} className="ia-file-tag">
                              <FolderOpen size={12} /> {ev.original_filename}
                            </span>
                          ))}
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
              {filteredAiChecklistItems.length === 0 && (
                <p className="muted" style={{ textAlign: "center", padding: 24 }}>
                  No AI compliance checklist controls match the current filter or search.
                </p>
              )}
            </div>
          )}
        </section>
      </MotionConfig>
    );
  }

  function renderAiReportGeneratorPreview() {
    const anySectionSelected = Object.values(reportSections).some(Boolean);
    const highCount = reportFilteredFindings.filter(
      ({ seed, live }) => (live?.severity || seed.severity).toUpperCase() === "HIGH"
    ).length;
    const medCount = reportFilteredFindings.filter(
      ({ seed, live }) => (live?.severity || seed.severity).toUpperCase() === "MEDIUM"
    ).length;

    return (
      <div className="ia-gen-studio">
        <section className="panel ia-section-card ia-gen-builder no-print">
          <div className="panel-head">
            <div>
              <div className="eyebrow">INTERACTIVE REPORT BUILDER &amp; LIVE PREVIEW</div>
              <h3>Generate &amp; Preview AI Usage, Awareness &amp; Readiness Report</h3>
              <p>
                Configure the report edition, filter findings by risk or status, toggle dossier
                sections, preview formatted tables live, and export to PDF/Print, HTML, or Markdown.
              </p>
            </div>
            <span className="panel-icon teal">
              <SlidersHorizontal size={16} />
            </span>
          </div>

          <div className="ia-gen-grid">
            <label>
              Report Edition / Classification
              <select
                value={reportClassification}
                onChange={(e) =>
                  setReportClassification(
                    e.target.value as "PRELIMINARY" | "BOARD" | "MANAGEMENT"
                  )
                }
              >
                <option value="PRELIMINARY">Preliminary IS Audit Report</option>
                <option value="BOARD">Board Audit Committee Pack</option>
                <option value="MANAGEMENT">Management CAPA Briefing</option>
              </select>
            </label>

            <label>
              Findings Scope Filter
              <select
                value={reportFindingFilter}
                onChange={(e) =>
                  setReportFindingFilter(
                    e.target.value as "ALL" | "HIGH" | "MEDIUM" | "OPEN_ONLY"
                  )
                }
              >
                <option value="ALL">All Preliminary Findings (10)</option>
                <option value="HIGH">High Risk Findings Only (9)</option>
                <option value="MEDIUM">Medium Risk Findings Only (1)</option>
                <option value="OPEN_ONLY">Open / Unverified Findings Only</option>
              </select>
            </label>

            <label>
              Prepared By (Audit Team)
              <input
                type="text"
                value={reportPreparedBy}
                onChange={(e) => setReportPreparedBy(e.target.value)}
                placeholder="IS Audit Team · Internal Audit Department"
              />
            </label>

            <label>
              Target Audience / Distribution
              <input
                type="text"
                value={reportAudience}
                onChange={(e) => setReportAudience(e.target.value)}
                placeholder="Executive Management & Board Audit Committee"
              />
            </label>
          </div>

          <div className="ia-gen-toggles-wrap">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <span className="ia-gen-toggles-lbl">Included Report Sections:</span>
              <button
                type="button"
                className="mini-btn"
                onClick={() => {
                  setReportClassification("PRELIMINARY");
                  setReportFindingFilter("ALL");
                  setIsAuditObjPillarFilter("ALL");
                  setReportSections({
                    executiveSummary: true,
                    introduction: true,
                    objectives: true,
                    methodology: true,
                    scope: true,
                    findingCriteria: true,
                    complianceMapping: true,
                    recommendations: true,
                    controlChecklist: true,
                  });
                  onNotify("Restored complete Preliminary IS Audit Report text (all sections & findings)");
                }}
              >
                <RotateCcw size={11} /> Restore Complete Report Text
              </button>
            </div>
            <div className="ia-gen-toggles">
              {(
                [
                  { key: "methodology", label: "Section Overview (Background, Methodology & Scope)" },
                  { key: "executiveSummary", label: "Executive Summary" },
                  { key: "introduction", label: "I. Introduction" },
                  { key: "objectives", label: "II. Detailed Objectives Checklist (11)" },
                  { key: "scope", label: "III. Scope Areas (AI-01–AI-12)" },
                  { key: "findingCriteria", label: "IV. Finding Criteria Table" },
                  { key: "complianceMapping", label: "IV-B. ISO 42001 & NBE Mapping" },
                  { key: "recommendations", label: "V. Recommendation & CAPA Table" },
                  { key: "controlChecklist", label: `VI. Control Checklist (${AI_IS_AUDIT_CHECKLIST_ITEMS.length})` },
                ] as const
              ).map((sec) => (
                <label
                  key={sec.key}
                  className={`ia-gen-toggle-pill ${reportSections[sec.key] ? "active" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={reportSections[sec.key]}
                    onChange={() => toggleReportSection(sec.key)}
                  />
                  <span>{sec.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="ia-gen-actions">
            <button
              type="button"
              className="primary ia-navy-btn"
              onClick={handleGenerateReportPreview}
            >
              <RefreshCw size={14} /> Generate Report Preview
            </button>
            <button
              type="button"
              className="primary ia-prelim-pdf-btn"
              onClick={handleExportAiPreliminaryReportPdf}
            >
              <FileText size={14} /> Export Preliminary Report PDF
            </button>
            <button
              type="button"
              className="secondary ia-intro-obj-pdf-btn"
              onClick={handleExportAiIntroObjectivesPdf}
            >
              <Download size={14} /> Export Intro &amp; Objectives PDF
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => handleExportAiAuditPdf(false)}
            >
              <Download size={14} /> Export Custom PDF
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => handleExportAiAuditExcel(false)}
            >
              <FileSpreadsheet size={14} /> Export Excel (.xlsx)
            </button>
            <button type="button" className="secondary" onClick={handlePrintIsAuditDossier}>
              <Printer size={14} /> Print Layout
            </button>
            <button type="button" className="secondary" onClick={downloadAiAuditReportHtml}>
              <FileCode2 size={14} /> Export HTML
            </button>
            <button type="button" className="secondary" onClick={downloadAiAuditReportMarkdown}>
              <Download size={14} /> Export Markdown
            </button>
            <button type="button" className="secondary" onClick={copyAiAuditReportText}>
              <FileText size={14} /> Copy Complete Report Text
            </button>
            <button type="button" className="secondary" onClick={onOpenReport}>
              <FileText size={14} /> Assurance Modal
            </button>
          </div>
        </section>

        <article className="panel ia-gen-preview-sheet" aria-label="AI IS Audit Report Live Preview">
          <div className="ia-print-only-strip">
            <span>ENTERPRISE GRC 360 · INTERNAL AUDIT &amp; ASSURANCE CONTROL PACK</span>
            <span>
              {AI_IS_AUDIT_DOSSIER.assessmentCode} · {reportEditionLabel.toUpperCase()} · PRINT COPY
            </span>
          </div>

          <motion.div
            key={`${reportClassification}-${reportGeneratedAt}`}
            {...REPORT_HEADER_MOTION}
            className="ia-gen-doc-head"
          >
            <div>
              <div className="ia-gen-doc-badges">
                <span className="ia-code">{AI_IS_AUDIT_DOSSIER.assessmentCode}</span>
                <span className="ia-gen-edition-badge">{reportEditionLabel}</span>
                <span className="status reporting">
                  {formatLabel(aiAuditEngagement?.status || "REPORTING")}
                </span>
              </div>
              <h2>{AI_IS_AUDIT_DOSSIER.title}</h2>
              <p className="ia-gen-doc-sub">{AI_IS_AUDIT_DOSSIER.subtitle}</p>
            </div>
            <div className="ia-gen-doc-meta">
              <div>
                <small>Prepared By</small>
                <b>{reportPreparedBy || AI_IS_AUDIT_DOSSIER.auditTeam}</b>
              </div>
              <div>
                <small>Distribution</small>
                <b>{reportAudience || "Executive Management & Board Audit Committee"}</b>
              </div>
              <div>
                <small>Assessment Period</small>
                <b>{AI_IS_AUDIT_DOSSIER.assessmentPeriod}</b>
              </div>
              <div>
                <small>Methodology</small>
                <b>{AI_IS_AUDIT_DOSSIER.methodology}</b>
              </div>
              <div>
                <small>Auditee Units</small>
                <b>{AI_IS_AUDIT_DOSSIER.auditeeUnits}</b>
              </div>
              <div>
                <small>Preview Generated</small>
                <b className="tabular-nums">{reportGeneratedAt}</b>
              </div>
            </div>
          </motion.div>

          <div className="ia-gen-kpis">
            <motion.div {...REPORT_CARD_MOTION(0)} className="ia-gen-kpi">
              <small>Findings in Report</small>
              <strong className="tabular-nums">{reportFilteredFindings.length} / 10</strong>
              <span>
                {highCount} High · {medCount} Medium
              </span>
            </motion.div>
            <motion.div {...REPORT_CARD_MOTION(1)} className="ia-gen-kpi">
              <small>Applicable Control Rate</small>
              <strong className="tabular-nums">{aiChecklistStats.complianceRate}%</strong>
              <span>
                {aiChecklistStats.pass} Pass · {aiChecklistStats.fail} Fail · {aiChecklistStats.na}{" "}
                N/A
              </span>
            </motion.div>
            <motion.div {...REPORT_CARD_MOTION(2)} className="ia-gen-kpi">
              <small>Auditable AI Scope</small>
              <strong className="tabular-nums">{AI_IS_AUDIT_DOSSIER.scopeAreas.length} Areas</strong>
              <span>AI-01 through AI-12</span>
            </motion.div>
            <motion.div {...REPORT_CARD_MOTION(3)} className="ia-gen-kpi">
              <small>Composite Opinion</small>
              <strong>{formatLabel(aiAuditEngagement?.overall_rating || "NEEDS_IMPROVEMENT")}</strong>
              <span>Auditee: {AI_IS_AUDIT_DOSSIER.auditeeUnits}</span>
            </motion.div>
          </div>

          {!anySectionSelected && (
            <div className="ia-comp-empty">
              <FileText size={20} />
              <div>
                <b>No report sections selected</b>
                <p>Enable one or more report sections in the builder above to populate the preview.</p>
              </div>
            </div>
          )}

          <AnimatePresence initial={false}>
          {reportSections.methodology && (
            <motion.section key="gen-methodology" {...REPORT_SECTION_MOTION} className="ia-gen-section">
              <motion.div {...REPORT_HEADER_MOTION} className="ia-gen-sec-title">
                <span className="ia-code">OVERVIEW</span>
                <h4>
                  Section Overview — Executive Background, RBIA Methodology &amp; Scope Coverage
                </h4>
              </motion.div>
              <div className="ia-overview-grid">
                <motion.div
                  {...REPORT_CARD_MOTION(0)}
                  whileHover={{ y: -2, scale: 1.005 }}
                  className="ia-overview-card"
                >
                  <div className="ia-overview-card-head">
                    <BookOpen size={14} />
                    <b>1. Executive Background &amp; Mandate</b>
                  </div>
                  <div className="ia-overview-copy">
                    {AI_IS_AUDIT_DOSSIER.sectionOverview.executiveBackground.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                  <div className="ia-overview-meta-row">
                    <span>Plan: FY 2026/2027</span>
                    <span>Period: {AI_IS_AUDIT_DOSSIER.assessmentPeriod}</span>
                    <span>Units: {AI_IS_AUDIT_DOSSIER.auditeeUnits}</span>
                  </div>
                </motion.div>
                <motion.div
                  {...REPORT_CARD_MOTION(1)}
                  whileHover={{ y: -2, scale: 1.005 }}
                  className="ia-overview-card"
                >
                  <div className="ia-overview-card-head">
                    <ShieldCheck size={14} />
                    <b>2. RBIA Methodology &amp; Assurance Criteria</b>
                  </div>
                  <div className="ia-overview-copy">
                    {AI_IS_AUDIT_DOSSIER.sectionOverview.methodologySummary.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                  <div className="ia-overview-meta-row">
                    <span>Approach: {AI_IS_AUDIT_DOSSIER.methodology}</span>
                    <span>
                      Control Tests: {aiChecklistStats.total} ({aiChecklistStats.fail} Fail ·{" "}
                      {aiChecklistStats.na} N/A · {aiChecklistStats.pass} Pass)
                    </span>
                  </div>
                </motion.div>
              </div>
              <div className="ia-overview-scope-block">
                <div className="ia-overview-scope-head">
                  <b>3. Scope Coverage Architecture (4 Pillars · Control Areas AI-01 to AI-12)</b>
                  <span>Aligned with ISO/IEC 42001:2023, ISO 27001/27002 &amp; NBE Directives</span>
                </div>
                <div className="ia-overview-pillars">
                  {AI_IS_AUDIT_DOSSIER.sectionOverview.scopeHighlights.map((item, idx) => (
                    <motion.div
                      {...REPORT_CARD_MOTION(idx)}
                      whileHover={{ y: -2, scale: 1.01 }}
                      className="ia-overview-pillar"
                      key={item.pillar}
                    >
                      <div className="ia-overview-pillar-top">
                        <b>{item.pillar}</b>
                        <span className="ia-code">{item.areas}</span>
                      </div>
                      <p>{item.summary}</p>
                    </motion.div>
                  ))}
                </div>
              </div>
              <div className="ia-is-standards">
                <span>Assessment Criteria &amp; Benchmarks:</span>
                {AI_IS_AUDIT_DOSSIER.standards.map((std) => (
                  <em key={std}>{std}</em>
                ))}
              </div>
            </motion.section>
          )}

          {reportSections.executiveSummary && (
            <motion.section key="gen-exec" {...REPORT_SECTION_MOTION} className="ia-gen-section">
              <motion.div {...REPORT_HEADER_MOTION} className="ia-gen-sec-title">
                <span className="ia-code">EXEC</span>
                <h4>Executive Summary — Preliminary IS Audit Report</h4>
              </motion.div>
              <div className="ia-prose-stack">
                {AI_IS_AUDIT_DOSSIER.executiveSummaryIntro.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
              <div className="ia-gap-box">
                <div className="ia-gap-box-title">
                  <AlertTriangle size={15} />
                  <b>
                    Key Preliminary Assessment Gaps Identified (
                    {AI_IS_AUDIT_DOSSIER.executiveKeyGaps.length})
                  </b>
                </div>
                <ul className="ia-gap-list">
                  {AI_IS_AUDIT_DOSSIER.executiveKeyGaps.map((gap, idx) => (
                    <li key={idx}>
                      <span className="ia-code tabular-nums">#{idx + 1}</span>
                      <span>{gap}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="ia-ack-note">
                <CheckCircle2 size={15} />
                <span>{AI_IS_AUDIT_DOSSIER.acknowledgement}</span>
              </div>
            </motion.section>
          )}

          {reportSections.introduction && (
            <motion.section key="gen-intro" {...REPORT_SECTION_MOTION} className="ia-gen-section">
              <motion.div {...REPORT_HEADER_MOTION} className="ia-gen-sec-title">
                <span className="ia-code">SEC I</span>
                <h4>I. Introduction</h4>
              </motion.div>
              <div className="ia-prose-stack">
                {AI_IS_AUDIT_DOSSIER.introduction.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
            </motion.section>
          )}

          {reportSections.objectives && (
            <motion.section key="gen-objectives" {...REPORT_SECTION_MOTION} className="ia-gen-section">
              <motion.div {...REPORT_HEADER_MOTION} className="ia-gen-sec-title">
                <span className="ia-code">SEC II</span>
                <h4>II. Objective of the IS Audit Assessment &amp; Detailed Objectives Checklist</h4>
              </motion.div>
              <p className="ia-section-lead">{AI_IS_AUDIT_DOSSIER.objectiveIntro}</p>

              <div className="ia-obj-pillar-strip">
                {(
                  [
                    {
                      key: "ALL",
                      label: "All Targets",
                      count: AI_IS_AUDIT_DOSSIER.objectiveTargets.length,
                      desc: "Complete 11-target assurance checklist",
                    },
                    {
                      key: "GOVERNANCE",
                      label: "Governance",
                      count: AI_IS_AUDIT_DOSSIER.objectiveTargets.filter(
                        (o) => o.pillar === "GOVERNANCE"
                      ).length,
                      desc: "Framework, RACI, inventory & approval policy",
                    },
                    {
                      key: "COMPLIANCE",
                      label: "Compliance & Security",
                      count: AI_IS_AUDIT_DOSSIER.objectiveTargets.filter(
                        (o) => o.pillar === "COMPLIANCE"
                      ).length,
                      desc: "Data protection, third-party clauses & NBE/ISO",
                    },
                    {
                      key: "AWARENESS",
                      label: "Employee Awareness",
                      count: AI_IS_AUDIT_DOSSIER.objectiveTargets.filter(
                        (o) => o.pillar === "AWARENESS"
                      ).length,
                      desc: "Staff AI literacy, verification & human oversight",
                    },
                    {
                      key: "READINESS",
                      label: "Readiness & Risk",
                      count: AI_IS_AUDIT_DOSSIER.objectiveTargets.filter(
                        (o) => o.pillar === "READINESS"
                      ).length,
                      desc: "Adoption screening, continuity & CAPA roadmap",
                    },
                  ] as const
                ).map((pill) => {
                  const targetsInPill =
                    pill.key === "ALL"
                      ? AI_IS_AUDIT_DOSSIER.objectiveTargets
                      : AI_IS_AUDIT_DOSSIER.objectiveTargets.filter((o) => o.pillar === pill.key);
                  const uniqueCtls = Array.from(
                    new Set(targetsInPill.flatMap((t) => t.linkedControlRefs))
                  );
                  const failCtls = uniqueCtls.filter(
                    (r) => aiControlStatusByRef.get(r)?.result === "FAIL"
                  ).length;
                  const passCtls = uniqueCtls.filter(
                    (r) => aiControlStatusByRef.get(r)?.result === "PASS"
                  ).length;
                  return (
                    <button
                      key={pill.key}
                      type="button"
                      className={`ia-obj-pillar-btn ${
                        isAuditObjPillarFilter === pill.key ? "active" : ""
                      }`}
                      onClick={() => setIsAuditObjPillarFilter(pill.key)}
                    >
                      <div className="ia-obj-pillar-top">
                        <span>{pill.label}</span>
                        <b className="tabular-nums">{pill.count}</b>
                      </div>
                      <small>{pill.desc}</small>
                      <span className="ia-obj-pillar-stat tabular-nums">
                        {uniqueCtls.length} controls · {passCtls} Pass · {failCtls} Fail
                      </span>
                    </button>
                  );
                })}
              </div>

              <ol className="ia-obj-verbatim-list">
                {AI_IS_AUDIT_DOSSIER.objectives.map((objText, idx) => (
                  <li key={idx}>
                    <span className="ia-code tabular-nums">
                      OBJ-{String(idx + 1).padStart(2, "0")}
                    </span>
                    <span>{objText}</span>
                  </li>
                ))}
              </ol>

              <div className="ia-gen-table-wrap">
                <table className="ia-gen-table">
                  <thead>
                    <tr>
                      <th>TARGET ID</th>
                      <th>PILLAR</th>
                      <th>AUDIT OBJECTIVE &amp; EXPECTED OUTCOME</th>
                      <th>BENCHMARK REFERENCE</th>
                      <th>LINKED CONTROL STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    <AnimatePresence mode="popLayout" initial={false}>
                      {filteredObjectiveTargets.map((target, idx) => (
                        <motion.tr
                          key={target.id}
                          layout="position"
                          initial={{ opacity: 0, scale: 0.98 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.97 }}
                          transition={{
                            duration: 0.2,
                            delay: Math.min(idx * 0.02, 0.16),
                            ease: [0.16, 1, 0.3, 1],
                          }}
                        >
                          <td className="mono-cell">
                            <span className="ia-code">{target.id}</span>
                          </td>
                          <td>
                            <span className={`ia-pillar-tag ${target.pillar.toLowerCase()}`}>
                              {target.pillarLabel}
                            </span>
                          </td>
                          <td>
                            <b>{target.targetArea}</b>
                            <p style={{ margin: "3px 0" }}>{target.statement}</p>
                            <small style={{ color: "#52647b" }}>
                              <strong>Target Outcome:</strong> {target.expectedOutcome}
                            </small>
                          </td>
                          <td>{target.benchmarkRef}</td>
                          <td>
                            <div className="ia-obj-ctl-list">
                              {target.linkedControlRefs.map((ref) => {
                                const res = aiControlStatusByRef.get(ref)?.result || "PENDING";
                                return (
                                  <div key={ref} className="ia-obj-ctl-chip">
                                    <span className="ia-code">{ref}</span>
                                    <AnimatePresence mode="wait" initial={false}>
                                      <motion.span
                                        key={res}
                                        initial={{ opacity: 0, scale: 0.78 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.78 }}
                                        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                                        className={`result-tag ${res.toLowerCase().replace("/", "")}`}
                                      >
                                        {res}
                                      </motion.span>
                                    </AnimatePresence>
                                  </div>
                                );
                              })}
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            </motion.section>
          )}

          {reportSections.scope && (
            <motion.section key="gen-scope" {...REPORT_SECTION_MOTION} className="ia-gen-section">
              <motion.div {...REPORT_HEADER_MOTION} className="ia-gen-sec-title">
                <span className="ia-code">SEC III</span>
                <h4>III. Scope of the Assessment (12 Auditable AI Control Areas)</h4>
              </motion.div>
              <p className="ia-section-lead">{AI_IS_AUDIT_DOSSIER.scopeIntro}</p>
              <div className="ia-gen-table-wrap">
                <table className="ia-gen-table">
                  <thead>
                    <tr>
                      <th>AREA CODE</th>
                      <th>AUDITABLE AI CONTROL AREA</th>
                      <th>ASSESSMENT SCOPE &amp; EXAMINATION FOCUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {AI_IS_AUDIT_DOSSIER.scopeAreas.map((area) => (
                      <tr key={area.code}>
                        <td className="mono-cell">
                          <span className="ia-code">{area.code}</span>
                        </td>
                        <td>
                          <b>{area.title}</b>
                        </td>
                        <td>{area.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.section>
          )}

          {reportSections.findingCriteria && (
            <motion.section key="gen-criteria" {...REPORT_SECTION_MOTION} className="ia-gen-section">
              <motion.div {...REPORT_HEADER_MOTION} className="ia-gen-sec-title">
                <span className="ia-code">SEC IV</span>
                <h4>IV. Finding Criteria Analysis Table ({reportFilteredFindings.length} Findings)</h4>
              </motion.div>
              <div className="ia-gen-table-wrap">
                <table className="ia-gen-table">
                  <thead>
                    <tr>
                      <th>NO. &amp; CODE</th>
                      <th>FINDING STATEMENT</th>
                      <th>CRITERIA (ISO/IEC 42001 &amp; NBE)</th>
                      <th>THREAT</th>
                      <th>VULNERABILITY</th>
                      <th>IMPACT</th>
                      <th>RISK LEVEL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportFilteredFindings.map(({ seed, live }) => {
                      const sev = (live?.severity || seed.severity).toUpperCase();
                      const status = live?.status || "OPEN";
                      return (
                        <tr key={seed.findingCode}>
                          <td className="ia-is-no-cell">
                            <b>#{seed.no}</b>
                            <span className="ia-code">{seed.findingCode}</span>
                            <span className="ia-map-scope-label">Scope {seed.scopeAreaCode}</span>
                            <span className={`status ${status.toLowerCase()}`}>
                              {formatLabel(status)}
                            </span>
                          </td>
                          <td>
                            <b>{seed.findingStatement}</b>
                          </td>
                          <td>
                            <div>{seed.criteria}</div>
                            <div className="ia-fnd-std-pills" style={{ marginTop: 5 }}>
                              {seed.nbeRequirements.map((nbe) => (
                                <span key={nbe} className="ia-fnd-std-pill nbe">
                                  {nbe}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td>{seed.threat}</td>
                          <td>
                            <div>{seed.vulnerability}</div>
                            <small style={{ display: "block", color: "#52647b", marginTop: 4 }}>
                              <strong>Root Cause:</strong> {live?.root_cause || seed.rootCause}
                            </small>
                          </td>
                          <td>{seed.impact}</td>
                          <td>
                            <span className={`priority ${sev.toLowerCase()}`}>{sev}</span>
                          </td>
                        </tr>
                      );
                    })}
                    {reportFilteredFindings.length === 0 && (
                      <tr>
                        <td colSpan={7} className="muted" style={{ textAlign: "center", padding: 18 }}>
                          No findings match the selected report filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </motion.section>
          )}

          {reportSections.complianceMapping && (
            <motion.section key="gen-mapping" {...REPORT_SECTION_MOTION} className="ia-gen-section">
              <motion.div {...REPORT_HEADER_MOTION} className="ia-gen-sec-title">
                <span className="ia-code">SEC IV-B</span>
                <h4>
                  IV-B. ISO/IEC 42001 &amp; NBE Regulatory Compliance Mapping → Findings (
                  {reportFilteredFindings.length})
                </h4>
              </motion.div>
              <div className="ia-gen-table-wrap">
                <table className="ia-gen-table">
                  <thead>
                    <tr>
                      <th>CODE &amp; SCOPE</th>
                      <th>AI IS AUDIT FINDING</th>
                      <th>ISO/IEC 42001:2023 CLAUSES</th>
                      <th>NBE REGULATORY REQUIREMENTS</th>
                      <th>ISO 27001 &amp; CONTROLS</th>
                      <th>RISK</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportFilteredFindings.map(({ seed, live }) => {
                      const sev = (live?.severity || seed.severity).toUpperCase();
                      return (
                        <tr key={seed.findingCode}>
                          <td className="ia-is-no-cell">
                            <span className="ia-code">{seed.findingCode}</span>
                            <span className="ia-map-scope-label">Scope {seed.scopeAreaCode}</span>
                          </td>
                          <td>
                            <b>{seed.findingStatement}</b>
                          </td>
                          <td>{seed.iso42001Clauses.join(" · ")}</td>
                          <td>{seed.nbeRequirements.join(" · ")}</td>
                          <td>
                            <div>{seed.iso27001Refs.join(", ")}</div>
                            <small style={{ color: "#1f436d", fontWeight: 700 }}>
                              {seed.linkedControlRefs.join(", ")}
                            </small>
                          </td>
                          <td>
                            <span className={`priority ${sev.toLowerCase()}`}>{sev}</span>
                          </td>
                        </tr>
                      );
                    })}
                    {reportFilteredFindings.length === 0 && (
                      <tr>
                        <td colSpan={6} className="muted" style={{ textAlign: "center", padding: 18 }}>
                          No compliance mapping entries match the selected report filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </motion.section>
          )}

          {reportSections.recommendations && (
            <motion.section key="gen-recs" {...REPORT_SECTION_MOTION} className="ia-gen-section">
              <motion.div {...REPORT_HEADER_MOTION} className="ia-gen-sec-title">
                <span className="ia-code">SEC V</span>
                <h4>
                  V. Recommendation &amp; Management CAPA Table ({reportFilteredFindings.length}{" "}
                  Actions)
                </h4>
              </motion.div>
              <div className="ia-gen-table-wrap">
                <table className="ia-gen-table">
                  <thead>
                    <tr>
                      <th>CODE &amp; RISK</th>
                      <th>AUDIT RECOMMENDATION</th>
                      <th>MANAGEMENT RESPONSE</th>
                      <th>CAPA ACTION PLAN</th>
                      <th>OWNER</th>
                      <th>TARGET DUE</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportFilteredFindings.map(({ seed, live }) => {
                      const sev = (live?.severity || seed.severity).toUpperCase();
                      const status = live?.status || "OPEN";
                      return (
                        <tr key={seed.findingCode}>
                          <td className="ia-is-no-cell">
                            <span className="ia-code">{seed.findingCode}</span>
                            <span className={`priority ${sev.toLowerCase()}`}>{sev}</span>
                          </td>
                          <td>{live?.recommendation || seed.recommendation}</td>
                          <td>{live?.management_response || seed.managementResponse}</td>
                          <td>{live?.action_plan || seed.actionPlan}</td>
                          <td>{live?.owner || seed.owner}</td>
                          <td className="tabular-nums">{live?.due_date || seed.dueDate}</td>
                          <td>
                            <span className={`status ${status.toLowerCase()}`}>
                              {formatLabel(status)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    {reportFilteredFindings.length === 0 && (
                      <tr>
                        <td colSpan={7} className="muted" style={{ textAlign: "center", padding: 18 }}>
                          No recommendation rows match the selected report filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </motion.section>
          )}

          {reportSections.controlChecklist && (
            <motion.section key="gen-checklist" {...REPORT_SECTION_MOTION} className="ia-gen-section">
              <motion.div {...REPORT_HEADER_MOTION} className="ia-gen-sec-title">
                <span className="ia-code">SEC VI</span>
                <h4>
                  VI. AI Control Compliance Checklist Summary (AI-CTL-01 – AI-CTL-
                  {String(AI_IS_AUDIT_CHECKLIST_ITEMS.length).padStart(2, "0")})
                </h4>
              </motion.div>
              <div className="ia-gen-table-wrap">
                <table className="ia-gen-table">
                  <thead>
                    <tr>
                      <th>CONTROL REF</th>
                      <th>SCOPE &amp; ISO BENCHMARK</th>
                      <th>CONTROL REQUIREMENT</th>
                      <th>RESULT</th>
                      <th>AUDITOR OBSERVATION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {AI_IS_AUDIT_CHECKLIST_ITEMS.map((seedItem) => {
                      const liveCtl = aiControlStatusByRef.get(seedItem.itemRef);
                      const result = liveCtl?.result || seedItem.result;
                      const comment = liveCtl?.comment || seedItem.auditorComment;
                      const meta = AI_CONTROL_META[seedItem.itemRef];
                      return (
                        <tr key={seedItem.itemRef}>
                          <td className="mono-cell">
                            <span className="ia-code">{seedItem.itemRef}</span>
                          </td>
                          <td>
                            <b>{meta ? `${meta.scopeCode} · ${meta.scopeLabel}` : "AI Control"}</b>
                            <small style={{ display: "block", color: "#52647b", marginTop: 2 }}>
                              {meta?.isoRef}
                            </small>
                          </td>
                          <td>
                            <div>{seedItem.question}</div>
                            <small style={{ display: "block", color: "#52647b", marginTop: 4 }}>
                              <strong>Expected Evidence:</strong> {seedItem.expectedEvidence}
                            </small>
                          </td>
                          <td>
                            <span className={`result-tag ${result.toLowerCase().replace("/", "")}`}>
                              {result}
                            </span>
                          </td>
                          <td>{comment}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </motion.section>
          )}
          </AnimatePresence>

          <section className="ia-print-signoff-grid" aria-label="Governance Sign-Off & Endorsement">
            <div className="ia-print-signoff-box">
              <small>Prepared By · IS Audit</small>
              <b>{reportPreparedBy || AI_IS_AUDIT_DOSSIER.auditTeam}</b>
              <div className="ia-print-signoff-line">Signature &amp; Date: _______________________</div>
            </div>
            <div className="ia-print-signoff-box">
              <small>Reviewed By · Internal Audit</small>
              <b>Chief Audit Executive</b>
              <div className="ia-print-signoff-line">Signature &amp; Date: _______________________</div>
            </div>
            <div className="ia-print-signoff-box">
              <small>Governance Submission</small>
              <b>{reportAudience || "Executive Management & Board Audit Committee"}</b>
              <div className="ia-print-signoff-line">Endorsement &amp; Date: ___________________</div>
            </div>
          </section>

          <section className="ia-gen-section ia-gen-verbatim-section">
            <div className="ia-gen-sec-title" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className="ia-code">FULL TEXT</span>
                <h4>Complete AI Usage, Awareness &amp; Readiness IS Audit Assessment Control Text</h4>
              </div>
              <button type="button" className="mini-btn no-print" onClick={copyAiAuditReportText}>
                <FileText size={12} /> Copy Full Report Text
              </button>
            </div>
            <pre className="ia-gen-verbatim-pre">{buildAiAuditReportPlainText()}</pre>
          </section>

          <footer className="ia-gen-doc-foot">
            <span>
              <strong>Document Ref:</strong> {AI_IS_AUDIT_DOSSIER.assessmentCode} (
              {reportEditionLabel})
            </span>
            <span>
              <strong>Methodology:</strong> {AI_IS_AUDIT_DOSSIER.methodology}
            </span>
            <span>
              <strong>Auditee Units:</strong> {AI_IS_AUDIT_DOSSIER.auditeeUnits}
            </span>
          </footer>
        </article>
      </div>
    );
  }

  return (
    <div className="ia-workspace">
      {!canEdit && (
        <div className="cat-notice" role="note" style={{ marginBottom: 12 }}>
          <ShieldAlert size={16} />
          <div>
            <b>View-Only Mode:</b>{" "}
            <span>
              You are viewing Internal Audit data in read-only mode. Audit plans, checklists, working
              papers, and findings can only be edited by Internal Auditors and GRC Administrators.
            </span>
          </div>
        </div>
      )}
      {view === "Audit Dashboard" && (
        <>
          <div className="ia-plan-subtabs no-print">
            <div className="segmented-control" role="tablist" aria-label="Internal Audit Dashboard Tabs">
              <button
                type="button"
                role="tab"
                aria-selected={dashboardSubTab === "OVERVIEW"}
                className={dashboardSubTab === "OVERVIEW" ? "seg-btn active" : "seg-btn"}
                onClick={() => setDashboardSubTab("OVERVIEW")}
              >
                <BarChart3 size={13} /> Audit Executive Dashboard
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={dashboardSubTab === "GOVERNANCE_FRAMEWORK"}
                className={
                  dashboardSubTab === "GOVERNANCE_FRAMEWORK" ? "seg-btn active" : "seg-btn"
                }
                onClick={() => setDashboardSubTab("GOVERNANCE_FRAMEWORK")}
              >
                <ShieldCheck size={13} /> AI Governance Framework (ISO 42001)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={dashboardSubTab === "ACCEPTABLE_USE"}
                className={dashboardSubTab === "ACCEPTABLE_USE" ? "seg-btn active" : "seg-btn"}
                onClick={() => setDashboardSubTab("ACCEPTABLE_USE")}
              >
                <FileCheck2 size={13} /> AI Acceptable-Use Policy
              </button>
            </div>
          </div>

          {dashboardSubTab === "OVERVIEW" && (
            <>
          <div className="ia-header-bar">
            <div>
              <h2>Internal Audit Dashboard</h2>
              <p>Internal audit plan execution, findings exposure, aging and remediation oversight.</p>
            </div>
            <div className="ia-header-actions">
              <button
                type="button"
                className="secondary"
                onClick={openIsAuditReportGenerator}
              >
                <FileText size={15} /> Generate AI Audit Report
              </button>
              <button type="button" className="secondary" onClick={onOpenReport}>
                <Download size={15} /> Export summary report
              </button>
              {canEdit && (
                <button type="button" className="primary ia-navy-btn" onClick={() => setNewAuditOpen(true)}>
                  <Plus size={15} /> New Audit
                </button>
              )}
            </div>
          </div>

          <div className="stats">
            <div className="stat ia-kpi">
              <div className="stat-main">
                <small>Audits completed</small>
                <strong className="tabular-nums">
                  {dashboard?.auditsCompleted ?? 0} / {dashboard?.auditsPlanned ?? 0}
                </strong>
                <em>
                  {dashboard?.auditsInProgress ?? 0} in progress · {dashboard?.auditsPending ?? 0} planned
                </em>
              </div>
              <span className="stat-icon blue ia-kpi-icon">
                <ClipboardList />
              </span>
            </div>

            <div className="stat ia-kpi">
              <div className="stat-main">
                <small>Open findings</small>
                <strong className="tabular-nums">{dashboard?.openFindingsCount ?? 0}</strong>
                <em>
                  {dashboard?.findingsByRating?.CRITICAL ?? 0} critical,{" "}
                  {dashboard?.findingsByRating?.HIGH ?? 0} high
                </em>
              </div>
              <span className="stat-icon ia-rose ia-kpi-icon">
                <AlertTriangle />
              </span>
            </div>

            <div className="stat ia-kpi">
              <div className="stat-main">
                <small>High-risk findings</small>
                <strong className="tabular-nums">{dashboard?.highRiskFindingsCount ?? 0}</strong>
                <em>Priority findings requiring treatment</em>
              </div>
              <span className="stat-icon amber ia-kpi-icon">
                <ShieldAlert />
              </span>
            </div>

            <div className="stat ia-kpi">
              <div className="stat-main">
                <small>Actions overdue</small>
                <strong className="tabular-nums">{dashboard?.actionsOverdueCount ?? 0}</strong>
                <em>
                  {dashboard?.overdueBreakdown?.findings ?? 0} findings,{" "}
                  {dashboard?.overdueBreakdown?.actions ?? 0} actions
                </em>
              </div>
              <span className="stat-icon violet ia-kpi-icon">
                <Clock3 />
              </span>
            </div>
          </div>

          <div className="ia-three-col">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Audit plan progress</h3>
                  <p>Completed, in-progress and pending</p>
                </div>
                <span className="ia-cycle-tag">2026 / 2027</span>
              </div>
              <div className="health-body">
                <div
                  className="donut ia-plan-donut"
                  style={
                    {
                      "--progress": `${dashboard?.planProgress?.completionPct ?? 0}%`,
                    } as React.CSSProperties
                  }
                >
                  <div>
                    <strong className="tabular-nums">
                      {dashboard?.planProgress?.completionPct ?? 0}%
                    </strong>
                    <small>Completed</small>
                  </div>
                </div>
                <div className="legend">
                  <div className="legend-row">
                    <i style={{ background: "#4c91d7" }} />
                    <span>Planned</span>
                    <b className="tabular-nums">{dashboard?.planProgress?.pending ?? 0}</b>
                  </div>
                  <div className="legend-row">
                    <i style={{ background: "#25a47e" }} />
                    <span>Completed</span>
                    <b className="tabular-nums">{dashboard?.planProgress?.completed ?? 0}</b>
                  </div>
                  <div className="legend-row">
                    <i style={{ background: "#e27b36" }} />
                    <span>In Progress</span>
                    <b className="tabular-nums">{dashboard?.planProgress?.inProgress ?? 0}</b>
                  </div>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Findings by risk rating</h3>
                  <p>Critical, High, Medium and Low</p>
                </div>
                <span className="panel-icon orange">
                  <BarChart3 size={16} />
                </span>
              </div>
              <div className="ia-rating-body">
                <div className="ia-donut-wrap">
                  {isClient ? (
                    <ResponsiveContainer width="100%" height={150}>
                      <PieChart>
                        <Pie
                          data={ratingChartData.filter((d) => d.value > 0)}
                          dataKey="value"
                          nameKey="label"
                          cx="50%"
                          cy="50%"
                          innerRadius={40}
                          outerRadius={62}
                          paddingAngle={2}
                        >
                          {ratingChartData
                            .filter((d) => d.value > 0)
                            .map((entry) => (
                              <Cell key={entry.key} fill={entry.color} stroke="#fff" strokeWidth={2} />
                            ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="ia-chart-placeholder" />
                  )}
                  <div className="ia-donut-center tabular-nums">
                    <strong>{dashboard?.openFindingsCount ?? 0}</strong>
                    <small>Open</small>
                  </div>
                </div>
                <div className="legend">
                  {ratingChartData.map((d) => (
                    <div className="legend-row" key={d.key}>
                      <i style={{ background: d.color }} />
                      <span>{d.label}</span>
                      <b className="tabular-nums">{d.value}</b>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Audit Universe</h3>
                  <p>Risk-assessed entity coverage</p>
                </div>
                <button
                  type="button"
                  className="ia-link-btn"
                  onClick={() => onNavigate("Audit Plan & Universe")}
                >
                  View All
                </button>
              </div>
              <div className="ia-universe-stats">
                <div className="ia-uni-row">
                  <span>Total Entities</span>
                  <strong className="tabular-nums">{dashboard?.auditUniverse?.totalEntities ?? 0}</strong>
                </div>
                <div className="ia-uni-row">
                  <span>High / Critical Risk</span>
                  <strong className="tabular-nums ia-accent-num">
                    {dashboard?.auditUniverse?.highRiskEntities ?? 0}
                  </strong>
                </div>
                <div className="panel-foot" style={{ marginTop: 10 }}>
                  <span>Audit Coverage</span>
                  <b className="tabular-nums">{dashboard?.auditUniverse?.coveragePct ?? 0}%</b>
                </div>
                <div className="progress">
                  <i style={{ width: `${dashboard?.auditUniverse?.coveragePct ?? 0}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div className="ia-two-col">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Findings aging</h3>
                  <p>Open findings distribution by days elapsed</p>
                </div>
                <span className="panel-icon">
                  <Clock3 size={16} />
                </span>
              </div>
              <div className="ia-aging-bars">
                {[
                  { label: "0–30 days", val: dashboard?.findingsAging?.d0_30 ?? 0, color: "#25a47e" },
                  { label: "31–60 days", val: dashboard?.findingsAging?.d31_60 ?? 0, color: "#4385d5" },
                  { label: "61–90 days", val: dashboard?.findingsAging?.d61_90 ?? 0, color: "#e27b36" },
                  { label: "Over 90 days", val: dashboard?.findingsAging?.d90_plus ?? 0, color: "#d34b59" },
                ].map((b) => (
                  <div className="ia-aging-row" key={b.label}>
                    <span>{b.label}</span>
                    <div>
                      <i
                        style={{
                          width: `${Math.round((b.val / agingMax) * 100)}%`,
                          background: b.color,
                        }}
                      />
                    </div>
                    <b className="tabular-nums">{b.val}</b>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Overall audit rating</h3>
                  <p>Engagement rating summary across assurance plan</p>
                </div>
                <span className="panel-icon teal">
                  <Award size={16} />
                </span>
              </div>
              <div className="ia-rating-summary">
                <div className="ia-rating-headline">
                  <small>Composite Opinion</small>
                  <strong>{formatLabel(dashboard?.overallRating?.summary)}</strong>
                </div>
                <div className="ia-rating-grid">
                  <div className="ia-rating-cell good">
                    <small>Satisfactory</small>
                    <b className="tabular-nums">{dashboard?.overallRating?.counts?.SATISFACTORY ?? 0}</b>
                  </div>
                  <div className="ia-rating-cell warn">
                    <small>Needs Improvement</small>
                    <b className="tabular-nums">
                      {dashboard?.overallRating?.counts?.NEEDS_IMPROVEMENT ?? 0}
                    </b>
                  </div>
                  <div className="ia-rating-cell bad">
                    <small>Unsatisfactory</small>
                    <b className="tabular-nums">
                      {dashboard?.overallRating?.counts?.UNSATISFACTORY ?? 0}
                    </b>
                  </div>
                </div>
                <div className="ia-score-breakdown">
                  {(() => {
                    const counts = dashboard?.overallRating?.counts;
                    const total = Math.max(
                      1,
                      (counts?.SATISFACTORY ?? 0) +
                        (counts?.NEEDS_IMPROVEMENT ?? 0) +
                        (counts?.UNSATISFACTORY ?? 0) +
                        (counts?.UNRATED ?? 0)
                    );
                    return [
                      { label: "Satisfactory", val: counts?.SATISFACTORY ?? 0, color: "#25a47e" },
                      {
                        label: "Needs Improv.",
                        val: counts?.NEEDS_IMPROVEMENT ?? 0,
                        color: "#e27b36",
                      },
                      {
                        label: "Unsatisfactory",
                        val: counts?.UNSATISFACTORY ?? 0,
                        color: "#d34b59",
                      },
                    ].map((row) => {
                      const pct = dashboard ? Math.round((row.val / total) * 100) : 0;
                      return (
                        <div className="ia-score-row" key={row.label}>
                          <span>{row.label}</span>
                          <div className="ia-score-bar">
                            <i style={{ width: `${pct}%`, background: row.color }} />
                          </div>
                          <b className="tabular-nums">{pct}%</b>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          </div>

          <AuditCalendarWidget
            engagements={engagements}
            findings={findings}
            followUps={followUps}
            onNavigate={onNavigate}
          />

          <div className="ia-two-col">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Recent Audit Activity</h3>
                  <p>Latest engagement updates and fieldwork status</p>
                </div>
                <button
                  type="button"
                  className="ia-link-btn"
                  onClick={() => onNavigate("Fieldwork & Checklists")}
                >
                  View All
                </button>
              </div>
              <div className="ia-mini-table-wrap">
                <table className="ia-mini-table">
                  <thead>
                    <tr>
                      <th>AUDIT</th>
                      <th>ENTITY</th>
                      <th>STATUS</th>
                      <th>LEAD</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(dashboard?.recentActivity || []).map((a) => (
                      <tr key={a.id}>
                        <td>
                          <span className="ia-code">{a.audit_code}</span>
                          <b>{a.title}</b>
                        </td>
                        <td>{a.entity_name || "Enterprise"}</td>
                        <td>
                          <span className={`status ${(a.status || "PLANNED").toLowerCase()}`}>
                            {formatLabel(a.status)}
                          </span>
                        </td>
                        <td>{a.lead_auditor || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Upcoming Audits</h3>
                  <p>Scheduled risk-based engagements in annual plan</p>
                </div>
                <button
                  type="button"
                  className="ia-link-btn"
                  onClick={() => onNavigate("Audit Plan & Universe")}
                >
                  View Plan
                </button>
              </div>
              <div className="ia-mini-table-wrap">
                <table className="ia-mini-table">
                  <thead>
                    <tr>
                      <th>AUDIT</th>
                      <th>RISK</th>
                      <th>START DATE</th>
                      <th>LEAD</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(dashboard?.upcomingAudits || []).map((a) => (
                      <tr key={a.id}>
                        <td>
                          <b>{a.title}</b>
                          <span className="ia-sub">{a.entity_name || a.audit_code}</span>
                        </td>
                        <td>
                          <span className={`priority ${(a.risk_rating || "MEDIUM").toLowerCase()}`}>
                            {a.risk_rating || "MEDIUM"}
                          </span>
                        </td>
                        <td className="tabular-nums">{a.start_date || "TBD"}</td>
                        <td>{a.lead_auditor || "—"}</td>
                      </tr>
                    ))}
                    {!(dashboard?.upcomingAudits || []).length && (
                      <tr>
                        <td colSpan={4} className="muted">
                          No upcoming planned audits.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="panel ia-priority-panel">
            <div className="panel-head">
              <div>
                <h3>Priority work queue</h3>
                <p>Findings and remediation actions requiring immediate attention</p>
              </div>
              <button
                type="button"
                className="ia-link-btn"
                onClick={() => onNavigate("Findings Register")}
              >
                Open Findings Register <ChevronRight size={14} />
              </button>
            </div>
            <div className="ia-mini-table-wrap">
              <table className="ia-mini-table">
                <thead>
                  <tr>
                    <th>REF</th>
                    <th>ITEM</th>
                    <th>OWNER</th>
                    <th>PRIORITY</th>
                    <th>DUE DATE</th>
                    <th>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {(dashboard?.priorityQueue || []).map((q) => (
                    <tr key={q.id}>
                      <td className="mono-cell">{q.ref}</td>
                      <td>
                        <b>{q.title}</b>
                      </td>
                      <td>{q.owner}</td>
                      <td>
                        <span className={`priority ${(q.priority || "MEDIUM").toLowerCase()}`}>
                          {q.priority || "MEDIUM"}
                        </span>
                      </td>
                      <td className="tabular-nums">
                        {q.dueDate} {q.overdue && <span className="ia-overdue-flag">OVERDUE</span>}
                      </td>
                      <td>
                        <span className={`status ${(q.status || "OPEN").toLowerCase()}`}>
                          {formatLabel(q.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
            </>
          )}

          {dashboardSubTab === "GOVERNANCE_FRAMEWORK" && (
            <AiGovernanceFrameworkDashboard
              governanceData={aiGovernanceData}
              onPersistPatch={persistAiGovernancePatch}
              controlStatusByRef={aiControlStatusByRef}
              canEdit={canEdit}
              onOpenAcceptableUse={() => setDashboardSubTab("ACCEPTABLE_USE")}
              onOpenClauseMapping={() => {
                setIsAuditSectionTab("MAPPING");
                onNavigate("IS Audit Assessments");
              }}
              onJumpToFinding={(code) => {
                setIsAuditSearch(code);
                setIsAuditFindingsViewMode("TABLE");
                setIsAuditSectionTab("FINDINGS");
                onNavigate("IS Audit Assessments");
              }}
              onNotify={onNotify}
            />
          )}

          {dashboardSubTab === "ACCEPTABLE_USE" && (
            <AiAcceptableUsePolicyView
              governanceData={aiGovernanceData}
              onPersistPatch={persistAiGovernancePatch}
              canEdit={canEdit}
              onOpenGovernanceDashboard={() => setDashboardSubTab("GOVERNANCE_FRAMEWORK")}
              onJumpToFinding={(code) => {
                setIsAuditSearch(code);
                setIsAuditFindingsViewMode("TABLE");
                setIsAuditSectionTab("FINDINGS");
                onNavigate("IS Audit Assessments");
              }}
              onNotify={onNotify}
            />
          )}
        </>
      )}

      {view === "Audit Plan & Universe" && (
        <>
          <div className="ia-header-bar">
            <div>
              <h2>Audit Plan &amp; Universe</h2>
              <p>Risk-based annual audit planning, auditable entities, engagement scope, objectives and programs.</p>
            </div>
            <div className="ia-header-actions">
              <button type="button" className="secondary" onClick={() => setShowUniverseForm((v) => !v)}>
                <Globe2 size={15} /> {showUniverseForm ? "Hide entity form" : "Add universe entity"}
              </button>
              <button type="button" className="primary ia-navy-btn" onClick={() => setNewAuditOpen(true)}>
                <Plus size={15} /> Plan new engagement
              </button>
            </div>
          </div>

          <div className="ia-plan-subtabs">
            <div className="segmented-control" role="tablist" aria-label="Audit Plan & Universe Views">
              <button
                type="button"
                role="tab"
                aria-selected={planSubTab === "live"}
                className={`seg-btn ${planSubTab === "live" ? "active" : ""}`}
                onClick={() => setPlanSubTab("live")}
              >
                <Globe2 size={13} /> Live Register &amp; Plan ({universe.length} entities · {engagements.length} engagements)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={planSubTab === "universe36"}
                className={`seg-btn ${planSubTab === "universe36" ? "active" : ""}`}
                onClick={() => setPlanSubTab("universe36")}
              >
                <Layers size={13} /> 36 IS Audit Domains
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={planSubTab === "annual2026"}
                className={`seg-btn ${planSubTab === "annual2026" ? "active" : ""}`}
                onClick={() => setPlanSubTab("annual2026")}
              >
                <SlidersHorizontal size={13} /> 2026/2027 Plan &amp; Risk Scoring (18)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={planSubTab === "programs8"}
                className={`seg-btn ${planSubTab === "programs8" ? "active" : ""}`}
                onClick={() => setPlanSubTab("programs8")}
              >
                <ClipboardList size={13} /> Sample Audit Programs (8)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={planSubTab === "governance"}
                className={`seg-btn ${planSubTab === "governance" ? "active" : ""}`}
                onClick={() => setPlanSubTab("governance")}
              >
                <Scale size={13} /> Governance, CAPA &amp; Appendices
              </button>
            </div>
          </div>

          {planSubTab === "live" && (
            <>
          {showUniverseForm && (
            <form className="panel ia-form-card" onSubmit={createUniverseEntity}>
              <h3>Register auditable entity in Audit Universe</h3>
              <div className="ia-form-grid">
                <label>
                  Entity / Process Name
                  <input
                    required
                    value={uniName}
                    onChange={(e) => setUniName(e.target.value)}
                    placeholder="e.g., Card Issuing & Settlement"
                  />
                </label>
                <label>
                  Business Unit
                  <input
                    required
                    value={uniUnit}
                    onChange={(e) => setUniUnit(e.target.value)}
                    placeholder="e.g., Payment Operations"
                  />
                </label>
                <label>
                  Risk Tier
                  <select
                    value={uniRisk}
                    onChange={(e) =>
                      setUniRisk(e.target.value as "CRITICAL" | "HIGH" | "MEDIUM" | "LOW")
                    }
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </label>
                <label>
                  Frequency
                  <select value={uniFreq} onChange={(e) => setUniFreq(e.target.value)}>
                    <option value="Annual">Annual</option>
                    <option value="18 Months">18 Months</option>
                    <option value="Biennial">Biennial</option>
                  </select>
                </label>
                <label>
                  Executive Owner
                  <input
                    value={uniOwner}
                    onChange={(e) => setUniOwner(e.target.value)}
                    placeholder="e.g., Head of Payments"
                  />
                </label>
              </div>
              <div className="ia-form-actions">
                <button type="submit" className="primary">
                  Save entity
                </button>
              </div>
            </form>
          )}

          <div className="panel" style={{ marginBottom: 18 }}>
            <div className="panel-head">
              <div>
                <h3>Audit Universe ({universe.length} entities)</h3>
                <p>Risk-ranked auditable units and assurance cycle coverage</p>
              </div>
            </div>
            <div className="tablewrap" style={{ border: 0, boxShadow: "none", marginTop: 10 }}>
              <table>
                <thead>
                  <tr>
                    <th>CODE</th>
                    <th>AUDITABLE ENTITY</th>
                    <th>BUSINESS UNIT</th>
                    <th>RISK TIER</th>
                    <th>SCORE</th>
                    <th>LAST AUDIT</th>
                    <th>CYCLE</th>
                    <th>COVERAGE</th>
                    <th>OWNER</th>
                  </tr>
                </thead>
                <tbody>
                  {universe.map((u) => (
                    <tr key={u.id}>
                      <td className="mono-cell">{u.entity_code}</td>
                      <td>
                        <b>{u.name}</b>
                      </td>
                      <td>{u.business_unit}</td>
                      <td>
                        <span className={`priority ${u.risk_rating.toLowerCase()}`}>
                          {u.risk_rating}
                        </span>
                      </td>
                      <td className="tabular-nums">{u.inherent_score} / 25</td>
                      <td className="tabular-nums">{u.last_audit_date || "Never"}</td>
                      <td>{u.audit_frequency}</td>
                      <td>
                        <select
                          className="ia-inline-select"
                          value={u.coverage_status}
                          onChange={(e) => updateUniverseCoverage(u.id, e.target.value)}
                        >
                          <option value="COVERED">COVERED</option>
                          <option value="IN_PROGRESS">IN PROGRESS</option>
                          <option value="DUE">DUE</option>
                          <option value="UNAUDITED">UNAUDITED</option>
                        </select>
                      </td>
                      <td>{u.owner}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <div>
                <h3>Annual Audit Plan &amp; Engagement Programs ({engagements.length})</h3>
                <p>Manage engagement scope, audit objectives, programs, workflow status and ratings</p>
              </div>
            </div>
            <div className="ia-engagement-list">
              {engagements.map((eng) => (
                <div className="ia-engagement-card" key={eng.id}>
                  <div className="ia-engagement-top">
                    <div>
                      <span className="ia-code">{eng.audit_code}</span>
                      <b>{eng.title}</b>
                      <small>
                        {eng.audit_type || "Internal Audit"} · Entity: {eng.entity_name || "Enterprise"} · Lead:{" "}
                        {eng.lead_auditor || "—"} · {eng.start_date || "TBD"} to {eng.end_date || "TBD"}
                      </small>
                    </div>
                    <div className="ia-engagement-controls">
                      {eng.audit_code === AI_IS_AUDIT_DOSSIER.assessmentCode && (
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => onNavigate("IS Audit Assessments")}
                        >
                          <Cpu size={12} /> Open Full IS Audit Report
                        </button>
                      )}
                      <span className={`priority ${eng.risk_rating.toLowerCase()}`}>
                        {eng.risk_rating}
                      </span>
                      <select
                        className="ia-inline-select"
                        value={eng.status}
                        onChange={(e) => updateEngagement(eng.id, { status: e.target.value })}
                      >
                        <option value="PLANNED">PLANNED</option>
                        <option value="IN_PROGRESS">IN PROGRESS</option>
                        <option value="FIELDWORK">FIELDWORK</option>
                        <option value="REPORTING">REPORTING</option>
                        <option value="COMPLETED">COMPLETED</option>
                      </select>
                      <select
                        className="ia-inline-select"
                        value={eng.overall_rating}
                        onChange={(e) =>
                          updateEngagement(eng.id, { overallRating: e.target.value })
                        }
                      >
                        <option value="UNRATED">UNRATED</option>
                        <option value="SATISFACTORY">SATISFACTORY</option>
                        <option value="NEEDS_IMPROVEMENT">NEEDS IMPROVEMENT</option>
                        <option value="UNSATISFACTORY">UNSATISFACTORY</option>
                      </select>
                    </div>
                  </div>
                  <div className="ia-engagement-meta">
                    <div>
                      <span>Scope</span>
                      <p>{eng.scope || "Scope not specified yet."}</p>
                    </div>
                    <div>
                      <span>Objectives</span>
                      <p>{eng.objectives || "Objectives not specified yet."}</p>
                    </div>
                    <div>
                      <span>Audit Program</span>
                      <p style={{ whiteSpace: "pre-line" }}>
                        {eng.audit_program || "Standard walkthrough & control testing program."}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
            </>
          )}

          {planSubTab !== "live" && (
            <IsAuditPlanFramework
              activeSubTab={planSubTab}
              apiBase={apiBase}
              token={token}
              canEdit={canEdit}
              universe={universe}
              engagements={engagements}
              onRefresh={loadAll}
              onNotify={onNotify}
              onAddUniverseLocal={(item) => setUniverse((prev) => [item, ...prev])}
              onPrefillEngagementModal={(prefill) => {
                setAuditCode(prefill.auditCode);
                setAuditTitle(prefill.title);
                setAuditEntity(prefill.entityName);
                setAuditType(prefill.auditType);
                setAuditRisk(prefill.riskRating);
                setAuditScope(prefill.scope);
                setAuditObjectives(prefill.objectives);
                setAuditProgram(prefill.auditProgram);
                setAuditStart(prefill.startDate);
                setAuditEnd(prefill.endDate);
                setNewAuditOpen(true);
              }}
            />
          )}
        </>
      )}

      {view === "IS Audit Assessments" && (
        <MotionConfig reducedMotion="user">
        <div className="ia-is-dossier">
          <div className="ia-header-bar no-print">
            <div>
              <div className="eyebrow">
                IS AUDIT ASSESSMENT CONTROL · FY 2026/2027 RBIA PLAN
              </div>
              <h2>{AI_IS_AUDIT_DOSSIER.title}</h2>
              <p>
                {AI_IS_AUDIT_DOSSIER.subtitle} · Conducted {AI_IS_AUDIT_DOSSIER.assessmentPeriod} by{" "}
                {AI_IS_AUDIT_DOSSIER.auditTeam}
              </p>
            </div>
            <div className="ia-header-actions">
              <button type="button" className="secondary" onClick={jumpToAiFieldwork}>
                <FileCheck2 size={15} /> Fieldwork
              </button>
              <button type="button" className="secondary" onClick={() => jumpToAiFindings()}>
                <AlertTriangle size={15} /> Findings (10)
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => openControlMappingModal()}
              >
                <Link2 size={15} /> Control Mapping Modal
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => onNavigate("AI Governance Framework")}
              >
                <ShieldCheck size={15} /> Governance Dashboard
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => onNavigate("AI Acceptable-Use Policy")}
              >
                <FileCheck2 size={15} /> Acceptable-Use Policy
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => setIsAuditSectionTab("MAPPING")}
              >
                <Scale size={15} /> ISO 42001 &amp; NBE Mapping
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => setIsAuditSectionTab("REPORT_PREVIEW")}
              >
                <FileText size={15} /> Report Studio
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => handleExportAiAuditExcel(true)}
              >
                <FileSpreadsheet size={15} /> Export Excel
              </button>
              <button
                type="button"
                className="secondary ia-intro-obj-pdf-btn"
                onClick={handleExportAiIntroObjectivesPdf}
              >
                <Download size={15} /> Intro &amp; Objectives PDF
              </button>
              <button
                type="button"
                className="primary ia-prelim-pdf-btn"
                onClick={handleExportAiPreliminaryReportPdf}
              >
                <Download size={15} /> Export Preliminary Report PDF
              </button>
              <button
                type="button"
                className="primary ia-navy-btn"
                onClick={handlePrintIsAuditDossier}
              >
                <Printer size={15} /> Print Report
              </button>
            </div>
          </div>

          <motion.div {...REPORT_HEADER_MOTION} className="ia-is-banner ia-record-card panel">
            <div className="ia-is-banner-top">
              <div>
                <div className="ia-record-badges">
                  <span className="ia-code">{AI_IS_AUDIT_DOSSIER.assessmentCode}</span>
                  <span className="ia-record-date-pill">
                    <Clock3 size={12} /> Conducted: November 2026
                  </span>
                  <span className="ia-record-type-pill">
                    IS Audit Assessment Control Record
                  </span>
                </div>
                <h3>{AI_IS_AUDIT_DOSSIER.title}</h3>
                <p>
                  {AI_IS_AUDIT_DOSSIER.subtitle} · Auditee: {AI_IS_AUDIT_DOSSIER.auditeeUnits}
                </p>
              </div>
              <div className="ia-is-badges">
                <span className="status reporting">
                  {formatLabel(aiAuditEngagement?.status || "REPORTING")}
                </span>
                <span className="priority high">
                  {formatLabel(aiAuditEngagement?.overall_rating || "NEEDS_IMPROVEMENT")}
                </span>
              </div>
            </div>

            <div className="ia-is-meta-grid">
              <div>
                <small>Audit Function &amp; Team</small>
                <b>{AI_IS_AUDIT_DOSSIER.auditTeam}</b>
              </div>
              <div>
                <small>Conducted &amp; Reporting Period</small>
                <b>
                  November 2026 (Fieldwork) · {AI_IS_AUDIT_DOSSIER.assessmentPeriod}
                </b>
              </div>
              <div>
                <small>Checklist Control Coverage</small>
                <b className="tabular-nums">
                  {aiChecklistStats.total} Controls ({aiChecklistStats.fail} Fail ·{" "}
                  {aiChecklistStats.pass} Pass · {aiChecklistStats.na} N/A ·{" "}
                  {aiChecklistStats.pending} Pending)
                </b>
              </div>
              <div>
                <small>Preliminary Audit Findings</small>
                <b className="tabular-nums">10 Findings (9 High · 1 Medium)</b>
              </div>
            </div>

            <div className="ia-record-checklist-strip">
              <div className="ia-record-strip-head">
                <div>
                  <b>Assessment Checklist Controls (AI-CTL-01 – AI-CTL-{String(aiChecklistStats.total).padStart(2, "0")})</b>
                  <span>
                    Click any control badge or jump directly to the interactive checklist below to update status, comments, and evidence
                  </span>
                </div>
                <div className="ia-record-strip-actions no-print">
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => {
                      if (isAuditSectionTab !== "ALL" && isAuditSectionTab !== "CHECKLIST") {
                        setIsAuditSectionTab("CHECKLIST");
                      }
                      setTimeout(() => {
                        document
                          .getElementById("ia-is-checklist-section")
                          ?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }, 80);
                    }}
                  >
                    <ListChecks size={12} /> Checklist Items ({aiChecklistStats.total})
                  </button>
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => jumpToAiFindings()}
                  >
                    <AlertTriangle size={12} /> View Findings Register (10)
                  </button>
                </div>
              </div>
              <div className="ia-record-ctl-chips">
                {(aiAuditChecklist?.items?.length
                  ? aiAuditChecklist.items.map((item) => ({
                      ref: item.item_ref || `CHK-${item.id}`,
                      result: item.result,
                    }))
                  : AI_IS_AUDIT_CHECKLIST_ITEMS.map((seed) => ({
                      ref: seed.itemRef,
                      result: seed.result,
                    }))
                ).map((ctl, ctlIdx) => {
                  const meta = AI_CONTROL_META[ctl.ref];
                  const statusSlug = ctl.result.toLowerCase().replace("/", "");
                  return (
                    <button
                      key={`${ctl.ref}-${ctlIdx}`}
                      type="button"
                      className={`ia-record-ctl-chip status-${statusSlug}`}
                      title={meta ? `${ctl.ref}: ${meta.scopeLabel} (${ctl.result})` : ctl.ref}
                      onClick={() => {
                        setAiChecklistSearch(ctl.ref);
                        setAiChecklistFilter("ALL");
                        if (isAuditSectionTab !== "ALL" && isAuditSectionTab !== "CHECKLIST") {
                          setIsAuditSectionTab("CHECKLIST");
                        }
                        setTimeout(() => {
                          document
                            .getElementById("ia-is-checklist-section")
                            ?.scrollIntoView({ behavior: "smooth", block: "start" });
                        }, 80);
                      }}
                    >
                      <span className="ia-record-ctl-ref">{ctl.ref}</span>
                      <span className={`ia-comp-status-pill ${statusSlug}`}>{ctl.result}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ia-is-standards">
              <span>Criteria &amp; Benchmarks:</span>
              {AI_IS_AUDIT_DOSSIER.standards.map((std) => (
                <em key={std}>{std}</em>
              ))}
            </div>
          </motion.div>

          <div className="ia-is-section-tabs no-print" role="tablist" aria-label="IS Audit Report Sections">
            {(
              [
                { key: "ALL", label: "Full Assessment Report" },
                { key: "OVERVIEW", label: "Section Overview" },
                { key: "INTRO", label: "I. Introduction" },
                { key: "OBJECTIVES", label: "II. Objectives Checklist (11)" },
                { key: "SCOPE", label: "III. Scope Areas (12)" },
                { key: "SUMMARY", label: "IV. Executive Summary" },
                { key: "FINDINGS", label: "Findings & Recommendations (10)" },
                { key: "MAPPING", label: "ISO 42001 Clause Mapping" },
                { key: "GOVERNANCE_DASHBOARD", label: "AI Governance Framework" },
                { key: "ACCEPTABLE_USE_POLICY", label: "AI Acceptable-Use Policy" },
                { key: "GOVERNANCE_FRAMEWORK", label: "2026 GRC Market & RFI" },
                { key: "CHECKLIST", label: `Compliance Checklist (${aiChecklistStats.total})` },
                { key: "REPORT_PREVIEW", label: "Generate & Preview Report" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isAuditSectionTab === tab.key}
                className={isAuditSectionTab === tab.key ? "seg-btn active" : "seg-btn"}
                onClick={() => setIsAuditSectionTab(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {(isAuditSectionTab === "ALL" || isAuditSectionTab === "OVERVIEW") && (
            <motion.section
              key={`overview-${isAuditSectionTab}`}
              {...REPORT_SECTION_MOTION}
              className="panel ia-section-card ia-overview-panel"
            >
              <motion.div {...REPORT_HEADER_MOTION} className="panel-head">
                <div>
                  <h3>Assessment Section Overview — Executive Background, Methodology &amp; Scope</h3>
                  <p>
                    Structured briefing covering audit mandate, Risk-Based Internal Audit (RBIA) methodology, and 4-pillar coverage architecture
                  </p>
                </div>
                <span className="panel-icon teal">
                  <Compass size={16} />
                </span>
              </motion.div>

              <div className="ia-overview-grid">
                <motion.div
                  {...REPORT_CARD_MOTION(0)}
                  whileHover={{ y: -2, scale: 1.005 }}
                  className="ia-overview-card"
                >
                  <div className="ia-overview-card-head">
                    <BookOpen size={14} />
                    <b>Executive Background</b>
                  </div>
                  <div className="ia-overview-copy">
                    {AI_IS_AUDIT_DOSSIER.sectionOverview.executiveBackground.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                  <div className="ia-overview-meta-row">
                    <span>Plan: FY 2026/2027</span>
                    <span>Units: {AI_IS_AUDIT_DOSSIER.auditeeUnits}</span>
                  </div>
                </motion.div>

                <motion.div
                  {...REPORT_CARD_MOTION(1)}
                  whileHover={{ y: -2, scale: 1.005 }}
                  className="ia-overview-card"
                >
                  <div className="ia-overview-card-head">
                    <ShieldCheck size={14} />
                    <b>Methodology &amp; Assurance Criteria</b>
                  </div>
                  <div className="ia-overview-copy">
                    {AI_IS_AUDIT_DOSSIER.sectionOverview.methodologySummary.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                  <div className="ia-overview-meta-row">
                    <span>Approach: RBIA</span>
                    <span>Control Tests: {aiChecklistStats.total} Controls ({aiChecklistStats.fail} Fail · {aiChecklistStats.na} N/A · {aiChecklistStats.pass} Pass)</span>
                  </div>
                </motion.div>
              </div>

              <div className="ia-overview-scope-block">
                <div className="ia-overview-scope-head">
                  <b>Scope Coverage Pillars (12 Auditable AI Control Areas: AI-01 to AI-12)</b>
                  <span className="no-print">
                    Select a pillar to inspect its compliance, governance &amp; awareness targets
                  </span>
                </div>
                <div className="ia-overview-pillars">
                  {AI_IS_AUDIT_DOSSIER.sectionOverview.scopeHighlights.map((item, idx) => {
                    const pillarTarget: ObjectivePillar =
                      idx === 0
                        ? "GOVERNANCE"
                        : idx === 1
                        ? "AWARENESS"
                        : idx === 2
                        ? "COMPLIANCE"
                        : "READINESS";
                    return (
                      <motion.div
                        {...REPORT_CARD_MOTION(idx)}
                        whileHover={{ y: -2, scale: 1.01 }}
                        className="ia-overview-pillar"
                        key={item.pillar}
                      >
                        <div className="ia-overview-pillar-top">
                          <b>{item.pillar}</b>
                          <span className="ia-code">{item.areas}</span>
                        </div>
                        <p>{item.summary}</p>
                        <div className="ia-overview-pillar-foot no-print">
                          <button
                            type="button"
                            className="mini-btn"
                            onClick={() => {
                              setIsAuditObjPillarFilter(pillarTarget);
                              setIsAuditSectionTab("OBJECTIVES");
                            }}
                          >
                            Inspect Targets
                          </button>
                          <button
                            type="button"
                            className="ia-link-btn"
                            onClick={() => setIsAuditSectionTab("SCOPE")}
                          >
                            Scope Details
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
              <div className="ia-is-standards">
                <span>Assessment Criteria &amp; Benchmarks:</span>
                {AI_IS_AUDIT_DOSSIER.standards.map((std) => (
                  <em key={std}>{std}</em>
                ))}
              </div>
            </motion.section>
          )}

          {(isAuditSectionTab === "ALL" || isAuditSectionTab === "INTRO") && (
            <motion.section
              key={`intro-${isAuditSectionTab}`}
              {...REPORT_SECTION_MOTION}
              className="panel ia-section-card"
            >
              <motion.div {...REPORT_HEADER_MOTION} className="panel-head">
                <div>
                  <h3>I. Introduction</h3>
                  <p>
                    Context, Risk-Based Internal Audit (RBIA) approach, regulatory/standards alignment, and governance purpose
                  </p>
                </div>
                <div className="ia-prelim-head-actions no-print">
                  <button
                    type="button"
                    className="secondary ia-intro-obj-pdf-btn"
                    onClick={handleExportAiIntroObjectivesPdf}
                  >
                    <Download size={14} /> Export Intro &amp; Objectives PDF
                  </button>
                  <span className="panel-icon">
                    <BookOpen size={16} />
                  </span>
                </div>
              </motion.div>
              <div className="ia-prose-stack">
                {AI_IS_AUDIT_DOSSIER.introduction.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
            </motion.section>
          )}

          {(isAuditSectionTab === "ALL" || isAuditSectionTab === "OBJECTIVES") && (
            <motion.section
              key={`objectives-${isAuditSectionTab}`}
              {...REPORT_SECTION_MOTION}
              className="panel ia-section-card"
            >
              <motion.div {...REPORT_HEADER_MOTION} className="panel-head">
                <div>
                  <h3>II. Objective of the IS Audit Assessment &amp; Detailed Objectives Checklist</h3>
                  <p>
                    Specific compliance, governance, employee awareness, and operational readiness assurance targets
                  </p>
                </div>
                <div className="ia-prelim-head-actions no-print">
                  <button
                    type="button"
                    className="secondary ia-intro-obj-pdf-btn"
                    onClick={handleExportAiIntroObjectivesPdf}
                  >
                    <Download size={14} /> Export Intro &amp; Objectives PDF
                  </button>
                  <span className="panel-icon teal">
                    <ListChecks size={16} />
                  </span>
                </div>
              </motion.div>
              <p className="ia-section-lead">{AI_IS_AUDIT_DOSSIER.objectiveIntro}</p>

              <div className="ia-obj-pillar-strip">
                {(
                  [
                    {
                      key: "ALL",
                      label: "All Targets",
                      count: AI_IS_AUDIT_DOSSIER.objectiveTargets.length,
                      desc: `${aiChecklistStats.pass} Pass · ${aiChecklistStats.fail} Fail · ${aiChecklistStats.na} N/A across ${aiChecklistStats.total} controls`,
                    },
                    {
                      key: "GOVERNANCE",
                      label: "Governance",
                      count: AI_IS_AUDIT_DOSSIER.objectiveTargets.filter(
                        (o) => o.pillar === "GOVERNANCE"
                      ).length,
                      desc: "Framework, RACI, inventory & approval policy",
                    },
                    {
                      key: "COMPLIANCE",
                      label: "Compliance & Security",
                      count: AI_IS_AUDIT_DOSSIER.objectiveTargets.filter(
                        (o) => o.pillar === "COMPLIANCE"
                      ).length,
                      desc: "Data protection, third-party clauses & NBE/ISO",
                    },
                    {
                      key: "AWARENESS",
                      label: "Employee Awareness",
                      count: AI_IS_AUDIT_DOSSIER.objectiveTargets.filter(
                        (o) => o.pillar === "AWARENESS"
                      ).length,
                      desc: "Staff AI literacy, verification & human oversight",
                    },
                    {
                      key: "READINESS",
                      label: "Readiness & Risk",
                      count: AI_IS_AUDIT_DOSSIER.objectiveTargets.filter(
                        (o) => o.pillar === "READINESS"
                      ).length,
                      desc: "Adoption screening, continuity & CAPA roadmap",
                    },
                  ] as const
                ).map((pill, pIdx) => {
                  const targetsInPill =
                    pill.key === "ALL"
                      ? AI_IS_AUDIT_DOSSIER.objectiveTargets
                      : AI_IS_AUDIT_DOSSIER.objectiveTargets.filter((o) => o.pillar === pill.key);
                  const uniqueCtls = Array.from(
                    new Set(targetsInPill.flatMap((t) => t.linkedControlRefs))
                  );
                  const failCtls = uniqueCtls.filter(
                    (r) => aiControlStatusByRef.get(r)?.result === "FAIL"
                  ).length;
                  const passCtls = uniqueCtls.filter(
                    (r) => aiControlStatusByRef.get(r)?.result === "PASS"
                  ).length;
                  return (
                    <motion.button
                      key={pill.key}
                      type="button"
                      {...REPORT_CARD_MOTION(pIdx)}
                      whileHover={{ y: -2, scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      className={`ia-obj-pillar-btn ${
                        isAuditObjPillarFilter === pill.key ? "active" : ""
                      }`}
                      onClick={() => setIsAuditObjPillarFilter(pill.key)}
                    >
                      <div className="ia-obj-pillar-top">
                        <span>{pill.label}</span>
                        <b className="tabular-nums">{pill.count}</b>
                      </div>
                      <small>{pill.desc}</small>
                      <span className="ia-obj-pillar-stat tabular-nums">
                        {uniqueCtls.length} controls · {passCtls} Pass · {failCtls} Fail
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <div className="ia-obj-table-wrap">
                <table className="ia-obj-table">
                  <thead>
                    <tr>
                      <th>TARGET &amp; PILLAR</th>
                      <th>DETAILED AUDIT OBJECTIVE &amp; TARGET OUTCOME</th>
                      <th>STANDARDS / REGULATORY BENCHMARK</th>
                      <th>CONTROL CHECKLIST STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    <AnimatePresence mode="popLayout" initial={false}>
                      {filteredObjectiveTargets.map((target, idx) => (
                        <motion.tr
                          key={target.id}
                          layout="position"
                          initial={{ opacity: 0, scale: 0.98 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.97 }}
                          transition={{
                            duration: 0.2,
                            delay: Math.min(idx * 0.02, 0.16),
                            ease: [0.16, 1, 0.3, 1],
                          }}
                        >
                          <td className="ia-obj-id-cell">
                            <span className="ia-code">{target.id}</span>
                            <span className={`ia-pillar-tag ${target.pillar.toLowerCase()}`}>
                              {target.pillarLabel}
                            </span>
                          </td>
                          <td>
                            <div className="ia-obj-main">
                              <b>{target.targetArea}</b>
                              <p>{target.statement}</p>
                              <small>
                                <strong>Target Outcome:</strong> {target.expectedOutcome}
                              </small>
                            </div>
                          </td>
                          <td className="ia-obj-ref-cell">{target.benchmarkRef}</td>
                          <td className="ia-obj-status-cell">
                            <div className="ia-obj-ctl-list">
                              {target.linkedControlRefs.map((ref) => {
                                const liveCtl = aiControlStatusByRef.get(ref);
                                const result = liveCtl?.result || "PENDING";
                                return (
                                  <div key={ref} className="ia-obj-ctl-chip">
                                    <span className="ia-code">{ref}</span>
                                    <AnimatePresence mode="wait" initial={false}>
                                      <motion.span
                                        key={result}
                                        initial={{ opacity: 0, scale: 0.78 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.78 }}
                                        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                                        className={`result-tag ${result.toLowerCase().replace("/", "")}`}
                                      >
                                        {result}
                                      </motion.span>
                                    </AnimatePresence>
                                  </div>
                                );
                              })}
                            </div>
                            <button
                              type="button"
                              className="mini-btn no-print"
                              onClick={jumpToAiFieldwork}
                            >
                              Verify in Fieldwork
                            </button>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            </motion.section>
          )}

          {(isAuditSectionTab === "ALL" || isAuditSectionTab === "SCOPE") && (
            <motion.section
              key={`scope-${isAuditSectionTab}`}
              {...REPORT_SECTION_MOTION}
              className="panel ia-section-card"
            >
              <motion.div {...REPORT_HEADER_MOTION} className="panel-head">
                <div>
                  <h3>III. Scope of the Assessment (12 Auditable AI Control Areas)</h3>
                  <p>FY 2026/2027 Internal Audit Plan coverage across AI governance, usage, protection &amp; continuity</p>
                </div>
                <span className="panel-icon">
                  <Layers size={16} />
                </span>
              </motion.div>
              <p className="ia-section-lead">{AI_IS_AUDIT_DOSSIER.scopeIntro}</p>
              <div className="ia-scope-grid">
                {AI_IS_AUDIT_DOSSIER.scopeAreas.map((area, idx) => (
                  <motion.div
                    {...REPORT_CARD_MOTION(idx)}
                    whileHover={{ y: -2, scale: 1.008 }}
                    className="ia-scope-card"
                    key={area.code}
                  >
                    <div className="ia-scope-head">
                      <span className="ia-code">{area.code}</span>
                      <b>{area.title}</b>
                    </div>
                    <p>{area.description}</p>
                  </motion.div>
                ))}
              </div>
            </motion.section>
          )}

          {(isAuditSectionTab === "ALL" || isAuditSectionTab === "SUMMARY") && (
            <motion.section
              key={`summary-${isAuditSectionTab}`}
              {...REPORT_SECTION_MOTION}
              className="panel ia-section-card"
            >
              <motion.div {...REPORT_HEADER_MOTION} className="panel-head">
                <div>
                  <h3>IV. Executive Summary – AI Usage, Awareness and Readiness Assessment Control</h3>
                  <p>Preliminary IS Audit Report · Key Control Gaps &amp; Stakeholder Appreciation</p>
                </div>
                <div className="ia-prelim-head-actions no-print">
                  <button
                    type="button"
                    className="primary ia-prelim-pdf-btn"
                    onClick={handleExportAiPreliminaryReportPdf}
                  >
                    <Download size={14} /> Export Preliminary Report PDF
                  </button>
                  <span className="panel-icon orange">
                    <ShieldCheck size={16} />
                  </span>
                </div>
              </motion.div>
              <div className="ia-prose-stack">
                {AI_IS_AUDIT_DOSSIER.executiveSummaryIntro.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              <div className="ia-gap-box">
                <div className="ia-gap-box-title">
                  <AlertTriangle size={15} />
                  <b>Key Preliminary Assessment Gaps Identified ({AI_IS_AUDIT_DOSSIER.executiveKeyGaps.length})</b>
                </div>
                <ul className="ia-gap-list">
                  {AI_IS_AUDIT_DOSSIER.executiveKeyGaps.map((gap, idx) => (
                    <li key={idx}>
                      <span className="ia-code tabular-nums">#{idx + 1}</span>
                      <span>{gap}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="ia-ack-note">
                <CheckCircle2 size={15} />
                <span>{AI_IS_AUDIT_DOSSIER.acknowledgement}</span>
              </div>
            </motion.section>
          )}

          {(isAuditSectionTab === "ALL" || isAuditSectionTab === "FINDINGS") && (
            <motion.section
              key={`findings-${isAuditSectionTab}`}
              {...REPORT_SECTION_MOTION}
              className="panel ia-section-card"
            >
              <motion.div
                key={`findings-head-${isAuditFindingsViewMode}`}
                {...REPORT_HEADER_MOTION}
                className="ia-is-findings-head"
              >
                <div>
                  <h3>
                    {isAuditFindingsViewMode === "COMPLIANCE_MAPPING"
                      ? `ISO/IEC 42001 & NBE Compliance Mapping → AI IS Audit Findings (${aiAuditLiveFindings.length})`
                      : `Detailed IS Audit Findings & Recommendations (${aiAuditLiveFindings.length})`}
                  </h3>
                  <p>
                    {isAuditFindingsViewMode === "COMPLIANCE_MAPPING"
                      ? "Crosswalk linking ISO/IEC 42001:2023 clauses, NBE directives, and ISO 27001/27002 directly to preliminary findings and checklist controls"
                      : "ISO/IEC 42001:2023 criteria, NBE requirement linkage, Threat, Vulnerability, Impact, Risk Level, and actionable recommendations"}
                  </p>
                </div>
                <div className="ia-is-findings-tools no-print">
                  <div className="segmented-control" role="group" aria-label="Findings presentation mode">
                    <button
                      type="button"
                      className={isAuditFindingsViewMode === "TABLE" ? "seg-btn active" : "seg-btn"}
                      onClick={() => setIsAuditFindingsViewMode("TABLE")}
                    >
                      Findings Table
                    </button>
                    <button
                      type="button"
                      className={
                        isAuditFindingsViewMode === "ISO_CLAUSE_MATRIX"
                          ? "seg-btn active"
                          : "seg-btn"
                      }
                      onClick={() => setIsAuditFindingsViewMode("ISO_CLAUSE_MATRIX")}
                    >
                      ISO 42001 Clause Matrix
                    </button>
                    <button
                      type="button"
                      className={
                        isAuditFindingsViewMode === "COMPLIANCE_MAPPING"
                          ? "seg-btn active"
                          : "seg-btn"
                      }
                      onClick={() => setIsAuditFindingsViewMode("COMPLIANCE_MAPPING")}
                    >
                      ISO 42001 &amp; NBE Crosswalk
                    </button>
                  </div>
                  <div className="ia-is-search">
                    <Search size={13} />
                    <input
                      type="search"
                      aria-label="Search IS Audit findings and compliance mappings"
                      placeholder="Search finding, ISO 42001 clause, NBE mandate..."
                      value={isAuditSearch}
                      onChange={(e) => setIsAuditSearch(e.target.value)}
                    />
                  </div>
                  <div className="segmented-control">
                    {(
                      [
                        { key: "ALL", label: "All (10)" },
                        { key: "HIGH", label: "High (9)" },
                        { key: "MEDIUM", label: "Medium (1)" },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        className={
                          isAuditFindingRiskFilter === f.key ? "seg-btn active" : "seg-btn"
                        }
                        onClick={() => setIsAuditFindingRiskFilter(f.key)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>

              {isAuditFindingsViewMode === "TABLE" ? (
                <div className="ia-is-findings-table-wrap">
                  <table className="ia-is-findings-table">
                    <thead>
                      <tr>
                        <th>NO.</th>
                        <th>FINDING, ISO 42001 &amp; NBE LINKAGE</th>
                        <th>THREAT</th>
                        <th>VULNERABILITY</th>
                        <th>IMPACT</th>
                        <th>RISK LEVEL</th>
                        <th>RECOMMENDATION</th>
                      </tr>
                    </thead>
                    <tbody>
                      {aiAuditLiveFindings.map(({ seed, live }) => {
                        const sev = (live?.severity || seed.severity).toUpperCase();
                        const status = live?.status || "OPEN";
                        return (
                          <tr key={seed.findingCode}>
                            <td className="tabular-nums ia-is-no-cell">
                              <b>{seed.no}</b>
                              <span className="ia-code">{seed.findingCode}</span>
                              <span className={`status ${status.toLowerCase()}`}>
                                {formatLabel(status)}
                              </span>
                            </td>
                            <td>
                              <div className="ia-is-finding-main">
                                <b>{seed.findingStatement}</b>
                                <div className="ia-criteria-box">
                                  <small>ISO/IEC 42001:2023 CRITERIA</small>
                                  <span>{seed.criteria}</span>
                                </div>
                                <div className="ia-finding-linkages">
                                  <div>
                                    <small>NBE Linkage:</small>{" "}
                                    <span>{seed.nbeRequirements.join(" · ")}</span>
                                  </div>
                                  <div className="ia-finding-linkage-foot">
                                    <span>
                                      Scope <b>{seed.scopeAreaCode}</b> · Controls{" "}
                                      <b>{seed.linkedControlRefs.join(", ")}</b>
                                    </span>
                                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                      <button
                                        type="button"
                                        className="mini-btn no-print"
                                        onClick={() => openControlMappingModal(seed.findingCode)}
                                      >
                                        <Link2 size={11} /> Map Clauses
                                      </button>
                                      <button
                                        type="button"
                                        className="ia-link-btn no-print"
                                        onClick={() => {
                                          setIsAuditSearch(seed.findingCode);
                                          setIsAuditFindingsViewMode("COMPLIANCE_MAPPING");
                                        }}
                                      >
                                        Mapping View <ChevronRight size={12} />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td>{seed.threat}</td>
                            <td>{seed.vulnerability}</td>
                            <td>{seed.impact}</td>
                            <td>
                              <span className={`priority ${sev.toLowerCase()}`}>
                                {sev}
                              </span>
                            </td>
                            <td>
                              <div className="ia-is-rec-cell">
                                <p>{seed.recommendation}</p>
                                <div className="ia-is-rec-meta no-print">
                                  <small>Owner: {live?.owner || seed.owner}</small>
                                  <button
                                    type="button"
                                    className="mini-btn"
                                    onClick={() => jumpToAiFindings(seed.findingCode)}
                                  >
                                    Manage &amp; Verify
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {aiAuditLiveFindings.length === 0 && (
                        <tr>
                          <td colSpan={7} className="muted" style={{ textAlign: "center", padding: 24 }}>
                            No IS Audit findings match the current filter.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              ) : isAuditFindingsViewMode === "ISO_CLAUSE_MATRIX" ? (
                <Iso42001ClauseMappingPanel
                  findingsSeed={AI_IS_AUDIT_FINDINGS}
                  liveFindings={aiEngagementFindings}
                  controlStatusByRef={aiControlStatusByRef}
                  searchQuery={isAuditSearch}
                  categoryFilter={isAuditMappingCategoryFilter}
                  onSearchChange={setIsAuditSearch}
                  onSelectFindingInTable={(code) => {
                    setIsAuditSearch(code);
                    setIsAuditFindingsViewMode("TABLE");
                  }}
                  onOpenMapModal={(code) => openControlMappingModal(code)}
                  onVerifyControls={(code) => {
                    setAiChecklistFilter("ALL");
                    setAiChecklistSearch(code);
                    setIsAuditSectionTab("CHECKLIST");
                  }}
                  onNotify={onNotify}
                />
              ) : (
                <div className="ia-map-container">
                  <div className="ia-map-summary-strip no-print">
                    {(
                      [
                        {
                          key: "ALL",
                          label: "All Mapped Findings",
                          count: AI_IS_AUDIT_FINDINGS.length,
                          note: "ISO/IEC 42001:2023 + NBE Directives + ISO 27001/27002",
                        },
                        {
                          key: "GOVERNANCE_POLICY",
                          label: "Governance & Policy",
                          count: AI_IS_AUDIT_FINDINGS.filter(
                            (f) => f.mappingCategory === "GOVERNANCE_POLICY"
                          ).length,
                          note: "Clauses 5.2, 5.3, 7.5, 8.1 · Annex A.2–A.5, A.9",
                        },
                        {
                          key: "DATA_THIRD_PARTY",
                          label: "Data Privacy & 3rd-Party",
                          count: AI_IS_AUDIT_FINDINGS.filter(
                            (f) => f.mappingCategory === "DATA_THIRD_PARTY"
                          ).length,
                          note: "Annex A.7 & A.10 · NBE Secrecy & Outsourcing",
                        },
                        {
                          key: "RISK_AWARENESS",
                          label: "Awareness, Risk & Readiness",
                          count: AI_IS_AUDIT_FINDINGS.filter(
                            (f) => f.mappingCategory === "RISK_AWARENESS"
                          ).length,
                          note: "Clauses 4.1, 6.1–6.2, 7.2–7.3, 8.2–8.3",
                        },
                      ] as const
                    ).map((dom, dIdx) => (
                      <motion.button
                        key={dom.key}
                        type="button"
                        {...REPORT_CARD_MOTION(dIdx)}
                        whileHover={{ y: -2, scale: 1.01 }}
                        whileTap={{ scale: 0.99 }}
                        className={`ia-map-domain-btn ${
                          isAuditMappingCategoryFilter === dom.key ? "active" : ""
                        }`}
                        onClick={() => setIsAuditMappingCategoryFilter(dom.key)}
                      >
                        <div>
                          <span>{dom.label}</span>
                          <b className="tabular-nums">{dom.count}</b>
                        </div>
                        <small>{dom.note}</small>
                      </motion.button>
                    ))}
                  </div>

                  <div className="ia-map-active-filter no-print">
                    <span>
                      {isAuditSearch ? (
                        <>
                          Active requirement/finding filter: <b>{isAuditSearch}</b>
                        </>
                      ) : (
                        <>
                          Export ISO/IEC 42001 mapping matrix &amp; compliance coverage metrics (
                          <b>{aiAuditLiveFindings.length}</b> findings)
                        </>
                      )}
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      {isAuditSearch && (
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => setIsAuditSearch("")}
                        >
                          <RotateCcw size={11} /> Clear Filter
                        </button>
                      )}
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => handleExportIso42001Mapping("CSV")}
                      >
                        <Download size={11} /> Export CSV
                      </button>
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => handleExportIso42001Mapping("XLSX")}
                      >
                        <FileSpreadsheet size={11} /> Export Excel
                      </button>
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => handleExportIso42001Mapping("PDF")}
                      >
                        <FileText size={11} /> Export Coverage PDF
                      </button>
                    </div>
                  </div>

                  <div className="ia-is-findings-table-wrap">
                    <table className="ia-is-findings-table ia-map-table">
                      <thead>
                        <tr>
                          <th>FINDING &amp; SCOPE</th>
                          <th>AI IS AUDIT FINDING STATEMENT</th>
                          <th>ISO/IEC 42001:2023 CLAUSE &amp; ANNEX</th>
                          <th>NBE REGULATORY REQUIREMENTS</th>
                          <th>ISO/IEC 27001 / 27002</th>
                          <th>LINKED CONTROLS &amp; ACTIONS</th>
                        </tr>
                      </thead>
                      <tbody>
                        <AnimatePresence mode="popLayout" initial={false}>
                          {aiAuditLiveFindings.map(({ seed, live }, rIdx) => {
                            const sev = (live?.severity || seed.severity).toUpperCase();
                            const status = live?.status || "OPEN";
                            return (
                              <motion.tr
                                key={seed.findingCode}
                                layout="position"
                                initial={{ opacity: 0, y: 8, scale: 0.985 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.985 }}
                                transition={{
                                  duration: 0.22,
                                  delay: Math.min(rIdx * 0.025, 0.2),
                                  ease: REPORT_EASE,
                                }}
                              >
                                <td className="tabular-nums ia-is-no-cell">
                                  <b>#{seed.no}</b>
                                  <span className="ia-code">{seed.findingCode}</span>
                                  <motion.span
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ duration: 0.18, ease: REPORT_EASE }}
                                    className="ia-map-scope-label"
                                  >
                                    Scope {seed.scopeAreaCode}
                                  </motion.span>
                                  <motion.span
                                    key={`${seed.findingCode}-${sev}`}
                                    initial={{ opacity: 0, scale: 0.86 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    whileHover={{ scale: 1.05 }}
                                    transition={{ duration: 0.18, ease: REPORT_EASE }}
                                    className={`priority ${sev.toLowerCase()}`}
                                  >
                                    {sev}
                                  </motion.span>
                                </td>
                                <td>
                                  <div className="ia-map-finding-col">
                                    <b>{seed.findingStatement}</b>
                                    <small>
                                      Status:{" "}
                                      <motion.strong
                                        key={`${seed.findingCode}-${status}`}
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ duration: 0.18, ease: REPORT_EASE }}
                                      >
                                        {formatLabel(status)}
                                      </motion.strong>{" "}
                                      · Owner: {live?.owner || seed.owner}
                                    </small>
                                  </div>
                                </td>
                                <td>
                                  <ul className="ia-map-req-list">
                                    {seed.iso42001Clauses.map((clause) => (
                                      <li key={clause}>
                                        <button
                                          type="button"
                                          className="ia-map-req-btn iso"
                                          title="Filter by this ISO/IEC 42001 clause"
                                          onClick={() => setIsAuditSearch(clause.split(" (")[0])}
                                        >
                                          {clause}
                                        </button>
                                      </li>
                                    ))}
                                  </ul>
                                </td>
                                <td>
                                  <ul className="ia-map-req-list">
                                    {seed.nbeRequirements.map((req) => (
                                      <li key={req}>
                                        <button
                                          type="button"
                                          className="ia-map-req-btn nbe"
                                          title="Filter by this NBE requirement"
                                          onClick={() => setIsAuditSearch(req)}
                                        >
                                          {req}
                                        </button>
                                      </li>
                                    ))}
                                  </ul>
                                </td>
                                <td>
                                  <ul className="ia-map-req-list">
                                    {seed.iso27001Refs.map((ref) => (
                                      <li key={ref} className="ia-map-iso27k-text">
                                        {ref}
                                      </li>
                                    ))}
                                  </ul>
                                </td>
                                <td>
                                  <div className="ia-obj-status-cell">
                                    <div className="ia-obj-ctl-list">
                                      {seed.linkedControlRefs.map((ref) => {
                                        const res =
                                          aiControlStatusByRef.get(ref)?.result || "PENDING";
                                        return (
                                          <motion.div
                                            key={`${ref}-${res}`}
                                            initial={{ opacity: 0, scale: 0.9 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            whileHover={{ scale: 1.04 }}
                                            transition={{ duration: 0.18, ease: REPORT_EASE }}
                                            className="ia-obj-ctl-chip"
                                          >
                                            <span className="ia-code">{ref}</span>
                                            <span
                                              className={`result-tag ${res
                                                .toLowerCase()
                                                .replace("/", "")}`}
                                            >
                                              {res}
                                            </span>
                                          </motion.div>
                                        );
                                      })}
                                    </div>
                                    <div className="ia-map-row-actions no-print">
                                      <button
                                        type="button"
                                        className="mini-btn"
                                        onClick={() => openControlMappingModal(seed.findingCode)}
                                      >
                                        <Link2 size={11} /> Map Clauses
                                      </button>
                                      <button
                                        type="button"
                                        className="mini-btn"
                                        onClick={() => {
                                          setIsAuditSearch(seed.findingCode);
                                          setIsAuditFindingsViewMode("TABLE");
                                        }}
                                      >
                                        View Finding
                                      </button>
                                      <button
                                        type="button"
                                        className="ia-link-btn"
                                        onClick={() => {
                                          setAiChecklistFilter("ALL");
                                          setAiChecklistSearch(seed.findingCode);
                                          setIsAuditSectionTab("CHECKLIST");
                                        }}
                                      >
                                        Verify Controls
                                      </button>
                                    </div>
                                  </div>
                                </td>
                              </motion.tr>
                            );
                          })}
                          {aiAuditLiveFindings.length === 0 && (
                            <motion.tr
                              key="empty-map-rows"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.2 }}
                            >
                              <td
                                colSpan={6}
                                className="muted"
                                style={{ textAlign: "center", padding: 24 }}
                              >
                                No compliance mapping entries match the active filters.
                              </td>
                            </motion.tr>
                          )}
                        </AnimatePresence>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </motion.section>
          )}

          {isAuditSectionTab === "MAPPING" && (
            <motion.section
              key="mapping-standalone"
              {...REPORT_SECTION_MOTION}
              className="panel ia-section-card"
              aria-label="ISO 42001 and NBE Compliance Mapping to AI Audit Findings"
            >
              <motion.div {...REPORT_HEADER_MOTION} className="ia-is-findings-head">
                <div>
                  <h3>
                    ISO/IEC 42001 &amp; NBE Regulatory Compliance Mapping → Findings Table (
                    {aiAuditLiveFindings.length})
                  </h3>
                  <p>
                    Traceability view linking ISO/IEC 42001:2023 clauses, National Bank of Ethiopia
                    (NBE) mandates, and ISO 27001/27002 directly to each preliminary finding
                  </p>
                </div>
                <div className="ia-is-findings-tools no-print">
                  <div className="ia-is-search">
                    <Search size={13} />
                    <input
                      type="search"
                      aria-label="Search compliance mapping requirements"
                      placeholder="Filter by finding, ISO 42001 clause, NBE mandate..."
                      value={isAuditSearch}
                      onChange={(e) => setIsAuditSearch(e.target.value)}
                    />
                  </div>
                  <div className="segmented-control">
                    {(
                      [
                        { key: "ALL", label: "All (10)" },
                        { key: "HIGH", label: "High (9)" },
                        { key: "MEDIUM", label: "Medium (1)" },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        className={
                          isAuditFindingRiskFilter === f.key ? "seg-btn active" : "seg-btn"
                        }
                        onClick={() => setIsAuditFindingRiskFilter(f.key)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="primary ia-navy-btn"
                    onClick={() => openControlMappingModal()}
                  >
                    <Link2 size={14} /> Map Clauses Modal
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setIsAuditFindingsViewMode("TABLE");
                      setIsAuditSectionTab("FINDINGS");
                    }}
                  >
                    <Scale size={14} /> Open Findings Table
                  </button>
                </div>
              </motion.div>

              <div className="ia-map-summary-strip no-print">
                {(
                  [
                    {
                      key: "ALL",
                      label: "All Mapped Findings",
                      count: AI_IS_AUDIT_FINDINGS.length,
                      note: "ISO/IEC 42001:2023 + NBE Directives + ISO 27001/27002",
                    },
                    {
                      key: "GOVERNANCE_POLICY",
                      label: "Governance & Policy",
                      count: AI_IS_AUDIT_FINDINGS.filter(
                        (f) => f.mappingCategory === "GOVERNANCE_POLICY"
                      ).length,
                      note: "Clauses 5.2, 5.3, 7.5, 8.1 · Annex A.2–A.5, A.9",
                    },
                    {
                      key: "DATA_THIRD_PARTY",
                      label: "Data Privacy & 3rd-Party",
                      count: AI_IS_AUDIT_FINDINGS.filter(
                        (f) => f.mappingCategory === "DATA_THIRD_PARTY"
                      ).length,
                      note: "Annex A.7 & A.10 · NBE Secrecy & Outsourcing",
                    },
                    {
                      key: "RISK_AWARENESS",
                      label: "Awareness, Risk & Readiness",
                      count: AI_IS_AUDIT_FINDINGS.filter(
                        (f) => f.mappingCategory === "RISK_AWARENESS"
                      ).length,
                      note: "Clauses 4.1, 6.1–6.2, 7.2–7.3, 8.2–8.3",
                    },
                  ] as const
                ).map((dom, dIdx) => (
                  <motion.button
                    key={dom.key}
                    type="button"
                    {...REPORT_CARD_MOTION(dIdx)}
                    whileHover={{ y: -2, scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    className={`ia-map-domain-btn ${
                      isAuditMappingCategoryFilter === dom.key ? "active" : ""
                    }`}
                    onClick={() => setIsAuditMappingCategoryFilter(dom.key)}
                  >
                    <div>
                      <span>{dom.label}</span>
                      <b className="tabular-nums">{dom.count}</b>
                    </div>
                    <small>{dom.note}</small>
                  </motion.button>
                ))}
              </div>

              {isAuditSearch && (
                <div className="ia-map-active-filter no-print">
                  <span>
                    Active requirement/finding filter: <b>{isAuditSearch}</b>
                  </span>
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => setIsAuditSearch("")}
                  >
                    <RotateCcw size={11} /> Clear Filter
                  </button>
                </div>
              )}

              <Iso42001ClauseMappingPanel
                findingsSeed={AI_IS_AUDIT_FINDINGS}
                liveFindings={aiEngagementFindings}
                controlStatusByRef={aiControlStatusByRef}
                searchQuery={isAuditSearch}
                categoryFilter={isAuditMappingCategoryFilter}
                onSearchChange={setIsAuditSearch}
                onSelectFindingInTable={(code) => {
                  setIsAuditSearch(code);
                  setIsAuditFindingsViewMode("TABLE");
                  setIsAuditSectionTab("FINDINGS");
                }}
                onOpenMapModal={(code) => openControlMappingModal(code)}
                onVerifyControls={(code) => {
                  setAiChecklistFilter("ALL");
                  setAiChecklistSearch(code);
                  setIsAuditSectionTab("CHECKLIST");
                }}
                onNotify={onNotify}
              />

              <div className="ia-is-findings-table-wrap" style={{ marginTop: 18 }}>
                <table className="ia-is-findings-table ia-map-table">
                  <thead>
                    <tr>
                      <th>FINDING &amp; SCOPE</th>
                      <th>AI IS AUDIT FINDING STATEMENT</th>
                      <th>ISO/IEC 42001:2023 CLAUSE &amp; ANNEX</th>
                      <th>NBE REGULATORY REQUIREMENTS</th>
                      <th>ISO/IEC 27001 / 27002</th>
                      <th>LINKED CONTROLS &amp; ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    <AnimatePresence mode="popLayout" initial={false}>
                      {aiAuditLiveFindings.map(({ seed, live }, rIdx) => {
                        const sev = (live?.severity || seed.severity).toUpperCase();
                        const status = live?.status || "OPEN";
                        return (
                          <motion.tr
                            key={seed.findingCode}
                            layout="position"
                            initial={{ opacity: 0, y: 8, scale: 0.985 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.985 }}
                            transition={{
                              duration: 0.22,
                              delay: Math.min(rIdx * 0.025, 0.2),
                              ease: REPORT_EASE,
                            }}
                          >
                            <td className="tabular-nums ia-is-no-cell">
                              <b>#{seed.no}</b>
                              <span className="ia-code">{seed.findingCode}</span>
                              <motion.span
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.18, ease: REPORT_EASE }}
                                className="ia-map-scope-label"
                              >
                                Scope {seed.scopeAreaCode}
                              </motion.span>
                              <motion.span
                                key={`${seed.findingCode}-${sev}`}
                                initial={{ opacity: 0, scale: 0.86 }}
                                animate={{ opacity: 1, scale: 1 }}
                                whileHover={{ scale: 1.05 }}
                                transition={{ duration: 0.18, ease: REPORT_EASE }}
                                className={`priority ${sev.toLowerCase()}`}
                              >
                                {sev}
                              </motion.span>
                            </td>
                            <td>
                              <div className="ia-map-finding-col">
                                <b>{seed.findingStatement}</b>
                                <small>
                                  Status:{" "}
                                  <motion.strong
                                    key={`${seed.findingCode}-${status}`}
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ duration: 0.18, ease: REPORT_EASE }}
                                  >
                                    {formatLabel(status)}
                                  </motion.strong>{" "}
                                  · Owner: {live?.owner || seed.owner}
                                </small>
                              </div>
                            </td>
                            <td>
                              <ul className="ia-map-req-list">
                                {seed.iso42001Clauses.map((clause) => (
                                  <li key={clause}>
                                    <button
                                      type="button"
                                      className="ia-map-req-btn iso"
                                      title="Filter by this ISO/IEC 42001 clause"
                                      onClick={() => setIsAuditSearch(clause.split(" (")[0])}
                                    >
                                      {clause}
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            </td>
                            <td>
                              <ul className="ia-map-req-list">
                                {seed.nbeRequirements.map((req) => (
                                  <li key={req}>
                                    <button
                                      type="button"
                                      className="ia-map-req-btn nbe"
                                      title="Filter by this NBE requirement"
                                      onClick={() => setIsAuditSearch(req)}
                                    >
                                      {req}
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            </td>
                            <td>
                              <ul className="ia-map-req-list">
                                {seed.iso27001Refs.map((ref) => (
                                  <li key={ref} className="ia-map-iso27k-text">
                                    {ref}
                                  </li>
                                ))}
                              </ul>
                            </td>
                            <td>
                              <div className="ia-obj-status-cell">
                                <div className="ia-obj-ctl-list">
                                  {seed.linkedControlRefs.map((ref) => {
                                    const res =
                                      aiControlStatusByRef.get(ref)?.result || "PENDING";
                                    return (
                                      <motion.div
                                        key={`${ref}-${res}`}
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        whileHover={{ scale: 1.04 }}
                                        transition={{ duration: 0.18, ease: REPORT_EASE }}
                                        className="ia-obj-ctl-chip"
                                      >
                                        <span className="ia-code">{ref}</span>
                                        <span
                                          className={`result-tag ${res
                                            .toLowerCase()
                                            .replace("/", "")}`}
                                        >
                                          {res}
                                        </span>
                                      </motion.div>
                                    );
                                  })}
                                </div>
                                <div className="ia-map-row-actions no-print">
                                  <button
                                    type="button"
                                    className="mini-btn"
                                    onClick={() => openControlMappingModal(seed.findingCode)}
                                  >
                                    <Link2 size={11} /> Map Clauses
                                  </button>
                                  <button
                                    type="button"
                                    className="mini-btn"
                                    onClick={() => {
                                      setIsAuditSearch(seed.findingCode);
                                      setIsAuditFindingsViewMode("TABLE");
                                      setIsAuditSectionTab("FINDINGS");
                                    }}
                                  >
                                    View Finding
                                  </button>
                                  <button
                                    type="button"
                                    className="ia-link-btn"
                                    onClick={() => {
                                      setAiChecklistFilter("ALL");
                                      setAiChecklistSearch(seed.findingCode);
                                      setIsAuditSectionTab("CHECKLIST");
                                    }}
                                  >
                                    Verify Controls
                                  </button>
                                </div>
                              </div>
                            </td>
                          </motion.tr>
                        );
                      })}
                      {aiAuditLiveFindings.length === 0 && (
                        <motion.tr
                          key="empty-mapping-tab"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <td
                            colSpan={6}
                            className="muted"
                            style={{ textAlign: "center", padding: 24 }}
                          >
                            No compliance mapping entries match the active filters.
                          </td>
                        </motion.tr>
                      )}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            </motion.section>
          )}

          {(isAuditSectionTab === "ALL" || isAuditSectionTab === "FINDINGS") && (
            <motion.section
              key={`recs-${isAuditSectionTab}`}
              {...REPORT_SECTION_MOTION}
              className="panel ia-section-card"
              id="ia-is-recommendations-section"
              aria-label="Recommendation and Management CAPA Roadmap Table"
            >
              <motion.div {...REPORT_HEADER_MOTION} className="panel-head">
                <div>
                  <h3>
                    V. Recommendation &amp; Management CAPA Roadmap Table (
                    {aiAuditLiveFindings.length} Actions)
                  </h3>
                  <p>
                    Structured corrective action recommendations, management responses, assigned
                    owners, target completion dates, and remediation status
                  </p>
                </div>
                <span className="panel-icon teal">
                  <CheckCircle2 size={16} />
                </span>
              </motion.div>

              <div className="ia-gen-table-wrap">
                <table className="ia-gen-table">
                  <thead>
                    <tr>
                      <th>NO. &amp; CODE</th>
                      <th>AUDIT RECOMMENDATION</th>
                      <th>MANAGEMENT RESPONSE</th>
                      <th>CAPA ACTION PLAN</th>
                      <th>OWNER</th>
                      <th>TARGET DUE</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {aiAuditLiveFindings.map(({ seed, live }) => {
                      const sev = (live?.severity || seed.severity).toUpperCase();
                      const status = live?.status || "OPEN";
                      return (
                        <tr key={seed.findingCode}>
                          <td className="ia-is-no-cell">
                            <b>#{seed.no}</b>
                            <span className="ia-code">{seed.findingCode}</span>
                            <span className={`priority ${sev.toLowerCase()}`}>{sev}</span>
                          </td>
                          <td>{live?.recommendation || seed.recommendation}</td>
                          <td>{live?.management_response || seed.managementResponse}</td>
                          <td>{live?.action_plan || seed.actionPlan}</td>
                          <td>{live?.owner || seed.owner}</td>
                          <td className="tabular-nums">{live?.due_date || seed.dueDate}</td>
                          <td>
                            <span className={`status ${status.toLowerCase()}`}>
                              {formatLabel(status)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    {aiAuditLiveFindings.length === 0 && (
                      <tr>
                        <td colSpan={7} className="muted" style={{ textAlign: "center", padding: 20 }}>
                          No recommendation actions match the current filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </motion.section>
          )}

          {isAuditSectionTab === "ALL" && (
            <motion.section
              key="signoff-all"
              {...REPORT_SECTION_MOTION}
              className="panel ia-section-card ia-print-signoff-section"
              aria-label="Printer-Friendly Report Sign-Off Block"
            >
              <div className="ia-print-signoff-grid">
                <div className="ia-print-signoff-box">
                  <small>Prepared By · IS Audit Team</small>
                  <b>{reportPreparedBy || AI_IS_AUDIT_DOSSIER.auditTeam}</b>
                  <div className="ia-print-signoff-line">Signature &amp; Date: _______________________</div>
                </div>
                <div className="ia-print-signoff-box">
                  <small>Reviewed By · Internal Audit</small>
                  <b>Chief Audit Executive</b>
                  <div className="ia-print-signoff-line">Signature &amp; Date: _______________________</div>
                </div>
                <div className="ia-print-signoff-box">
                  <small>Governance Submission</small>
                  <b>{reportAudience || "Executive Management & Board Audit Committee"}</b>
                  <div className="ia-print-signoff-line">Endorsement &amp; Date: ___________________</div>
                </div>
              </div>
            </motion.section>
          )}

          {(isAuditSectionTab === "ALL" || isAuditSectionTab === "CHECKLIST") && (
            <motion.div
              key={`checklist-${isAuditSectionTab}`}
              id="ia-is-checklist-section"
              {...REPORT_SECTION_MOTION}
            >
              {renderAiComplianceChecklist()}
            </motion.div>
          )}
          {isAuditSectionTab === "GOVERNANCE_DASHBOARD" && (
            <motion.div key="tab-governance-dashboard" {...REPORT_SECTION_MOTION}>
              <AiGovernanceFrameworkDashboard
                governanceData={aiGovernanceData}
                onPersistPatch={persistAiGovernancePatch}
                controlStatusByRef={aiControlStatusByRef}
                canEdit={canEdit}
                onOpenAcceptableUse={() => setIsAuditSectionTab("ACCEPTABLE_USE_POLICY")}
                onOpenClauseMapping={() => setIsAuditSectionTab("MAPPING")}
                onJumpToFinding={(code) => {
                  setIsAuditSearch(code);
                  setIsAuditFindingsViewMode("TABLE");
                  setIsAuditSectionTab("FINDINGS");
                }}
                onNotify={onNotify}
              />
            </motion.div>
          )}
          {isAuditSectionTab === "ACCEPTABLE_USE_POLICY" && (
            <motion.div key="tab-acceptable-use-policy" {...REPORT_SECTION_MOTION}>
              <AiAcceptableUsePolicyView
                governanceData={aiGovernanceData}
                onPersistPatch={persistAiGovernancePatch}
                canEdit={canEdit}
                onOpenGovernanceDashboard={() => setIsAuditSectionTab("GOVERNANCE_DASHBOARD")}
                onJumpToFinding={(code) => {
                  setIsAuditSearch(code);
                  setIsAuditFindingsViewMode("TABLE");
                  setIsAuditSectionTab("FINDINGS");
                }}
                onNotify={onNotify}
              />
            </motion.div>
          )}
          {isAuditSectionTab === "GOVERNANCE_FRAMEWORK" && (
            <motion.div key="tab-governance-framework" {...REPORT_SECTION_MOTION}>
              <AiGovernanceGrcWorkspace
                onOpenMappingTab={() => setIsAuditSectionTab("MAPPING")}
                onJumpToFinding={(code) => {
                  setIsAuditSearch(code);
                  setIsAuditFindingsViewMode("TABLE");
                  setIsAuditSectionTab("FINDINGS");
                }}
                onNotify={onNotify}
              />
            </motion.div>
          )}
          {isAuditSectionTab === "REPORT_PREVIEW" && (
            <motion.div key="tab-report-preview" {...REPORT_SECTION_MOTION}>
              {renderAiReportGeneratorPreview()}
            </motion.div>
          )}
        </div>
        </MotionConfig>
      )}

      {view === "AI Compliance Checklist" && (
        <MotionConfig reducedMotion="user">
        <motion.div
          key="ai-compliance-checklist-view"
          initial={{ opacity: 0, y: 8, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.24, ease: REPORT_EASE }}
          className="ia-is-dossier"
        >
          <motion.div key="ai-compliance-header" {...REPORT_HEADER_MOTION} className="ia-header-bar no-print">
            <div>
              <div className="eyebrow">
                IS AUDIT ASSESSMENT CONTROL · INTERACTIVE COMPLIANCE CHECKLIST
              </div>
              <h2>{AI_IS_AUDIT_DOSSIER.title}</h2>
              <p>
                Real-time control verification for AI governance, acceptable use, data protection,
                employee awareness, ethical principles &amp; adoption readiness (AI-CTL-01 – AI-CTL-
                {String(aiChecklistStats.total).padStart(2, "0")})
              </p>
            </div>
            <div className="ia-header-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => openControlMappingModal()}
              >
                <Link2 size={15} /> Map Findings to Clauses
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setIsAuditSectionTab("ALL");
                  onNavigate("IS Audit Assessments");
                }}
              >
                <Cpu size={15} /> Full IS Audit Report
              </button>
              <button type="button" className="secondary" onClick={() => jumpToAiFindings()}>
                <AlertTriangle size={15} /> Findings Register (10)
              </button>
              <button type="button" className="primary ia-navy-btn" onClick={onOpenReport}>
                <Download size={15} /> Export Report Pack
              </button>
            </div>
          </motion.div>

          {renderAiComplianceChecklist()}
        </motion.div>
        </MotionConfig>
      )}

      {view === "AI Governance Framework" && (
        <AiGovernanceFrameworkDashboard
          governanceData={aiGovernanceData}
          onPersistPatch={persistAiGovernancePatch}
          controlStatusByRef={aiControlStatusByRef}
          canEdit={canEdit}
          onOpenAcceptableUse={() => onNavigate("AI Acceptable-Use Policy")}
          onOpenClauseMapping={() => {
            setIsAuditSectionTab("MAPPING");
            onNavigate("IS Audit Assessments");
          }}
          onJumpToFinding={(code) => {
            setIsAuditSearch(code);
            setIsAuditFindingsViewMode("TABLE");
            setIsAuditSectionTab("FINDINGS");
            onNavigate("IS Audit Assessments");
          }}
          onNotify={onNotify}
        />
      )}

      {view === "AI Acceptable-Use Policy" && (
        <AiAcceptableUsePolicyView
          governanceData={aiGovernanceData}
          onPersistPatch={persistAiGovernancePatch}
          canEdit={canEdit}
          onOpenGovernanceDashboard={() => onNavigate("AI Governance Framework")}
          onJumpToFinding={(code) => {
            setIsAuditSearch(code);
            setIsAuditFindingsViewMode("TABLE");
            setIsAuditSectionTab("FINDINGS");
            onNavigate("IS Audit Assessments");
          }}
          onNotify={onNotify}
        />
      )}

      {view === "Fieldwork & Checklists" && (
        <>
          <div className="ia-header-bar">
            <div>
              <h2>Fieldwork &amp; Checklists</h2>
              <p>Walkthroughs, sampling, checklist testing, evidence requests, working papers and reviewer notes.</p>
            </div>
            <div className="ia-header-actions">
              <select
                className="ia-engagement-picker"
                value={selectedEngagementId}
                onChange={(e) => setSelectedEngagementId(Number(e.target.value))}
              >
                {engagements.map((eng) => (
                  <option key={eng.id} value={eng.id}>
                    {eng.audit_code} · {eng.title}
                  </option>
                ))}
              </select>
              <button type="button" className="secondary" onClick={onOpenReport}>
                <Download size={15} /> Export summary report
              </button>
            </div>
          </div>

          <div className="ia-two-col" style={{ alignItems: "start" }}>
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Audit Checklists</h3>
                  <p>Import .xlsx / .csv programs, test controls and mark completion</p>
                </div>
                <label className="mini-upload-btn">
                  <UploadCloud size={14} /> {uploading ? "Importing..." : "Import .xlsx / .csv"}
                  <input
                    type="file"
                    accept=".xlsx,.csv"
                    onChange={uploadAuditChecklist}
                    disabled={uploading}
                  />
                </label>
              </div>

              <div className="ia-checklist-tabs">
                {checklists.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={
                      activeChecklist?.id === c.id ? "ia-tab-btn active" : "ia-tab-btn"
                    }
                    onClick={() => setSelectedChecklistId(c.id)}
                  >
                    <span>{c.name}</span>
                    <small className="tabular-nums">
                      {c.pass_count}/{c.item_count} · {c.status}
                    </small>
                  </button>
                ))}
              </div>

              {activeChecklist ? (
                <div className="ia-checklist-detail">
                  <div className="ia-checklist-bar">
                    <div>
                      <b>{activeChecklist.name}</b>
                      <small>
                        File: {activeChecklist.source_filename} · {activeChecklist.tested_count}/
                        {activeChecklist.item_count} tested ({activeChecklist.pass_count} pass,{" "}
                        {activeChecklist.fail_count} fail)
                      </small>
                    </div>
                    {activeChecklist.status === "COMPLETED" ? (
                      <span className="status closed">COMPLETED</span>
                    ) : (
                      <button
                        type="button"
                        className="primary"
                        onClick={() => completeChecklist(activeChecklist.id)}
                      >
                        <CheckCircle2 size={14} /> Complete checklist
                      </button>
                    )}
                  </div>

                  <MotionConfig reducedMotion="user">
                    <div className="ia-test-items">
                      <AnimatePresence mode="popLayout" initial={true}>
                        {(activeChecklist.items || []).map((item, idx) => {
                          const statusSlug = item.result.toLowerCase().replace("/", "");
                          return (
                            <motion.div
                              key={item.id}
                              layout="position"
                              initial={{ opacity: 0, y: 8, scale: 0.96 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              transition={{
                                duration: 0.22,
                                delay: Math.min(idx * 0.02, 0.2),
                                ease: [0.16, 1, 0.3, 1],
                              }}
                              className={`ia-test-item status-${statusSlug}`}
                            >
                              <div className="ia-test-top">
                                <div>
                                  <div className="ia-test-meta">
                                    <span className="ia-code">
                                      {item.item_ref || `CHK-${item.id}`}
                                    </span>
                                    <AnimatePresence mode="wait" initial={false}>
                                      <motion.span
                                        key={item.result}
                                        initial={{ opacity: 0, scale: 0.72 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.72 }}
                                        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                                        className={`ia-comp-status-pill ${statusSlug}`}
                                      >
                                        {item.result}
                                      </motion.span>
                                    </AnimatePresence>
                                  </div>
                                  <b>{item.question}</b>
                                  {item.expected_evidence && (
                                    <small>Expected evidence: {item.expected_evidence}</small>
                                  )}
                                </div>
                                <div className="ia-result-pills">
                                  {(["PASS", "FAIL", "N/A", "PENDING"] as const).map((r) => {
                                    const rKey = r.toLowerCase().replace("/", "");
                                    const isSelected = item.result === r;
                                    return (
                                      <motion.button
                                        key={r}
                                        type="button"
                                        disabled={!canEdit}
                                        whileHover={canEdit ? { scale: 1.05 } : undefined}
                                        whileTap={canEdit ? { scale: 0.94 } : undefined}
                                        transition={{ duration: 0.14 }}
                                        className={`ia-res-btn ia-res-animated ${rKey} ${
                                          isSelected ? "selected" : ""
                                        }`}
                                        onClick={() => updateChecklistItem(item.id, r)}
                                      >
                                        <AnimatePresence initial={false}>
                                          {isSelected && (
                                            <motion.span
                                              key={`ia-fw-pill-bg-${item.id}-${rKey}`}
                                              layoutId={`ia-fw-pill-bg-${item.id}`}
                                              initial={{ opacity: 0, scale: 0.84 }}
                                              animate={{ opacity: 1, scale: 1 }}
                                              exit={{ opacity: 0, scale: 0.84 }}
                                              transition={{
                                                type: "spring",
                                                stiffness: 460,
                                                damping: 30,
                                                opacity: { duration: 0.15 },
                                              }}
                                              className={`ia-res-pill-bg ${rKey}`}
                                            />
                                          )}
                                        </AnimatePresence>
                                        <motion.span
                                          className="ia-res-pill-label"
                                          animate={{ scale: isSelected ? 1.03 : 1 }}
                                          transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                                        >
                                          {r}
                                        </motion.span>
                                      </motion.button>
                                    );
                                  })}
                                </div>
                              </div>
                              <div className="ia-comment-row">
                                <input
                                  placeholder="Auditor observation or test sample notes..."
                                  disabled={!canEdit}
                                  value={
                                    commentDrafts[item.id] !== undefined
                                      ? commentDrafts[item.id]
                                      : item.auditor_comment || ""
                                  }
                                  onChange={(e) =>
                                    setCommentDrafts((prev) => ({
                                      ...prev,
                                      [item.id]: e.target.value,
                                    }))
                                  }
                                />
                                <button
                                  type="button"
                                  className="mini-btn"
                                  disabled={!canEdit}
                                  onClick={() => updateChecklistItem(item.id)}
                                >
                                  Save note
                                </button>
                              </div>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                  </MotionConfig>
                </div>
              ) : (
                <p className="muted">Upload a checklist workbook to begin testing.</p>
              )}
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Working Papers &amp; Evidence Requests</h3>
                  <p>Walkthroughs, sampling logs, reviewer sign-off and attached files</p>
                </div>
                <span className="panel-icon">
                  <FileCheck2 size={16} />
                </span>
              </div>

              <form className="ia-wp-form" onSubmit={createWorkingPaper}>
                <div className="ia-form-grid">
                  <input
                    required
                    placeholder="Working paper title (e.g., Credit file sampling)"
                    value={wpTitle}
                    onChange={(e) => setWpTitle(e.target.value)}
                  />
                  <select
                    value={wpType}
                    onChange={(e) =>
                      setWpType(
                        e.target.value as "WALKTHROUGH" | "SAMPLING" | "CONTROL_TEST" | "SUBSTANTIVE"
                      )
                    }
                  >
                    <option value="WALKTHROUGH">Walkthrough</option>
                    <option value="SAMPLING">Sampling</option>
                    <option value="CONTROL_TEST">Control Test</option>
                    <option value="SUBSTANTIVE">Substantive Test</option>
                  </select>
                  <input
                    placeholder="Sample size (e.g., 25 of 120)"
                    value={wpSample}
                    onChange={(e) => setWpSample(e.target.value)}
                  />
                </div>
                <textarea
                  required
                  rows={2}
                  placeholder="Testing procedure, walkthrough notes and conclusion..."
                  value={wpSummary}
                  onChange={(e) => setWpSummary(e.target.value)}
                />
                <button type="submit" className="primary">
                  <Plus size={14} /> Add working paper
                </button>
              </form>

              <div className="ia-wp-list">
                {workingPapers
                  .filter((w) => w.engagement_id === selectedEngagementId)
                  .map((wp) => {
                    const wpEvidence = evidenceList.filter((ev) => ev.entity_id === wp.id);
                    return (
                      <div className="ia-wp-card" key={wp.id}>
                        <div className="ia-wp-top">
                          <div>
                            <span className="ia-code">{wp.wp_code}</span>
                            <b>{wp.title}</b>
                            <small>
                              {formatLabel(wp.procedure_type)} · Sample: {wp.sample_size || "N/A"} ·
                              Prepared by {wp.prepared_by}
                            </small>
                          </div>
                          <span className={`status ${wp.status.toLowerCase()}`}>
                            {formatLabel(wp.status)}
                          </span>
                        </div>
                        <p className="ia-wp-summary">{wp.testing_summary}</p>
                        <div className="ia-wp-evidence">
                          <label className="mini-btn" style={{ cursor: "pointer" }}>
                            <UploadCloud size={12} /> Attach evidence
                            <input
                              type="file"
                              hidden
                              onChange={(e) => uploadWorkingPaperEvidence(wp.id, e)}
                            />
                          </label>
                          {wpEvidence.map((ev) => (
                            <span key={ev.id} className="ia-file-tag">
                              <FolderOpen size={12} /> {ev.original_filename}
                            </span>
                          ))}
                        </div>
                        <div className="ia-comment-row">
                          <input
                            placeholder="Reviewer note..."
                            value={
                              reviewerNoteDrafts[wp.id] !== undefined
                                ? reviewerNoteDrafts[wp.id]
                                : wp.reviewer_notes || ""
                            }
                            onChange={(e) =>
                              setReviewerNoteDrafts((prev) => ({
                                ...prev,
                                [wp.id]: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            className="mini-btn"
                            onClick={() => updateWorkingPaper(wp.id, "IN_REVIEW")}
                          >
                            Save review note
                          </button>
                          {wp.status !== "APPROVED" && (
                            <button
                              type="button"
                              className="mini-btn"
                              onClick={() => updateWorkingPaper(wp.id, "APPROVED")}
                            >
                              Approve
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </>
      )}

      {view === "Findings Register" && (
        <>
          <div className="ia-header-bar">
            <div>
              <h2>Findings Register &amp; CAPA</h2>
              <p>Root-cause analysis, management responses, remediation tracking, escalation and closure verification.</p>
            </div>
            <div className="ia-header-actions">
              <button type="button" className="secondary" onClick={onOpenReport}>
                <Download size={15} /> Export findings report
              </button>
              <button
                type="button"
                className="primary ia-navy-btn"
                onClick={() => setShowFindingForm((v) => !v)}
              >
                <Plus size={15} /> {showFindingForm ? "Hide form" : "Log finding"}
              </button>
            </div>
          </div>

          {showFindingForm && (
            <form className="panel ia-form-card" onSubmit={createFinding}>
              <h3>Register new audit finding</h3>
              <div className="ia-form-grid">
                <label>
                  Finding Code
                  <input
                    value={fndCode}
                    onChange={(e) => setFndCode(e.target.value)}
                    placeholder="FND-2026-06"
                  />
                </label>
                <label>
                  Title
                  <input
                    required
                    value={fndTitle}
                    onChange={(e) => setFndTitle(e.target.value)}
                    placeholder="Concise observation title"
                  />
                </label>
                <label>
                  Risk Rating
                  <select value={fndSeverity} onChange={(e) => setFndSeverity(e.target.value)}>
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </label>
                <label>
                  Action Owner
                  <input
                    required
                    value={fndOwner}
                    onChange={(e) => setFndOwner(e.target.value)}
                    placeholder="Responsible team or manager"
                  />
                </label>
                <label>
                  Target Due Date
                  <input type="date" value={fndDue} onChange={(e) => setFndDue(e.target.value)} />
                </label>
                <label>
                  Root Cause
                  <input
                    value={fndRootCause}
                    onChange={(e) => setFndRootCause(e.target.value)}
                    placeholder="Underlying process or control gap"
                  />
                </label>
              </div>
              <div className="ia-form-grid" style={{ marginTop: 8 }}>
                <label>
                  Criteria (ISO/IEC 42001 &amp; NBE Standards)
                  <input
                    value={fndCriteria}
                    onChange={(e) => setFndCriteria(e.target.value)}
                    placeholder="e.g., ISO/IEC 42001 Cl. 5.2; NBE IT Risk Directive"
                  />
                </label>
                <label>
                  Threat
                  <input
                    value={fndThreat}
                    onChange={(e) => setFndThreat(e.target.value)}
                    placeholder="Threat scenario or exposure source"
                  />
                </label>
                <label>
                  Vulnerability
                  <input
                    value={fndVulnerability}
                    onChange={(e) => setFndVulnerability(e.target.value)}
                    placeholder="Control or governance weakness"
                  />
                </label>
                <label>
                  Impact
                  <input
                    value={fndImpact}
                    onChange={(e) => setFndImpact(e.target.value)}
                    placeholder="Operational, regulatory, or confidentiality impact"
                  />
                </label>
              </div>
              <label style={{ display: "block", marginTop: 8 }}>
                <span className="ia-field-lbl">Recommendation / CAPA Guidance</span>
                <input
                  value={fndRec}
                  onChange={(e) => setFndRec(e.target.value)}
                  placeholder="Recommended corrective action"
                />
              </label>
              <div className="ia-form-actions">
                <button type="submit" className="primary">
                  Save finding
                </button>
              </div>
            </form>
          )}

          <div className="ia-fnd-ai-banner panel">
            <div>
              <div className="ia-record-badges">
                <span className="ia-code">{AI_IS_AUDIT_DOSSIER.assessmentCode}</span>
                <span className="ia-record-date-pill">
                  <Clock3 size={12} /> Conducted: November 2026
                </span>
              </div>
              <b>
                AI Usage, Awareness &amp; Readiness IS Audit — {aiEngagementFindings.length} Preliminary Findings (
                {aiEngagementFindings.filter((f) => f.severity.toUpperCase() === "HIGH").length} High ·{" "}
                {aiEngagementFindings.filter((f) => f.severity.toUpperCase() === "MEDIUM").length} Medium)
              </b>
              <small>
                Includes ISO/IEC 42001:2023 &amp; NBE regulatory criteria, Threat, Vulnerability, Impact, and Risk Levels for FND-2026-AI-01 through FND-2026-AI-10.
              </small>
            </div>
            <div className="ia-fnd-ai-actions">
              <button
                type="button"
                className={
                  findingEngagementFilter === String(aiAuditEngagement?.id ?? 6)
                    ? "primary ia-navy-btn"
                    : "secondary"
                }
                onClick={() => {
                  const aiId = String(aiAuditEngagement?.id ?? 6);
                  setFindingEngagementFilter((prev) => (prev === aiId ? "ALL" : aiId));
                  setFindingFilter("ALL");
                }}
              >
                <Cpu size={14} />{" "}
                {findingEngagementFilter === String(aiAuditEngagement?.id ?? 6)
                  ? "Showing 10 AI Audit Findings (Show All)"
                  : "Filter: 10 Preliminary AI Audit Findings"}
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setIsAuditSectionTab("ALL");
                  onNavigate("IS Audit Assessments");
                }}
              >
                <FileCheck2 size={14} /> Open IS Audit Assessment
              </button>
            </div>
          </div>

          <div className="ia-filter-row">
            <div className="segmented-control">
              {[
                { key: "ALL", label: `All (${findings.length})` },
                {
                  key: "OPEN",
                  label: `Open (${findings.filter((f) => !["VERIFIED", "CLOSED"].includes(f.status)).length})`,
                },
                {
                  key: "HIGH_RISK",
                  label: `Critical & High (${findings.filter((f) => ["CRITICAL", "HIGH"].includes(f.severity)).length})`,
                },
                {
                  key: "VERIFIED",
                  label: `Verified Closed (${findings.filter((f) => ["VERIFIED", "CLOSED"].includes(f.status)).length})`,
                },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={findingFilter === tab.key ? "seg-btn active" : "seg-btn"}
                  onClick={() => setFindingFilter(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <select
                className="ia-engagement-picker"
                aria-label="Filter findings by engagement"
                value={findingEngagementFilter}
                onChange={(e) => setFindingEngagementFilter(e.target.value)}
              >
                <option value="ALL">All Audit Engagements</option>
                {engagements.map((eng) => (
                  <option key={eng.id} value={String(eng.id)}>
                    {eng.audit_code} · {eng.title}
                  </option>
                ))}
              </select>
              <button type="button" className="secondary" onClick={loadAll}>
                <RefreshCw size={14} /> Refresh
              </button>
            </div>
          </div>

          {canEdit && selectedFindingIds.length > 0 && (
            <div
              role="region"
              aria-label="Bulk audit finding status update toolbar"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                flexWrap: "wrap",
                padding: "10px 12px",
                marginBottom: 10,
                borderRadius: 9,
                background: "#eef6ff",
                border: "1px solid #93c5fd",
              }}
            >
              <span className="tabular-nums" style={{ fontSize: 12, fontWeight: 700, color: "#182e4b" }}>
                {selectedFindingIds.length} finding{selectedFindingIds.length === 1 ? "" : "s"} selected
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <select
                  aria-label="Bulk finding status"
                  className="ia-inline-select"
                  value={bulkFindingStatus}
                  onChange={(e) => setBulkFindingStatus(e.target.value)}
                >
                  <option value="OPEN">OPEN</option>
                  <option value="IN_PROGRESS">IN PROGRESS</option>
                  <option value="SUBMITTED_FOR_VERIFICATION">SUBMITTED FOR VERIFICATION</option>
                  <option value="VERIFIED">VERIFIED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
                <button
                  type="button"
                  className="primary"
                  disabled={bulkFindingBusy}
                  onClick={() => void handleBulkFindingStatusUpdate()}
                  style={{ fontSize: 11.5, padding: "5px 11px" }}
                >
                  <CheckCircle2 size={13} /> {bulkFindingBusy ? "Updating..." : "Apply Status"}
                </button>
                <button
                  type="button"
                  className="secondary"
                  disabled={bulkFindingBusy}
                  onClick={() => setSelectedFindingIds([])}
                  style={{ fontSize: 11.5, padding: "5px 10px" }}
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          <div className="tablewrap">
            <table className="ia-fnd-register-table">
              <thead>
                <tr>
                  {canEdit && (
                    <th style={{ width: 32 }}>
                      <input
                        type="checkbox"
                        aria-label="Select all visible audit findings"
                        checked={
                          filteredFindings.length > 0 &&
                          filteredFindings.every((f) => selectedFindingIds.includes(f.id))
                        }
                        onChange={toggleSelectAllFindings}
                      />
                    </th>
                  )}
                  <th>CODE &amp; RISK</th>
                  <th>FINDING &amp; ROOT CAUSE</th>
                  <th>CRITERIA (ISO/IEC 42001 &amp; NBE STANDARDS)</th>
                  <th>THREAT · VULNERABILITY · IMPACT</th>
                  <th>OWNER / DUE</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredFindings.map((f) => {
                  const ageDays = computeAgeDays(f.created_at);
                  const aiSeed = aiSeedByCode.get(f.finding_code);
                  const isoClauses = f.iso_42001_clauses?.length
                    ? f.iso_42001_clauses
                    : aiSeed?.iso42001Clauses || [];
                  const nbeReqs = f.nbe_requirements?.length
                    ? f.nbe_requirements
                    : aiSeed?.nbeRequirements || [];
                  const criteriaText =
                    f.criteria ||
                    (aiSeed
                      ? `${aiSeed.criteria} | NBE Standards: ${aiSeed.nbeRequirements.join("; ")}`
                      : null);
                  const threatText = f.threat || aiSeed?.threat || null;
                  const vulnText = f.vulnerability || aiSeed?.vulnerability || null;
                  const impactText = f.impact || aiSeed?.impact || null;
                  const isFindingSelected = selectedFindingIds.includes(f.id);
                  return (
                    <tr
                      key={f.id}
                      style={isFindingSelected ? { background: "#f0f7ff" } : undefined}
                    >
                      {canEdit && (
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`Select finding ${f.finding_code}`}
                            checked={isFindingSelected}
                            onChange={() => toggleFindingSelection(f.id)}
                          />
                        </td>
                      )}
                      <td className="mono-cell">
                        <div className="ia-fnd-code-col">
                          <b>{f.finding_code}</b>
                          <span className={`priority ${f.severity.toLowerCase()}`}>
                            {f.severity} RISK
                          </span>
                          {f.escalated && <span className="ia-overdue-flag">ESCALATED</span>}
                        </div>
                      </td>
                      <td>
                        <div className="ia-fnd-title-col">
                          <b>{f.title}</b>
                          <small>Root cause: {f.root_cause || "Pending RCA"}</small>
                        </div>
                      </td>
                      <td>
                        <div className="ia-fnd-criteria-col">
                          {criteriaText ? (
                            <p className="ia-fnd-criteria-text">{criteriaText}</p>
                          ) : (
                            <span className="muted">Bank Internal Policy &amp; ITGC Standard</span>
                          )}
                          {(isoClauses.length > 0 || nbeReqs.length > 0) && (
                            <div className="ia-fnd-std-pills">
                              {isoClauses.map((cl) => (
                                <span key={cl} className="ia-fnd-std-pill iso">
                                  ISO 42001: {cl}
                                </span>
                              ))}
                              {nbeReqs.map((nbe) => (
                                <span key={nbe} className="ia-fnd-std-pill nbe">
                                  {nbe}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        {threatText || vulnText || impactText ? (
                          <div className="ia-fnd-tvi-stack">
                            {threatText && (
                              <div className="ia-fnd-tvi-item threat">
                                <small>THREAT</small>
                                <span>{threatText}</span>
                              </div>
                            )}
                            {vulnText && (
                              <div className="ia-fnd-tvi-item vuln">
                                <small>VULNERABILITY</small>
                                <span>{vulnText}</span>
                              </div>
                            )}
                            {impactText && (
                              <div className="ia-fnd-tvi-item impact">
                                <small>IMPACT</small>
                                <span>{impactText}</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="muted">
                            {f.description || "Operational / control gap tracked for remediation."}
                          </span>
                        )}
                      </td>
                      <td>
                        <div>{f.owner || "Unassigned"}</div>
                        <small className="tabular-nums">{f.due_date || "No due date"}</small>
                        <small style={{ display: "block", color: "#78859a" }} className="tabular-nums">
                          {ageDays} days open
                        </small>
                      </td>
                      <td>
                        <span className={`status ${f.status.toLowerCase()}`}>
                          {formatLabel(f.status)}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                          <button
                            type="button"
                            className="mini-btn"
                            onClick={() => openFindingDetail(f)}
                          >
                            Manage &amp; Verify
                          </button>
                          <button
                            type="button"
                            className="mini-btn"
                            onClick={() => openControlMappingModal(f)}
                          >
                            <Link2 size={11} /> Map Clauses
                          </button>
                          {canEdit && !["VERIFIED", "CLOSED"].includes(f.status.toUpperCase()) && (
                            <button
                              type="button"
                              className="mini-btn"
                              onClick={() => void handleRequestFindingApproval(f)}
                            >
                              <ShieldCheck size={11} /> Request Approval
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {selectedFinding && (
            <div className="panel ia-detail-drawer">
              <div className="panel-head">
                <div>
                  <h3>
                    {selectedFinding.finding_code} · {selectedFinding.title}
                  </h3>
                  <p>
                    CAPA management response, overdue escalation, and independent closure verification
                  </p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => openControlMappingModal(selectedFinding)}
                  >
                    <Link2 size={12} /> Map ISO 42001 &amp; NBE Clauses
                  </button>
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => setSelectedFindingId(null)}
                  >
                    Close panel
                  </button>
                </div>
              </div>
              {(() => {
                const aiSeed = aiSeedByCode.get(selectedFinding.finding_code);
                const isoClauses = selectedFinding.iso_42001_clauses?.length
                  ? selectedFinding.iso_42001_clauses
                  : aiSeed?.iso42001Clauses || [];
                const nbeReqs = selectedFinding.nbe_requirements?.length
                  ? selectedFinding.nbe_requirements
                  : aiSeed?.nbeRequirements || [];
                const criteriaText = selectedFinding.criteria || aiSeed?.criteria;
                const threatText = selectedFinding.threat || aiSeed?.threat;
                const vulnText = selectedFinding.vulnerability || aiSeed?.vulnerability;
                const impactText = selectedFinding.impact || aiSeed?.impact;
                const recText = selectedFinding.recommendation || aiSeed?.recommendation;
                if (!criteriaText && !threatText && !vulnText && !impactText && !recText) {
                  return null;
                }
                return (
                  <div className="ia-finding-breakdown">
                    {criteriaText && (
                      <div className="ia-fb-item full">
                        <small>AUDIT CRITERIA (ISO/IEC 42001 &amp; NBE STANDARDS)</small>
                        <p>{criteriaText}</p>
                        {(isoClauses.length > 0 || nbeReqs.length > 0) && (
                          <div className="ia-fnd-std-pills" style={{ marginTop: 6 }}>
                            {isoClauses.map((cl) => (
                              <span key={cl} className="ia-fnd-std-pill iso">
                                ISO/IEC 42001: {cl}
                              </span>
                            ))}
                            {nbeReqs.map((nbe) => (
                              <span key={nbe} className="ia-fnd-std-pill nbe">
                                {nbe}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {threatText && (
                      <div className="ia-fb-item">
                        <small>THREAT</small>
                        <p>{threatText}</p>
                      </div>
                    )}
                    {vulnText && (
                      <div className="ia-fb-item">
                        <small>VULNERABILITY</small>
                        <p>{vulnText}</p>
                      </div>
                    )}
                    {impactText && (
                      <div className="ia-fb-item">
                        <small>IMPACT</small>
                        <p>{impactText}</p>
                      </div>
                    )}
                    {recText && (
                      <div className="ia-fb-item full">
                        <small>RECOMMENDATION</small>
                        <p>{recText}</p>
                      </div>
                    )}
                  </div>
                );
              })()}
              <div className="ia-detail-grid">
                <div>
                  <label className="ia-field-lbl">Management Response</label>
                  <textarea
                    rows={3}
                    value={mgmtResponseDraft}
                    onChange={(e) => setMgmtResponseDraft(e.target.value)}
                    placeholder="Record management response..."
                  />
                </div>
                <div>
                  <label className="ia-field-lbl">Corrective &amp; Preventive Action Plan (CAPA)</label>
                  <textarea
                    rows={3}
                    value={actionPlanDraft}
                    onChange={(e) => setActionPlanDraft(e.target.value)}
                    placeholder="Define corrective milestones..."
                  />
                </div>
              </div>
              <div className="ia-detail-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    updateFinding(
                      selectedFinding.id,
                      {
                        managementResponse: mgmtResponseDraft,
                        actionPlan: actionPlanDraft,
                      },
                      "Management response and CAPA saved"
                    )
                  }
                >
                  <FileText size={14} /> Save response &amp; CAPA
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    updateFinding(
                      selectedFinding.id,
                      { escalated: !selectedFinding.escalated },
                      selectedFinding.escalated ? "Escalation cleared" : "Finding escalated"
                    )
                  }
                >
                  <ShieldAlert size={14} />{" "}
                  {selectedFinding.escalated ? "Clear escalation" : "Escalate overdue"}
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    updateFinding(
                      selectedFinding.id,
                      { status: "SUBMITTED_FOR_VERIFICATION" },
                      "Submitted for independent audit verification"
                    )
                  }
                >
                  Submit for verification
                </button>
                <button
                  type="button"
                  className="primary"
                  onClick={() =>
                    updateFinding(
                      selectedFinding.id,
                      { status: "VERIFIED" },
                      "Finding independently verified and closed"
                    )
                  }
                >
                  <CheckCircle2 size={14} /> Verify closure
                </button>
              </div>
              <div className="ia-comment-row" style={{ marginTop: 12 }}>
                <input
                  placeholder="Reason if reopening ineffective remediation..."
                  value={reopenReasonDraft}
                  onChange={(e) => setReopenReasonDraft(e.target.value)}
                />
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() =>
                    updateFinding(
                      selectedFinding.id,
                      { status: "REOPENED", reopenReason: reopenReasonDraft },
                      "Finding reopened due to ineffective remediation"
                    )
                  }
                >
                  <RotateCcw size={12} /> Reopen
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {newAuditOpen && (
        <div className="overlay">
          <form className="modal ia-wide-modal" onSubmit={createEngagement}>
            <div className="modal-top">
              <div>
                <div className="eyebrow">INTERNAL AUDIT PLANNING</div>
                <h2>New audit engagement</h2>
                <p>Define scope, objectives, auditable entity and risk rating.</p>
              </div>
              <button type="button" className="iconbtn" onClick={() => setNewAuditOpen(false)}>
                ×
              </button>
            </div>
            <div className="ia-modal-cols">
              <label>
                Audit Code
                <input
                  value={auditCode}
                  onChange={(e) => setAuditCode(e.target.value)}
                  placeholder="AUD-2027-03"
                />
              </label>
              <label>
                Engagement Title
                <input
                  required
                  value={auditTitle}
                  onChange={(e) => setAuditTitle(e.target.value)}
                  placeholder="e.g., Treasury FX Operations Audit"
                />
              </label>
              <label>
                Auditable Entity
                <input
                  value={auditEntity}
                  onChange={(e) => setAuditEntity(e.target.value)}
                  placeholder="e.g., Treasury Operations"
                />
              </label>
              <label>
                Audit Type
                <select value={auditType} onChange={(e) => setAuditType(e.target.value)}>
                  <option>IT Audit</option>
                  <option>Operational Audit</option>
                  <option>Financial &amp; Compliance Audit</option>
                  <option>Cyber &amp; IT Audit</option>
                </select>
              </label>
              <label>
                Risk Rating
                <select
                  value={auditRisk}
                  onChange={(e) =>
                    setAuditRisk(e.target.value as "CRITICAL" | "HIGH" | "MEDIUM" | "LOW")
                  }
                >
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="HIGH">HIGH</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="LOW">LOW</option>
                </select>
              </label>
              <label>
                Lead Auditor
                <input value={auditLead} onChange={(e) => setAuditLead(e.target.value)} />
              </label>
              <label>
                Start Date
                <input
                  type="date"
                  value={auditStart}
                  onChange={(e) => setAuditStart(e.target.value)}
                />
              </label>
              <label>
                End Date
                <input type="date" value={auditEnd} onChange={(e) => setAuditEnd(e.target.value)} />
              </label>
            </div>
            <label>
              Scope &amp; Objectives
              <input
                value={auditScope}
                onChange={(e) => setAuditScope(e.target.value)}
                placeholder="Key systems, processes and assurance objectives"
              />
            </label>
            <label>
              Audit Program Summary
              <input
                value={auditProgram}
                onChange={(e) => setAuditProgram(e.target.value)}
                placeholder="Walkthroughs, sampling criteria and test steps"
              />
            </label>
            <div className="actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setNewAuditOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" className="primary">
                Create audit engagement
              </button>
            </div>
          </form>
        </div>
      )}

      <MotionConfig reducedMotion="user">
        <AnimatePresence>
          {mappingModalOpen && (
            <motion.div
              key="ia-mapping-modal-overlay"
              className="overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <motion.form
                className="modal ia-wide-modal ia-mapping-modal"
                onSubmit={saveControlMapping}
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                transition={{ duration: 0.22, ease: REPORT_EASE }}
              >
                <div className="modal-top">
                  <div>
                    <div className="eyebrow">CONTROL &amp; REGULATORY TRACEABILITY ACTION</div>
                    <h2>Link IS Audit Finding to ISO/IEC 42001 &amp; NBE Clauses</h2>
                    <p>
                      Map preliminary AI audit findings directly to ISO/IEC 42001:2023 clauses, NBE
                      regulatory standards, and AI control checklist items.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="iconbtn"
                    onClick={() => setMappingModalOpen(false)}
                  >
                    ×
                  </button>
                </div>

                <div className="ia-map-modal-target">
                  <label>
                    Target Audit Finding
                    <select
                      value={mappingFindingCode}
                      onChange={(e) => loadMappingDraftForFinding(e.target.value)}
                    >
                      {(findings.length > 0
                        ? findings
                        : AI_IS_AUDIT_FINDINGS.map((s, i) => ({
                            id: 100 + i,
                            finding_code: s.findingCode,
                            title: s.title,
                            severity: s.severity,
                          }))
                      ).map((f) => (
                        <option key={f.finding_code} value={f.finding_code}>
                          {f.finding_code} [{f.severity}] · {f.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="ia-map-modal-stats">
                    <span className="ia-fnd-std-pill iso">
                      {mappingIsoClauses.length} ISO/IEC 42001 Clauses
                    </span>
                    <span className="ia-fnd-std-pill nbe">
                      {mappingNbeReqs.length} NBE Standards
                    </span>
                    <span className="ia-comp-scope-tag">
                      {mappingControlRefs.length} Linked Controls
                    </span>
                  </div>
                </div>

                <div className="ia-map-modal-cols">
                  <div className="ia-map-modal-pane">
                    <div className="ia-map-pane-head">
                      <b>ISO/IEC 42001:2023 Clauses &amp; Annex A</b>
                      <small>Click to toggle linkage</small>
                    </div>
                    <div className="ia-map-pill-grid">
                      {Array.from(
                        new Set([...ISO_42001_CLAUSE_CATALOG, ...mappingIsoClauses])
                      ).map((clause) => {
                        const active = mappingIsoClauses.includes(clause);
                        return (
                          <button
                            key={clause}
                            type="button"
                            className={`ia-map-select-pill iso ${active ? "active" : ""}`}
                            onClick={() => toggleMappedValue(setMappingIsoClauses, clause)}
                          >
                            <span>{clause}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="ia-comment-row" style={{ marginTop: 8 }}>
                      <input
                        placeholder="Add custom ISO/IEC 42001 clause..."
                        value={mappingCustomIso}
                        onChange={(e) => setMappingCustomIso(e.target.value)}
                      />
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() =>
                          addCustomMappingValue(
                            mappingCustomIso,
                            () => setMappingCustomIso(""),
                            setMappingIsoClauses
                          )
                        }
                      >
                        Add ISO
                      </button>
                    </div>
                  </div>

                  <div className="ia-map-modal-pane">
                    <div className="ia-map-pane-head">
                      <b>NBE Regulatory Standards &amp; Directives</b>
                      <small>Click to toggle linkage</small>
                    </div>
                    <div className="ia-map-pill-grid">
                      {Array.from(new Set([...NBE_STANDARD_CATALOG, ...mappingNbeReqs])).map(
                        (nbe) => {
                          const active = mappingNbeReqs.includes(nbe);
                          return (
                            <button
                              key={nbe}
                              type="button"
                              className={`ia-map-select-pill nbe ${active ? "active" : ""}`}
                              onClick={() => toggleMappedValue(setMappingNbeReqs, nbe)}
                            >
                              <span>{nbe}</span>
                            </button>
                          );
                        }
                      )}
                    </div>
                    <div className="ia-comment-row" style={{ marginTop: 8 }}>
                      <input
                        placeholder="Add custom NBE directive or clause..."
                        value={mappingCustomNbe}
                        onChange={(e) => setMappingCustomNbe(e.target.value)}
                      />
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() =>
                          addCustomMappingValue(
                            mappingCustomNbe,
                            () => setMappingCustomNbe(""),
                            setMappingNbeReqs
                          )
                        }
                      >
                        Add NBE
                      </button>
                    </div>
                  </div>
                </div>

                <div className="ia-map-modal-pane" style={{ marginTop: 10 }}>
                  <div className="ia-map-pane-head">
                    <b>Linked AI Checklist Controls (AI-CTL-01 – AI-CTL-13)</b>
                    <small>Connect finding directly to compliance checklist controls</small>
                  </div>
                  <div className="ia-map-ctl-strip">
                    {AI_IS_AUDIT_CHECKLIST_ITEMS.map((ctl) => {
                      const active = mappingControlRefs.includes(ctl.itemRef);
                      const meta = AI_CONTROL_META[ctl.itemRef];
                      return (
                        <button
                          key={ctl.itemRef}
                          type="button"
                          className={`ia-map-select-pill ctl ${active ? "active" : ""}`}
                          title={meta ? `${ctl.itemRef} · ${meta.scopeLabel}` : ctl.itemRef}
                          onClick={() => toggleMappedValue(setMappingControlRefs, ctl.itemRef)}
                        >
                          {ctl.itemRef}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ marginTop: 10 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                      marginBottom: 4,
                    }}
                  >
                    <label className="ia-field-lbl" style={{ margin: 0 }}>
                      Audit Criteria Statement (ISO/IEC 42001 &amp; NBE Summary)
                    </label>
                    <button
                      type="button"
                      className="mini-btn"
                      onClick={syncMappingCriteriaFromClauses}
                    >
                      <RefreshCw size={11} /> Sync Criteria From Selected Clauses
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={mappingCriteriaDraft}
                    onChange={(e) => setMappingCriteriaDraft(e.target.value)}
                    placeholder="Combined ISO/IEC 42001 and NBE criteria text..."
                  />
                </div>

                <div className="actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setMappingModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="primary ia-navy-btn"
                    disabled={mappingSaving || !canEdit}
                  >
                    <Link2 size={14} /> {mappingSaving ? "Saving..." : "Save Clause Mapping"}
                  </button>
                </div>
              </motion.form>
            </motion.div>
          )}
        </AnimatePresence>
      </MotionConfig>
    </div>
  );
}
