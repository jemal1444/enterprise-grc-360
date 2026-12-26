"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  UserCheck,
  UserPlus,
  UserX,
  Users,
} from "lucide-react";
import type { GrcRole, PublicUserAccount } from "@/lib/grc-store";

interface UserRoleAdminPanelProps {
  apiBase: string;
  token: string;
  currentUsername: string;
  onNotify: (msg: string) => void;
}

type AdminTab = "users" | "permissions";
type PermissionLevel = "RW" | "SCOPED" | "READ" | "DENIED";

interface PermissionBreakdownRow {
  capability: string;
  routeScope: string;
  admin: { level: PermissionLevel; detail: string };
  auditor: { level: PermissionLevel; detail: string };
  viewer: { level: PermissionLevel; detail: string };
  boundaryNote: string;
  differsAdminVsAuditor: boolean;
}

const ROLE_OPTIONS: Array<{ value: GrcRole; label: string; department: string; scope: string }> = [
  {
    value: "GRC_ADMIN",
    label: "GRC Administrator",
    department: "Enterprise GRC Administration",
    scope: "Full read/write across all GRC, Audit, Risk, IFB Catalog, Users & Configuration",
  },
  {
    value: "INTERNAL_AUDITOR",
    label: "Internal Auditor",
    department: "Internal Audit",
    scope: "Full edit in Internal Audit, NBE Audit & Technology GRC assurance; non-audit GRC read-only",
  },
  {
    value: "IT_RISK_MANAGER",
    label: "IT Risk Manager",
    department: "Technology Risk Management",
    scope: "Read/write Technology IT GRC, IT Risk, RCSA, BCP/DR, and CAB change referrals; Admin locked",
  },
  {
    value: "IS_SECURITY_OFFICER",
    label: "IS Security Officer",
    department: "Information Security & Cyber",
    scope: "Read/write ISMS, ISO 27001, Vulnerabilities, SOC/SIEM, IAM/SoD, Firewall & CAB security gates",
  },
  {
    value: "COMPLIANCE_OFFICER",
    label: "Compliance Officer",
    department: "Regulatory Compliance",
    scope: "Read/write regulatory obligations, NBE/INSA/SWIFT/PCI readiness, policies & IT GRC registers",
  },
  {
    value: "IT_CONTROL_OWNER",
    label: "IT Control Owner",
    department: "IT Operations & Engineering",
    scope: "Read/write assigned IT GRC controls, RCSA attestations, asset/CMDB, patching & CAB requests",
  },
  {
    value: "EXECUTIVE_VIEWER",
    label: "Executive Viewer",
    department: "Executive Leadership",
    scope: "Read-only Executive Dashboard & assurance visibility across GRC modules",
  },
];

const PERMISSION_BREAKDOWN: PermissionBreakdownRow[] = [
  {
    capability: "Main Executive Dashboard & Reports",
    routeScope: "Overview · /api/dashboard/executive · /api/audit/reports/summary",
    admin: { level: "READ", detail: "View KPIs & Export" },
    auditor: { level: "READ", detail: "View KPIs & Export" },
    viewer: { level: "READ", detail: "View KPIs & Export" },
    boundaryNote: "Shared visibility across all 7 authenticated bank roles",
    differsAdminVsAuditor: false,
  },
  {
    capability: "Internal Audit Workspace",
    routeScope: "Audit Dashboard, IS Audit Assessments, Universe, Fieldwork, Findings, Follow-ups · /api/audit/* · /api/findings/* · /api/follow-ups/* · /api/checklists/*",
    admin: { level: "RW", detail: "Read & Write" },
    auditor: { level: "RW", detail: "Read & Write" },
    viewer: { level: "READ", detail: "Read Only" },
    boundaryNote: "Full audit lifecycle execution enabled for GRC Admin and Internal Auditor",
    differsAdminVsAuditor: false,
  },
  {
    capability: "NBE Regulatory Audit",
    routeScope: "NBE Checklist & Follow-up Tracker · /api/nbe/*",
    admin: { level: "RW", detail: "Read & Write" },
    auditor: { level: "RW", detail: "Read & Write" },
    viewer: { level: "READ", detail: "Read Only" },
    boundaryNote: "NBE checklist import, exam responses, and follow-up verification allowed",
    differsAdminVsAuditor: false,
  },
  {
    capability: "Technology & IT GRC 360 Workspace",
    routeScope: "/api/it-grc/* · /api/it-grc/snapshot · /api/changes/* · /api/remediation/escalate",
    admin: { level: "RW", detail: "Full Control" },
    auditor: { level: "RW", detail: "Assurance & Snapshot" },
    viewer: { level: "READ", detail: "Read Only" },
    boundaryNote: "All 6 operational roles (Admin, Auditor, IT Risk, IS Security, Compliance, Control Owner) may manage IT GRC records, escalate findings & restore snapshots; Executive Viewer read-only",
    differsAdminVsAuditor: false,
  },
  {
    capability: "Evidence Repository Uploads",
    routeScope: "/api/evidence (POST upload, GET download)",
    admin: { level: "RW", detail: "All Entity Types" },
    auditor: { level: "SCOPED", detail: "Audit, NBE & IT GRC" },
    viewer: { level: "READ", detail: "Download Only" },
    boundaryNote: "All 6 non-viewer roles can upload; Internal Auditor is scoped to Audit, NBE & IT_GRC_* records (blocked on Enterprise Risk/Vendor entities)",
    differsAdminVsAuditor: true,
  },
  {
    capability: "Maker/Checker Approvals Inbox",
    routeScope: "/api/approvals/[id]/decision",
    admin: { level: "RW", detail: "Approve / Reject" },
    auditor: { level: "RW", detail: "Approve / Reject" },
    viewer: { level: "READ", detail: "Read Only" },
    boundaryNote: "Decisions enabled for Admin, Internal Auditor, IT Risk Manager, IS Security Officer & Compliance Officer",
    differsAdminVsAuditor: false,
  },
  {
    capability: "Enterprise Risk Matrix, Scores & Cyber Landscape",
    routeScope: "Enterprise Risk & Cyber · /api/risks/* · /api/cyber-landscape/*",
    admin: { level: "RW", detail: "Read & Write" },
    auditor: { level: "SCOPED", detail: "Cyber RW · Risk RO" },
    viewer: { level: "READ", detail: "Read Only" },
    boundaryNote: "Risks RW: Admin & IT Risk Manager. Cyber Landscape RW: Admin, Internal Auditor, IS Security Officer & IT Risk Manager",
    differsAdminVsAuditor: true,
  },
  {
    capability: "Controls, Policies, Privacy & Incidents",
    routeScope: "/api/controls · /api/policies/* · /api/privacy/processing/* · /api/incidents/*",
    admin: { level: "RW", detail: "All Modules" },
    auditor: { level: "READ", detail: "Read Only (403 Write)" },
    viewer: { level: "READ", detail: "Read Only" },
    boundaryNote: "Controls: Admin, Compliance, Security, Control Owner · Policies: Admin, Compliance, Security · Privacy: Admin, Compliance · Incidents: Admin, Security, IT Risk",
    differsAdminVsAuditor: true,
  },
  {
    capability: "Regulatory Obligations & Third-Party Risk",
    routeScope: "Compliance & Vendors · /api/obligations/* · /api/vendors/*",
    admin: { level: "RW", detail: "Read & Write" },
    auditor: { level: "READ", detail: "Read Only (403 Write)" },
    viewer: { level: "READ", detail: "Read Only" },
    boundaryNote: "Obligations RW: Admin & Compliance Officer · Vendors RW: Admin, IT Risk Manager & Compliance Officer",
    differsAdminVsAuditor: true,
  },
  {
    capability: "User, Role & Security Configuration",
    routeScope: "Administration · /api/admin/users/*",
    admin: { level: "RW", detail: "Full Control" },
    auditor: { level: "DENIED", detail: "Hidden & 403 Forbidden" },
    viewer: { level: "DENIED", detail: "Hidden & 403 Forbidden" },
    boundaryNote: "Nav links removed and backend admin endpoints strictly enforce GRC_ADMIN only",
    differsAdminVsAuditor: true,
  },
];

function roleBadgeClass(role: GrcRole): string {
  if (role === "GRC_ADMIN") return "rbac-role-badge admin";
  if (role === "INTERNAL_AUDITOR") return "rbac-role-badge auditor";
  if (role === "IT_RISK_MANAGER") return "rbac-role-badge risk";
  if (role === "IS_SECURITY_OFFICER") return "rbac-role-badge security";
  if (role === "COMPLIANCE_OFFICER") return "rbac-role-badge compliance";
  if (role === "IT_CONTROL_OWNER") return "rbac-role-badge owner";
  return "rbac-role-badge viewer";
}

function roleLabel(role: GrcRole): string {
  return ROLE_OPTIONS.find((r) => r.value === role)?.label || role;
}

function PermBadge({ level, detail }: { level: PermissionLevel; detail: string }) {
  if (level === "RW") {
    return (
      <span className="rbac-perm-chip rw">
        <Pencil size={11} /> {detail}
      </span>
    );
  }
  if (level === "SCOPED") {
    return (
      <span className="rbac-perm-chip scoped">
        <ShieldCheck size={11} /> {detail}
      </span>
    );
  }
  if (level === "READ") {
    return (
      <span className="rbac-perm-chip read">
        <Eye size={11} /> {detail}
      </span>
    );
  }
  return (
    <span className="rbac-perm-chip denied">
      <ShieldAlert size={11} /> {detail}
    </span>
  );
}

export default function UserRoleAdminPanel({
  apiBase,
  token,
  currentUsername,
  onNotify,
}: UserRoleAdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("users");
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const [users, setUsers] = useState<PublicUserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);

  const [newUsername, setNewUsername] = useState("");
  const [newDisplayName, setNewDisplayName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newDepartment, setNewDepartment] = useState("Internal Audit");
  const [newRole, setNewRole] = useState<GrcRole>("INTERNAL_AUDITOR");
  const [newPassword, setNewPassword] = useState("");
  const [formError, setFormError] = useState("");

  const [resetTarget, setResetTarget] = useState<PublicUserAccount | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState("");
  const [resetError, setResetError] = useState("");

  const loadUsers = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/admin/users`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: "same-origin",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || "Unable to load user directory.");
      }
      const data = await res.json();
      setUsers(Array.isArray(data?.users) ? data.users : []);
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [apiBase, token, onNotify]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadUsers();
    }, 0);
    return () => clearTimeout(id);
  }, [loadUsers]);

  const roleCounts = useMemo(() => {
    const counts: Record<GrcRole, number> = {
      GRC_ADMIN: 0,
      INTERNAL_AUDITOR: 0,
      IT_RISK_MANAGER: 0,
      IS_SECURITY_OFFICER: 0,
      COMPLIANCE_OFFICER: 0,
      IT_CONTROL_OWNER: 0,
      EXECUTIVE_VIEWER: 0,
    };
    for (const u of users) {
      if (u.enabled && !u.locked && u.role in counts) {
        counts[u.role] += 1;
      }
    }
    return counts;
  }, [users]);

  const visiblePermissionRows = useMemo(
    () =>
      onlyDifferences
        ? PERMISSION_BREAKDOWN.filter((row) => row.differsAdminVsAuditor)
        : PERMISSION_BREAKDOWN,
    [onlyDifferences]
  );

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    if (newUsername.trim().length < 3) {
      setFormError("Username must be at least 3 characters.");
      return;
    }
    if (newPassword.length < 6) {
      setFormError("Initial password must be at least 6 characters.");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch(`${apiBase}/admin/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        credentials: "same-origin",
        body: JSON.stringify({
          username: newUsername.trim(),
          displayName: newDisplayName.trim(),
          email: newEmail.trim(),
          department: newDepartment.trim(),
          role: newRole,
          password: newPassword,
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(body?.message || "Could not create user account.");
      }
      setNewUsername("");
      setNewDisplayName("");
      setNewEmail("");
      setNewPassword("");
      onNotify(`Created ${roleLabel(body.role)} account "${body.username}"`);
      await loadUsers();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setCreating(false);
    }
  }

  async function patchUser(
    user: PublicUserAccount,
    patch: Partial<{ role: GrcRole; enabled: boolean; locked: boolean; newPassword: string }>,
    successMsg: string
  ) {
    setSavingId(user.id);
    try {
      const res = await fetch(`${apiBase}/admin/users/${user.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        credentials: "same-origin",
        body: JSON.stringify(patch),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(body?.message || "Could not update user account.");
      }
      setUsers((prev) => prev.map((item) => (item.id === user.id ? body : item)));
      onNotify(successMsg);
      return true;
    } catch (err) {
      onNotify((err as Error).message);
      return false;
    } finally {
      setSavingId(null);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError("");
    if (resetPasswordValue.length < 6) {
      setResetError("Reset password must be at least 6 characters.");
      return;
    }
    const ok = await patchUser(
      resetTarget,
      { newPassword: resetPasswordValue },
      `Password updated for ${resetTarget.username}`
    );
    if (ok) {
      setResetTarget(null);
      setResetPasswordValue("");
    }
  }

  return (
    <div className="rbac-admin-stack">
      <div className="panel rbac-tabs-header">
        <div className="rbac-tabs-left">
          <div className="segmented-control" role="tablist" aria-label="User and Role Management views">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "users"}
              className={activeTab === "users" ? "seg-btn active" : "seg-btn"}
              onClick={() => setActiveTab("users")}
            >
              <Users size={13} style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
              Users &amp; Role Assignment ({users.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "permissions"}
              className={activeTab === "permissions" ? "seg-btn active" : "seg-btn"}
              onClick={() => setActiveTab("permissions")}
            >
              <ShieldCheck
                size={13}
                style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }}
              />
              Role Permissions Breakdown
            </button>
          </div>
        </div>
        <span className="rbac-enforced-tag">
          <ShieldCheck size={14} /> Server-Enforced RBAC
        </span>
      </div>

      {activeTab === "users" ? (
        <>
          <div className="rbac-admin-grid">
            <form className="panel rbac-create-form" onSubmit={handleCreateUser}>
              <div className="panel-head">
                <div>
                  <h3>Create User Account</h3>
                  <p>Provision role-scoped bank operators without sharing admin credentials.</p>
                </div>
                <UserPlus size={18} color="#2c4464" />
              </div>

              <div className="rbac-form-fields">
                <label>
                  Username
                  <input
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="e.g. a.tadesse"
                    required
                  />
                </label>
                <label>
                  Display Name
                  <input
                    value={newDisplayName}
                    onChange={(e) => setNewDisplayName(e.target.value)}
                    placeholder="Full name"
                  />
                </label>
                <label>
                  Email
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="name@hijrabank.et"
                  />
                </label>
                <label>
                  Department
                  <input
                    value={newDepartment}
                    onChange={(e) => setNewDepartment(e.target.value)}
                    placeholder="Department"
                  />
                </label>
                <label>
                  Assigned Role
                  <select
                    value={newRole}
                    onChange={(e) => {
                      const selected = e.target.value as GrcRole;
                      setNewRole(selected);
                      const opt = ROLE_OPTIONS.find((r) => r.value === selected);
                      if (opt) setNewDepartment(opt.department);
                    }}
                  >
                    {ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} ({opt.value})
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Initial Password
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    required
                  />
                </label>
              </div>

              {formError && <div className="error">{formError}</div>}

              <div className="rbac-form-actions">
                <button type="submit" className="primary" disabled={creating}>
                  <Plus size={15} /> {creating ? "Creating..." : "Create User"}
                </button>
              </div>
            </form>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>User &amp; Role Directory</h3>
                  <p>
                    {users.length} provisioned account{users.length === 1 ? "" : "s"} · role
                    changes revoke active tokens immediately
                  </p>
                </div>
                <button type="button" className="secondary" onClick={loadUsers} disabled={loading}>
                  <RefreshCw size={14} /> Refresh
                </button>
              </div>

              <div className="rbac-table-wrap">
                <table className="rbac-table">
                  <thead>
                    <tr>
                      <th>USER</th>
                      <th>DEPARTMENT</th>
                      <th>ROLE</th>
                      <th>STATUS</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => {
                      const isSelf = u.username.toLowerCase() === currentUsername.toLowerCase();
                      const busy = savingId === u.id;
                      return (
                        <tr key={u.id}>
                          <td>
                            <div className="rbac-user-cell">
                              <b>
                                {u.displayName}{" "}
                                {isSelf && <span className="rbac-self-tag">You</span>}
                              </b>
                              <small>
                                @{u.username} · {u.email}
                              </small>
                            </div>
                          </td>
                          <td>{u.department}</td>
                          <td>
                            <select
                              aria-label={`Role for ${u.username}`}
                              className="rbac-role-select"
                              value={u.role}
                              disabled={busy}
                              onChange={(e) => {
                                const nextRole = e.target.value as GrcRole;
                                void patchUser(
                                  u,
                                  { role: nextRole },
                                  `Updated ${u.username} role to ${roleLabel(nextRole)}`
                                );
                              }}
                            >
                              {ROLE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <div className="rbac-status-col">
                              <span className={u.enabled ? "status closed" : "status open"}>
                                {u.enabled ? "ENABLED" : "DISABLED"}
                              </span>
                              {u.locked && <span className="status critical">LOCKED</span>}
                            </div>
                          </td>
                          <td>
                            <div className="rbac-row-actions">
                              <button
                                type="button"
                                className="secondary rbac-mini-btn"
                                disabled={busy}
                                title={u.enabled ? "Disable account" : "Enable account"}
                                onClick={() =>
                                  void patchUser(
                                    u,
                                    { enabled: !u.enabled },
                                    `${u.enabled ? "Disabled" : "Enabled"} ${u.username}`
                                  )
                                }
                              >
                                {u.enabled ? <UserX size={13} /> : <UserCheck size={13} />}
                                {u.enabled ? "Disable" : "Enable"}
                              </button>
                              <button
                                type="button"
                                className="secondary rbac-mini-btn"
                                disabled={busy}
                                title={u.locked ? "Unlock account" : "Lock account"}
                                onClick={() =>
                                  void patchUser(
                                    u,
                                    { locked: !u.locked },
                                    `${u.locked ? "Unlocked" : "Locked"} ${u.username}`
                                  )
                                }
                              >
                                {u.locked ? <Unlock size={13} /> : <Lock size={13} />}
                                {u.locked ? "Unlock" : "Lock"}
                              </button>
                              <button
                                type="button"
                                className="secondary rbac-mini-btn"
                                disabled={busy}
                                onClick={() => {
                                  setResetTarget(u);
                                  setResetPasswordValue("");
                                  setResetError("");
                                }}
                              >
                                <KeyRound size={13} /> Reset Password
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {!users.length && !loading && (
                      <tr>
                        <td colSpan={5} className="empty">
                          <Users size={22} />
                          <b>No user accounts found</b>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="rbac-footer-note">
            <Shield size={14} />
            <span>
              Last active GRC Administrator protection is active: the system blocks disabling,
              locking, or demoting the sole remaining active admin.
            </span>
          </div>
        </>
      ) : (
        <div className="panel rbac-perm-panel" role="tabpanel" aria-label="Role Permissions Breakdown">
          <div className="panel-head">
            <div>
              <h3>Exact Read / Write Permissions Breakdown</h3>
              <p>
                Verify Internal Auditor vs GRC Administrator boundaries across every Hijra Bank GRC
                module and backend route.
              </p>
            </div>
            <button
              type="button"
              className={onlyDifferences ? "primary" : "secondary"}
              onClick={() => setOnlyDifferences((v) => !v)}
            >
              {onlyDifferences
                ? "Showing Admin vs Auditor Boundaries (Click for All)"
                : "Highlight Admin vs Auditor Boundaries"}
            </button>
          </div>

          <div className="rbac-matrix-grid">
            <div className="rbac-matrix-card">
              <div className="rbac-matrix-head">
                <span className={roleBadgeClass("GRC_ADMIN")}>GRC_ADMIN</span>
                <b>GRC Administrator</b>
                <em className="rbac-role-count tabular-nums">{roleCounts.GRC_ADMIN} active</em>
              </div>
              <div className="rbac-flag-grid">
                <span>
                  Dashboard: <b>true</b>
                </span>
                <span>
                  Edit Audit: <b>true</b>
                </span>
                <span>
                  Edit Non-Audit GRC: <b>true</b>
                </span>
                <span>
                  Users &amp; Config: <b>true</b>
                </span>
                <span>
                  Work Items: <b>ALL modules</b>
                </span>
              </div>
            </div>

            <div className="rbac-matrix-card auditor">
              <div className="rbac-matrix-head">
                <span className={roleBadgeClass("INTERNAL_AUDITOR")}>INTERNAL_AUDITOR</span>
                <b>Internal Auditor</b>
                <em className="rbac-role-count tabular-nums">
                  {roleCounts.INTERNAL_AUDITOR} active
                </em>
              </div>
              <div className="rbac-flag-grid">
                <span>
                  Dashboard: <b>true</b>
                </span>
                <span>
                  Edit Audit: <b>true</b>
                </span>
                <span>
                  Edit Non-Audit GRC: <b>false</b>
                </span>
                <span>
                  Users &amp; Config: <b>false</b>
                </span>
                <span>
                  Work Items: <b>Internal Audit, NBE Audit</b>
                </span>
              </div>
            </div>

            <div className="rbac-matrix-card">
              <div className="rbac-matrix-head">
                <span className={roleBadgeClass("EXECUTIVE_VIEWER")}>EXECUTIVE_VIEWER</span>
                <b>Executive Viewer</b>
                <em className="rbac-role-count tabular-nums">
                  {roleCounts.EXECUTIVE_VIEWER} active
                </em>
              </div>
              <div className="rbac-flag-grid">
                <span>
                  Dashboard: <b>true</b>
                </span>
                <span>
                  Edit Audit: <b>false</b>
                </span>
                <span>
                  Edit IT GRC: <b>false</b>
                </span>
                <span>
                  Users &amp; Config: <b>false</b>
                </span>
                <span>
                  Work Items: <b>None (Read Only)</b>
                </span>
              </div>
            </div>

            {([
              { role: "IT_RISK_MANAGER" as GrcRole, title: "IT Risk Manager", scope: "IT GRC, RCSA, BCP/DR, CAB Referrals" },
              { role: "IS_SECURITY_OFFICER" as GrcRole, title: "IS Security Officer", scope: "ISMS, CVEs, SOC, IAM/SoD, Firewall" },
              { role: "COMPLIANCE_OFFICER" as GrcRole, title: "Compliance Officer", scope: "NBE/INSA/SWIFT/PCI & Policies" },
              { role: "IT_CONTROL_OWNER" as GrcRole, title: "IT Control Owner", scope: "Controls, Attestations, CMDB, CAB" },
            ]).map((meta) => (
              <div key={meta.role} className="rbac-matrix-card">
                <div className="rbac-matrix-head">
                  <span className={roleBadgeClass(meta.role)}>{meta.role}</span>
                  <b>{meta.title}</b>
                  <em className="rbac-role-count tabular-nums">{roleCounts[meta.role]} active</em>
                </div>
                <div className="rbac-flag-grid">
                  <span>
                    Dashboard: <b>true</b>
                  </span>
                  <span>
                    Edit IT GRC: <b>true</b>
                  </span>
                  <span>
                    Edit CAB Referrals: <b>true</b>
                  </span>
                  <span>
                    Edit Audit / Users: <b>false</b>
                  </span>
                  <span>
                    Primary Scope: <b>{meta.scope}</b>
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="rbac-table-wrap" style={{ marginTop: 14 }}>
            <table className="rbac-perm-table">
              <thead>
                <tr>
                  <th>MODULE / API CAPABILITY</th>
                  <th>GRC_ADMIN</th>
                  <th>INTERNAL_AUDITOR</th>
                  <th>EXECUTIVE_VIEWER</th>
                  <th>ENFORCED BOUNDARY NOTE</th>
                </tr>
              </thead>
              <tbody>
                {visiblePermissionRows.map((row) => (
                  <tr
                    key={row.capability}
                    className={row.differsAdminVsAuditor ? "rbac-perm-row-diff" : ""}
                  >
                    <td>
                      <div className="rbac-perm-cap">
                        <b>
                          {row.capability}
                          {row.differsAdminVsAuditor && (
                            <span className="rbac-diff-tag">Boundary Split</span>
                          )}
                        </b>
                        <small className="mono-cell">{row.routeScope}</small>
                      </div>
                    </td>
                    <td>
                      <PermBadge level={row.admin.level} detail={row.admin.detail} />
                    </td>
                    <td>
                      <PermBadge level={row.auditor.level} detail={row.auditor.detail} />
                    </td>
                    <td>
                      <PermBadge level={row.viewer.level} detail={row.viewer.detail} />
                    </td>
                    <td className="rbac-boundary-note">{row.boundaryNote}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {resetTarget && (
        <div className="overlay">
          <form className="modal" onSubmit={handleResetPassword}>
            <div className="modal-top">
              <div>
                <div className="eyebrow">CREDENTIAL ADMINISTRATION</div>
                <h2>Reset password</h2>
                <p>
                  Set a new password for <b>@{resetTarget.username}</b> ({roleLabel(resetTarget.role)}).
                </p>
              </div>
              <button
                type="button"
                className="iconbtn"
                onClick={() => setResetTarget(null)}
              >
                ×
              </button>
            </div>
            <label>
              New Password
              <input
                type="password"
                value={resetPasswordValue}
                onChange={(e) => setResetPasswordValue(e.target.value)}
                placeholder="Minimum 6 characters"
                required
              />
            </label>
            {resetError && <div className="error">{resetError}</div>}
            <div className="actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setResetTarget(null)}
              >
                Cancel
              </button>
              <button type="submit" className="primary" disabled={savingId === resetTarget.id}>
                <CheckCircle2 size={15} /> Update Password
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
