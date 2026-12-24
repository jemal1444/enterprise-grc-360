"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bell,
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
  Globe2,
  KeyRound,
  Landmark,
  Layers,
  LayoutDashboard,
  ListChecks,
  LockKeyhole,
  LogOut,
  Menu,
  Network,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  CalendarClock,
  CheckSquare,
  FileSpreadsheet,
  Users,
  X,
} from "lucide-react";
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
import CyberLandscapeWorkspace from "@/components/CyberLandscapeWorkspace";
import TechnologyItGrcWorkspace from "@/components/TechnologyItGrcWorkspace";
import UserRoleAdminPanel from "@/components/UserRoleAdminPanel";
import { CYBER_LANDSCAPE_VIEW_KEY } from "@/lib/cyber-landscape-data";
import {
  IT_GRC_NAV_GROUPS,
  IT_GRC_VIEW_KEYS,
  type ItGrcViewKey,
} from "@/lib/it-grc-data";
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

const CONFIGURED_API = (process.env.NEXT_PUBLIC_API_BASE_URL || "").trim() || "/api";

function formatRoleLabel(role: GrcRole): string {
  if (role === "GRC_ADMIN") return "GRC Administrator";
  if (role === "INTERNAL_AUDITOR") return "Internal Auditor";
  return "Executive Viewer";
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

const sidebarGrcModules = modules.filter(([name]) => name !== "Internal Audit");
const PRIMARY_GRC_MODULE_NAMES = new Set([
  "Enterprise Risk",
  "Compliance",
  "Dashboards & Analytics",
  "IT Infrastructure Assessment",
]);
const primaryGrcModules = sidebarGrcModules.filter(([name]) => PRIMARY_GRC_MODULE_NAMES.has(name));
const secondaryGrcModules = sidebarGrcModules.filter(([name]) => !PRIMARY_GRC_MODULE_NAMES.has(name));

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
const PRIMARY_INTERNAL_AUDIT_KEYS = new Set<InternalAuditView>([
  "Audit Dashboard",
  "IS Audit Assessments",
  "AI Governance Framework",
  "AI Acceptable-Use Policy",
  "AI Compliance Checklist",
  "Findings Register",
]);
const primaryAuditViews = INTERNAL_AUDIT_VIEWS.filter((v) => PRIMARY_INTERNAL_AUDIT_KEYS.has(v.key));
const secondaryAuditViews = INTERNAL_AUDIT_VIEWS.filter((v) => !PRIMARY_INTERNAL_AUDIT_KEYS.has(v.key));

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

  const [items, setItems] = useState<Item[]>([]);
  const [summary, setSummary] = useState<Summary>({ workItems: 0, open: 0, inProgress: 0, closed: 0 });
  const [active, setActive] = useState("Overview");
  const [query, setQuery] = useState("");
  const [show, setShow] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [module, setModule] = useState("Internal Audit");
  const [owner, setOwner] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [dueDate, setDueDate] = useState("");
  const [editingWorkItem, setEditingWorkItem] = useState<Item | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notifContainerRef = useRef<HTMLDivElement>(null);
  const [configDraft, setConfigDraft] = useState<WorkspaceConfigRecord | null>(null);
  const [configSaving, setConfigSaving] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [showMoreAuditNav, setShowMoreAuditNav] = useState(false);
  const [showMoreGrcNav, setShowMoreGrcNav] = useState(false);
  const [showItGrcNav, setShowItGrcNav] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [toast, setToast] = useState("");
  const [analyticsStatus, setAnalyticsStatus] = useState("ALL");
  const [analyticsFilter, setAnalyticsFilter] = useState<AnalyticsFilter>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [boardPackOpen, setBoardPackOpen] = useState(false);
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
      ? "Overview"
      : active;

  const isInternalAuditView = INTERNAL_AUDIT_VIEWS.some((v) => v.key === effectiveActive);
  const isNbeAuditView = NBE_AUDIT_VIEWS.some((v) => v.key === effectiveActive);
  const isItGrcView = IT_GRC_VIEW_KEYS.has(effectiveActive);
  const isCyberLandscapeView = effectiveActive === CYBER_LANDSCAPE_VIEW_KEY;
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
        setActive(requestedView.trim());
      }
    };
    const timer = window.setTimeout(syncFromUrl, 0);
    window.addEventListener("popstate", syncFromUrl);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("popstate", syncFromUrl);
    };
  }, []);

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
            setActive("Overview");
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
    if (!notificationsOpen) return;
    const onPointerDown = (ev: MouseEvent) => {
      if (notifContainerRef.current && !notifContainerRef.current.contains(ev.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setNotificationsOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [notificationsOpen]);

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

  const alertNotifications = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    return items
      .filter((i) => {
        const st = (i.status || "OPEN").toUpperCase();
        if (st === "CLOSED") return false;
        const overdue = Boolean(i.dueDate) && String(i.dueDate) < todayStr;
        const urgent = ["CRITICAL", "HIGH"].includes((i.priority || "").toUpperCase());
        return overdue || urgent;
      })
      .slice(0, 8);
  }, [items]);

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
            description: description.trim() || "Created in GRC 360",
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
      setActive("Overview");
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

  const pct = summary.workItems ? Math.round((summary.closed / summary.workItems) * 100) : 0;

  if (checkingSession) {
    return (
      <div className="login">
        <div style={{ alignSelf: "center", justifySelf: "center", color: "#53667d", fontSize: 13 }}>
          Verifying workspace security session...
        </div>
        <div className="login-decoration">
          <div className="orb orb1" />
          <div className="orb orb2" />
          <div className="login-copy">
            <b>Govern with confidence.</b>
            <span>Measure risk. Prove control. Improve continuously.</span>
          </div>
        </div>
      </div>
    );
  }

  if (!logged && setupRequired) {
    return (
      <div className="login">
        <form onSubmit={bootstrapSecurity} className="setup-form">
          <div className="login-mark">
            <KeyRound size={30} />
          </div>
          <div className="eyebrow">FIRST-RUN SECURITY INITIALIZATION</div>
          <h1>
            GRC <span>360</span>
          </h1>
          <p>
            Configure your primary <b>GRC Administrator</b> and optional <b>Internal Auditor</b>{" "}
            accounts to activate role-based access control.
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

          {error && <div className="error">{error}</div>}
          <button className="primary full" disabled={bootstrapping}>
            {bootstrapping ? "Initializing accounts..." : "Initialize workspace security"}{" "}
            <ArrowUpRight size={16} />
          </button>
          <small>
            Passwords are encrypted with salted scrypt hashing. Additional users can be added later
            in User &amp; Role Management.
          </small>
        </form>
        <div className="login-decoration">
          <div className="orb orb1" />
          <div className="orb orb2" />
          <div className="login-copy">
            <b>Role-scoped bank assurance.</b>
            <span>
              Executive visibility for leadership. Independent audit independence for Internal
              Audit. Full governance control for GRC Administrators.
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (!logged) {
    return (
      <div className="login">
        <form onSubmit={login}>
          <div className="login-mark">
            <ShieldCheck size={32} />
          </div>
          <div className="eyebrow">ENTERPRISE ASSURANCE PLATFORM</div>
          <h1>
            GRC <span>360</span>
          </h1>
          <p>One connected workspace for governance, risk, compliance and assurance.</p>
          <label>
            Username
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              suppressHydrationWarning
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              suppressHydrationWarning
              required
            />
          </label>
          {error && <div className="error">{error}</div>}
          <button className="primary full" disabled={loggingIn} suppressHydrationWarning>
            {loggingIn ? "Signing in..." : "Sign in securely"} <ArrowUpRight size={16} />
          </button>
          <small>
            Sign in with your assigned Hijra Bank GRC username and password. Contact your GRC
            Administrator for role access or password resets.
          </small>
        </form>
        <div className="login-decoration">
          <div className="orb orb1" />
          <div className="orb orb2" />
          <div className="login-copy">
            <b>Govern with confidence.</b>
            <span>Measure risk. Prove control. Improve continuously.</span>
          </div>
        </div>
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
    effectiveActive !== "Overview" &&
    effectiveActive !== "SLA & Deadlines" &&
    effectiveActive !== "User & Role Management" &&
    effectiveActive !== "Configuration";

  return (
    <main className="shell">
      {mobileNav && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileNav(false)}
          aria-hidden="true"
        />
      )}
      <aside className={`sidebar ${mobileNav ? "mobile-open" : ""}`}>
        <div className="brand">
          <div className="brandmark">
            <ShieldCheck />
          </div>
          <div>
            <b>
              GRC <span>360</span>
            </b>
            <small>ENTERPRISE ASSURANCE</small>
          </div>
          <button className="mobile-close" onClick={() => setMobileNav(false)}>
            <X />
          </button>
        </div>

        <div className="org">
          <Landmark size={17} /> Hijra Bank · GRC Workspace
        </div>

        <div className="sidebar-scroll">
        <div className="navlabel">WORKSPACE</div>
        <button
          title="Executive Dashboard"
          className={effectiveActive === "Overview" ? "nav active" : "nav"}
          onClick={() => {
            setActive("Overview");
            setMobileNav(false);
          }}
        >
          <LayoutDashboard /> Executive Dashboard
        </button>
        <Link
          href="/grc-catalog"
          title="IFB Control Catalog"
          className="nav"
          style={{ textDecoration: "none" }}
          onClick={() => setMobileNav(false)}
        >
          <BookOpenCheck /> IFB Control Catalog
        </Link>
        <button
          title="Workflow Center"
          className={effectiveActive === "Workflow Center" ? "nav active" : "nav"}
          onClick={() => {
            setActive("Workflow Center");
            setMobileNav(false);
          }}
        >
          <Layers /> Workflow Center
        </button>
        <button
          title="SLA & Deadlines"
          className={effectiveActive === "SLA & Deadlines" ? "nav active" : "nav"}
          onClick={() => {
            setActive("SLA & Deadlines");
            setMobileNav(false);
          }}
        >
          <CalendarClock /> SLA &amp; Deadlines
        </button>

        <div className="navlabel">AUDIT &amp; ASSURANCE</div>
        {primaryAuditViews.map(({ key, icon: Icon }) => (
          <button
            key={key}
            title={key}
            className={effectiveActive === key ? "nav active" : "nav"}
            onClick={() => {
              setActive(key);
              setMobileNav(false);
            }}
          >
            <Icon /> {key}
          </button>
        ))}
        <button
          title="NBE Audit Checklist"
          className={effectiveActive === "NBE Audit Checklist" ? "nav active" : "nav"}
          onClick={() => {
            setActive("NBE Audit Checklist");
            setMobileNav(false);
          }}
        >
          <FileCheck2 /> NBE Audit Checklist
        </button>

        {(() => {
          const secondaryAuditActive =
            secondaryAuditViews.some((v) => v.key === effectiveActive) ||
            effectiveActive === "NBE Follow-up Tracker";
          const auditExpanded = showMoreAuditNav || secondaryAuditActive;
          return (
            <>
              <button
                type="button"
                title="More Audit Views"
                className="nav-collapse-btn"
                onClick={() => setShowMoreAuditNav((prev) => !prev)}
                aria-expanded={auditExpanded}
              >
                <span className="nav-collapse-left">
                  {auditExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <span>More Audit Views</span>
                </span>
                <span className="nav-collapse-count">{secondaryAuditViews.length + 1}</span>
              </button>
              {auditExpanded && (
                <div className="nav-sub-group">
                  {secondaryAuditViews.map(({ key, icon: Icon }) => (
                    <button
                      key={key}
                      title={key}
                      className={effectiveActive === key ? "nav nav-sub active" : "nav nav-sub"}
                      onClick={() => {
                        setActive(key);
                        setMobileNav(false);
                      }}
                    >
                      <Icon /> {key}
                    </button>
                  ))}
                  <button
                    title="NBE Follow-up Tracker"
                    className={
                      effectiveActive === "NBE Follow-up Tracker"
                        ? "nav nav-sub active"
                        : "nav nav-sub"
                    }
                    onClick={() => {
                      setActive("NBE Follow-up Tracker");
                      setMobileNav(false);
                    }}
                  >
                    <ClipboardList /> NBE Follow-up Tracker
                  </button>
                </div>
              )}
            </>
          );
        })()}

        <div className="navlabel">GRC MODULES</div>
        {primaryGrcModules.map(([n]) => {
          const origIdx = modules.findIndex(([m]) => m === n);
          const Icon = iconSet[origIdx >= 0 ? origIdx : 0];
          return (
            <button
              key={n}
              title={n}
              className={effectiveActive === n ? "nav active" : "nav"}
              onClick={() => {
                setActive(n);
                setMobileNav(false);
              }}
            >
              <Icon />
              {n}
            </button>
          );
        })}

        {(() => {
          const secondaryGrcActive = secondaryGrcModules.some(([n]) => n === effectiveActive);
          const grcExpanded = showMoreGrcNav || secondaryGrcActive;
          return (
            <>
              <button
                type="button"
                title="More GRC Modules"
                className="nav-collapse-btn"
                onClick={() => setShowMoreGrcNav((prev) => !prev)}
                aria-expanded={grcExpanded}
              >
                <span className="nav-collapse-left">
                  {grcExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <span>More GRC Modules</span>
                </span>
                <span className="nav-collapse-count">{secondaryGrcModules.length}</span>
              </button>
              {grcExpanded && (
                <div className="nav-sub-group">
                  {secondaryGrcModules.map(([n]) => {
                    const origIdx = modules.findIndex(([m]) => m === n);
                    const Icon = iconSet[origIdx >= 0 ? origIdx : 0];
                    return (
                      <button
                        key={n}
                        title={n}
                        className={effectiveActive === n ? "nav nav-sub active" : "nav nav-sub"}
                        onClick={() => {
                          setActive(n);
                          setMobileNav(false);
                        }}
                      >
                        <Icon />
                        {n}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          );
        })()}

        <div className="navlabel">TECHNOLOGY IT GRC 360</div>
        <button
          title="Technology GRC Dashboard"
          className={effectiveActive === "IT GRC Dashboard" ? "nav active" : "nav"}
          onClick={() => {
            setActive("IT GRC Dashboard");
            setShowItGrcNav(true);
            setMobileNav(false);
          }}
        >
          <Cpu /> Technology GRC 360
        </button>
        <button
          title="Cybersecurity Landscape 2027"
          className={isCyberLandscapeView ? "nav active" : "nav"}
          onClick={() => {
            setActive(CYBER_LANDSCAPE_VIEW_KEY);
            setMobileNav(false);
          }}
        >
          <ShieldCheck /> Cyber Landscape 2027
        </button>
        {(() => {
          const itExpanded = showItGrcNav || isItGrcView;
          const totalItems = IT_GRC_NAV_GROUPS.reduce((s, g) => s + g.items.length, 0);
          return (
            <>
              <button
                type="button"
                title="All IT GRC Modules"
                className="nav-collapse-btn"
                onClick={() => setShowItGrcNav((prev) => !prev)}
                aria-expanded={itExpanded}
              >
                <span className="nav-collapse-left">
                  {itExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <span>8 Domains · 20 Modules</span>
                </span>
                <span className="nav-collapse-count">{totalItems}</span>
              </button>
              {itExpanded && (
                <div className="nav-sub-group" style={{ gap: 2 }}>
                  {IT_GRC_NAV_GROUPS.map((grp) => (
                    <div key={grp.domain} style={{ display: "grid", gap: 1, marginTop: 4 }}>
                      <div
                        style={{
                          fontSize: 9,
                          fontWeight: 800,
                          letterSpacing: "0.08em",
                          color: "rgba(148, 163, 184, 0.85)",
                          padding: "3px 12px 1px",
                        }}
                      >
                        {grp.label}
                      </div>
                      {grp.items.map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          title={item.label}
                          className={
                            effectiveActive === item.key ? "nav nav-sub active" : "nav nav-sub"
                          }
                          onClick={() => {
                            setActive(item.key);
                            setMobileNav(false);
                          }}
                        >
                          <ChevronRight size={12} /> {item.label}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </>
          );
        })()}

        {permissions.canManageUsersAndConfig && (
          <>
            <div className="navlabel navlabel-bottom">ADMINISTRATION</div>
            <button
              title="User & Role Management"
              className={effectiveActive === "User & Role Management" ? "nav active" : "nav"}
              onClick={() => {
                setActive("User & Role Management");
                setMobileNav(false);
              }}
            >
              <Users /> User &amp; Role Management
            </button>
            <button
              title="Configuration"
              className={effectiveActive === "Configuration" ? "nav active" : "nav"}
              onClick={() => {
                setActive("Configuration");
                setMobileNav(false);
              }}
            >
              <Settings /> Configuration
            </button>
          </>
        )}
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
            <span>
              {isInternalAuditView
                ? "Internal Audit"
                : isNbeAuditView
                ? "NBE Audit"
                : isItGrcView
                ? "Technology IT GRC 360"
                : isCyberLandscapeView
                ? "Cybersecurity Landscape"
                : effectiveActive === "User & Role Management" || effectiveActive === "Configuration"
                ? "Administration"
                : "Workspace"}
            </span>
            <ChevronRight size={14} />
            <b>{effectiveActive}</b>
          </div>
          <div className="headright">
            <span
              className={
                role === "GRC_ADMIN"
                  ? "rbac-role-badge admin"
                  : role === "INTERNAL_AUDITOR"
                  ? "rbac-role-badge auditor"
                  : "rbac-role-badge viewer"
              }
            >
              {formatRoleLabel(role)}
            </span>
            <span className="secure">
              <i /> Secure session
            </span>
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              title="Global Command Search (Ctrl+K)"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                height: 32,
                padding: "0 10px",
                borderRadius: 8,
                border: "1px solid #d5dfea",
                background: "#f8fafc",
                color: "#334155",
                fontSize: 11.5,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Search size={14} />
              <span>Search</span>
              <kbd
                style={{
                  fontSize: 9.5,
                  color: "#64748b",
                  background: "#fff",
                  border: "1px solid #e2e8f0",
                  borderRadius: 4,
                  padding: "1px 4px",
                }}
              >
                ⌘K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setApprovalsOpen(true)}
              title="Maker/Checker Approvals Inbox"
              style={{
                position: "relative",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                height: 32,
                padding: "0 10px",
                borderRadius: 8,
                border: pendingApprovalsCount > 0 ? "1px solid #fcd34d" : "1px solid #d5dfea",
                background: pendingApprovalsCount > 0 ? "#fffbeb" : "#f8fafc",
                color: pendingApprovalsCount > 0 ? "#92400e" : "#334155",
                fontSize: 11.5,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <CheckSquare size={14} />
              <span>Approvals</span>
              {pendingApprovalsCount > 0 && (
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    padding: "1px 5px",
                    borderRadius: 99,
                    background: "#d97706",
                    color: "#fff",
                    lineHeight: 1.2,
                  }}
                >
                  {pendingApprovalsCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setBoardPackOpen(true)}
              title="Open Unified Executive Board Pack (PDF / Excel)"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                height: 32,
                padding: "0 10px",
                borderRadius: 8,
                border: "1px solid #0f766e",
                background: "#0f766e",
                color: "#fff",
                fontSize: 11.5,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <FileSpreadsheet size={14} />
              <span>Board Pack</span>
            </button>
            <button className="iconbtn" title="Refresh" onClick={load}>
              <RefreshCw size={17} />
            </button>
            <div ref={notifContainerRef} style={{ position: "relative" }}>
              <button
                type="button"
                className="iconbtn"
                title="Notifications"
                aria-expanded={notificationsOpen}
                onClick={() => setNotificationsOpen((prev) => !prev)}
              >
                <Bell size={18} />
                {alertNotifications.length > 0 && <i className="notification-dot" />}
              </button>
              {notificationsOpen && (
                <div
                  className="panel"
                  style={{
                    position: "absolute",
                    right: 0,
                    top: "calc(100% + 8px)",
                    width: 340,
                    zIndex: 40,
                    boxShadow: "0 18px 42px #10243b28",
                    padding: 14,
                  }}
                >
                  <div className="panel-head" style={{ marginBottom: 8 }}>
                    <div>
                      <h3>Priority &amp; Overdue SLA Alerts</h3>
                      <p className="tabular-nums">
                        {alertNotifications.length} urgent/overdue actions · {pendingApprovalsCount} pending approvals
                      </p>
                    </div>
                    <button
                      type="button"
                      className="iconbtn"
                      onClick={() => setNotificationsOpen(false)}
                    >
                      <X size={14} />
                    </button>
                  </div>
                  {alertNotifications.length === 0 ? (
                    <div className="muted" style={{ padding: "12px 0" }}>
                      No urgent or overdue items right now.
                    </div>
                  ) : (
                    <div style={{ display: "grid", gap: 7, maxHeight: 290, overflow: "auto" }}>
                      {alertNotifications.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setNotificationsOpen(false);
                            if (canEditWorkItem(item)) {
                              setEditingWorkItem({ ...item });
                            } else {
                              setActive(item.module === "Internal Audit" ? "Audit Dashboard" : item.module);
                            }
                          }}
                          style={{
                            textAlign: "left",
                            border: "1px solid #edf1f6",
                            borderRadius: 8,
                            padding: "8px 10px",
                            background: "#fafbfd",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                            <b style={{ fontSize: 10, color: "#182e4b" }}>{item.title}</b>
                            <span className={"priority " + (item.priority || "medium").toLowerCase()}>
                              {item.priority}
                            </span>
                          </div>
                          <small className="ia-sub">
                            {item.module} · Due {item.dueDate || "—"}
                          </small>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="avatar">{avatarInitials}</div>
          </div>
        </header>

        <div className="page">
          {!isInternalAuditView && !isNbeAuditView && !isItGrcView && !isCyberLandscapeView && effectiveActive !== "Overview" && effectiveActive !== "SLA & Deadlines" && (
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
                  <button className="secondary" onClick={() => setReportOpen(true)}>
                    <Download size={16} /> Export report
                  </button>
                  {canCreateAnyWorkItem &&
                    effectiveActive !== "User & Role Management" &&
                    effectiveActive !== "Configuration" && (
                      <button className="primary" onClick={openWorkItemModal}>
                        <Plus size={16} />{" "}
                        {permissions.canEditNonAuditGrc ? "New work item" : "New audit work item"}
                      </button>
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
                data={dashboardData}
                loading={dashboardLoading}
                filters={dashboardFilters}
                onFiltersChange={setDashboardFilters}
                onNavigateModule={(mod) => setActive(mod)}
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
                    onClick={() => {
                      setShowItGrcNav(true);
                      setActive("IT GRC Dashboard");
                    }}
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
              canEdit={permissions.canEditNonAuditGrc || permissions.canEditAudit}
              onNavigate={(target) => setActive(target)}
              onOpenApprovals={() => setApprovalsOpen(true)}
              onNotify={(msg) => setToast(msg)}
            />
          )}

          {isCyberLandscapeView && (
            <CyberLandscapeWorkspace
              apiBase={activeApiBase}
              token={token}
              canEdit={permissions.canEditNonAuditGrc || permissions.canEditAudit}
              onNavigate={(target) => {
                if (target === "IT GRC Dashboard") setShowItGrcNav(true);
                setActive(target);
              }}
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
              canEdit={permissions.canEditNonAuditGrc}
              onNotify={(msg) => setToast(msg)}
              onRefreshParent={load}
            />
          )}

          {effectiveActive === "Enterprise Risk" && (
            <EnterpriseRiskMatrix
              apiBase={activeApiBase}
              token={token}
              canEdit={permissions.canEditNonAuditGrc}
              onNotify={(msg) => setToast(msg)}
            />
          )}

          {effectiveActive === "Control Management" && (
            <div style={{ marginBottom: 22 }}>
              <IfbGrcCatalog
                apiBase={activeApiBase}
                token={token}
                username={username}
                canEdit={permissions.canEditNonAuditGrc}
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
                        setAnalyticsFilter(null);
                        setAnalyticsStatus("ALL");
                      }}
                    >
                      <Filter size={15} /> Clear
                    </button>
                  </div>
                </div>
                <div
                  className={
                    effectiveActive === "Enterprise Risk"
                      ? "tablewrap enterprise-risk-queue"
                      : "tablewrap"
                  }
                >
                  <table>
                    <thead>
                      <tr>
                        <th>WORK ITEM</th>
                        <th>MODULE</th>
                        <th>OWNER</th>
                        <th>PRIORITY</th>
                        <th>STATUS</th>
                        <th>DUE DATE</th>
                        <th>ACTION</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((x) => {
                        const editable = canEditWorkItem(x);
                        return (
                          <tr key={x.id}>
                            <td>
                              <div className="work-title">
                                <span className="work-dot" />
                                <div>
                                  <b>{x.title}</b>
                                  <small>{x.description}</small>
                                </div>
                              </div>
                            </td>
                            <td>{x.module}</td>
                            <td>{x.owner || "Unassigned"}</td>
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
                              <span className="due">
                                <CalendarDays size={13} />
                                {x.dueDate || "—"}
                              </span>
                            </td>
                            <td>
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
                            </td>
                          </tr>
                        );
                      })}
                      {!filtered.length && (
                        <tr>
                          <td colSpan={7} className="empty">
                            <ClipboardList size={24} />
                            <b>No records found</b>
                            <small>Try another search or review module filters.</small>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="table-footer">
                  <span>
                    Showing {filtered.length} of {items.length} work items
                  </span>
                  <span>Updated from live GRC API</span>
                </div>
              </>
            )}

          <footer>
            <span>GRC 360 · Enterprise Governance, Risk &amp; Compliance</span>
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
    <div className="stat">
      <span className={`stat-icon ${tone}`}>{icon}</span>
      <div className="stat-main">
        <small>{label}</small>
        <strong className="tabular-nums">{value.toLocaleString()}</strong>
        <em>{note}</em>
      </div>
      <ArrowUpRight className="stat-arrow" size={16} />
    </div>
  );
}
