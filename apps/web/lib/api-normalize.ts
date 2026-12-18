import type {
  DashboardFilters,
  ExecutiveDashboardData,
} from "@/components/ExecutiveGrcDashboard";
import type { GrcRole, RolePermissions } from "@/lib/grc-store";

export const DEFAULT_VIEWER_PERMISSIONS: RolePermissions = {
  canViewExecutiveDashboard: true,
  canEditAudit: false,
  canEditNonAuditGrc: false,
  canManageUsersAndConfig: false,
  editableWorkItemModules: [],
};

export function normalizeRole(rawRole: unknown): GrcRole {
  const r = typeof rawRole === "string" ? rawRole.trim().toUpperCase() : "";
  if (r === "GRC_ADMIN" || r === "ADMIN") return "GRC_ADMIN";
  if (r === "INTERNAL_AUDITOR" || r === "AUDITOR" || r === "AUDIT_MANAGER") {
    return "INTERNAL_AUDITOR";
  }
  return "EXECUTIVE_VIEWER";
}

export function defaultPermissionsForRole(role: GrcRole): RolePermissions {
  if (role === "GRC_ADMIN") {
    return {
      canViewExecutiveDashboard: true,
      canEditAudit: true,
      canEditNonAuditGrc: true,
      canManageUsersAndConfig: true,
      editableWorkItemModules: "ALL",
    };
  }
  if (role === "INTERNAL_AUDITOR") {
    return {
      canViewExecutiveDashboard: true,
      canEditAudit: true,
      canEditNonAuditGrc: false,
      canManageUsersAndConfig: false,
      editableWorkItemModules: ["Internal Audit", "NBE Audit"],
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
    topOpenIssues: [],
    catalogSummary: {
      domains: 13,
      controls: 104,
      frameworks: 16,
      ifbControls: 8,
      approvedCoveragePct: 0,
      unmappedControls: 0,
    },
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
