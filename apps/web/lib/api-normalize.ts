import type {
  DashboardFilters,
  ExecutiveDashboardData,
} from "@/components/ExecutiveGrcDashboard";
import type { GrcRole, RolePermissions } from "@/lib/grc-store";

export const DEFAULT_VIEWER_PERMISSIONS: RolePermissions = {
  canViewExecutiveDashboard: true,
  canEditAudit: false,
  canEditNonAuditGrc: false,
  canEditItGrc: false,
  canManageUsersAndConfig: false,
  editableWorkItemModules: [],
};

export function normalizeRole(rawRole: unknown): GrcRole {
  const r = typeof rawRole === "string" ? rawRole.trim().toUpperCase() : "";
  if (r === "GRC_ADMIN" || r === "ADMIN") return "GRC_ADMIN";
  if (r === "INTERNAL_AUDITOR" || r === "AUDITOR" || r === "AUDIT_MANAGER") {
    return "INTERNAL_AUDITOR";
  }
  if (r === "IT_RISK_MANAGER" || r === "IT_RISK") return "IT_RISK_MANAGER";
  if (r === "IS_SECURITY_OFFICER" || r === "CISO" || r === "IS_SECURITY") {
    return "IS_SECURITY_OFFICER";
  }
  if (r === "COMPLIANCE_OFFICER" || r === "COMPLIANCE") return "COMPLIANCE_OFFICER";
  if (r === "IT_CONTROL_OWNER" || r === "IT_OWNER") return "IT_CONTROL_OWNER";
  return "EXECUTIVE_VIEWER";
}

export function defaultPermissionsForRole(role: GrcRole): RolePermissions {
  if (role === "GRC_ADMIN") {
    return {
      canViewExecutiveDashboard: true,
      canEditAudit: true,
      canEditNonAuditGrc: true,
      canEditItGrc: true,
      canManageUsersAndConfig: true,
      editableWorkItemModules: "ALL",
    };
  }
  if (role === "INTERNAL_AUDITOR") {
    return {
      canViewExecutiveDashboard: true,
      canEditAudit: true,
      canEditNonAuditGrc: false,
      canEditItGrc: true,
      canManageUsersAndConfig: false,
      editableWorkItemModules: ["Internal Audit", "NBE Audit"],
    };
  }
  if (role === "IT_RISK_MANAGER") {
    return {
      canViewExecutiveDashboard: true,
      canEditAudit: false,
      canEditNonAuditGrc: true,
      canEditItGrc: true,
      canManageUsersAndConfig: false,
      editableWorkItemModules: ["Enterprise Risk", "Cybersecurity GRC", "IT Infrastructure Assessment", "Third-Party Risk"],
    };
  }
  if (role === "IS_SECURITY_OFFICER") {
    return {
      canViewExecutiveDashboard: true,
      canEditAudit: false,
      canEditNonAuditGrc: true,
      canEditItGrc: true,
      canManageUsersAndConfig: false,
      editableWorkItemModules: ["Cybersecurity GRC", "Incident & Issue Management", "IT Infrastructure Assessment"],
    };
  }
  if (role === "COMPLIANCE_OFFICER") {
    return {
      canViewExecutiveDashboard: true,
      canEditAudit: false,
      canEditNonAuditGrc: true,
      canEditItGrc: true,
      canManageUsersAndConfig: false,
      editableWorkItemModules: ["Compliance", "Control Management", "Privacy", "Governance"],
    };
  }
  if (role === "IT_CONTROL_OWNER") {
    return {
      canViewExecutiveDashboard: true,
      canEditAudit: false,
      canEditNonAuditGrc: false,
      canEditItGrc: true,
      canManageUsersAndConfig: false,
      editableWorkItemModules: ["Control Management", "IT Infrastructure Assessment"],
    };
  }
  return { ...DEFAULT_VIEWER_PERMISSIONS };
}

export function normalizePermissions(
  rawPermissions: unknown,
  role: GrcRole
): RolePermissions {
  const fallback = defaultPermissionsForRole(role);
  if (!rawPermissions || typeof rawPermissions !== "object") {
    return fallback;
  }
  const p = rawPermissions as Record<string, unknown>;
  const editable =
    p.editableWorkItemModules === "ALL"
      ? "ALL"
      : Array.isArray(p.editableWorkItemModules)
        ? p.editableWorkItemModules.map((m) => String(m))
        : fallback.editableWorkItemModules;

  return {
    canViewExecutiveDashboard:
      typeof p.canViewExecutiveDashboard === "boolean"
        ? p.canViewExecutiveDashboard
        : fallback.canViewExecutiveDashboard,
    canEditAudit:
      typeof p.canEditAudit === "boolean" ? p.canEditAudit : fallback.canEditAudit,
    canEditNonAuditGrc:
      typeof p.canEditNonAuditGrc === "boolean"
        ? p.canEditNonAuditGrc
        : fallback.canEditNonAuditGrc,
    canEditItGrc:
      typeof p.canEditItGrc === "boolean"
        ? p.canEditItGrc
        : fallback.canEditItGrc,
    canManageUsersAndConfig:
      typeof p.canManageUsersAndConfig === "boolean"
        ? p.canManageUsersAndConfig
        : fallback.canManageUsersAndConfig,
    editableWorkItemModules: editable,
  };
}

export const DEFAULT_DASHBOARD_FILTERS: DashboardFilters = {
  year: "2026",
  category: "ALL",
  department: "ALL",
  status: "ALL",
};

export function createEmptyExecutiveDashboardData(): ExecutiveDashboardData {
  return {
    workItems: 0,
    open: 0,
    inProgress: 0,
    closed: 0,
    kpis: {
      totalRisks: 0,
      highRisks: 0,
      openIssues: 0,
      controlEffectivenessPct: 0,
      complianceGaps: 0,
      overdueActions: 0,
    },
    practicalKpis: {
      controlTestPassPct: 0,
      passedTests: 0,
      completedTests: 0,
      obligationsMetPct: 0,
      obligationsMet: 0,
      obligationsAssessed: 0,
      onTimeClosurePct: 0,
      closedOnTime: 0,
      actionsDue: 0,
    },
    riskByStatus: [],
    riskByCategory: [],
    complianceByDepartment: [],
    monthlyTrend: [],
    kriTrend12m: [],
    topOpenIssues: [],
    catalogSummary: {
      domains: 13,
      controls: 104,
      frameworks: 16,
      ifbControls: 8,
      approvedCoveragePct: 0,
      unmappedControls: 0,
      totalRiskWeight: 0,
      avgRiskWeight: 0,
      weightedCoveragePct: 0,
      highWeightCriticalCount: 0,
      traceabilityLinksCount: 0,
    },
    domainRiskScores: [],
    filterOptions: {
      years: ["2026", "2025", "ALL"],
      categories: [
        "ALL",
        "Cybersecurity",
        "Compliance",
        "Operational",
        "Financial",
        "Third Party",
      ],
      departments: [
        "ALL",
        "IT",
        "Finance",
        "HR",
        "Operations",
        "Procurement",
        "Legal",
      ],
      statuses: ["ALL", "Open", "In Progress", "Mitigated", "Closed"],
    },
  };
}

export function normalizeExecutiveDashboardData(
  raw: unknown
): ExecutiveDashboardData {
  const base = createEmptyExecutiveDashboardData();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<ExecutiveDashboardData>;

  return {
    workItems: typeof r.workItems === "number" ? r.workItems : base.workItems,
    open: typeof r.open === "number" ? r.open : base.open,
    inProgress: typeof r.inProgress === "number" ? r.inProgress : base.inProgress,
    closed: typeof r.closed === "number" ? r.closed : base.closed,
    kpis: {
      ...base.kpis,
      ...(r.kpis && typeof r.kpis === "object" ? r.kpis : {}),
    },
    practicalKpis: {
      ...base.practicalKpis,
      ...(r.practicalKpis && typeof r.practicalKpis === "object"
        ? r.practicalKpis
        : {}),
    },
    riskByStatus: Array.isArray(r.riskByStatus) ? r.riskByStatus : base.riskByStatus,
    riskByCategory: Array.isArray(r.riskByCategory)
      ? r.riskByCategory
      : base.riskByCategory,
    complianceByDepartment: Array.isArray(r.complianceByDepartment)
      ? r.complianceByDepartment
      : base.complianceByDepartment,
    monthlyTrend: Array.isArray(r.monthlyTrend) ? r.monthlyTrend : base.monthlyTrend,
    kriTrend12m: Array.isArray(r.kriTrend12m) ? r.kriTrend12m : base.kriTrend12m,
    topOpenIssues: Array.isArray(r.topOpenIssues)
      ? r.topOpenIssues.map((issue) => ({
          issueId: String(issue?.issueId ?? "GRC-000"),
          description: String(issue?.description ?? "Untitled GRC issue"),
          owner: String(issue?.owner ?? "Unassigned"),
          department: String(issue?.department ?? "Operations"),
          dueDate: String(issue?.dueDate ?? "—"),
          priority: String(issue?.priority ?? "MEDIUM"),
          status: String(issue?.status ?? "OPEN"),
          source: String(issue?.source ?? "Work Item"),
        }))
      : base.topOpenIssues,
    catalogSummary: {
      ...base.catalogSummary,
      ...(r.catalogSummary && typeof r.catalogSummary === "object"
        ? r.catalogSummary
        : {}),
    },
    domainRiskScores: Array.isArray(r.domainRiskScores)
      ? r.domainRiskScores
      : base.domainRiskScores,
    cyberAndItSummary:
      r.cyberAndItSummary && typeof r.cyberAndItSummary === "object"
        ? r.cyberAndItSummary
        : base.cyberAndItSummary,
    filterOptions: {
      years: Array.isArray(r.filterOptions?.years)
        ? r.filterOptions.years
        : base.filterOptions.years,
      categories: Array.isArray(r.filterOptions?.categories)
        ? r.filterOptions.categories
        : base.filterOptions.categories,
      departments: Array.isArray(r.filterOptions?.departments)
        ? r.filterOptions.departments
        : base.filterOptions.departments,
      statuses: Array.isArray(r.filterOptions?.statuses)
        ? r.filterOptions.statuses
        : base.filterOptions.statuses,
    },
  };
}

export function normalizeArrayPayload<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (
    raw &&
    typeof raw === "object" &&
    Array.isArray((raw as { content?: unknown }).content)
  ) {
    return (raw as { content: T[] }).content;
  }
  return [];
}

export interface NormalizedAuditDashboardPayload {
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
  recentActivity: Array<{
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
  }>;
  upcomingAudits: Array<{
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
  }>;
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

export interface AuditDashboardFallbackContext {
  engagements?: Array<{
    id: number;
    audit_code?: string;
    title?: string;
    audit_type?: string | null;
    entity_name?: string | null;
    risk_rating?: string | null;
    scope?: string | null;
    objectives?: string | null;
    audit_program?: string | null;
    lead_auditor?: string | null;
    start_date?: string | null;
    end_date?: string | null;
    status?: string | null;
    overall_rating?: string | null;
    updated_at?: string | null;
  }>;
  findings?: Array<{
    id: number;
    finding_code?: string;
    title?: string;
    severity?: string | null;
    status?: string | null;
    owner?: string | null;
    created_at?: string | null;
    due_date?: string | null;
    escalated?: boolean;
  }>;
  followUps?: Array<{
    id: number;
    actionCode?: string | null;
    action_code?: string | null;
    actionTitle?: string | null;
    action_title?: string | null;
    actionOwner?: string | null;
    action_owner?: string | null;
    dueDate?: string | null;
    due_date?: string | null;
    status?: string | null;
  }>;
  universe?: Array<{
    risk_rating?: string | null;
    coverage_status?: string | null;
  }>;
}

function asNum(v: unknown, fallback = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : fallback;
}

function normalizeRiskLevel(v: unknown): "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" {
  const s = String(v || "MEDIUM").trim().toUpperCase();
  if (s === "CRITICAL" || s === "HIGH" || s === "LOW") return s;
  return "MEDIUM";
}

function normalizeOverallOpinion(
  v: unknown
): "SATISFACTORY" | "NEEDS_IMPROVEMENT" | "UNSATISFACTORY" | "UNRATED" {
  const s = String(v || "UNRATED").trim().toUpperCase();
  if (s === "SATISFACTORY" || s === "NEEDS_IMPROVEMENT" || s === "UNSATISFACTORY") return s;
  return "UNRATED";
}

export function normalizeAuditDashboardData(
  raw: unknown,
  ctx: AuditDashboardFallbackContext = {}
): NormalizedAuditDashboardPayload {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const todayMs = Date.now();
  const todayStr = new Date(todayMs).toISOString().slice(0, 10);

  const engagements = Array.isArray(ctx.engagements) ? ctx.engagements : [];
  const findings = Array.isArray(ctx.findings) ? ctx.findings : [];
  const followUps = Array.isArray(ctx.followUps) ? ctx.followUps : [];
  const universe = Array.isArray(ctx.universe) ? ctx.universe : [];

  const completedList = engagements.filter((e) =>
    ["COMPLETED", "CLOSED"].includes(String(e.status || "").toUpperCase())
  );
  const inProgressList = engagements.filter((e) =>
    ["IN_PROGRESS", "FIELDWORK", "REPORTING"].includes(String(e.status || "").toUpperCase())
  );
  const plannedList = engagements.filter(
    (e) => String(e.status || "PLANNED").toUpperCase() === "PLANNED"
  );

  const openFindings = findings.filter(
    (f) => !["CLOSED", "VERIFIED"].includes(String(f.status || "OPEN").toUpperCase())
  );
  const highRiskOpenFindings = openFindings.filter((f) =>
    ["CRITICAL", "HIGH"].includes(String(f.severity || "").toUpperCase())
  );
  const overdueFindingsCount = openFindings.filter(
    (f) => Boolean(f.due_date) && String(f.due_date) < todayStr
  ).length;
  const overdueFollowUpsCount = followUps.filter((u) => {
    const due = u.dueDate ?? u.due_date ?? "";
    const st = String(u.status || "OPEN").toUpperCase();
    return Boolean(due) && due < todayStr && !["CLOSED", "VERIFIED"].includes(st);
  }).length;

  const rawFindingsMap =
    obj.findings && typeof obj.findings === "object"
      ? (obj.findings as Record<string, unknown>)
      : null;
  const rawFollowUpsMap =
    obj.followUps && typeof obj.followUps === "object"
      ? (obj.followUps as Record<string, unknown>)
      : null;

  const rawRatingObj =
    obj.findingsByRating && typeof obj.findingsByRating === "object"
      ? (obj.findingsByRating as Record<string, unknown>)
      : null;

  const findingsByRating = {
    CRITICAL: rawRatingObj
      ? asNum(rawRatingObj.CRITICAL)
      : openFindings.filter((f) => String(f.severity || "").toUpperCase() === "CRITICAL").length,
    HIGH: rawRatingObj
      ? asNum(rawRatingObj.HIGH)
      : openFindings.filter((f) => String(f.severity || "").toUpperCase() === "HIGH").length,
    MEDIUM: rawRatingObj
      ? asNum(rawRatingObj.MEDIUM)
      : openFindings.filter((f) => String(f.severity || "").toUpperCase() === "MEDIUM").length,
    LOW: rawRatingObj
      ? asNum(rawRatingObj.LOW)
      : openFindings.filter((f) => String(f.severity || "").toUpperCase() === "LOW").length,
  };

  const agingFallback = { d0_30: 0, d31_60: 0, d61_90: 0, d90_plus: 0 };
  for (const f of openFindings) {
    const createdMs = f.created_at ? Date.parse(f.created_at) : todayMs;
    const ageDays = Math.max(
      0,
      Math.floor((todayMs - (Number.isFinite(createdMs) ? createdMs : todayMs)) / 86400000)
    );
    if (ageDays <= 30) agingFallback.d0_30 += 1;
    else if (ageDays <= 60) agingFallback.d31_60 += 1;
    else if (ageDays <= 90) agingFallback.d61_90 += 1;
    else agingFallback.d90_plus += 1;
  }
  const rawAging =
    obj.findingsAging && typeof obj.findingsAging === "object"
      ? (obj.findingsAging as Record<string, unknown>)
      : null;
  const findingsAging = {
    d0_30: rawAging ? asNum(rawAging.d0_30) : agingFallback.d0_30,
    d31_60: rawAging ? asNum(rawAging.d31_60) : agingFallback.d31_60,
    d61_90: rawAging ? asNum(rawAging.d61_90) : agingFallback.d61_90,
    d90_plus: rawAging ? asNum(rawAging.d90_plus) : agingFallback.d90_plus,
  };

  const rawPlan =
    obj.planProgress && typeof obj.planProgress === "object"
      ? (obj.planProgress as Record<string, unknown>)
      : null;
  const auditsPlanned =
    obj.auditsPlanned !== undefined
      ? asNum(obj.auditsPlanned)
      : rawPlan
        ? asNum(rawPlan.total)
        : engagements.length;
  const auditsCompleted =
    obj.auditsCompleted !== undefined
      ? asNum(obj.auditsCompleted)
      : rawPlan
        ? asNum(rawPlan.completed)
        : completedList.length;
  const auditsInProgress =
    obj.auditsInProgress !== undefined
      ? asNum(obj.auditsInProgress)
      : rawPlan
        ? asNum(rawPlan.inProgress)
        : inProgressList.length;
  const auditsPending =
    obj.auditsPending !== undefined
      ? asNum(obj.auditsPending)
      : rawPlan
        ? asNum(rawPlan.pending)
        : plannedList.length;
  const completionPct =
    rawPlan && rawPlan.completionPct !== undefined
      ? asNum(rawPlan.completionPct)
      : auditsPlanned > 0
        ? Math.round((auditsCompleted / auditsPlanned) * 100)
        : 0;

  const ratingCountsFallback = {
    SATISFACTORY: 0,
    NEEDS_IMPROVEMENT: 0,
    UNSATISFACTORY: 0,
    UNRATED: 0,
  };
  for (const e of engagements) {
    const r = normalizeOverallOpinion(e.overall_rating);
    ratingCountsFallback[r] += 1;
  }
  const rawOverall =
    obj.overallRating && typeof obj.overallRating === "object"
      ? (obj.overallRating as Record<string, unknown>)
      : null;
  const rawCounts =
    rawOverall?.counts && typeof rawOverall.counts === "object"
      ? (rawOverall.counts as Record<string, unknown>)
      : null;
  const counts = {
    SATISFACTORY: rawCounts ? asNum(rawCounts.SATISFACTORY) : ratingCountsFallback.SATISFACTORY,
    NEEDS_IMPROVEMENT: rawCounts
      ? asNum(rawCounts.NEEDS_IMPROVEMENT)
      : ratingCountsFallback.NEEDS_IMPROVEMENT,
    UNSATISFACTORY: rawCounts ? asNum(rawCounts.UNSATISFACTORY) : ratingCountsFallback.UNSATISFACTORY,
    UNRATED: rawCounts ? asNum(rawCounts.UNRATED) : ratingCountsFallback.UNRATED,
  };
  const ratedCount = counts.SATISFACTORY + counts.NEEDS_IMPROVEMENT + counts.UNSATISFACTORY;
  const fallbackSummary =
    counts.UNSATISFACTORY > 0
      ? "UNSATISFACTORY"
      : counts.NEEDS_IMPROVEMENT >= counts.SATISFACTORY && ratedCount > 0
        ? "NEEDS_IMPROVEMENT"
        : ratedCount > 0
          ? "SATISFACTORY"
          : "UNRATED";

  const rawOverdue =
    obj.overdueBreakdown && typeof obj.overdueBreakdown === "object"
      ? (obj.overdueBreakdown as Record<string, unknown>)
      : null;
  const overdueBreakdown = {
    findings: rawOverdue ? asNum(rawOverdue.findings) : overdueFindingsCount,
    actions: rawOverdue
      ? asNum(rawOverdue.actions)
      : rawFollowUpsMap
        ? asNum(rawFollowUpsMap.overdue, overdueFollowUpsCount)
        : overdueFollowUpsCount,
  };

  const rawUni =
    obj.auditUniverse && typeof obj.auditUniverse === "object"
      ? (obj.auditUniverse as Record<string, unknown>)
      : null;
  const coveredEntities = universe.filter((u) =>
    ["COVERED", "IN_PROGRESS"].includes(String(u.coverage_status || "").toUpperCase())
  ).length;
  const auditUniverse = {
    totalEntities: rawUni ? asNum(rawUni.totalEntities) : universe.length,
    highRiskEntities: rawUni
      ? asNum(rawUni.highRiskEntities)
      : universe.filter((u) => ["CRITICAL", "HIGH"].includes(String(u.risk_rating || "").toUpperCase()))
          .length,
    coveragePct: rawUni
      ? asNum(rawUni.coveragePct)
      : universe.length > 0
        ? Math.round((coveredEntities / universe.length) * 100)
        : 0,
  };

  const mapEngagement = (e: NonNullable<AuditDashboardFallbackContext["engagements"]>[number]) => ({
    id: Number(e.id || 0),
    audit_code: String(e.audit_code || `AUD-${e.id || 0}`),
    title: String(e.title || "Audit Engagement"),
    audit_type: e.audit_type ?? null,
    entity_name: e.entity_name ?? null,
    risk_rating: normalizeRiskLevel(e.risk_rating),
    scope: e.scope ?? null,
    objectives: e.objectives ?? null,
    audit_program: e.audit_program ?? null,
    lead_auditor: e.lead_auditor ?? null,
    start_date: e.start_date ?? null,
    end_date: e.end_date ?? null,
    status: String(e.status || "PLANNED"),
    overall_rating: normalizeOverallOpinion(e.overall_rating),
    updated_at: String(e.updated_at || new Date().toISOString()),
  });

  const recentActivity = Array.isArray(obj.recentActivity)
    ? (obj.recentActivity as NormalizedAuditDashboardPayload["recentActivity"])
    : [...engagements]
        .sort((a, b) => String(b.updated_at || "").localeCompare(String(a.updated_at || "")))
        .slice(0, 5)
        .map(mapEngagement);

  const upcomingAudits = Array.isArray(obj.upcomingAudits)
    ? (obj.upcomingAudits as NormalizedAuditDashboardPayload["upcomingAudits"])
    : plannedList.slice(0, 5).map(mapEngagement);

  const priorityQueue = Array.isArray(obj.priorityQueue)
    ? (obj.priorityQueue as NormalizedAuditDashboardPayload["priorityQueue"])
    : [
        ...openFindings
          .filter(
            (f) =>
              ["CRITICAL", "HIGH"].includes(String(f.severity || "").toUpperCase()) ||
              Boolean(f.escalated)
          )
          .map((f) => ({
            id: `finding-${f.id}`,
            kind: "FINDING" as const,
            ref: String(f.finding_code || `FND-${f.id}`),
            title: String(f.title || "Audit Finding"),
            owner: String(f.owner || "Unassigned"),
            priority: String(f.severity || "HIGH"),
            dueDate: String(f.due_date || "—"),
            status: String(f.status || "OPEN"),
            overdue: Boolean(f.due_date) && String(f.due_date) < todayStr,
          })),
        ...followUps
          .filter((u) => !["CLOSED", "VERIFIED"].includes(String(u.status || "").toUpperCase()))
          .map((u) => {
            const due = u.dueDate ?? u.due_date ?? "";
            return {
              id: `followup-${u.id}`,
              kind: "FOLLOW_UP" as const,
              ref: String(u.actionCode || u.action_code || `FUP-${u.id}`),
              title: String(u.actionTitle || u.action_title || "Follow-up Action"),
              owner: String(u.actionOwner || u.action_owner || "Unassigned"),
              priority: due && due < todayStr ? "HIGH" : "MEDIUM",
              dueDate: due || "—",
              status: String(u.status || "OPEN"),
              overdue: Boolean(due) && due < todayStr,
            };
          }),
      ].slice(0, 6);

  return {
    auditsCompleted,
    auditsPlanned,
    auditsInProgress,
    auditsPending,
    openFindingsCount:
      obj.openFindingsCount !== undefined
        ? asNum(obj.openFindingsCount)
        : rawFindingsMap
          ? asNum(rawFindingsMap.open, openFindings.length)
          : openFindings.length,
    highRiskFindingsCount:
      obj.highRiskFindingsCount !== undefined
        ? asNum(obj.highRiskFindingsCount)
        : rawFindingsMap
          ? asNum(rawFindingsMap.priority, highRiskOpenFindings.length)
          : highRiskOpenFindings.length,
    actionsOverdueCount:
      obj.actionsOverdueCount !== undefined
        ? asNum(obj.actionsOverdueCount)
        : overdueBreakdown.findings + overdueBreakdown.actions,
    overdueBreakdown,
    overallRating: {
      summary: typeof rawOverall?.summary === "string" ? rawOverall.summary : fallbackSummary,
      counts,
    },
    planProgress: {
      total: auditsPlanned,
      completed: auditsCompleted,
      inProgress: auditsInProgress,
      pending: auditsPending,
      completionPct,
    },
    findingsByRating,
    findingsAging,
    auditUniverse,
    recentActivity,
    upcomingAudits,
    priorityQueue,
  };
}

export function normalizeGrcCatalogPayload<
  T extends {
    domains?: unknown[];
    controls?: unknown[];
    frameworks?: unknown[];
    mappings?: unknown[];
    unmappedControlIds?: number[];
    controlLinks?: unknown[];
    controlAuditLogs?: unknown[];
    traceabilityTargets?: object;
    summary?: object;
    governanceNotice?: string;
  },
>(raw: unknown): T {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const domains = Array.isArray(obj.domains) ? obj.domains : [];
  const controls = Array.isArray(obj.controls) ? obj.controls : [];
  const frameworks = Array.isArray(obj.frameworks) ? obj.frameworks : [];
  const mappings = Array.isArray(obj.mappings) ? obj.mappings : [];
  const unmappedControlIds = Array.isArray(obj.unmappedControlIds)
    ? obj.unmappedControlIds.map((id) => Number(id)).filter((n) => Number.isFinite(n))
    : [];
  const controlLinks = Array.isArray(obj.controlLinks) ? obj.controlLinks : [];
  const controlAuditLogs = Array.isArray(obj.controlAuditLogs) ? obj.controlAuditLogs : [];
  const rawTargets =
    obj.traceabilityTargets && typeof obj.traceabilityTargets === "object"
      ? (obj.traceabilityTargets as Record<string, unknown>)
      : {};
  const traceabilityTargets = {
    risks: Array.isArray(rawTargets.risks) ? rawTargets.risks : [],
    findings: Array.isArray(rawTargets.findings) ? rawTargets.findings : [],
    evidence: Array.isArray(rawTargets.evidence) ? rawTargets.evidence : [],
  };
  const rawSummary =
    obj.summary && typeof obj.summary === "object"
      ? (obj.summary as Record<string, unknown>)
      : {};

  return {
    domains,
    controls,
    frameworks,
    mappings,
    unmappedControlIds,
    controlLinks,
    controlAuditLogs,
    traceabilityTargets,
    summary: {
      domainCount: asNum(rawSummary.domainCount, domains.length),
      baselineControlsCount: asNum(rawSummary.baselineControlsCount, controls.length),
      frameworkCount: asNum(rawSummary.frameworkCount, frameworks.length),
      ifbControlsCount: asNum(rawSummary.ifbControlsCount, 0),
      shariahRelevantCount: asNum(rawSummary.shariahRelevantCount, 0),
      totalMappingsCount: asNum(rawSummary.totalMappingsCount, mappings.length),
      mappedControlsCount: asNum(rawSummary.mappedControlsCount, 0),
      approvedMappedControlsCount: asNum(rawSummary.approvedMappedControlsCount, 0),
      independentlyVerifiedControlsCount: asNum(rawSummary.independentlyVerifiedControlsCount, 0),
      approvedCoveragePct: asNum(rawSummary.approvedCoveragePct, 0),
      unmappedControlsCount: asNum(rawSummary.unmappedControlsCount, unmappedControlIds.length),
      pendingApprovalCount: asNum(rawSummary.pendingApprovalCount, 0),
      independentReviewPendingCount: asNum(rawSummary.independentReviewPendingCount, 0),
      conditionalFrameworkCount: asNum(rawSummary.conditionalFrameworkCount, 0),
      ifbReferenceFrameworkCount: asNum(rawSummary.ifbReferenceFrameworkCount, 0),
      totalRiskWeight: asNum(rawSummary.totalRiskWeight, 0),
      avgRiskWeight: asNum(rawSummary.avgRiskWeight, 0),
      weightedCoveragePct: asNum(rawSummary.weightedCoveragePct, asNum(rawSummary.approvedCoveragePct, 0)),
      traceabilityLinksCount: asNum(rawSummary.traceabilityLinksCount, controlLinks.length),
      auditLogCount: asNum(rawSummary.auditLogCount, controlAuditLogs.length),
    },
    governanceNotice:
      typeof obj.governanceNotice === "string"
        ? obj.governanceNotice
        : "A framework mapping is not automatically proof of compliance. Actual compliance requires control assessment and verified supporting evidence.",
  } as T;
}

