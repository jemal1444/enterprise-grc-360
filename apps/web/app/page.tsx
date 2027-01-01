"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpDown,
  ArrowUpRight,
  BarChart3,
  BookOpenCheck,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  Cpu,
  Database,
  Download,
  Edit3,
  Eye,
  FileCheck2,
  FileText,
  Filter,
  GitBranch,
  Globe2,
  History,
  Keyboard,
  Landmark,
  Layers,
  LayoutDashboard,
  ListChecks,
  Lock,
  LockKeyhole,
  LogOut,
  Menu,
  Network,
  Plus,
  RefreshCw,
  Rows3,
  Scale,
  Search,
  ShieldCheck,
  Star,
  CheckSquare,
  FileSpreadsheet,
  Upload,
  User,
  UserPlus,
  X,
} from "lucide-react";
import LoginHeroPanel from "@/components/LoginHeroPanel";
import UnifiedAlertsBell from "@/components/UnifiedAlertsBell";
import WorkspaceBackupPanel from "@/components/WorkspaceBackupPanel";
import BulkCsvImportModal from "@/components/BulkCsvImportModal";
import ActivityLogDrawer from "@/components/ActivityLogDrawer";
import KeyboardShortcutsModal from "@/components/KeyboardShortcutsModal";
import SlaBadge, { computeSlaCountdown } from "@/components/SlaBadge";
import AnalyticsCharts, { AnalyticsFilter } from "@/components/AnalyticsCharts";
import ApprovalsInboxModal from "@/components/ApprovalsInboxModal";
import AuditReportModal from "@/components/AuditReportModal";
import BoardPackModal from "@/components/BoardPackModal";
import ComplianceDeadlineCalendar from "@/components/ComplianceDeadlineCalendar";
import EnterpriseRiskMatrix from "@/components/EnterpriseRiskMatrix";
import ExecutiveGrcDashboard, {
  type DashboardFilters,
  type ExecutiveDashboardData,
} from "@/components/ExecutiveGrcDashboard";
import GlobalCommandPalette from "@/components/GlobalCommandPalette";
import GrcModulesWorkspace, {
  FUNCTIONAL_GRC_MODULES,
  type FunctionalGrcModule,
} from "@/components/GrcModulesWorkspace";
import IfbGrcCatalog from "@/components/IfbGrcCatalog";
import InternalAuditWorkspace, { InternalAuditView } from "@/components/InternalAuditWorkspace";
import NbeAuditWorkspace, { NbeAuditView } from "@/components/NbeAuditWorkspace";
import SystemDiagnosticsPanel from "@/components/SystemDiagnosticsPanel";
import { MotionConfig, motion } from "motion/react";
import AnimatedCounter from "@/components/AnimatedCounter";
import AuditReadinessBadge from "@/components/AuditReadinessBadge";
import QuickAssignModal from "@/components/QuickAssignModal";
import SmtpWebhookAlertsCard from "@/components/SmtpWebhookAlertsCard";
import CyberLandscapeWorkspace from "@/components/CyberLandscapeWorkspace";
import RiskFrameworksWorkspace from "@/components/RiskFrameworksWorkspace";
import IntegratedGrcWorkspace from "@/components/IntegratedGrcWorkspace";
import TraceabilityGapsWorkspace, {
  TRACEABILITY_GAPS_VIEW_KEY,
} from "@/components/TraceabilityGapsWorkspace";
import TechnologyItGrcWorkspace from "@/components/TechnologyItGrcWorkspace";
import UserRoleAdminPanel from "@/components/UserRoleAdminPanel";
import { CYBER_LANDSCAPE_VIEW_KEY } from "@/lib/cyber-landscape-data";
import { RISK_FRAMEWORKS_VIEW_KEY } from "@/lib/risk-frameworks-data";
import { INTEGRATED_GRC_VIEW_KEY } from "@/lib/integrated-grc-data";
import {
  IT_GRC_VIEW_KEYS,
  type ItGrcViewKey,
} from "@/lib/it-grc-data";
import {
  TECH_GRC_DOMAIN_GROUPS,
  TECH_GRC_PINNED_ITEMS,
  findNavSelectionByTargetView,
  resolveNavItemById,
} from "@/lib/tech-grc-nav";
import {
  DEFAULT_VIEWER_PERMISSIONS,
  normalizeArrayPayload,
  normalizeExecutiveDashboardData,
  normalizePermissions,
  normalizeRole,
} from "@/lib/api-normalize";
import {
  clearClientSession,
  loadClientSession,
  refreshClientSession,
  saveClientSession,
  subscribeSessionChange,
} from "@/lib/client-session";
import type { GrcRole, RolePermissions, WorkspaceConfigRecord } from "@/lib/grc-store";

const CONFIGURED_API =
  (process.env.NEXT_PUBLIC_API_BASE_URL || "").trim().replace(/\/+$/, "") || "/api";

function formatRoleLabel(role: GrcRole): string {
  switch (role) {
    case "GRC_ADMIN":
      return "GRC Administrator";
    case "INTERNAL_AUDITOR":
      return "Internal Auditor";
    case "IT_RISK_MANAGER":
      return "IT Risk Manager";
    case "IS_SECURITY_OFFICER":
      return "IS Security Officer";
    case "COMPLIANCE_OFFICER":
      return "Compliance Officer";
    case "IT_CONTROL_OWNER":
      return "IT Control Owner";
    default:
      return "Executive Viewer";
  }
}

function getRoleBadgeClass(role: GrcRole): string {
  if (role === "GRC_ADMIN") return "rbac-role-badge admin";
  if (role === "INTERNAL_AUDITOR") return "rbac-role-badge auditor";
  if (role === "IT_RISK_MANAGER") return "rbac-role-badge risk";
  if (role === "IS_SECURITY_OFFICER") return "rbac-role-badge security";
  if (role === "COMPLIANCE_OFFICER") return "rbac-role-badge compliance";
  if (role === "IT_CONTROL_OWNER") return "rbac-role-badge owner";
  return "rbac-role-badge viewer";
}

const modules: [string, string, string][] = [
  ["Governance", "Policies, approvals and RACI", "#7257d5"],
  ["Enterprise Risk", "Risk registers and treatment", "#e59b31"],
  ["Compliance", "Obligations and assessments", "#269c91"],
  ["Control Management", "Control inventory and testing", "#4385d5"],
  ["Cybersecurity GRC", "Assets and security gaps", "#d45c72"],
  ["Dashboards & Analytics", "Executive and assurance reporting", "#8c67ce"],
  ["Incident & Issue Management", "Incidents, CAPA and closure", "#e07842"],
  ["Internal Audit", "Audit plans, checklists and findings", "#268cba"],
  ["KPI & KRI Management", "Indicators and thresholds", "#269c91"],
  ["Privacy", "Processing inventory and retention", "#6e88c9"],
  ["Program Management", "Maturity and roadmap", "#c17a35"],
  ["Third-Party Risk", "Vendor due diligence", "#a16bbd"],
  ["IT Infrastructure Assessment", "371-control, six-domain assessment", "#3d9b78"],
];

const INTERNAL_AUDIT_VIEWS: Array<{ key: InternalAuditView; icon: typeof LayoutDashboard }> = [
  { key: "Audit Dashboard", icon: LayoutDashboard },
  { key: "Audit Plan & Universe", icon: Globe2 },
  { key: "IS Audit Assessments", icon: Cpu },
  { key: "AI Governance Framework", icon: ShieldCheck },
  { key: "AI Acceptable-Use Policy", icon: FileCheck2 },
  { key: "AI Compliance Checklist", icon: ListChecks },
  { key: "Fieldwork & Checklists", icon: ClipboardCheck },
  { key: "Findings Register", icon: AlertTriangle },
];

const NBE_AUDIT_VIEWS: Array<{ key: NbeAuditView; icon: typeof Landmark }> = [
  { key: "NBE Audit Checklist", icon: FileCheck2 },
  { key: "NBE Follow-up Tracker", icon: ClipboardList },
];

const iconSet = [
  Landmark,
  Scale,
  ShieldCheck,
  ClipboardCheck,
  LockKeyhole,
  BarChart3,
  AlertTriangle,
  FileText,
  Activity,
  Database,
  Layers,
  Building2,
  Network,
];

type Item = {
  id: number;
  module: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  owner?: string;
  dueDate?: string;
};
type Summary = { workItems: number; open: number; inProgress: number; closed: number };

export default function Home() {
  const [token, setToken] = useState("");
  const [refresh, setRefresh] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<GrcRole>("EXECUTIVE_VIEWER");
  const [permissions, setPermissions] = useState<RolePermissions>(DEFAULT_VIEWER_PERMISSIONS);
  const [password, setPassword] = useState("");
  const [logged, setLogged] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const [error, setError] = useState("");

  // First-run security initialization state
  const [adminUsername, setAdminUsername] = useState("admin");
  const [adminDisplayName, setAdminDisplayName] = useState("Chief GRC Administrator");
  const [adminPassword, setAdminPassword] = useState("");
  const [createAuditorToo, setCreateAuditorToo] = useState(true);
  const [auditorUsername, setAuditorUsername] = useState("auditor");
  const [auditorDisplayName, setAuditorDisplayName] = useState("Senior Internal Auditor");
  const [auditorPassword, setAuditorPassword] = useState("");
  const [bootstrapping, setBootstrapping] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  const [items, setItems] = useState<Item[]>([]);
  const [summary, setSummary] = useState<Summary>({ workItems: 0, open: 0, inProgress: 0, closed: 0 });
  const [active, setActive] = useState("IT GRC Dashboard");
  const [selectedNavId, setSelectedNavId] = useState("top-dashboard");
  const [query, setQuery] = useState("");
  const [show, setShow] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [module, setModule] = useState("Internal Audit");
  const [owner, setOwner] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [dueDate, setDueDate] = useState("");
  const [editingWorkItem, setEditingWorkItem] = useState<Item | null>(null);
  const [quickAssignItem, setQuickAssignItem] = useState<Item | null>(null);
  const [configDraft, setConfigDraft] = useState<WorkspaceConfigRecord | null>(null);
  const [configSaving, setConfigSaving] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [expandedDomains, setExpandedDomains] = useState<Record<string, boolean>>({});
  const [expandedSubcats, setExpandedSubcats] = useState<Record<string, boolean>>({});
  const [navSearch, setNavSearch] = useState("");
  const [activeOnlyNav, setActiveOnlyNav] = useState(false);
  const [navPrefsHydrated, setNavPrefsHydrated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [toast, setToast] = useState("");
  const [analyticsStatus, setAnalyticsStatus] = useState("ALL");
  const [analyticsFilter, setAnalyticsFilter] = useState<AnalyticsFilter>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [boardPackOpen, setBoardPackOpen] = useState(false);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [statusChip, setStatusChip] = useState<"ALL" | "OPEN" | "IN_PROGRESS" | "CLOSED" | "OVERDUE">("ALL");
  const [sortCol, setSortCol] = useState<"title" | "module" | "owner" | "priority" | "status" | "dueDate">("dueDate");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkStatus, setBulkStatus] = useState("");
  const [bulkPriority, setBulkPriority] = useState("");
  const [bulkOwner, setBulkOwner] = useState("");
  const [bulkSaving, setBulkSaving] = useState(false);
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  const [favoriteModules, setFavoriteModules] = useState<string[]>([
    "Enterprise Risk",
    "Findings Register",
    "NBE Audit Checklist",
  ]);
  const [commandOpen, setCommandOpen] = useState(false);
  const [approvalsOpen, setApprovalsOpen] = useState(false);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
  const [dashboardData, setDashboardData] = useState<ExecutiveDashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardFilters, setDashboardFilters] = useState<DashboardFilters>({
    year: "2026",
    category: "ALL",
    department: "ALL",
    status: "ALL",
  });

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const savedDensity = window.localStorage.getItem("grc_ui_density_v1");
        if (savedDensity === "compact" || savedDensity === "comfortable") {
          setDensity(savedDensity);
        }
        const savedFavs = window.localStorage.getItem("grc_pinned_modules_v1");
        if (savedFavs) {
          const parsed = JSON.parse(savedFavs);
          if (Array.isArray(parsed)) {
            setFavoriteModules(parsed.filter((v): v is string => typeof v === "string").slice(0, 8));
          }
        }
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const toggleDensity = useCallback(() => {
    setDensity((prev) => {
      const next = prev === "comfortable" ? "compact" : "comfortable";
      try {
        window.localStorage.setItem("grc_ui_density_v1", next);
      } catch {
        // ignore storage errors
      }
      setToast(next === "compact" ? "Compact analyst density enabled." : "Comfortable density enabled.");
      return next;
    });
  }, []);

  const toggleFavoriteModule = useCallback((modName: string) => {
    setFavoriteModules((prev) => {
      const exists = prev.includes(modName);
      const next = exists ? prev.filter((m) => m !== modName) : [...prev, modName].slice(0, 8);
      try {
        window.localStorage.setItem("grc_pinned_modules_v1", JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      setToast(exists ? `Unpinned "${modName}" from favorites.` : `Pinned "${modName}" to favorites.`);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!logged) return;
    const onGlobalKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase() || "";
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen(true);
      } else if (e.key.toLowerCase() === "a") {
        e.preventDefault();
        setActivityOpen(true);
      } else if (e.key.toLowerCase() === "d") {
        e.preventDefault();
        toggleDensity();
      } else if (e.key.toLowerCase() === "n" && (permissions.canEditNonAuditGrc || permissions.canEditAudit)) {
        e.preventDefault();
        setShow(true);
      }
    };
    window.addEventListener("keydown", onGlobalKey);
    return () => window.removeEventListener("keydown", onGlobalKey);
  }, [logged, toggleDensity, permissions.canEditNonAuditGrc, permissions.canEditAudit]);

  const [activeApiBase, setActiveApiBase] = useState<string>(CONFIGURED_API);

  const applySessionState = useCallback(
    (session: {
      accessToken: string;
      refreshToken?: string;
      username: string;
      displayName?: string;
      role?: unknown;
      permissions?: unknown;
    }) => {
      const normalizedRole = normalizeRole(session.role);
      const normalizedPermissions = normalizePermissions(
        session.permissions,
        normalizedRole
      );
      const nextSession = {
        accessToken: session.accessToken || "",
        refreshToken: session.refreshToken || "",
        username: session.username || "user",
        displayName: session.displayName || session.username || "User",
        role: normalizedRole,
        permissions: normalizedPermissions,
      };
      saveClientSession(nextSession);
      setToken(nextSession.accessToken);
      setRefresh(nextSession.refreshToken);
      setUsername(nextSession.username);
      setDisplayName(nextSession.displayName || nextSession.username);
      setRole(nextSession.role);
      setPermissions(nextSession.permissions);
      setSetupRequired(false);
      setLogged(true);
      if (nextSession.permissions.editableWorkItemModules === "ALL") {
        setModule("Enterprise Risk");
      } else if (nextSession.permissions.editableWorkItemModules.length > 0) {
        setModule(nextSession.permissions.editableWorkItemModules[0]);
      }
    },
    []
  );

  const effectiveActive =
    !permissions.canManageUsersAndConfig &&
    (active === "User & Role Management" || active === "Configuration")
      ? "IT GRC Dashboard"
      : active;

  const activeNavSelection = useMemo(() => {
    const byId = resolveNavItemById(selectedNavId);
    if (byId && byId.targetView === effectiveActive) return byId;
    return findNavSelectionByTargetView(effectiveActive);
  }, [selectedNavId, effectiveActive]);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const rawDom = window.localStorage.getItem("hijra_nav_expanded_domains_v1");
        const rawSub = window.localStorage.getItem("hijra_nav_expanded_subcats_v1");
        const rawActiveOnly = window.localStorage.getItem("hijra_nav_active_only_v1");
        if (rawDom) setExpandedDomains(JSON.parse(rawDom) as Record<string, boolean>);
        if (rawSub) setExpandedSubcats(JSON.parse(rawSub) as Record<string, boolean>);
        if (rawActiveOnly === "true") setActiveOnlyNav(true);
      } catch {
        // ignore storage errors
      } finally {
        setNavPrefsHydrated(true);
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!navPrefsHydrated) return;
    try {
      window.localStorage.setItem("hijra_nav_expanded_domains_v1", JSON.stringify(expandedDomains));
    } catch {
      // ignore storage errors
    }
  }, [expandedDomains, navPrefsHydrated]);

  useEffect(() => {
    if (!navPrefsHydrated) return;
    try {
      window.localStorage.setItem("hijra_nav_expanded_subcats_v1", JSON.stringify(expandedSubcats));
    } catch {
      // ignore storage errors
    }
  }, [expandedSubcats, navPrefsHydrated]);

  useEffect(() => {
    if (!navPrefsHydrated) return;
    try {
      window.localStorage.setItem("hijra_nav_active_only_v1", String(activeOnlyNav));
    } catch {
      // ignore storage errors
    }
  }, [activeOnlyNav, navPrefsHydrated]);

  const navigateByNavId = useCallback(
    (navId: string) => {
      const resolved = resolveNavItemById(navId);
      if (!resolved) return;
      setSelectedNavId(resolved.itemId);
      setActive(resolved.targetView);
      if (resolved.domainId) {
        setExpandedDomains((prev) =>
          activeOnlyNav
            ? { [resolved.domainId!]: true }
            : { ...prev, [resolved.domainId!]: true }
        );
      } else if (activeOnlyNav) {
        setExpandedDomains({});
      }
      if (resolved.subcatId) {
        setExpandedSubcats((prev) =>
          activeOnlyNav
            ? { [resolved.subcatId!]: true }
            : { ...prev, [resolved.subcatId!]: true }
        );
      } else if (activeOnlyNav) {
        setExpandedSubcats({});
      }
      setMobileNav(false);
    },
    [activeOnlyNav]
  );

  const navigateByView = useCallback(
    (targetView: string) => {
      setActive(targetView);
      const matched = findNavSelectionByTargetView(targetView);
      if (matched) {
        setSelectedNavId(matched.itemId);
        if (matched.domainId) {
          setExpandedDomains((prev) =>
            activeOnlyNav
              ? { [matched.domainId!]: true }
              : { ...prev, [matched.domainId!]: true }
          );
        }
        if (matched.subcatId) {
          setExpandedSubcats((prev) =>
            activeOnlyNav
              ? { [matched.subcatId!]: true }
              : { ...prev, [matched.subcatId!]: true }
          );
        }
      } else {
        setSelectedNavId("");
      }
      setMobileNav(false);
    },
    [activeOnlyNav]
  );

  const expandAllNav = useCallback(() => {
    const nextDom: Record<string, boolean> = {};
    const nextSub: Record<string, boolean> = {};
    for (const dom of TECH_GRC_DOMAIN_GROUPS) {
      nextDom[dom.id] = true;
      for (const sub of dom.subcategories) {
        nextSub[sub.id] = true;
      }
    }
    setActiveOnlyNav(false);
    setExpandedDomains(nextDom);
    setExpandedSubcats(nextSub);
  }, []);

  const collapseAllNav = useCallback(() => {
    setExpandedDomains({});
    setExpandedSubcats({});
  }, []);

  const toggleActiveOnlyNav = useCallback(() => {
    setActiveOnlyNav((prev) => {
      const next = !prev;
      if (next) {
        if (activeNavSelection?.domainId) {
          setExpandedDomains({ [activeNavSelection.domainId]: true });
        } else {
          setExpandedDomains({});
        }
        if (activeNavSelection?.subcatId) {
          setExpandedSubcats({ [activeNavSelection.subcatId]: true });
        } else {
          setExpandedSubcats({});
        }
      }
      return next;
    });
  }, [activeNavSelection]);

  const isInternalAuditView = INTERNAL_AUDIT_VIEWS.some((v) => v.key === effectiveActive);
  const isNbeAuditView = NBE_AUDIT_VIEWS.some((v) => v.key === effectiveActive);
  const isItGrcView = IT_GRC_VIEW_KEYS.has(effectiveActive);
  const isCyberLandscapeView = effectiveActive === CYBER_LANDSCAPE_VIEW_KEY;
  const isRiskFrameworksView = effectiveActive === RISK_FRAMEWORKS_VIEW_KEY;
  const isIntegratedGrcView = effectiveActive === INTEGRATED_GRC_VIEW_KEY;
  const isTraceabilityGapsView = effectiveActive === TRACEABILITY_GAPS_VIEW_KEY;
  const canCreateAnyWorkItem = permissions.canEditNonAuditGrc || permissions.canEditAudit;

  const allowedWorkItemModules = useMemo(() => {
    if (permissions.editableWorkItemModules === "ALL") {
      return [...modules.map(([n]) => n), "NBE Audit"];
    }
    return permissions.editableWorkItemModules;
  }, [permissions.editableWorkItemModules]);

  const openWorkItemModal = useCallback(() => {
    if (!canCreateAnyWorkItem) return;
    if (allowedWorkItemModules.length > 0 && !allowedWorkItemModules.includes(module)) {
      setModule(allowedWorkItemModules[0]);
    }
    setShow(true);
  }, [canCreateAnyWorkItem, allowedWorkItemModules, module]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncFromUrl = () => {
      const requestedView = new URLSearchParams(window.location.search).get("view");
      if (requestedView && requestedView.trim()) {
        const cleanView = requestedView.trim();
        const byId = resolveNavItemById(cleanView);
        if (byId) {
          navigateByNavId(byId.itemId);
        } else {
          navigateByView(cleanView);
        }
      }
    };
    const timer = window.setTimeout(syncFromUrl, 0);
    window.addEventListener("popstate", syncFromUrl);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("popstate", syncFromUrl);
    };
  }, [navigateByNavId, navigateByView]);

  useEffect(() => {
    return subscribeSessionChange((session) => {
      if (!session) return;
      setToken(session.accessToken);
      setRefresh(session.refreshToken);
      setUsername(session.username);
      setDisplayName(session.displayName || session.username);
      setRole(session.role);
      setPermissions(session.permissions);
    });
  }, []);

  useEffect(() => {
    let mounted = true;
    const id = setTimeout(async () => {
      const targetBase = CONFIGURED_API;
      try {
        const statusRes = await fetch(`${targetBase}/auth/setup-status`, {
          credentials: "same-origin",
        }).catch(() => null);
        const statusData =
          statusRes && statusRes.ok ? await statusRes.json().catch(() => null) : null;
        if (statusData?.setupRequired) {
          clearClientSession();
          if (mounted) {
            setSetupRequired(true);
            setLogged(false);
            setCheckingSession(false);
          }
          return;
        }

        const saved = loadClientSession();
        const meHeaders: HeadersInit = saved?.accessToken
          ? { Authorization: `Bearer ${saved.accessToken}` }
          : {};
        if (saved?.accessToken || targetBase === "/api") {
          const meRes = await fetch(`${targetBase}/auth/me`, {
            headers: meHeaders,
            credentials: "same-origin",
          }).catch(() => null);

          if (meRes && meRes.ok && mounted) {
            const meData = await meRes.json().catch(() => null);
            if (meData?.username) {
              applySessionState({
                accessToken: meData.accessToken || saved?.accessToken || "",
                refreshToken: saved?.refreshToken || "",
                username: meData.username,
                displayName: meData.displayName,
                role: meData.role,
                permissions: meData.permissions,
              });
              return;
            }
          }
        }

        if (saved?.refreshToken || targetBase === "/api") {
          const refreshRes = await fetch(`${targetBase}/auth/refresh`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify(
              saved?.refreshToken ? { refreshToken: saved.refreshToken } : {}
            ),
          }).catch(() => null);
          if (refreshRes && refreshRes.ok && mounted) {
            const refData = await refreshRes.json().catch(() => null);
            if (refData?.username && refData?.accessToken) {
              applySessionState({
                accessToken: refData.accessToken,
                refreshToken: refData.refreshToken,
                username: refData.username,
                displayName: refData.displayName,
                role: refData.role,
                permissions: refData.permissions,
              });
              return;
            }
          }
        }

        clearClientSession();
      } catch {
        clearClientSession();
      } finally {
        if (mounted) setCheckingSession(false);
      }
    }, 0);
    return () => {
      mounted = false;
      clearTimeout(id);
    };
  }, [applySessionState]);

  async function bootstrapSecurity(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (adminUsername.trim().length < 3) {
      setError("Admin username must be at least 3 characters.");
      return;
    }
    if (adminPassword.length < 6) {
      setError("Admin password must be at least 6 characters.");
      return;
    }
    if (createAuditorToo) {
      if (auditorUsername.trim().length < 3) {
        setError("Internal Auditor username must be at least 3 characters.");
        return;
      }
      if (auditorUsername.trim().toLowerCase() === adminUsername.trim().toLowerCase()) {
        setError("Internal Auditor username must be different from the Admin username.");
        return;
      }
      if (auditorPassword.length < 6) {
        setError("Internal Auditor password must be at least 6 characters.");
        return;
      }
    }

    setBootstrapping(true);
    try {
      const res = await fetch(`${activeApiBase}/auth/bootstrap`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          adminUsername: adminUsername.trim(),
          adminDisplayName: adminDisplayName.trim(),
          adminPassword,
          ...(createAuditorToo
            ? {
                auditorUsername: auditorUsername.trim(),
                auditorDisplayName: auditorDisplayName.trim(),
                auditorPassword,
              }
            : {}),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || "Failed to initialize workspace security.");
      }
      applySessionState({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        username: data.username,
        displayName: data.displayName,
        role: data.role,
        permissions: data.permissions,
      });
      setAdminPassword("");
      setAuditorPassword("");
      setToast(
        data.auditorCreated
          ? "Workspace initialized with Admin and Internal Auditor accounts."
          : "Workspace initialized with Admin account."
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBootstrapping(false);
    }
  }

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoggingIn(true);

    const candidateBases =
      CONFIGURED_API !== "/api" ? [CONFIGURED_API, "/api"] : ["/api"];
    let lastError = "Unable to reach authentication service. Please try again.";

    try {
      for (const base of candidateBases) {
        const endpoint = `${base}/auth/login`;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const r = await fetch(endpoint, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "same-origin",
              body: JSON.stringify({ username: username.trim(), password }),
            });
            if (r.status >= 502 && r.status <= 504 && attempt < 2) {
              await new Promise((res) => setTimeout(res, 400 * (attempt + 1)));
              continue;
            }
            if (!r.ok) {
              const errBody = await r.json().catch(() => null);
              if (r.status === 409 && errBody?.error === "setup_required") {
                setActiveApiBase(base);
                setSetupRequired(true);
              }
              throw new Error(
                errBody?.message || "Login failed. Check credentials or account status."
              );
            }
            const d = await r.json().catch(() => null);
            if (!d || typeof d !== "object" || !d.accessToken) {
              throw new Error("Authentication response did not include an access token.");
            }
            setActiveApiBase(base);
            applySessionState({
              accessToken: d.accessToken,
              refreshToken: d.refreshToken,
              username: d.username || username.trim(),
              displayName: d.displayName || d.username || username.trim(),
              role: d.role,
              permissions: d.permissions,
            });
            setActive("IT GRC Dashboard");
            setSelectedNavId("top-dashboard");
            setPassword("");
            return;
          } catch (err) {
            const msg = (err as Error).message || lastError;
            lastError = msg;
            const isNetworkErr =
              err instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(msg);
            if (isNetworkErr && attempt < 2) {
              await new Promise((res) => setTimeout(res, 450 * (attempt + 1)));
              continue;
            }
            if (!isNetworkErr) {
              throw err;
            }
          }
        }
      }
      throw new Error(lastError);
    } catch (x) {
      setError((x as Error).message);
    } finally {
      setLoggingIn(false);
    }
  }

  const load = useCallback(async () => {
    if (!logged) return;
    setDashboardLoading(true);
    let activeToken = token;
    const makeHeaders = (t: string): HeadersInit => (t ? { Authorization: `Bearer ${t}` } : {});
    try {
      const qs = new URLSearchParams({
        year: dashboardFilters.year,
        category: dashboardFilters.category,
        department: dashboardFilters.department,
        status: dashboardFilters.status,
      }).toString();
      let [a, b] = await Promise.all([
        fetch(activeApiBase + "/work-items", {
          headers: makeHeaders(activeToken),
          credentials: "same-origin",
        }),
        fetch(`${activeApiBase}/dashboard/executive?${qs}`, {
          headers: makeHeaders(activeToken),
          credentials: "same-origin",
        }),
      ]);
      if (a.status === 401 || b.status === 401) {
        const refreshed = await refreshClientSession(activeApiBase);
        if (refreshed?.accessToken) {
          activeToken = refreshed.accessToken;
          [a, b] = await Promise.all([
            fetch(activeApiBase + "/work-items", {
              headers: makeHeaders(activeToken),
              credentials: "same-origin",
            }),
            fetch(`${activeApiBase}/dashboard/executive?${qs}`, {
              headers: makeHeaders(activeToken),
              credentials: "same-origin",
            }),
          ]);
        }
      }
      if (a.ok) {
        const rawItems = await a.json().catch(() => []);
        setItems(normalizeArrayPayload<Item>(rawItems));
      }
      if (b.ok) {
        const rawDash = await b.json().catch(() => null);
        const s = normalizeExecutiveDashboardData(rawDash);
        setDashboardData(s);
        setSummary({
          workItems: s.workItems || 0,
          open: s.open || 0,
          inProgress: s.inProgress || 0,
          closed: s.closed || 0,
        });
      }
    } catch {
      setToast("Unable to reach the GRC API");
    } finally {
      setDashboardLoading(false);
    }
  }, [logged, token, dashboardFilters, activeApiBase]);

  useEffect(() => {
    const id = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(id);
  }, [load]);

  useEffect(() => {
    if (!logged) return;
    const onGlobalKey = (ev: KeyboardEvent) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") {
        ev.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onGlobalKey);
    return () => window.removeEventListener("keydown", onGlobalKey);
  }, [logged]);

  useEffect(() => {
    if (!logged) return;
    let cancelled = false;
    const fetchPending = async () => {
      try {
        const res = await fetch(`${activeApiBase}/approvals?status=PENDING`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { pendingCount?: number };
        if (!cancelled && typeof data.pendingCount === "number") {
          setPendingApprovalsCount(data.pendingCount);
        }
      } catch {
        // Ignore transient offline error for badge poll
      }
    };
    void fetchPending();
    return () => {
      cancelled = true;
    };
  }, [logged, activeApiBase, token]);

  useEffect(() => {
    if (!logged || effectiveActive !== "Configuration" || !permissions.canManageUsersAndConfig) {
      return;
    }
    let activeReq = true;
    const fetchCfg = async () => {
      let headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
      let res = await fetch(`${activeApiBase}/admin/config`, {
        headers,
        credentials: "same-origin",
      }).catch(() => null);
      if (res && res.status === 401) {
        const refreshed = await refreshClientSession(activeApiBase);
        if (refreshed?.accessToken) {
          headers = { Authorization: `Bearer ${refreshed.accessToken}` };
          res = await fetch(`${activeApiBase}/admin/config`, {
            headers,
            credentials: "same-origin",
          }).catch(() => null);
        }
      }
      if (res && res.ok && activeReq) {
        const data = (await res.json().catch(() => null)) as WorkspaceConfigRecord | null;
        if (data) setConfigDraft(data);
      }
    };
    void fetchCfg();
    return () => {
      activeReq = false;
    };
  }, [logged, effectiveActive, permissions.canManageUsersAndConfig, token, activeApiBase]);

  const canEditWorkItem = useCallback(
    (item: Item): boolean => {
      if (permissions.editableWorkItemModules === "ALL") return true;
      return permissions.editableWorkItemModules.some(
        (m) => m.toLowerCase() === (item.module || "").trim().toLowerCase()
      );
    },
    [permissions.editableWorkItemModules]
  );

  async function create() {
    if (!canCreateAnyWorkItem) return;
    setBusy(true);
    try {
      let authToken = token;
      const sendReq = (t: string) =>
        fetch(activeApiBase + "/work-items", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(t ? { Authorization: `Bearer ${t}` } : {}),
          },
          credentials: "same-origin",
          body: JSON.stringify({
            module,
            title,
            owner,
            priority,
            status: "OPEN",
            description: description.trim() || "Created in Hijra Bank Technology GRC",
            ...(dueDate ? { dueDate } : {}),
          }),
        });
      let r = await sendReq(authToken);
      if (r.status === 401) {
        const refreshed = await refreshClientSession(activeApiBase);
        if (refreshed?.accessToken) {
          authToken = refreshed.accessToken;
          r = await sendReq(authToken);
        }
      }
      if (!r.ok) {
        const errBody = await r.json().catch(() => null);
        throw new Error(errBody?.message || "Could not create work item");
      }
      setShow(false);
      setTitle("");
      setDescription("");
      setDueDate("");
      setToast("Work item created");
      await load();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function saveEditedWorkItem() {
    if (!editingWorkItem || !canEditWorkItem(editingWorkItem)) return;
    setBusy(true);
    try {
      let authToken = token;
      const sendReq = (t: string) =>
        fetch(`${activeApiBase}/work-items/${editingWorkItem.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...(t ? { Authorization: `Bearer ${t}` } : {}),
          },
          credentials: "same-origin",
          body: JSON.stringify({
            module: editingWorkItem.module,
            title: editingWorkItem.title,
            description: editingWorkItem.description,
            status: editingWorkItem.status,
            priority: editingWorkItem.priority,
            owner: editingWorkItem.owner || "",
            dueDate: editingWorkItem.dueDate || null,
          }),
        });
      let r = await sendReq(authToken);
      if (r.status === 401) {
        const refreshed = await refreshClientSession(activeApiBase);
        if (refreshed?.accessToken) {
          authToken = refreshed.accessToken;
          r = await sendReq(authToken);
        }
      }
      if (!r.ok) {
        const errBody = await r.json().catch(() => null);
        throw new Error(errBody?.message || "Could not update work item");
      }
      setEditingWorkItem(null);
      setToast("Work item updated");
      await load();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function saveWorkspaceConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!configDraft || !permissions.canManageUsersAndConfig) return;
    setConfigSaving(true);
    try {
      let authToken = token;
      const sendReq = (t: string) =>
        fetch(`${activeApiBase}/admin/config`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(t ? { Authorization: `Bearer ${t}` } : {}),
          },
          credentials: "same-origin",
          body: JSON.stringify({
            organizationName: configDraft.organization_name,
            ifbOperatingModel: configDraft.ifb_operating_model,
            defaultReviewCadence: configDraft.default_review_cadence,
            riskAppetiteThreshold: configDraft.risk_appetite_threshold,
            overdueEscalationDays: configDraft.overdue_escalation_days,
            evidenceFreshnessDays: configDraft.evidence_freshness_days ?? 90,
            enforceShariahLaunchGate: configDraft.enforce_shariah_launch_gate,
          }),
        });
      let r = await sendReq(authToken);
      if (r.status === 401) {
        const refreshed = await refreshClientSession(activeApiBase);
        if (refreshed?.accessToken) {
          authToken = refreshed.accessToken;
          r = await sendReq(authToken);
        }
      }
      const data = await r.json().catch(() => null);
      if (!r.ok) {
        throw new Error(data?.message || "Failed to save workspace configuration");
      }
      setConfigDraft(data as WorkspaceConfigRecord);
      setToast("Workspace configuration saved");
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setConfigSaving(false);
    }
  }

  async function logout() {
    try {
      await fetch(activeApiBase + "/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: "same-origin",
        body: JSON.stringify({ refreshToken: refresh }),
      }).catch(() => null);
    } finally {
      clearClientSession();
      setToken("");
      setRefresh("");
      setUsername("");
      setDisplayName("");
      setRole("EXECUTIVE_VIEWER");
      setPermissions(DEFAULT_VIEWER_PERMISSIONS);
      setLogged(false);
      setActive("IT GRC Dashboard");
      setSelectedNavId("top-dashboard");
      setItems([]);
      setDashboardData(null);
      setSummary({ workItems: 0, open: 0, inProgress: 0, closed: 0 });
      try {
        const res = await fetch(`${activeApiBase}/auth/setup-status`, {
          credentials: "same-origin",
        });
        const d = res.ok ? await res.json().catch(() => null) : null;
        if (d) setSetupRequired(Boolean(d.setupRequired));
      } catch {
        // ignore status check error
      }
    }
  }

  const filtered = useMemo(
    () =>
      items.filter((i) => {
        const modName = i?.module || "";
        const itemTitle = i?.title || "";
        if (effectiveActive === "Dashboards & Analytics") {
          if (analyticsStatus !== "ALL" && (i.status || "OPEN").toUpperCase() !== analyticsStatus) {
            return false;
          }
          if (analyticsFilter) {
            if (
              analyticsFilter.type === "owner" &&
              (i.owner?.trim() || "Unassigned") !== analyticsFilter.value
            ) {
              return false;
            }
            if (
              analyticsFilter.type === "priority" &&
              (i.priority || "MEDIUM").toUpperCase() !== analyticsFilter.value
            ) {
              return false;
            }
            if (
              analyticsFilter.type === "module" &&
              (modName.trim() || "General") !== analyticsFilter.value
            ) {
              return false;
            }
          }
        } else if (
          effectiveActive !== "Overview" &&
          effectiveActive !== "Workflow Center" &&
          !modName.toLowerCase().includes(effectiveActive.toLowerCase().split(" ")[0])
        ) {
          return false;
        }
        return `${itemTitle} ${modName} ${i.owner || ""}`.toLowerCase().includes(query.toLowerCase());
      }),
    [items, effectiveActive, query, analyticsStatus, analyticsFilter]
  );

  const queueCounts = useMemo(() => {
    let open = 0;
    let inProgress = 0;
    let closed = 0;
    let overdue = 0;
    for (const x of filtered) {
      const st = (x.status || "OPEN").toUpperCase();
      if (st === "OPEN") open++;
      else if (st === "IN_PROGRESS") inProgress++;
      else if (st === "CLOSED") closed++;
      if (computeSlaCountdown(x.dueDate, x.status).tone === "overdue") overdue++;
    }
    return { all: filtered.length, open, inProgress, closed, overdue };
  }, [filtered]);

  const sortedFiltered = useMemo(() => {
    const base = filtered.filter((x) => {
      if (statusChip === "ALL") return true;
      if (statusChip === "OVERDUE") return computeSlaCountdown(x.dueDate, x.status).tone === "overdue";
      return (x.status || "OPEN").toUpperCase() === statusChip;
    });
    const prioRank: Record<string, number> = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
    const statusRank: Record<string, number> = { OPEN: 1, IN_PROGRESS: 2, CLOSED: 3 };
    const dir = sortDir === "asc" ? 1 : -1;
    return [...base].sort((a, b) => {
      if (sortCol === "priority") {
        return ((prioRank[(a.priority || "MEDIUM").toUpperCase()] || 0) - (prioRank[(b.priority || "MEDIUM").toUpperCase()] || 0)) * dir;
      }
      if (sortCol === "status") {
        return ((statusRank[(a.status || "OPEN").toUpperCase()] || 0) - (statusRank[(b.status || "OPEN").toUpperCase()] || 0)) * dir;
      }
      const av = String(a[sortCol] || (sortCol === "dueDate" ? "9999-99-99" : "")).toLowerCase();
      const bv = String(b[sortCol] || (sortCol === "dueDate" ? "9999-99-99" : "")).toLowerCase();
      return av.localeCompare(bv) * dir;
    });
  }, [filtered, statusChip, sortCol, sortDir]);

  const toggleSort = (col: typeof sortCol) => {
    if (sortCol === col) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir(col === "priority" ? "desc" : "asc");
    }
  };

  const editableVisibleIds = useMemo(
    () =>
      sortedFiltered
        .filter((x) => permissions.canEditNonAuditGrc || (permissions.canEditAudit && (x.module.toLowerCase().includes("audit") || x.module.toLowerCase().includes("nbe"))))
        .map((x) => x.id),
    [sortedFiltered, permissions.canEditNonAuditGrc, permissions.canEditAudit]
  );

  const selectedVisible = selectedIds.filter((id) => sortedFiltered.some((x) => x.id === id));
  const allVisibleSelected =
    editableVisibleIds.length > 0 && editableVisibleIds.every((id) => selectedIds.includes(id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !editableVisibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...editableVisibleIds])));
    }
  };

  const toggleSelectRow = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
  };

  const applyBulkUpdate = async () => {
    if (selectedVisible.length === 0) return;
    if (!bulkStatus && !bulkPriority && !bulkOwner.trim()) {
      setToast("Choose a status, priority, or owner to apply.");
      return;
    }
    setBulkSaving(true);
    try {
      const res = await fetch(`${activeApiBase}/work-items/bulk`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          ids: selectedVisible,
          status: bulkStatus || undefined,
          priority: bulkPriority || undefined,
          owner: bulkOwner.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast(json?.message || "Bulk update failed.");
        return;
      }
      setToast(
        json?.skipped > 0
          ? `Updated ${json.updated} work items (${json.skipped} skipped outside your role scope).`
          : `Updated ${json.updated} work item${json.updated === 1 ? "" : "s"} successfully.`
      );
      setSelectedIds([]);
      setBulkStatus("");
      setBulkPriority("");
      setBulkOwner("");
      await load();
    } catch {
      setToast("Network error during bulk update.");
    } finally {
      setBulkSaving(false);
    }
  };

  const pct = summary.workItems ? Math.round((summary.closed / summary.workItems) * 100) : 0;

  if (checkingSession) {
    return (
      <div className="hb-login">
        <LoginHeroPanel />
        <main className="hb-auth-pane">
          <div className="hb-auth-card">
            <h1 className="hb-auth-title">Welcome to Hijra Bank Technology GRC</h1>
            <p className="hb-auth-subtitle">Sign in to access Technology GRC Platform</p>
            <div className="hb-session-status">
              <RefreshCw size={20} className="spin" />
              <span>Verifying workspace security session...</span>
            </div>
            <div className="hb-auth-footer">
              © Hijra Bank • Technology GRC Platform • Technology GRC
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!logged && setupRequired) {
    return (
      <div className="hb-login">
        <LoginHeroPanel
          headline={"Role-scoped\nbank assurance."}
          subline="Initialize administrator and audit credentials to activate role-based access control."
          bullets={[
            "Executive visibility for leadership.",
            "Independent assurance for Internal Audit.",
            "Full governance control for GRC Administrators.",
          ]}
        />
        <main className="hb-auth-pane">
          <form onSubmit={bootstrapSecurity} className="hb-auth-card hb-setup-card setup-form">
            <h1 className="hb-auth-title">Initialize Hijra Bank Technology GRC</h1>
            <p className="hb-auth-subtitle">
              Configure your primary GRC Administrator and optional Internal Auditor accounts.
            </p>

            <div className="setup-section">
              <div className="setup-section-title">1. Primary GRC Administrator (Full Access)</div>
              <div className="setup-two-col">
                <label>
                  Admin Username
                  <input
                    value={adminUsername}
                    onChange={(e) => setAdminUsername(e.target.value)}
                    autoComplete="username"
                    required
                  />
                </label>
                <label>
                  Display Name
                  <input
                    value={adminDisplayName}
                    onChange={(e) => setAdminDisplayName(e.target.value)}
                  />
                </label>
              </div>
              <label>
                Admin Password (min 6 characters)
                <input
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Choose a strong administrator password"
                  required
                />
              </label>
            </div>

            <div className="setup-section">
              <label className="setup-checkbox-row">
                <input
                  type="checkbox"
                  checked={createAuditorToo}
                  onChange={(e) => setCreateAuditorToo(e.target.checked)}
                />
                <span>2. Also provision an Internal Auditor account (Audit &amp; NBE edit only)</span>
              </label>
              {createAuditorToo && (
                <>
                  <div className="setup-two-col">
                    <label>
                      Auditor Username
                      <input
                        value={auditorUsername}
                        onChange={(e) => setAuditorUsername(e.target.value)}
                        required
                      />
                    </label>
                    <label>
                      Display Name
                      <input
                        value={auditorDisplayName}
                        onChange={(e) => setAuditorDisplayName(e.target.value)}
                      />
                    </label>
                  </div>
                  <label>
                    Auditor Password (min 6 characters)
                    <input
                      type="password"
                      value={auditorPassword}
                      onChange={(e) => setAuditorPassword(e.target.value)}
                      autoComplete="new-password"
                      placeholder="Choose a strong auditor password"
                      required
                    />
                  </label>
                </>
              )}
            </div>

            {error && <div className="hb-error-box" role="alert">{error}</div>}
            <button type="submit" className="hb-submit-btn" disabled={bootstrapping}>
              {bootstrapping ? "Initializing accounts..." : "Initialize workspace security"}
            </button>
            <p className="hb-auth-hint">
              Passwords are protected with salted scrypt hashing. Additional users can be managed
              inside User &amp; Role Management.
            </p>
            <div className="hb-auth-footer">
              © Hijra Bank • Technology GRC Platform • Technology GRC
            </div>
          </form>
        </main>
      </div>
    );
  }

  if (!logged) {
    return (
      <div className="hb-login">
        <LoginHeroPanel />
        <main className="hb-auth-pane">
          <form onSubmit={login} className="hb-auth-card">
            <h1 className="hb-auth-title">Welcome to Hijra Bank Technology GRC</h1>
            <p className="hb-auth-subtitle">Sign in to access Technology GRC Platform</p>

            <div className="hb-field">
              <label htmlFor="hb-username">Username</label>
              <div className="hb-input-wrap">
                <span className="hb-input-icon" aria-hidden="true">
                  <User size={16} />
                </span>
                <input
                  id="hb-username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  autoComplete="username"
                  suppressHydrationWarning
                  required
                />
              </div>
            </div>

            <div className="hb-field">
              <div className="hb-field-head">
                <label htmlFor="hb-password">Password</label>
                <button
                  type="button"
                  className="hb-forgot-btn"
                  onClick={() => setShowForgotHelp((v) => !v)}
                >
                  Forgot password?
                </button>
              </div>
              <div className="hb-input-wrap">
                <span className="hb-input-icon" aria-hidden="true">
                  <Lock size={16} />
                </span>
                <input
                  id="hb-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  suppressHydrationWarning
                  required
                />
              </div>
            </div>

            {showForgotHelp && (
              <div className="hb-help-note" role="note">
                Password resets are managed securely by your Hijra Bank Technology GRC
                Administrator. Please contact the IT GRC administration team to reset your
                credentials or verify access.
              </div>
            )}

            {error && (
              <div className="hb-error-box" role="alert" style={{ marginTop: 12 }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              className="hb-submit-btn"
              disabled={loggingIn}
              suppressHydrationWarning
            >
              {loggingIn ? "Signing in..." : "Sign in securely"}
            </button>

            <p className="hb-auth-hint">
              Sign in with your assigned Hijra Bank Technology GRC username and password. Contact
              your GRC Administrator for role access or password resets.
            </p>

            <div className="hb-auth-footer">
              © Hijra Bank • Technology GRC Platform • Technology GRC
            </div>
          </form>
        </main>
      </div>
    );
  }

  const avatarInitials = (displayName || username || "GR").slice(0, 2).toUpperCase();
  const isReadOnlyNonAuditView =
    !permissions.canEditNonAuditGrc &&
    !isInternalAuditView &&
    !isNbeAuditView &&
    !isItGrcView &&
    !isCyberLandscapeView &&
    !isRiskFrameworksView &&
    !isIntegratedGrcView &&
    !isTraceabilityGapsView &&
    effectiveActive !== "Overview" &&
    effectiveActive !== "SLA & Deadlines" &&
    effectiveActive !== "User & Role Management" &&
    effectiveActive !== "Configuration";

  return (
    <main className="shell" data-density={density}>
      {mobileNav && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileNav(false)}
          aria-hidden="true"
        />
      )}
      <aside className={`sidebar ${mobileNav ? "mobile-open" : ""}`}>
        <div className="brand brand-hijra">
          <div className="brandmark">
            <ShieldCheck size={20} />
          </div>
          <div>
            <b>HIJRA BANK</b>
            <small>Technology GRC Platform</small>
          </div>
          <button className="mobile-close" onClick={() => setMobileNav(false)}>
            <X />
          </button>
        </div>

        <div className="sidebar-scroll">
          <div className="navlabel">TECHNOLOGY GRC</div>
          <div className="nav-pinned-stack">
            {TECH_GRC_PINNED_ITEMS.map((pinned) => {
              const Icon =
                pinned.iconKey === "dashboard"
                  ? LayoutDashboard
                  : pinned.iconKey === "traceability"
                  ? GitBranch
                  : pinned.iconKey === "intelligence"
                  ? BarChart3
                  : Scale;
              const isSelected =
                activeNavSelection?.itemId === pinned.id ||
                (!activeNavSelection && effectiveActive === pinned.targetView);
              return (
                <button
                  key={pinned.id}
                  type="button"
                  title={pinned.label}
                  className={isSelected ? "nav nav-pinned active" : "nav nav-pinned"}
                  onClick={() => navigateByNavId(pinned.id)}
                >
                  <Icon size={16} />
                  <span className="nav-pinned-text">
                    <span>{pinned.label}</span>
                    {pinned.subtitle && <small>{pinned.subtitle}</small>}
                  </span>
                </button>
              );
            })}
          </div>

          {favoriteModules.length > 0 && (
            <div className="nav-favorites-block">
              <div className="navlabel nav-favorites-label">
                <Star size={11} /> PINNED FAVORITES
              </div>
              <div className="nav-favorites-list">
                {favoriteModules.map((fav) => (
                  <div key={fav} className="nav-favorite-row">
                    <button
                      type="button"
                      className={effectiveActive === fav ? "nav-favorite-btn active" : "nav-favorite-btn"}
                      onClick={() => {
                        const match = findNavSelectionByTargetView(fav);
                        if (match) navigateByNavId(match.itemId);
                        else setActive(fav);
                        setMobileNav(false);
                      }}
                      title={`Jump to ${fav}`}
                    >
                      <Star size={11} />
                      <span>{fav}</span>
                    </button>
                    <button
                      type="button"
                      className="nav-favorite-unpin"
                      aria-label={`Unpin ${fav}`}
                      onClick={() => toggleFavoriteModule(fav)}
                    >
                      <X size={11} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="nav-domains-divider" />

          <div className="nav-search-wrap">
            <Search size={13} className="nav-search-icon" />
            <input
              type="text"
              className="nav-search-input"
              placeholder="Filter domains & pages..."
              aria-label="Filter navigation"
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
            />
            {navSearch && (
              <button
                type="button"
                className="nav-search-clear"
                aria-label="Clear filter"
                onClick={() => setNavSearch("")}
              >
                <X size={12} />
              </button>
            )}
          </div>

          <div className="nav-toolbar">
            <button type="button" className="nav-tool-btn" onClick={expandAllNav} title="Expand all domains">
              Expand all
            </button>
            <button type="button" className="nav-tool-btn" onClick={collapseAllNav} title="Collapse all domains">
              Collapse
            </button>
            <button
              type="button"
              className={`nav-tool-btn ${activeOnlyNav ? "active" : ""}`}
              onClick={toggleActiveOnlyNav}
              title="Keep only the active domain and subcategory expanded"
            >
              Active only
            </button>
          </div>

          {(() => {
            const q = navSearch.trim().toLowerCase();
            let totalMatchedPages = 0;
            const renderedDomains = TECH_GRC_DOMAIN_GROUPS.map((dom) => {
              const domMatches = q && (`${dom.number} ${dom.label}`).toLowerCase().includes(q);
              const visibleSubcats = dom.subcategories
                .map((sub) => {
                  const subMatches = q && sub.label.toLowerCase().includes(q);
                  const items = sub.items.filter((item) => {
                    if (item.adminOnly && !permissions.canManageUsersAndConfig) return false;
                    if (
                      item.requiresAuditOrAdmin &&
                      !permissions.canManageUsersAndConfig &&
                      !permissions.canEditAudit
                    ) {
                      return false;
                    }
                    if (!q || domMatches || subMatches) return true;
                    return `${item.label} ${item.sharedBadge || ""} ${item.targetView}`
                      .toLowerCase()
                      .includes(q);
                  });
                  return { ...sub, items };
                })
                .filter((sub) => sub.items.length > 0);

              if (visibleSubcats.length === 0) return null;

              const domainHasActive = activeNavSelection?.domainId === dom.id;
              const domainExpanded = q ? true : Boolean(expandedDomains[dom.id]);
              const totalDomainItems = visibleSubcats.reduce((s, sc) => s + sc.items.length, 0);
              totalMatchedPages += totalDomainItems;

              return (
                <div key={dom.id} className="nav-domain-wrap">
                  <button
                    type="button"
                    className={`nav-domain-btn ${domainExpanded ? "expanded" : ""} ${
                      domainHasActive ? "has-active" : ""
                    }`}
                    aria-expanded={domainExpanded}
                    title={`${dom.number} · ${dom.label}`}
                    onClick={() =>
                      setExpandedDomains((prev) =>
                        activeOnlyNav
                          ? prev[dom.id]
                            ? {}
                            : { [dom.id]: true }
                          : { ...prev, [dom.id]: !prev[dom.id] }
                      )
                    }
                  >
                    <span className="nav-domain-left">
                      {domainExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                      <span className="nav-domain-num">{dom.number}</span>
                      <span className="nav-domain-title">{dom.label}</span>
                    </span>
                    <span className="nav-domain-count">{totalDomainItems}</span>
                  </button>

                  {domainExpanded && (
                    <div className="nav-domain-body">
                      {visibleSubcats.map((sub) => {
                        const subHasActive = activeNavSelection?.subcatId === sub.id;
                        const subExpanded = q
                          ? true
                          : expandedSubcats[sub.id] !== undefined
                          ? expandedSubcats[sub.id]
                          : subHasActive || visibleSubcats.length === 1;
                        return (
                          <div key={sub.id} className="nav-subcat-wrap">
                            <button
                              type="button"
                              className={`nav-subcat-btn ${subHasActive ? "has-active" : ""}`}
                              aria-expanded={subExpanded}
                              title={sub.label}
                              onClick={() =>
                                setExpandedSubcats((prev) =>
                                  activeOnlyNav
                                    ? subExpanded
                                      ? {}
                                      : { [sub.id]: true }
                                    : { ...prev, [sub.id]: !subExpanded }
                                )
                              }
                            >
                              <span className="nav-subcat-left">
                                {subExpanded ? (
                                  <ChevronDown size={11} />
                                ) : (
                                  <ChevronRight size={11} />
                                )}
                                <span>{sub.label}</span>
                              </span>
                              <span className="nav-subcat-count">{sub.items.length}</span>
                            </button>

                            {subExpanded && (
                              <div className="nav-leaf-list">
                                {sub.items.map((item) => {
                                  const isActiveLeaf = activeNavSelection?.itemId === item.id;
                                  return (
                                    <button
                                      key={item.id}
                                      type="button"
                                      title={
                                        item.sharedBadge
                                          ? `${item.label} (${item.sharedBadge})`
                                          : item.label
                                      }
                                      className={`nav-leaf-btn ${isActiveLeaf ? "active" : ""}`}
                                      onClick={() => navigateByNavId(item.id)}
                                    >
                                      <span
                                        className={
                                          item.sharedBadge && !isActiveLeaf
                                            ? "nav-leaf-shared-dot"
                                            : "nav-leaf-dot"
                                        }
                                      />
                                      <span className="nav-leaf-label">{item.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            });

            return (
              <>
                {q && (
                  <div className="nav-search-meta">
                    {totalMatchedPages} matching page{totalMatchedPages === 1 ? "" : "s"}
                  </div>
                )}
                {q && totalMatchedPages === 0 ? (
                  <div className="nav-no-match">No pages match &ldquo;{navSearch}&rdquo;</div>
                ) : (
                  renderedDomains
                )}
              </>
            );
          })()}

          <div className="nav-quick-enterprise">
            <div className="navlabel" style={{ paddingTop: 2 }}>
              SHARED ENTERPRISE LINKS
            </div>
            <button
              type="button"
              title="Enterprise GRC Dashboard"
              className={effectiveActive === "Overview" ? "nav active" : "nav"}
              onClick={() => {
                setActive("Overview");
                setSelectedNavId("");
                setMobileNav(false);
              }}
            >
              <Globe2 size={14} /> Enterprise GRC Home
            </button>
            <Link
              href="/grc-catalog"
              title="IFB Control Catalog"
              className="nav"
              style={{ textDecoration: "none" }}
              onClick={() => setMobileNav(false)}
            >
              <BookOpenCheck size={14} /> IFB Control Catalog
            </Link>
            <button
              type="button"
              title="Cybersecurity Landscape 2027"
              className={isCyberLandscapeView ? "nav active" : "nav"}
              onClick={() => navigateByView(CYBER_LANDSCAPE_VIEW_KEY)}
            >
              <ShieldCheck size={14} /> Cyber Landscape 2027
            </button>
            <button
              type="button"
              title="Risk Management Frameworks Hub"
              className={isRiskFrameworksView ? "nav active" : "nav"}
              onClick={() => navigateByView(RISK_FRAMEWORKS_VIEW_KEY)}
            >
              <Layers size={14} /> Risk Frameworks Hub
            </button>
            <button
              type="button"
              title="Integrated GRC & Assurance Suite"
              className={isIntegratedGrcView ? "nav active" : "nav"}
              onClick={() => navigateByView(INTEGRATED_GRC_VIEW_KEY)}
            >
              <Scale size={14} /> Integrated GRC Suite
            </button>
          </div>
        </div>

        <div className="navbottom">
          <button className="nav" title="Sign out" onClick={logout}>
            <LogOut /> Sign out
          </button>
          <div className="profile">
            <div className="avatar">{avatarInitials}</div>
            <div>
              <b>{displayName || username}</b>
              <small>{formatRoleLabel(role)}</small>
            </div>
          </div>
        </div>
      </aside>

      <section className="content">
        <header>
          <div className="crumb">
            <button className="hamburger" onClick={() => setMobileNav(true)}>
              <Menu />
            </button>
            {activeNavSelection?.domainLabel ? (
              <>
                <span>{activeNavSelection.domainLabel}</span>
                {activeNavSelection.subcatLabel && (
                  <>
                    <ChevronRight size={13} />
                    <span>{activeNavSelection.subcatLabel}</span>
                  </>
                )}
                <ChevronRight size={13} />
                <b>{activeNavSelection.label}</b>
              </>
            ) : (
              <>
                <span>
                  {isInternalAuditView
                    ? "Internal Audit"
                    : isNbeAuditView
                    ? "NBE Audit"
                    : isItGrcView
                    ? "Technology & IT GRC 360"
                    : isCyberLandscapeView
                    ? "Cybersecurity Landscape"
                    : isRiskFrameworksView
                    ? "Risk Management"
                    : isIntegratedGrcView
                    ? "Integrated GRC & Assurance"
                    : isTraceabilityGapsView
                    ? "GRC Overview"
                    : effectiveActive === "User & Role Management" ||
                      effectiveActive === "Configuration"
                    ? "Administration"
                    : "Enterprise GRC"}
                </span>
                <ChevronRight size={14} />
                <b>{effectiveActive}</b>
              </>
            )}
          </div>
          <div className="headright">
            <span className={getRoleBadgeClass(role)}>
              {formatRoleLabel(role)}
            </span>
            <span className="secure">
              <i /> Secure session
            </span>
            <button
              type="button"
              className="hdr-action-btn"
              onClick={() => setCommandOpen(true)}
              title="Global Command Search (Ctrl+K)"
            >
              <Search size={14} />
              <span className="hdr-btn-label">Search</span>
              <kbd className="hdr-kbd">⌘K</kbd>
            </button>
            <button
              type="button"
              className={`hdr-action-btn hdr-approvals${pendingApprovalsCount > 0 ? " has-pending" : ""}`}
              onClick={() => setApprovalsOpen(true)}
              title="Maker/Checker Approvals Inbox"
            >
              <CheckSquare size={14} />
              <span className="hdr-btn-label">Approvals</span>
              {pendingApprovalsCount > 0 && (
                <span className="hdr-approvals-badge tabular-nums">
                  {pendingApprovalsCount}
                </span>
              )}
            </button>
            <button
              type="button"
              className="hdr-action-btn hdr-boardpack"
              onClick={() => setBoardPackOpen(true)}
              title="Open Unified Executive Board Pack (PDF / Excel)"
            >
              <FileSpreadsheet size={14} />
              <span className="hdr-btn-label">Board Pack</span>
            </button>
            <button
              type="button"
              className={`hdr-action-btn hdr-density-btn${density === "compact" ? " is-compact" : ""}`}
              onClick={toggleDensity}
              title={density === "compact" ? "Switch to comfortable spacing" : "Switch to compact analyst density"}
              aria-pressed={density === "compact"}
            >
              <Rows3 size={14} />
              <span className="hdr-btn-label">{density === "compact" ? "Compact" : "Density"}</span>
            </button>
            <button
              type="button"
              className="iconbtn"
              title="Activity & Audit Log (A)"
              aria-label="Open Activity Log"
              onClick={() => setActivityOpen(true)}
            >
              <History size={17} />
            </button>
            <button
              type="button"
              className="iconbtn"
              title="Keyboard Shortcuts (?)"
              aria-label="Open Keyboard Shortcuts"
              onClick={() => setShortcutsOpen(true)}
            >
              <Keyboard size={17} />
            </button>
            <button className="iconbtn" title="Refresh" onClick={load}>
              <RefreshCw size={17} />
            </button>
            <UnifiedAlertsBell
              apiBase={activeApiBase}
              token={token}
              pendingApprovalsCount={pendingApprovalsCount}
              onNavigateModule={(targetView) => {
                const match = findNavSelectionByTargetView(targetView);
                if (match) {
                  navigateByNavId(match.itemId);
                } else {
                  setActive(targetView);
                }
              }}
              onNotify={(msg) => setToast(msg)}
            />
            <div className="avatar">{avatarInitials}</div>
          </div>
        </header>

        <div className="page">
          {!isInternalAuditView && !isNbeAuditView && !isItGrcView && !isCyberLandscapeView && !isRiskFrameworksView && !isIntegratedGrcView && !isTraceabilityGapsView && effectiveActive !== "Overview" && effectiveActive !== "SLA & Deadlines" && (
            <>
              <div className="welcome">
                <div>
                  <div className="eyebrow">
                    GOVERNANCE <i /> RISK <i /> COMPLIANCE <i /> ASSURANCE
                  </div>
                  <h1>
                    {effectiveActive}
                    <span className="title-dot">.</span>
                  </h1>
                  <p>
                    {effectiveActive === "User & Role Management"
                      ? "Provision users, assign least-privilege GRC roles, and control account status."
                      : effectiveActive === "Configuration"
                      ? "Review session security, role boundaries, and workspace governance policies."
                      : "Manage records, ownership, evidence and continuous improvement."}
                  </p>
                </div>
                <div className="welcome-actions">
                  <button
                    type="button"
                    className={`secondary fav-pin-btn${favoriteModules.includes(effectiveActive) ? " pinned" : ""}`}
                    onClick={() => toggleFavoriteModule(effectiveActive)}
                    title={
                      favoriteModules.includes(effectiveActive)
                        ? "Remove module from sidebar favorites"
                        : "Pin module to sidebar favorites"
                    }
                  >
                    <Star size={14} /> {favoriteModules.includes(effectiveActive) ? "Pinned" : "Pin"}
                  </button>
                  <button className="secondary" onClick={() => setReportOpen(true)}>
                    <Download size={16} /> Export report
                  </button>
                  {canCreateAnyWorkItem &&
                    effectiveActive !== "User & Role Management" &&
                    effectiveActive !== "Configuration" && (
                      <>
                        <button className="secondary" onClick={() => setCsvImportOpen(true)}>
                          <Upload size={15} /> Import CSV
                        </button>
                        <button className="primary" onClick={openWorkItemModal}>
                          <Plus size={16} />{" "}
                          {permissions.canEditNonAuditGrc ? "New work item" : "New audit work item"}
                        </button>
                      </>
                    )}
                </div>
              </div>

              {isReadOnlyNonAuditView && (
                <div className="rbac-readonly-banner">
                  <Eye size={15} />
                  <span>
                    <b>Read-only assurance view:</b> Signed in as <b>{formatRoleLabel(role)}</b>.
                    Non-audit GRC modules can be viewed for assurance context, while edits are
                    restricted to <b>GRC Administrators</b>.
                  </span>
                </div>
              )}

              {effectiveActive !== "User & Role Management" &&
                effectiveActive !== "Configuration" && (
                  <div className="stats">
                    <Stat
                      icon={<Layers />}
                      label="Work items"
                      value={summary.workItems}
                      tone="violet"
                      note="All modules"
                    />
                    <Stat
                      icon={<Clock3 />}
                      label="Open actions"
                      value={summary.open}
                      tone="amber"
                      note="Awaiting action"
                    />
                    <Stat
                      icon={<Activity />}
                      label="In progress"
                      value={summary.inProgress}
                      tone="blue"
                      note="Being addressed"
                    />
                    <Stat
                      icon={<CheckCircle2 />}
                      label="Closed items"
                      value={summary.closed}
                      tone="green"
                      note={`${pct}% of total items`}
                    />
                  </div>
                )}
            </>
          )}

          {effectiveActive === "SLA & Deadlines" && (
            <ComplianceDeadlineCalendar
              apiBase={activeApiBase}
              accessToken={token}
              onNavigateModule={(mod) => setActive(mod)}
              onOpenApprovals={() => setApprovalsOpen(true)}
            />
          )}

          {effectiveActive === "Overview" && (
            <>
              <div className="welcome" style={{ marginBottom: 14 }}>
                <div>
                  <div className="eyebrow">
                    GOVERNANCE <i /> RISK <i /> COMPLIANCE <i /> ASSURANCE
                  </div>
                  <h1>
                    Enterprise GRC Dashboard<span className="title-dot">.</span>
                  </h1>
                  <p>
                    Real-time risk, compliance, control effectiveness, and IFB assurance posture.
                  </p>
                </div>
                <div className="welcome-actions">
                  <button className="secondary" onClick={() => setReportOpen(true)}>
                    <Download size={16} /> Export report
                  </button>
                  {canCreateAnyWorkItem && (
                    <button className="primary" onClick={openWorkItemModal}>
                      <Plus size={16} />{" "}
                      {permissions.canEditNonAuditGrc ? "New work item" : "New audit work item"}
                    </button>
                  )}
                </div>
              </div>

              <ExecutiveGrcDashboard
                username={displayName || username}
                role={role}
                apiBase={activeApiBase}
                token={token}
                canEscalate={role !== "EXECUTIVE_VIEWER"}
                canBulkImport={canCreateAnyWorkItem}
                data={dashboardData}
                loading={dashboardLoading}
                filters={dashboardFilters}
                onFiltersChange={setDashboardFilters}
                onNavigateModule={(mod) => setActive(mod)}
                onOpenCsvImport={() => setCsvImportOpen(true)}
                onOpenBoardPack={() => setBoardPackOpen(true)}
                onOpenApprovals={() => setApprovalsOpen(true)}
                onNotify={(msg) => setToast(msg)}
                onEscalated={() => {
                  void load();
                }}
              />

              <div
                className="panel"
                style={{
                  marginTop: 14,
                  marginBottom: 14,
                  padding: "14px 18px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 14,
                  flexWrap: "wrap",
                  background: "linear-gradient(125deg, #0f172a 0%, #182e4b 68%, #0f766e 100%)",
                  color: "#fff",
                  border: "none",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 9,
                      background: "rgba(255,255,255,0.14)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Cpu size={19} color="#fff" />
                  </span>
                  <div>
                    <b style={{ fontSize: 14.5, color: "#fff" }}>
                      Hijra Bank — Technology &amp; IT GRC 360
                    </b>
                    <div style={{ fontSize: 11.5, opacity: 0.85 }}>
                      20 IT governance, cyber, infrastructure, digital API, resilience &amp; IT audit modules mapped across 15 frameworks
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setActive(RISK_FRAMEWORKS_VIEW_KEY)}
                    style={{
                      background: "rgba(255,255,255,0.14)",
                      color: "#fff",
                      fontWeight: 700,
                      fontSize: 12,
                      border: "1px solid rgba(255,255,255,0.38)",
                    }}
                  >
                    <Layers size={14} /> Risk Frameworks
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setActive(INTEGRATED_GRC_VIEW_KEY)}
                    style={{
                      background: "rgba(255,255,255,0.14)",
                      color: "#fff",
                      fontWeight: 700,
                      fontSize: 12,
                      border: "1px solid rgba(255,255,255,0.38)",
                    }}
                  >
                    <Scale size={14} /> Integrated GRC
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setActive(CYBER_LANDSCAPE_VIEW_KEY)}
                    style={{
                      background: "rgba(217,164,65,0.18)",
                      color: "#fde68a",
                      fontWeight: 700,
                      fontSize: 12,
                      border: "1px solid rgba(217,164,65,0.55)",
                    }}
                  >
                    <ShieldCheck size={14} /> Cyber Landscape 2027
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => navigateByNavId("top-dashboard")}
                    style={{
                      background: "#fff",
                      color: "#0f172a",
                      fontWeight: 700,
                      fontSize: 12,
                      border: "none",
                    }}
                  >
                    Open Technology GRC 360 <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              <div className="section-heading" style={{ marginTop: 6 }}>
                <div>
                  <h2>GRC operating landscape</h2>
                  <p>Explore the connected capabilities across your assurance function.</p>
                </div>
                <span className="section-tag">
                  <Globe2 size={14} /> 13 capability areas
                </span>
              </div>
              <div className="module-grid">
                {modules.map(([n, d, c], i) => {
                  const Icon = iconSet[i];
                  return (
                    <button
                      className="module-card"
                      key={n}
                      onClick={() => setActive(n === "Internal Audit" ? "Audit Dashboard" : n)}
                      style={{ "--accent": c } as React.CSSProperties}
                    >
                      <span className="module-icon">
                        <Icon size={19} />
                      </span>
                      <span className="module-copy">
                        <b>{n}</b>
                        <small>{d}</small>
                      </span>
                      <ChevronRight className="module-arrow" size={17} />
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {isInternalAuditView && (
            <InternalAuditWorkspace
              view={effectiveActive as InternalAuditView}
              apiBase={activeApiBase}
              token={token}
              username={username}
              canEdit={permissions.canEditAudit}
              onNavigate={setActive}
              onOpenReport={() => setReportOpen(true)}
              onNotify={(msg) => setToast(msg)}
              onRefreshParent={load}
            />
          )}

          {isNbeAuditView && (
            <NbeAuditWorkspace
              view={effectiveActive as NbeAuditView}
              apiBase={activeApiBase}
              token={token}
              username={username}
              canEdit={permissions.canEditAudit}
              onNotify={(msg) => setToast(msg)}
              onRefreshParent={load}
            />
          )}

          {isItGrcView && (
            <TechnologyItGrcWorkspace
              view={effectiveActive as ItGrcViewKey}
              apiBase={activeApiBase}
              token={token}
              role={role}
              username={username}
              canEdit={permissions.canEditItGrc}
              pageContext={activeNavSelection?.pageContext}
              onSelectNavId={navigateByNavId}
              onExpandDomain={(domainId) =>
                setExpandedDomains((prev) => ({ ...prev, [domainId]: true }))
              }
              onNavigate={navigateByView}
              onOpenApprovals={() => setApprovalsOpen(true)}
              onNotify={(msg) => setToast(msg)}
            />
          )}

          {isCyberLandscapeView && (
            <CyberLandscapeWorkspace
              apiBase={activeApiBase}
              token={token}
              canEdit={
                role === "GRC_ADMIN" ||
                role === "INTERNAL_AUDITOR" ||
                role === "IS_SECURITY_OFFICER" ||
                role === "IT_RISK_MANAGER"
              }
              onNavigate={navigateByView}
              onNotify={(msg) => setToast(msg)}
            />
          )}

          {isRiskFrameworksView && (
            <RiskFrameworksWorkspace
              apiBase={activeApiBase}
              token={token}
              canEdit={
                role === "GRC_ADMIN" ||
                role === "IT_RISK_MANAGER" ||
                role === "IS_SECURITY_OFFICER" ||
                role === "COMPLIANCE_OFFICER" ||
                role === "INTERNAL_AUDITOR"
              }
              canDelete={
                role === "GRC_ADMIN" ||
                role === "IT_RISK_MANAGER" ||
                role === "INTERNAL_AUDITOR"
              }
              onNavigate={navigateByView}
              onNotify={(msg) => setToast(msg)}
            />
          )}

          {isIntegratedGrcView && (
            <IntegratedGrcWorkspace
              apiBase={activeApiBase}
              token={token}
              canEdit={
                role === "GRC_ADMIN" ||
                role === "IT_RISK_MANAGER" ||
                role === "IS_SECURITY_OFFICER" ||
                role === "COMPLIANCE_OFFICER" ||
                role === "INTERNAL_AUDITOR"
              }
              canDelete={
                role === "GRC_ADMIN" ||
                role === "IT_RISK_MANAGER" ||
                role === "INTERNAL_AUDITOR"
              }
              onNavigate={navigateByView}
              onNotify={(msg) => setToast(msg)}
            />
          )}

          {isTraceabilityGapsView && (
            <TraceabilityGapsWorkspace
              apiBase={activeApiBase}
              token={token}
              canEdit={role !== "EXECUTIVE_VIEWER"}
              onNavigate={navigateByView}
              onNotify={(msg) => setToast(msg)}
            />
          )}

          {effectiveActive === "Dashboards & Analytics" && (
            <AnalyticsCharts
              items={items}
              statusFilter={analyticsStatus}
              onStatusFilterChange={setAnalyticsStatus}
              activeFilter={analyticsFilter}
              onSelectFilter={setAnalyticsFilter}
              onNewWorkItem={openWorkItemModal}
            />
          )}

          {FUNCTIONAL_GRC_MODULES.has(effectiveActive) && (
            <GrcModulesWorkspace
              key={effectiveActive}
              moduleName={effectiveActive as FunctionalGrcModule}
              apiBase={activeApiBase}
              token={token}
              canEdit={
                role === "GRC_ADMIN" ||
                (effectiveActive === "Compliance Management" && role === "COMPLIANCE_OFFICER") ||
                (effectiveActive === "Third-Party Risk" &&
                  (role === "IT_RISK_MANAGER" || role === "COMPLIANCE_OFFICER")) ||
                (effectiveActive === "Incident & Issue Management" &&
                  (role === "IS_SECURITY_OFFICER" || role === "IT_RISK_MANAGER")) ||
                (effectiveActive === "Governance" &&
                  (role === "COMPLIANCE_OFFICER" || role === "IS_SECURITY_OFFICER")) ||
                (effectiveActive === "Policy Management" &&
                  (role === "COMPLIANCE_OFFICER" || role === "IS_SECURITY_OFFICER")) ||
                (effectiveActive === "Data Privacy" && role === "COMPLIANCE_OFFICER")
              }
              onNotify={(msg) => setToast(msg)}
              onRefreshParent={load}
            />
          )}

          {effectiveActive === "Enterprise Risk" && (
            <EnterpriseRiskMatrix
              apiBase={activeApiBase}
              token={token}
              canEdit={role === "GRC_ADMIN" || role === "IT_RISK_MANAGER"}
              onNotify={(msg) => setToast(msg)}
            />
          )}

          {effectiveActive === "Control Management" && (
            <div style={{ marginBottom: 22 }}>
              <IfbGrcCatalog
                apiBase={activeApiBase}
                token={token}
                username={username}
                canEdit={
                  role === "GRC_ADMIN" ||
                  role === "COMPLIANCE_OFFICER" ||
                  role === "IS_SECURITY_OFFICER" ||
                  role === "IT_CONTROL_OWNER"
                }
                onNotify={(msg) => setToast(msg)}
              />
            </div>
          )}

          {effectiveActive === "User & Role Management" && permissions.canManageUsersAndConfig && (
            <div style={{ marginBottom: 22 }}>
              <UserRoleAdminPanel
                apiBase={activeApiBase}
                token={token}
                currentUsername={username}
                onNotify={(msg) => setToast(msg)}
              />
            </div>
          )}

          {effectiveActive === "Configuration" && permissions.canManageUsersAndConfig && (
            <div className="ia-workspace" style={{ marginBottom: 20 }}>
              <form className="panel ia-form-card" onSubmit={saveWorkspaceConfig}>
                <div className="panel-head" style={{ flexWrap: "wrap", gap: 10 }}>
                  <div>
                    <h3>IFB Enterprise GRC Operating Parameters</h3>
                    <p>
                      Configure institution-wide risk appetite, Shariah product gates, and SLA
                      escalation thresholds.
                    </p>
                  </div>
                  <button
                    type="submit"
                    className="primary whitespace-nowrap"
                    disabled={configSaving || !configDraft}
                  >
                    {configSaving ? "Saving..." : "Save configuration"}
                  </button>
                </div>

                {configDraft ? (
                  <div className="ia-form-grid" style={{ marginTop: 12 }}>
                    <label>
                      Organization Name
                      <input
                        value={configDraft.organization_name}
                        onChange={(e) =>
                          setConfigDraft({ ...configDraft, organization_name: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      IFB Operating Model
                      <select
                        value={configDraft.ifb_operating_model}
                        onChange={(e) =>
                          setConfigDraft({ ...configDraft, ifb_operating_model: e.target.value })
                        }
                      >
                        <option value="FULL_FLEDGED_IFB">Full-Fledged IFB Bank</option>
                        <option value="FULL_IFB_WINDOW">Full IFB Window</option>
                        <option value="HYBRID">Hybrid Conventional / IFB</option>
                      </select>
                    </label>
                    <label>
                      Default Control Review Cadence
                      <select
                        value={configDraft.default_review_cadence}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            default_review_cadence: e.target.value,
                          })
                        }
                      >
                        <option value="Monthly">Monthly</option>
                        <option value="Quarterly">Quarterly</option>
                        <option value="Semi-Annual">Semi-Annual</option>
                        <option value="Annual">Annual</option>
                      </select>
                    </label>
                    <label>
                      Risk Appetite Score Threshold (1–25)
                      <input
                        type="number"
                        min={1}
                        max={25}
                        value={configDraft.risk_appetite_threshold}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            risk_appetite_threshold: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                    <label>
                      Overdue Action Escalation (Days)
                      <input
                        type="number"
                        min={1}
                        max={90}
                        value={configDraft.overdue_escalation_days}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            overdue_escalation_days: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                    <label>
                      Evidence Freshness SLA (Days)
                      <input
                        type="number"
                        min={7}
                        max={365}
                        value={configDraft.evidence_freshness_days ?? 90}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            evidence_freshness_days: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                    <label className="report-check" style={{ alignSelf: "end", paddingBottom: 8 }}>
                      <input
                        type="checkbox"
                        checked={configDraft.enforce_shariah_launch_gate}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            enforce_shariah_launch_gate: e.target.checked,
                          })
                        }
                      />
                      Enforce SNC-01 SSB Fatwa Gate on IFB Products
                    </label>
                  </div>
                ) : (
                  <div className="muted" style={{ padding: "12px 0" }}>
                    Loading workspace parameters...
                  </div>
                )}
              </form>

              <SmtpWebhookAlertsCard
                apiBase={activeApiBase}
                token={token}
                onNotify={setToast}
              />

              <div className="panel">
                <div className="panel-head">
                  <div>
                    <h3>Workspace Security &amp; Governance Posture</h3>
                    <p>Active production security controls enforced across Next.js API and UI layers.</p>
                  </div>
                </div>
                <div className="ia-rating-grid" style={{ marginTop: 12 }}>
                  <div className="ia-rating-cell">
                    <small>Active Administrator</small>
                    <b>{displayName || username}</b>
                  </div>
                  <div className="ia-rating-cell">
                    <small>Session Transport</small>
                    <b>HttpOnly Cookie + Memory Token</b>
                  </div>
                  <div className="ia-rating-cell">
                    <small>Password Hashing</small>
                    <b>Salted scrypt (64-byte)</b>
                  </div>
                  <div className="ia-rating-cell">
                    <small>Auditor Edit Boundary</small>
                    <b>Internal Audit &amp; NBE Audit Only</b>
                  </div>
                  <div className="ia-rating-cell">
                    <small>Executive Dashboard Access</small>
                    <b>Visible to All Authenticated Roles</b>
                  </div>
                  <div className="ia-rating-cell">
                    <small>Last-Admin Protection</small>
                    <b>Enabled</b>
                  </div>
                </div>
              </div>

              <WorkspaceBackupPanel
                apiBase={activeApiBase}
                token={token}
                onNotify={setToast}
                onRestored={() => void load()}
              />

              <SystemDiagnosticsPanel
                apiBase={activeApiBase}
                token={token}
                onNotify={setToast}
              />
            </div>
          )}

          {!isInternalAuditView &&
            !isNbeAuditView &&
            !isItGrcView &&
            !isCyberLandscapeView &&
            !isRiskFrameworksView &&
            !isIntegratedGrcView &&
            !isTraceabilityGapsView &&
            effectiveActive !== "User & Role Management" &&
            effectiveActive !== "Configuration" &&
            effectiveActive !== "SLA & Deadlines" && (
              <>
                <div className="listhead">
                  <div>
                    <h2>
                      {effectiveActive === "Overview" ||
                      effectiveActive === "Dashboards & Analytics" ||
                      effectiveActive === "Workflow Center"
                        ? "Action and follow-up queue"
                        : effectiveActive + " work queue"}
                    </h2>
                    <p>Assignments, remediation ownership and follow-up status.</p>
                  </div>
                  <div className="list-tools">
                    <div className="search">
                      <Search size={16} />
                      <input
                        placeholder="Search records..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                      />
                    </div>
                    <button
                      className="filter-btn"
                      onClick={() => {
                        setQuery("");
                        setStatusChip("ALL");
                        setAnalyticsFilter(null);
                        setAnalyticsStatus("ALL");
                      }}
                    >
                      <Filter size={15} /> Clear
                    </button>
                  </div>
                </div>

                {/* Quick Status Filter Chips */}
                <div className="wq-chip-bar tabular-nums" role="tablist" aria-label="Filter work queue by status">
                  {([
                    ["ALL", "All", queueCounts.all],
                    ["OPEN", "Open", queueCounts.open],
                    ["IN_PROGRESS", "In Progress", queueCounts.inProgress],
                    ["CLOSED", "Closed", queueCounts.closed],
                    ["OVERDUE", "Overdue SLA", queueCounts.overdue],
                  ] as const).map(([key, label, count]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={statusChip === key}
                      className={`wq-chip${key === "OVERDUE" && count > 0 ? " warn" : ""}${statusChip === key ? " active" : ""}`}
                      onClick={() => setStatusChip(key)}
                    >
                      <span>{label}</span>
                      <b>{count}</b>
                    </button>
                  ))}
                </div>

                {/* Inline Bulk Action Bar (shown when rows are selected) */}
                {selectedVisible.length > 0 && canCreateAnyWorkItem && (
                  <div className="wq-bulk-bar" role="region" aria-label="Bulk update selected work items">
                    <span className="wq-bulk-count tabular-nums">
                      {selectedVisible.length} selected
                    </span>
                    <select
                      aria-label="Bulk set status"
                      value={bulkStatus}
                      onChange={(e) => setBulkStatus(e.target.value)}
                    >
                      <option value="">Status…</option>
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="CLOSED">Closed</option>
                    </select>
                    <select
                      aria-label="Bulk set priority"
                      value={bulkPriority}
                      onChange={(e) => setBulkPriority(e.target.value)}
                    >
                      <option value="">Priority…</option>
                      <option value="CRITICAL">Critical</option>
                      <option value="HIGH">High</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="LOW">Low</option>
                    </select>
                    <input
                      type="text"
                      aria-label="Bulk assign owner"
                      placeholder="Assign owner…"
                      value={bulkOwner}
                      onChange={(e) => setBulkOwner(e.target.value)}
                    />
                    <button
                      type="button"
                      className="primary wq-bulk-apply"
                      disabled={bulkSaving}
                      onClick={() => void applyBulkUpdate()}
                    >
                      {bulkSaving ? "Applying..." : "Apply Changes"}
                    </button>
                    <button
                      type="button"
                      className="secondary wq-bulk-clear"
                      onClick={() => setSelectedIds([])}
                    >
                      Clear
                    </button>
                  </div>
                )}

                <div
                  className={
                    effectiveActive === "Enterprise Risk"
                      ? "tablewrap enterprise-risk-queue"
                      : "tablewrap"
                  }
                >
                  <table className="wq-table">
                    <thead>
                      <tr>
                        {canCreateAnyWorkItem && (
                          <th className="wq-chk-col">
                            <input
                              type="checkbox"
                              aria-label="Select all editable rows"
                              checked={allVisibleSelected}
                              disabled={editableVisibleIds.length === 0}
                              onChange={toggleSelectAllVisible}
                            />
                          </th>
                        )}
                        <th>
                          <button type="button" className="wq-sort-btn" onClick={() => toggleSort("title")}>
                            WORK ITEM <ArrowUpDown size={11} className={sortCol === "title" ? "active" : ""} />
                          </button>
                        </th>
                        <th>
                          <button type="button" className="wq-sort-btn" onClick={() => toggleSort("module")}>
                            MODULE <ArrowUpDown size={11} className={sortCol === "module" ? "active" : ""} />
                          </button>
                        </th>
                        <th>
                          <button type="button" className="wq-sort-btn" onClick={() => toggleSort("owner")}>
                            OWNER <ArrowUpDown size={11} className={sortCol === "owner" ? "active" : ""} />
                          </button>
                        </th>
                        <th>
                          <button type="button" className="wq-sort-btn" onClick={() => toggleSort("priority")}>
                            PRIORITY <ArrowUpDown size={11} className={sortCol === "priority" ? "active" : ""} />
                          </button>
                        </th>
                        <th>
                          <button type="button" className="wq-sort-btn" onClick={() => toggleSort("status")}>
                            STATUS <ArrowUpDown size={11} className={sortCol === "status" ? "active" : ""} />
                          </button>
                        </th>
                        <th>
                          <button type="button" className="wq-sort-btn" onClick={() => toggleSort("dueDate")}>
                            DUE / SLA <ArrowUpDown size={11} className={sortCol === "dueDate" ? "active" : ""} />
                          </button>
                        </th>
                        <th>ACTION</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedFiltered.map((x) => {
                        const editable = canEditWorkItem(x);
                        const isChecked = selectedIds.includes(x.id);
                        return (
                          <tr key={x.id} className={isChecked ? "wq-row-selected" : ""}>
                            {canCreateAnyWorkItem && (
                              <td className="wq-chk-col">
                                <input
                                  type="checkbox"
                                  aria-label={`Select ${x.title}`}
                                  disabled={!editable}
                                  checked={isChecked}
                                  onChange={() => toggleSelectRow(x.id)}
                                />
                              </td>
                            )}
                            <td>
                              <div className="work-title">
                                <span className="work-dot" />
                                <div className="work-title-main">
                                  <b>{x.title}</b>
                                  <small>{x.description}</small>
                                </div>
                                <AuditReadinessBadge
                                  status={x.status}
                                  dueDate={x.dueDate}
                                  owner={x.owner}
                                  priority={x.priority}
                                  highlighted
                                />
                              </div>
                            </td>
                            <td>{x.module}</td>
                            <td>
                              {editable ? (
                                <button
                                  type="button"
                                  className={`qa-owner-trigger${!x.owner ? " is-unassigned" : ""}`}
                                  aria-haspopup="dialog"
                                  aria-label={`Quick assign owner for ${x.title}. Current owner: ${x.owner || "Unassigned"}`}
                                  title="Open quick-assign modal to reallocate control ownership or risk accountability"
                                  onClick={() => setQuickAssignItem({ ...x })}
                                >
                                  <UserPlus size={12} />
                                  <span className="qa-owner-name">{x.owner || "Assign Owner"}</span>
                                  <span className="qa-owner-action" aria-hidden="true">
                                    Reassign
                                  </span>
                                </button>
                              ) : (
                                <span>{x.owner || "Unassigned"}</span>
                              )}
                            </td>
                            <td>
                              <span className={"priority " + (x.priority || "medium").toLowerCase()}>
                                {x.priority}
                              </span>
                            </td>
                            <td>
                              <span className={"status " + (x.status || "open").toLowerCase()}>
                                {(x.status || "OPEN").replaceAll("_", " ")}
                              </span>
                            </td>
                            <td>
                              <div className="work-due-stack">
                                <span className="due">
                                  <CalendarDays size={13} />
                                  {x.dueDate || "—"}
                                </span>
                                <SlaBadge dueDate={x.dueDate} status={x.status} />
                              </div>
                            </td>
                            <td>
                              <div className="wq-action-btns">
                                <button
                                  type="button"
                                  className="mini-btn qa-mini-assign whitespace-nowrap"
                                  disabled={!editable}
                                  title={
                                    editable
                                      ? "Quick assign ownership or accountability"
                                      : "Your role cannot reassign items in this module"
                                  }
                                  onClick={() => setQuickAssignItem({ ...x })}
                                >
                                  <UserPlus size={12} /> Assign
                                </button>
                                <button
                                  type="button"
                                  className="mini-btn whitespace-nowrap"
                                  disabled={!editable}
                                  title={
                                    editable
                                      ? "Edit work item"
                                      : "Your role cannot edit items in this module"
                                  }
                                  onClick={() => setEditingWorkItem({ ...x })}
                                >
                                  <Edit3 size={12} /> Edit
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {!sortedFiltered.length && (
                        <tr>
                          <td colSpan={canCreateAnyWorkItem ? 8 : 7} className="empty">
                            <ClipboardList size={24} />
                            <b>No records found</b>
                            <small>Try another status chip, search query, or module filter.</small>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="table-footer">
                  <span>
                    Showing {sortedFiltered.length} of {items.length} work items
                  </span>
                  <span>Sorted by {sortCol} ({sortDir}) · Press ? for shortcuts</span>
                </div>
              </>
            )}

          <footer>
            <span>Hijra Bank Technology GRC · Enterprise Assurance Platform</span>
            <span>Secure · Accountable · Audit-ready</span>
          </footer>
        </div>
      </section>

      {show && canCreateAnyWorkItem && (
        <div className="overlay">
          <form
            className="modal"
            onSubmit={(e) => {
              e.preventDefault();
              void create();
            }}
          >
            <div className="modal-top">
              <div>
                <div className="eyebrow">WORK MANAGEMENT</div>
                <h2>
                  {permissions.canEditNonAuditGrc ? "Create work item" : "Create audit work item"}
                </h2>
                <p>
                  {permissions.canEditNonAuditGrc
                    ? "Assign an accountable owner, due date, and priority."
                    : "Internal Auditors can log work items in Internal Audit or NBE Audit."}
                </p>
              </div>
              <button type="button" className="iconbtn" onClick={() => setShow(false)}>
                ×
              </button>
            </div>
            <label>
              Title
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter a clear action title"
              />
            </label>
            <label>
              Description
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Remediation context, control ref, or deliverable"
              />
            </label>
            <label>
              Module
              <select value={module} onChange={(e) => setModule(e.target.value)}>
                {allowedWorkItemModules.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <div className="ia-modal-cols">
              <label>
                Owner
                <input
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  placeholder="Responsible person or team"
                />
              </label>
              <label>
                Due Date
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </label>
            </div>
            <label>
              Priority
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <div className="actions">
              <button type="button" className="secondary" onClick={() => setShow(false)}>
                Cancel
              </button>
              <button className="primary" disabled={busy}>
                {busy ? "Saving..." : "Create work item"}
              </button>
            </div>
          </form>
        </div>
      )}

      <QuickAssignModal
        item={quickAssignItem}
        suggestedOwners={Array.from(
          new Set(items.map((w) => (w.owner || "").trim()).filter(Boolean))
        )}
        apiBase={activeApiBase}
        token={token}
        onClose={() => setQuickAssignItem(null)}
        onSaved={(_, msg) => {
          setToast(msg);
          void load();
        }}
      />

      {editingWorkItem && (
        <div className="overlay">
          <form
            className="modal"
            onSubmit={(e) => {
              e.preventDefault();
              void saveEditedWorkItem();
            }}
          >
            <div className="modal-top">
              <div>
                <div className="eyebrow">UPDATE WORK ITEM</div>
                <h2>Edit action details</h2>
                <p>Update status, ownership, priority, or target remediation date.</p>
              </div>
              <button
                type="button"
                className="iconbtn"
                onClick={() => setEditingWorkItem(null)}
              >
                ×
              </button>
            </div>
            <label>
              Title
              <input
                required
                value={editingWorkItem.title}
                onChange={(e) =>
                  setEditingWorkItem({ ...editingWorkItem, title: e.target.value })
                }
              />
            </label>
            <label>
              Description
              <input
                value={editingWorkItem.description || ""}
                onChange={(e) =>
                  setEditingWorkItem({ ...editingWorkItem, description: e.target.value })
                }
              />
            </label>
            <div className="ia-modal-cols">
              <label>
                Module
                <select
                  value={editingWorkItem.module}
                  onChange={(e) =>
                    setEditingWorkItem({ ...editingWorkItem, module: e.target.value })
                  }
                >
                  {allowedWorkItemModules.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Status
                <select
                  value={editingWorkItem.status}
                  onChange={(e) =>
                    setEditingWorkItem({ ...editingWorkItem, status: e.target.value })
                  }
                >
                  <option value="OPEN">OPEN</option>
                  <option value="IN_PROGRESS">IN PROGRESS</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </label>
              <label>
                Owner
                <input
                  value={editingWorkItem.owner || ""}
                  onChange={(e) =>
                    setEditingWorkItem({ ...editingWorkItem, owner: e.target.value })
                  }
                />
              </label>
              <label>
                Due Date
                <input
                  type="date"
                  value={editingWorkItem.dueDate || ""}
                  onChange={(e) =>
                    setEditingWorkItem({ ...editingWorkItem, dueDate: e.target.value })
                  }
                />
              </label>
            </div>
            <label>
              Priority
              <select
                value={editingWorkItem.priority}
                onChange={(e) =>
                  setEditingWorkItem({ ...editingWorkItem, priority: e.target.value })
                }
              >
                {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <div className="actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setEditingWorkItem(null)}
              >
                Cancel
              </button>
              <button className="primary" disabled={busy}>
                {busy ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      <AuditReportModal
        apiBase={activeApiBase}
        token={token}
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        onNotify={(msg) => setToast(msg)}
      />

      <GlobalCommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        apiBase={activeApiBase}
        accessToken={token}
        onNavigateModule={(mod) => setActive(mod)}
        onOpenApprovals={() => setApprovalsOpen(true)}
      />

      <ApprovalsInboxModal
        open={approvalsOpen}
        onClose={() => setApprovalsOpen(false)}
        apiBase={activeApiBase}
        accessToken={token}
        currentUsername={username}
        currentRole={role}
        onPendingCountChange={(count) => setPendingApprovalsCount(count)}
      />

      <BoardPackModal
        open={boardPackOpen}
        onClose={() => setBoardPackOpen(false)}
        apiBase={activeApiBase}
        accessToken={token}
        onNotify={(msg) => setToast(msg)}
      />

      <BulkCsvImportModal
        open={csvImportOpen}
        apiBase={activeApiBase}
        token={token}
        allowedModules={allowedWorkItemModules}
        onClose={() => setCsvImportOpen(false)}
        onImported={() => {
          void load();
        }}
        onNotify={(msg) => setToast(msg)}
      />

      <ActivityLogDrawer
        open={activityOpen}
        apiBase={activeApiBase}
        token={token}
        onClose={() => setActivityOpen(false)}
      />

      <KeyboardShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      {toast && (
        <button className="toast" onClick={() => setToast("")}>
          {toast} <X size={14} />
        </button>
      )}
    </main>
  );
}

function Stat({
  icon,
  label,
  value,
  tone,
  note,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  tone: string;
  note: string;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className="stat stat-motion"
        whileHover={{ y: -3, scale: 1.022, transition: { type: "spring", stiffness: 430, damping: 24 } }}
        whileTap={{ y: -1, scale: 0.985, transition: { type: "spring", stiffness: 520, damping: 28 } }}
      >
        <span className={`stat-icon ${tone}`}>{icon}</span>
        <div className="stat-main">
          <small>{label}</small>
          <strong className="tabular-nums">
            <AnimatedCounter value={value} />
          </strong>
          <em>{note}</em>
        </div>
        <ArrowUpRight className="stat-arrow" size={16} />
      </motion.div>
    </MotionConfig>
  );
}
