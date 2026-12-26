"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  BookOpenCheck,
  Building2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Cpu,
  Database,
  FileCheck2,
  Globe2,
  Landmark,
  Layers,
  LayoutDashboard,
  ListChecks,
  LockKeyhole,
  LogOut,
  Menu,
  Network,
  Scale,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import IfbGrcCatalog from "@/components/IfbGrcCatalog";
import {
  DEFAULT_VIEWER_PERMISSIONS,
  normalizePermissions,
  normalizeRole,
} from "@/lib/api-normalize";
import {
  clearClientSession,
  loadClientSession,
  saveClientSession,
  subscribeSessionChange,
} from "@/lib/client-session";
import type { GrcRole, RolePermissions } from "@/lib/grc-store";

const SIDEBAR_PRIMARY_AUDIT: Array<{ key: string; icon: typeof LayoutDashboard }> = [
  { key: "Audit Dashboard", icon: LayoutDashboard },
  { key: "IS Audit Assessments", icon: Cpu },
  { key: "AI Governance Framework", icon: ShieldCheck },
  { key: "AI Acceptable-Use Policy", icon: FileCheck2 },
  { key: "AI Compliance Checklist", icon: ListChecks },
  { key: "Findings Register", icon: AlertTriangle },
];

const SIDEBAR_SECONDARY_AUDIT: Array<{ key: string; icon: typeof LayoutDashboard }> = [
  { key: "Audit Plan & Universe", icon: Globe2 },
  { key: "Fieldwork & Checklists", icon: ClipboardCheck },
  { key: "NBE Follow-up Tracker", icon: ClipboardList },
];

const SIDEBAR_PRIMARY_GRC: Array<{ key: string; icon: typeof Landmark }> = [
  { key: "Enterprise Risk", icon: Scale },
  { key: "Compliance", icon: ShieldCheck },
  { key: "Dashboards & Analytics", icon: BarChart3 },
  { key: "IT Infrastructure Assessment", icon: Network },
];

const SIDEBAR_SECONDARY_GRC: Array<{ key: string; icon: typeof Landmark }> = [
  { key: "Governance", icon: Landmark },
  { key: "Control Management", icon: ClipboardCheck },
  { key: "Cybersecurity GRC", icon: LockKeyhole },
  { key: "Incident & Issue Management", icon: AlertTriangle },
  { key: "KPI & KRI Management", icon: Activity },
  { key: "Privacy", icon: Database },
  { key: "Program Management", icon: Layers },
  { key: "Third-Party Risk", icon: Building2 },
];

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

export default function GrcCatalogPage() {
  const [token, setToken] = useState("");
  const [refresh, setRefresh] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<GrcRole>("EXECUTIVE_VIEWER");
  const [permissions, setPermissions] = useState<RolePermissions>(DEFAULT_VIEWER_PERMISSIONS);
  const [password, setPassword] = useState("");
  const [logged, setLogged] = useState(false);
  const [setupRequired, setSetupRequired] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [showMoreAuditNav, setShowMoreAuditNav] = useState(false);
  const [showMoreGrcNav, setShowMoreGrcNav] = useState(false);
  const [toast, setToast] = useState("");

  const [activeApiBase, setActiveApiBase] = useState<string>(CONFIGURED_API);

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

  const applySession = useCallback(
    (s: {
      accessToken: string;
      refreshToken?: string;
      username: string;
      displayName?: string;
      role?: unknown;
      permissions?: unknown;
    }) => {
      const normalizedRole = normalizeRole(s.role);
      const normalizedPermissions = normalizePermissions(s.permissions, normalizedRole);
      const next = {
        accessToken: s.accessToken || "",
        refreshToken: s.refreshToken || "",
        username: s.username || "user",
        displayName: s.displayName || s.username || "User",
        role: normalizedRole,
        permissions: normalizedPermissions,
      };
      saveClientSession(next);
      setToken(next.accessToken);
      setRefresh(next.refreshToken);
      setUsername(next.username);
      setDisplayName(next.displayName || next.username);
      setRole(next.role);
      setPermissions(next.permissions);
      setSetupRequired(false);
      setLogged(true);
    },
    []
  );

  useEffect(() => {
    let active = true;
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
          if (active) {
            setSetupRequired(true);
            setLogged(false);
            setCheckingSession(false);
          }
          return;
        }

        const saved = loadClientSession();
        if (saved?.accessToken || targetBase === "/api") {
          const meRes = await fetch(`${targetBase}/auth/me`, {
            headers: saved?.accessToken ? { Authorization: `Bearer ${saved.accessToken}` } : {},
            credentials: "same-origin",
          }).catch(() => null);
          if (meRes && meRes.ok && active) {
            const meData = await meRes.json().catch(() => null);
            if (meData?.username) {
              applySession({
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
          if (refreshRes && refreshRes.ok && active) {
            const refData = await refreshRes.json().catch(() => null);
            if (refData?.username && refData?.accessToken) {
              applySession({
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
        if (active) setCheckingSession(false);
      }
    }, 0);
    return () => {
      active = false;
      clearTimeout(id);
    };
  }, [applySession]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoggingIn(true);
    const bases = CONFIGURED_API !== "/api" ? [CONFIGURED_API, "/api"] : ["/api"];
    let lastError = "Login failed. Check credentials.";
    try {
      for (const base of bases) {
        try {
          const res = await fetch(`${base}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ username: username.trim(), password }),
          });
          if (!res.ok) {
            const errBody = await res.json().catch(() => null);
            if (res.status === 409 && errBody?.error === "setup_required") {
              setActiveApiBase(base);
              setSetupRequired(true);
            }
            throw new Error(errBody?.message || "Login failed. Check credentials.");
          }
          const d = await res.json().catch(() => null);
          if (!d || typeof d !== "object" || !d.accessToken) {
            throw new Error("Authentication response did not include an access token.");
          }
          setActiveApiBase(base);
          applySession({
            accessToken: d.accessToken,
            refreshToken: d.refreshToken,
            username: d.username || username.trim(),
            displayName: d.displayName || d.username || username.trim(),
            role: d.role,
            permissions: d.permissions,
          });
          setPassword("");
          return;
        } catch (err) {
          const msg = (err as Error).message || lastError;
          lastError = msg;
          const isNetworkErr =
            err instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(msg);
          if (!isNetworkErr) throw err;
        }
      }
      throw new Error(lastError);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoggingIn(false);
    }
  }

  async function logout() {
    try {
      await fetch(`${activeApiBase}/auth/logout`, {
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
    }
  }

  if (checkingSession) {
    return (
      <div className="login">
        <div style={{ alignSelf: "center", justifySelf: "center", color: "#53667d" }}>
          Loading IFB GRC Control &amp; Framework Catalog...
        </div>
        <div className="login-decoration">
          <div className="orb orb1" />
          <div className="orb orb2" />
          <div className="login-copy">
            <b>IFB Core GRC Controls.</b>
            <span>13 Domains · 104 Baseline Controls · 16 Frameworks.</span>
          </div>
        </div>
      </div>
    );
  }

  if (!logged && setupRequired) {
    return (
      <div className="login">
        <div className="setup-form" style={{ display: "grid", gap: 14, alignContent: "center" }}>
          <div className="login-mark">
            <ShieldCheck size={32} />
          </div>
          <div className="eyebrow">FIRST-RUN SECURITY INITIALIZATION</div>
          <h1>
            GRC <span>360</span>
          </h1>
          <p>
            Workspace security accounts must be initialized before opening the IFB GRC Control &amp;
            Framework Catalog.
          </p>
          <Link href="/" className="primary full" style={{ textDecoration: "none" }}>
            Complete security setup on Workspace <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className="login-decoration">
          <div className="orb orb1" />
          <div className="orb orb2" />
          <div className="login-copy">
            <b>IFB Core GRC Controls.</b>
            <span>13 Domains · 104 Baseline Controls · 16 Frameworks.</span>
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
          <div className="eyebrow">IFB GRC CATALOG · R1.8</div>
          <h1>
            GRC <span>360</span>
          </h1>
          <p>
            Sign in to access the 13-domain, 104-control Islamic Financial Banking GRC Control &amp;
            Framework Catalog.
          </p>
          <label>
            Username
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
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
              required
            />
          </label>
          {error && <div className="error">{error}</div>}
          <button className="primary full" disabled={loggingIn}>
            {loggingIn ? "Signing in..." : "Open /grc-catalog"} <ArrowUpRight size={16} />
          </button>
          <small>
            Sign in with your assigned Hijra Bank GRC credentials. Control and framework edits
            require GRC Administrator permissions.
          </small>
        </form>
        <div className="login-decoration">
          <div className="orb orb1" />
          <div className="orb orb2" />
          <div className="login-copy">
            <b>IFB Core GRC Controls.</b>
            <span>13 Domains · 104 Baseline Controls · 16 Frameworks.</span>
          </div>
        </div>
      </div>
    );
  }

  const avatarInitials = (displayName || username || "GR").slice(0, 2).toUpperCase();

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
          <Landmark size={17} /> Hijra Bank · IFB GRC
        </div>

        <div className="sidebar-scroll">
          <div className="navlabel">WORKSPACE</div>
          <Link href="/" title="Executive Dashboard" className="nav" style={{ textDecoration: "none" }} onClick={() => setMobileNav(false)}>
            <LayoutDashboard /> Executive Dashboard
          </Link>
          <Link href="/grc-catalog" title="IFB Control Catalog" className="nav active" style={{ textDecoration: "none" }} onClick={() => setMobileNav(false)}>
            <BookOpenCheck /> IFB Control Catalog
          </Link>
          <Link href="/?view=Workflow%20Center" title="Workflow Center" className="nav" style={{ textDecoration: "none" }} onClick={() => setMobileNav(false)}>
            <Layers /> Workflow Center
          </Link>

          <div className="navlabel">AUDIT &amp; ASSURANCE</div>
          {SIDEBAR_PRIMARY_AUDIT.map(({ key, icon: Icon }) => (
            <Link
              key={key}
              href={`/?view=${encodeURIComponent(key)}`}
              title={key}
              className="nav"
              style={{ textDecoration: "none" }}
              onClick={() => setMobileNav(false)}
            >
              <Icon /> {key}
            </Link>
          ))}
          <Link
            href="/?view=NBE%20Audit%20Checklist"
            title="NBE Audit Checklist"
            className="nav"
            style={{ textDecoration: "none" }}
            onClick={() => setMobileNav(false)}
          >
            <FileCheck2 /> NBE Audit Checklist
          </Link>

          <button
            type="button"
            title="More Audit Views"
            className="nav-collapse-btn"
            onClick={() => setShowMoreAuditNav((prev) => !prev)}
            aria-expanded={showMoreAuditNav}
          >
            <span className="nav-collapse-left">
              {showMoreAuditNav ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              <span>More Audit Views</span>
            </span>
            <span className="nav-collapse-count">{SIDEBAR_SECONDARY_AUDIT.length}</span>
          </button>
          {showMoreAuditNav && (
            <div className="nav-sub-group">
              {SIDEBAR_SECONDARY_AUDIT.map(({ key, icon: Icon }) => (
                <Link
                  key={key}
                  href={`/?view=${encodeURIComponent(key)}`}
                  title={key}
                  className="nav nav-sub"
                  style={{ textDecoration: "none" }}
                  onClick={() => setMobileNav(false)}
                >
                  <Icon /> {key}
                </Link>
              ))}
            </div>
          )}

          <div className="navlabel">GRC MODULES</div>
          {SIDEBAR_PRIMARY_GRC.map(({ key, icon: Icon }) => (
            <Link
              key={key}
              href={`/?view=${encodeURIComponent(key)}`}
              title={key}
              className="nav"
              style={{ textDecoration: "none" }}
              onClick={() => setMobileNav(false)}
            >
              <Icon /> {key}
            </Link>
          ))}

          <button
            type="button"
            title="More GRC Modules"
            className="nav-collapse-btn"
            onClick={() => setShowMoreGrcNav((prev) => !prev)}
            aria-expanded={showMoreGrcNav}
          >
            <span className="nav-collapse-left">
              {showMoreGrcNav ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              <span>More GRC Modules</span>
            </span>
            <span className="nav-collapse-count">{SIDEBAR_SECONDARY_GRC.length}</span>
          </button>
          {showMoreGrcNav && (
            <div className="nav-sub-group">
              {SIDEBAR_SECONDARY_GRC.map(({ key, icon: Icon }) => (
                <Link
                  key={key}
                  href={`/?view=${encodeURIComponent(key)}`}
                  title={key}
                  className="nav nav-sub"
                  style={{ textDecoration: "none" }}
                  onClick={() => setMobileNav(false)}
                >
                  <Icon /> {key}
                </Link>
              ))}
            </div>
          )}

          {permissions.canManageUsersAndConfig && (
            <>
              <div className="navlabel navlabel-bottom">ADMINISTRATION</div>
              <Link
                href="/?view=User%20%26%20Role%20Management"
                title="User & Role Management"
                className="nav"
                style={{ textDecoration: "none" }}
                onClick={() => setMobileNav(false)}
              >
                <Users /> User &amp; Role Management
              </Link>
              <Link
                href="/?view=Configuration"
                title="Configuration"
                className="nav"
                style={{ textDecoration: "none" }}
                onClick={() => setMobileNav(false)}
              >
                <Settings /> Configuration
              </Link>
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
            <Link
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                color: "#42566d",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              <ArrowLeft size={13} /> Workspace
            </Link>
            <ChevronRight size={14} />
            <b>IFB GRC Control &amp; Framework Catalog</b>
          </div>
          <div className="headright">
            <span className={getRoleBadgeClass(role)}>
              {formatRoleLabel(role)}
            </span>
            <span className="secure">
              <i /> Secure session
            </span>
            <div className="avatar">{avatarInitials}</div>
          </div>
        </header>

        <div className="page">
          <IfbGrcCatalog
            apiBase={activeApiBase}
            token={token}
            username={username}
            canEdit={permissions.canEditNonAuditGrc}
            onNotify={(msg) => setToast(msg)}
          />
          <footer>
            <span>GRC 360 · IFB Core GRC Controls &amp; Major Frameworks (R1.8)</span>
            <span>Governance · Shariah Oversight · Evidence-Led Assurance</span>
          </footer>
        </div>
      </section>

      {toast && (
        <button className="toast" onClick={() => setToast("")}>
          {toast} <X size={14} />
        </button>
      )}
    </main>
  );
}
