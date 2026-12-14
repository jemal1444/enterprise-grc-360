"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  Database,
  Download,
  FileCheck2,
  FileText,
  Filter,
  Globe2,
  Landmark,
  Layers,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Menu,
  Network,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Target,
  Users,
  X,
} from "lucide-react";
import AnalyticsCharts, { AnalyticsFilter } from "@/components/AnalyticsCharts";
import AuditReportModal from "@/components/AuditReportModal";
import EnterpriseRiskMatrix from "@/components/EnterpriseRiskMatrix";
import InternalAuditWorkspace, { InternalAuditView } from "@/components/InternalAuditWorkspace";
import NbeAuditWorkspace, { NbeAuditView } from "@/components/NbeAuditWorkspace";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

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

const INTERNAL_AUDIT_VIEWS: Array<{ key: InternalAuditView; icon: typeof LayoutDashboard }> = [
  { key: "Audit Dashboard", icon: LayoutDashboard },
  { key: "Audit Plan & Universe", icon: Globe2 },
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
type InfraDomain = { id: number; code: string; name: string; description: string; control_count: number };

export default function Home() {
  const [token, setToken] = useState("");
  const [refresh, setRefresh] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [logged, setLogged] = useState(false);
  const [error, setError] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [summary, setSummary] = useState<Summary>({ workItems: 0, open: 0, inProgress: 0, closed: 0 });
  const [active, setActive] = useState("Overview");
  const [query, setQuery] = useState("");
  const [show, setShow] = useState(false);
  const [title, setTitle] = useState("");
  const [module, setModule] = useState("Internal Audit");
  const [owner, setOwner] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [mobileNav, setMobileNav] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [toast, setToast] = useState("");
  const [infraDomains, setInfraDomains] = useState<InfraDomain[]>([]);
  const [analyticsStatus, setAnalyticsStatus] = useState("ALL");
  const [analyticsFilter, setAnalyticsFilter] = useState<AnalyticsFilter>(null);
  const [reportOpen, setReportOpen] = useState(false);

  const isInternalAuditView = INTERNAL_AUDIT_VIEWS.some((v) => v.key === active);
  const isNbeAuditView = NBE_AUDIT_VIEWS.some((v) => v.key === active);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoggingIn(true);

    const endpoints = API !== "/api" ? [`${API}/auth/login`, "/api/auth/login"] : ["/api/auth/login"];
    let lastError = "Unable to reach authentication service. Please try again.";

    try {
      for (const endpoint of endpoints) {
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
              throw new Error(
                errBody?.message || "Login failed. Check credentials or account status."
              );
            }
            const d = await r.json();
            setToken(d.accessToken);
            setRefresh(d.refreshToken);
            setLogged(true);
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
    if (!token) return;
    try {
      const [a, b] = await Promise.all([
        fetch(API + "/work-items", { headers: { Authorization: "Bearer " + token } }),
        fetch(API + "/dashboard/executive", { headers: { Authorization: "Bearer " + token } }),
      ]);
      if (a.ok) setItems(await a.json());
      if (b.ok) {
        const s = await b.json();
        setSummary({
          workItems: s.workItems || 0,
          open: s.open || 0,
          inProgress: s.inProgress || 0,
          closed: s.closed || 0,
        });
      }
    } catch {
      setToast("Unable to reach the GRC API");
    }
  }, [token]);

  useEffect(() => {
    const id = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(id);
  }, [load]);

  useEffect(() => {
    if (token && active === "IT Infrastructure Assessment") {
      fetch(API + "/infrastructure/domains", { headers: { Authorization: "Bearer " + token } })
        .then((r) => (r.ok ? r.json() : []))
        .then(setInfraDomains)
        .catch(() => setInfraDomains([]));
    }
  }, [token, active]);

  async function create() {
    setBusy(true);
    try {
      const r = await fetch(API + "/work-items", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({
          module,
          title,
          owner,
          priority,
          status: "OPEN",
          description: "Created in GRC 360",
        }),
      });
      if (!r.ok) throw new Error("Could not create work item");
      setShow(false);
      setTitle("");
      setToast("Work item created");
      await load();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      await fetch(API + "/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ refreshToken: refresh }),
      });
    } finally {
      setToken("");
      setRefresh("");
      setLogged(false);
      setItems([]);
      setSummary({ workItems: 0, open: 0, inProgress: 0, closed: 0 });
    }
  }

  const filtered = useMemo(
    () =>
      items.filter((i) => {
        if (active === "Dashboards & Analytics") {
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
              (i.module?.trim() || "General") !== analyticsFilter.value
            ) {
              return false;
            }
          }
        } else if (
          active !== "Overview" &&
          active !== "Workflow Center" &&
          !i.module.toLowerCase().includes(active.toLowerCase().split(" ")[0])
        ) {
          return false;
        }
        return `${i.title} ${i.module} ${i.owner || ""}`.toLowerCase().includes(query.toLowerCase());
      }),
    [items, active, query, analyticsStatus, analyticsFilter]
  );

  const pct = summary.workItems ? Math.round((summary.closed / summary.workItems) * 100) : 0;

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
            Preview workspace: enter any non-empty username &amp; password (e.g., admin / admin123).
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

  return (
    <main className="shell">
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

        <div className="navlabel">WORKSPACE</div>
        <button
          className={active === "Overview" ? "nav active" : "nav"}
          onClick={() => {
            setActive("Overview");
            setMobileNav(false);
          }}
        >
          <LayoutDashboard /> Executive Overview
        </button>
        <button
          className={active === "Workflow Center" ? "nav active" : "nav"}
          onClick={() => {
            setActive("Workflow Center");
            setMobileNav(false);
          }}
        >
          <Layers /> Workflow Center
        </button>

        <div className="navlabel">INTERNAL AUDIT</div>
        {INTERNAL_AUDIT_VIEWS.map(({ key, icon: Icon }) => (
          <button
            key={key}
            className={active === key ? "nav active" : "nav"}
            onClick={() => {
              setActive(key);
              setMobileNav(false);
            }}
          >
            <Icon /> {key}
          </button>
        ))}

        <div className="navlabel">NBE AUDIT</div>
        {NBE_AUDIT_VIEWS.map(({ key, icon: Icon }) => (
          <button
            key={key}
            className={active === key ? "nav active" : "nav"}
            onClick={() => {
              setActive(key);
              setMobileNav(false);
            }}
          >
            <Icon /> {key}
          </button>
        ))}

        <div className="navlabel">GRC MODULES</div>
        {sidebarGrcModules.map(([n]) => {
          const origIdx = modules.findIndex(([m]) => m === n);
          const Icon = iconSet[origIdx >= 0 ? origIdx : 0];
          return (
            <button
              key={n}
              className={active === n ? "nav active" : "nav"}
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

        <div className="navlabel navlabel-bottom">ADMINISTRATION</div>
        <button
          className={active === "User & Role Management" ? "nav active" : "nav"}
          onClick={() => {
            setActive("User & Role Management");
            setMobileNav(false);
          }}
        >
          <Users /> User &amp; Role Management
        </button>
        <button
          className={active === "Configuration" ? "nav active" : "nav"}
          onClick={() => {
            setActive("Configuration");
            setMobileNav(false);
          }}
        >
          <Settings /> Configuration
        </button>

        <div className="navbottom">
          <div className="support-card">
            <div className="support-icon">
              <ShieldCheck size={17} />
            </div>
            <b>Assurance, always on</b>
            <small>Connected risk and audit operations</small>
          </div>
          <button className="nav" onClick={logout}>
            <LogOut /> Sign out
          </button>
          <div className="profile">
            <div className="avatar">{username.slice(0, 2).toUpperCase()}</div>
            <div>
              <b>{username}</b>
              <small>GRC user</small>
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
            <span>{isInternalAuditView ? "Internal Audit" : isNbeAuditView ? "NBE Audit" : "Workspace"}</span>
            <ChevronRight size={14} />
            <b>{active}</b>
          </div>
          <div className="headright">
            <span className="secure">
              <i /> Secure session
            </span>
            <button className="iconbtn" title="Refresh" onClick={load}>
              <RefreshCw size={17} />
            </button>
            <button className="iconbtn" title="Notifications">
              <Bell size={18} />
              <i className="notification-dot" />
            </button>
            <div className="avatar">{username.slice(0, 2).toUpperCase()}</div>
          </div>
        </header>

        <div className="page">
          {!isInternalAuditView && !isNbeAuditView && (
            <>
              <div className="welcome">
                <div>
                  <div className="eyebrow">
                    GOVERNANCE <i /> RISK <i /> COMPLIANCE <i /> ASSURANCE
                  </div>
                  <h1>
                    {active === "Overview" ? "Good day, " + username : active}
                    <span className="title-dot">.</span>
                  </h1>
                  <p>
                    {active === "Overview"
                      ? "Here is your enterprise risk and assurance position at a glance."
                      : "Manage records, ownership, evidence and continuous improvement."}
                  </p>
                </div>
                <div className="welcome-actions">
                  <button className="secondary" onClick={() => setReportOpen(true)}>
                    <Download size={16} /> Export report
                  </button>
                  <button className="primary" onClick={() => setShow(true)}>
                    <Plus size={16} /> New work item
                  </button>
                </div>
              </div>

              {active === "Overview" && (
                <div className="hero-strip">
                  <div className="hero-text">
                    <div className="hero-label">
                      <ShieldCheck size={14} /> ENTERPRISE ASSURANCE
                    </div>
                    <h2>
                      See risk clearly.
                      <br />
                      <em>Act with confidence.</em>
                    </h2>
                    <p>
                      Bring policies, controls, audit findings and remediation into one accountable
                      operating model.
                    </p>
                    <div className="hero-foot">
                      <span>
                        <CheckCircle2 size={14} /> Unified oversight
                      </span>
                      <span>
                        <Activity size={14} /> Continuous monitoring
                      </span>
                    </div>
                  </div>
                  <div className="hero-art">
                    <div className="hero-ring ring-a" />
                    <div className="hero-ring ring-b" />
                    <div className="hero-shield">
                      <ShieldCheck size={62} />
                    </div>
                    <div className="floating-card fc-one">
                      <span className="float-icon purple">
                        <Target size={16} />
                      </span>
                      <div>
                        <b>Risk visibility</b>
                        <small>Enterprise-wide</small>
                      </div>
                    </div>
                    <div className="floating-card fc-two">
                      <span className="float-icon green">
                        <FileCheck2 size={16} />
                      </span>
                      <div>
                        <b>Control assurance</b>
                        <small>Evidence-led</small>
                      </div>
                    </div>
                  </div>
                </div>
              )}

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
            </>
          )}

          {active === "Overview" && (
            <>
              <div className="section-heading">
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

              <div className="insight-grid">
                <div className="panel assurance-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Work item health</h3>
                      <p>Current portfolio status</p>
                    </div>
                    <span className="panel-icon">
                      <BarChart3 size={17} />
                    </span>
                  </div>
                  <div className="health-body">
                    <div
                      className="donut"
                      style={{ "--progress": `${pct}%` } as React.CSSProperties}
                    >
                      <div>
                        <strong>{pct}%</strong>
                        <small>Closed</small>
                      </div>
                    </div>
                    <div className="legend">
                      <Legend color="#7b61d1" label="Open" value={summary.open} />
                      <Legend color="#4c91d7" label="In progress" value={summary.inProgress} />
                      <Legend color="#25a47e" label="Closed" value={summary.closed} />
                    </div>
                  </div>
                  <div className="panel-foot">
                    <span>Portfolio completion</span>
                    <b>{pct}%</b>
                  </div>
                  <div className="progress">
                    <i style={{ width: pct + "%" }} />
                  </div>
                </div>

                <div className="panel priorities-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Priority attention</h3>
                      <p>High and critical work items</p>
                    </div>
                    <span className="panel-icon orange">
                      <ShieldAlert size={17} />
                    </span>
                  </div>
                  <div className="priority-total">
                    {
                      items.filter(
                        (x) =>
                          ["HIGH", "CRITICAL"].includes((x.priority || "").toUpperCase()) &&
                          x.status !== "CLOSED"
                      ).length
                    }
                    <small>active priority items</small>
                  </div>
                  <div className="priority-bars">
                    <PriorityBar
                      label="Critical"
                      value={
                        items.filter((x) => x.priority === "CRITICAL" && x.status !== "CLOSED")
                          .length
                      }
                      max={Math.max(1, items.length)}
                      color="#e35d68"
                    />
                    <PriorityBar
                      label="High"
                      value={
                        items.filter((x) => x.priority === "HIGH" && x.status !== "CLOSED").length
                      }
                      max={Math.max(1, items.length)}
                      color="#e9a23b"
                    />
                    <PriorityBar
                      label="Medium"
                      value={
                        items.filter((x) => x.priority === "MEDIUM" && x.status !== "CLOSED").length
                      }
                      max={Math.max(1, items.length)}
                      color="#4d91d6"
                    />
                  </div>
                </div>

                <div className="panel quick-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Quick actions</h3>
                      <p>Start common GRC activities</p>
                    </div>
                    <span className="panel-icon teal">
                      <Activity size={17} />
                    </span>
                  </div>
                  <button onClick={() => setActive("Audit Dashboard")}>
                    <LayoutDashboard size={17} /> Internal Audit Dashboard{" "}
                    <ChevronRight size={15} />
                  </button>
                  <button onClick={() => setActive("NBE Audit Checklist")}>
                    <FileCheck2 size={17} /> NBE Audit Checklist <ChevronRight size={15} />
                  </button>
                  <button onClick={() => setActive("IT Infrastructure Assessment")}>
                    <Network size={17} /> Infrastructure assessment <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            </>
          )}

          {isInternalAuditView && (
            <InternalAuditWorkspace
              view={active as InternalAuditView}
              apiBase={API}
              token={token}
              username={username}
              onNavigate={setActive}
              onOpenReport={() => setReportOpen(true)}
              onNotify={(msg) => setToast(msg)}
              onRefreshParent={load}
            />
          )}

          {isNbeAuditView && (
            <NbeAuditWorkspace
              view={active as NbeAuditView}
              apiBase={API}
              token={token}
              username={username}
              onNotify={(msg) => setToast(msg)}
              onRefreshParent={load}
            />
          )}

          {active === "Dashboards & Analytics" && (
            <AnalyticsCharts
              items={items}
              statusFilter={analyticsStatus}
              onStatusFilterChange={setAnalyticsStatus}
              activeFilter={analyticsFilter}
              onSelectFilter={setAnalyticsFilter}
              onNewWorkItem={() => setShow(true)}
            />
          )}

          {active === "IT Infrastructure Assessment" && (
            <div className="ops-card infra-card">
              <div className="ops-title">
                <span className="ops-icon infra">
                  <Network />
                </span>
                <div>
                  <b>Infrastructure assessment domains</b>
                  <small>
                    Six assessment domains · control catalogue is configurable through import and
                    administration
                  </small>
                </div>
              </div>
              <div className="infra-grid">
                {infraDomains.map((d, i) => (
                  <div className="infra-domain" key={d.id}>
                    <span>{String(i + 1).padStart(2, "0")}</span>
                    <b>{d.name}</b>
                    <small>{d.description}</small>
                    <em>{d.control_count} controls configured</em>
                  </div>
                ))}
              </div>
              <p className="muted">
                The 371-control workbook must be imported and validated against the bank&apos;s
                approved assessment catalogue; no sample controls are represented as approved
                controls.
              </p>
            </div>
          )}

          {active === "Enterprise Risk" && (
            <EnterpriseRiskMatrix
              apiBase={API}
              token={token}
              onNotify={(msg) => setToast(msg)}
            />
          )}

          {(active === "User & Role Management" || active === "Configuration") && (
            <div className="panel" style={{ marginBottom: 20 }}>
              <div className="panel-head">
                <div>
                  <h3>{active}</h3>
                  <p>Workspace governance roles, audit retention and session policies.</p>
                </div>
              </div>
              <div className="ia-rating-grid" style={{ marginTop: 12 }}>
                <div className="ia-rating-cell">
                  <small>Active Operator</small>
                  <b>{username}</b>
                </div>
                <div className="ia-rating-cell">
                  <small>Audit &amp; NBE Permissions</small>
                  <b>Full Assurance Access</b>
                </div>
                <div className="ia-rating-cell">
                  <small>Environment Mode</small>
                  <b>Connected Workspace</b>
                </div>
              </div>
            </div>
          )}

          {!isInternalAuditView && !isNbeAuditView && (
            <>
              <div className="listhead">
                <div>
                  <h2>
                    {active === "Overview" ||
                    active === "Dashboards & Analytics" ||
                    active === "Workflow Center"
                      ? "Action and follow-up queue"
                      : active + " work queue"}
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
                  active === "Enterprise Risk" ? "tablewrap enterprise-risk-queue" : "tablewrap"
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
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((x) => (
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
                      </tr>
                    ))}
                    {!filtered.length && (
                      <tr>
                        <td colSpan={6} className="empty">
                          <ClipboardList size={24} />
                          <b>No records found</b>
                          <small>Try another search or create a new work item.</small>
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

      {show && (
        <div className="overlay">
          <form
            className="modal"
            onSubmit={(e) => {
              e.preventDefault();
              create();
            }}
          >
            <div className="modal-top">
              <div>
                <div className="eyebrow">WORK MANAGEMENT</div>
                <h2>Create work item</h2>
                <p>Assign an accountable owner and priority.</p>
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
              Module
              <select value={module} onChange={(e) => setModule(e.target.value)}>
                {modules.map(([n]) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              Owner
              <input
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                placeholder="Responsible person or team"
              />
            </label>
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

      <AuditReportModal
        apiBase={API}
        token={token}
        open={reportOpen}
        onClose={() => setReportOpen(false)}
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
        <strong>{value.toLocaleString()}</strong>
        <em>{note}</em>
      </div>
      <ArrowUpRight className="stat-arrow" size={16} />
    </div>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <div className="legend-row">
      <i style={{ background: color }} />
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

function PriorityBar({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  return (
    <div className="priority-row">
      <span>{label}</span>
      <div>
        <i style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: color }} />
      </div>
      <b>{value}</b>
    </div>
  );
}
