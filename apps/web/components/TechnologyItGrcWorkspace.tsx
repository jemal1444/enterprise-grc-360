"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { MotionConfig, motion } from "motion/react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Download,
  Edit3,
  FileText,
  Layers,
  LockKeyhole,
  Network,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { refreshClientSession } from "@/lib/client-session";
import { downloadCsvFile } from "@/components/IfbCatalogChartsAndReport";
import {
  IT_CORE_CONTROL_EXAMPLES,
  IT_GRC_ROLE_DASHBOARDS,
  type ItGrcCollectionKey,
  type ItGrcRoleDashboard,
  type ItGrcStoreState,
  type ItGrcViewKey,
} from "@/lib/it-grc-data";
import {
  IFB_TECH_GRC_SCOPE_MATRIX,
  TECH_GRC_DOMAIN_GROUPS,
  type TechGrcPageContext,
} from "@/lib/tech-grc-nav";
import {
  IT_GRC_REGISTER_CONFIGS,
  IT_POLICY_CHECKLIST,
  type ItGrcRegisterConfig,
} from "@/components/it-grc-schemas";

interface SharedRiskItem {
  id: number;
  risk_code: string;
  title: string;
  category: string;
  owner: string;
  status: string;
  inherent_likelihood?: number;
  inherent_impact?: number;
  residual_likelihood?: number;
  residual_impact?: number;
}

interface ItGrcApiPayload {
  asOfDate: string;
  summary: {
    itRisksCount: number;
    totalEnterpriseRisks: number;
    controlCompliancePct: number;
    openFindingsCount: number;
    overdueCapaCount: number;
    criticalVulnsOpen: number;
    socAlertsActive: number;
    overdueFirewallRules: number;
    eolAssetsCount: number;
    spofCount: number;
    avgFrameworkCompliancePct: number;
    changeSuccessRate: number;
    avgUptimePct: number;
    evidenceCount: number;
    pendingApprovalsCount: number;
    sharedControlsCount: number;
  };
  itGrc: ItGrcStoreState;
  shared: {
    itRisks: SharedRiskItem[];
    findings: Array<Record<string, unknown>>;
    changeRequests: Array<Record<string, unknown>>;
    incidents: Array<Record<string, unknown>>;
    vendors: Array<Record<string, unknown>>;
    policies: Array<Record<string, unknown>>;
    evidenceCount: number;
  };
}

interface TechnologyItGrcWorkspaceProps {
  view: ItGrcViewKey;
  apiBase: string;
  token: string;
  canEdit: boolean;
  pageContext?: TechGrcPageContext;
  onSelectNavId?: (navId: string) => void;
  onExpandDomain?: (domainId: string) => void;
  onNavigate: (viewName: string) => void;
  onOpenApprovals?: () => void;
  onNotify: (msg: string) => void;
}

function getBadgeStyle(raw: string): { bg: string; fg: string; bd: string } {
  const v = raw.toUpperCase();
  if (
    ["CRITICAL", "OVERDUE", "FAILED", "FAIL", "REJECTED", "INEFFECTIVE", "NON_COMPLIANT", "BROKEN", "MISSING", "END_OF_LIFE", "HIGH"].includes(v)
  ) {
    return { bg: "#fef2f2", fg: "#991b1b", bd: "#fecaca" };
  }
  if (
    ["PARTIAL", "PENDING", "IN_REVIEW", "IN_PROGRESS", "DUE", "CONDITIONAL", "DEGRADED", "AT_RISK", "EXCEPTION", "GAP_REMEDIATION", "PASS_WITH_GAPS", "LAG_WARN", "WATCH", "EXTENDED_SUPPORT", "TRUE_UP_DUE", "MEDIUM", "TRIAGING", "ESCALATED", "REMEDIATING", "SCHEDULED", "PLANNED", "CONTRACTUAL", "RISK_ACCEPTED"].includes(v)
  ) {
    return { bg: "#fffbeb", fg: "#92400e", bd: "#fde68a" };
  }
  if (
    ["APPROVED", "CLEARED", "IMPLEMENTED", "EFFECTIVE", "ATTESTED", "PASSED", "PASS", "CERTIFIED", "PATCHED", "CONTAINED", "CLOSED", "AES_256", "ENABLED", "VERIFIED", "SYNCED", "ACTIVE", "COMPLIANT", "HEALTHY", "ENFORCED", "RESILIENT", "COMPLETED", "MANDATORY", "LOW", "ALLOW"].includes(v)
  ) {
    return { bg: "#f0fdf4", fg: "#166534", bd: "#bbf7d0" };
  }
  return { bg: "#f1f5f9", fg: "#334155", bd: "#cbd5e1" };
}

function fmtCell(val: unknown): string {
  if (val === null || val === undefined || val === "") return "—";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  return String(val);
}

const VIEW_TO_COLLECTION: Partial<Record<ItGrcViewKey, ItGrcCollectionKey>> = {
  "IT Governance": "govDecisions",
  "IT Program & Projects": "itProjects",
  "IT RCSA / CSA": "itRcsa",
  "IT Control Testing": "controlTests",
  "ISMS / ISO 27001": "ismsSoa",
  "Tech Compliance Dashboard": "itFrameworks",
  "Cybersecurity GRC": "itFrameworks",
  "Vulnerability & Patch": "vulnerabilities",
  "SOC & Security Assurance": "socAlerts",
  "IAM & Access Governance": "iamAccessReviews",
  "Network, DMZ & Firewall": "networkRules",
  "Data Center & Database": "dcDbAssurance",
  "IT Asset & CMDB": "itAssets",
  "IT Service Management": "itServices",
  "Digital Banking & API": "digitalApis",
  "BCP & Disaster Recovery": "bcpDrPlans",
  "Technology Resilience": "resilienceMetrics",
};

const PIPELINE_STEPS = [
  "Regulatory Library (15)",
  "IT Master Controls",
  "IT Risk Register",
  "Testing & Evidence",
  "Findings & CAPA",
  "CIO / CISO / Board",
];

export default function TechnologyItGrcWorkspace({
  view,
  apiBase,
  token,
  canEdit,
  pageContext,
  onSelectNavId,
  onExpandDomain,
  onNavigate,
  onOpenApprovals,
  onNotify,
}: TechnologyItGrcWorkspaceProps) {
  const [data, setData] = useState<ItGrcApiPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [roleView, setRoleView] = useState<ItGrcRoleDashboard>("Board IT Risk");
  const [search, setSearch] = useState("");
  const [filterVal, setFilterVal] = useState("ALL");
  const [selectedCell, setSelectedCell] = useState<{ l: number; i: number } | null>(null);

  // Modal state for CRUD registers
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [activeCollection, setActiveCollection] = useState<ItGrcCollectionKey | null>(null);
  const [formState, setFormState] = useState<Record<string, string | number | boolean>>({});
  const [saving, setSaving] = useState(false);

  // IFB Shariah-impact referral tracking modal (for Change & CAB Management)
  const [referralTarget, setReferralTarget] = useState<Record<string, unknown> | null>(null);
  const [referralDraft, setReferralDraft] = useState({
    shariahImpactRequired: true,
    shariahClearance: "PENDING",
    shariahReferralRef: "",
    shariahReferredTo: "Shariah Supervisory Board Secretariat",
    shariahReferralDate: "",
    shariahDecisionDate: "",
    shariahReferralNotes: "",
  });
  const [savingReferral, setSavingReferral] = useState(false);

  // Printable NBE / INSA & Board Technology Risk Readiness Report modal
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const apiFetch = useCallback(
    async (path: string, init?: RequestInit): Promise<Response> => {
      const headers = new Headers(init?.headers || {});
      if (token && !headers.has("Authorization")) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      let res = await fetch(`${apiBase}${path}`, { ...init, headers, credentials: "same-origin" });
      if (res.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          headers.set("Authorization", `Bearer ${refreshed.accessToken}`);
          res = await fetch(`${apiBase}${path}`, { ...init, headers, credentials: "same-origin" });
        }
      }
      return res;
    },
    [apiBase, token]
  );

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/it-grc");
      if (res.ok) {
        setData((await res.json()) as ItGrcApiPayload);
      } else {
        onNotify("Unable to load Technology & IT GRC 360 snapshot.");
      }
    } catch {
      onNotify("Network error loading Technology & IT GRC 360.");
    } finally {
      setLoading(false);
    }
  }, [apiFetch, onNotify]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadSnapshot();
    }, 0);
    return () => clearTimeout(t);
  }, [loadSnapshot]);

  const contextId = pageContext?.id || view;
  const contextSearch = pageContext?.presetSearch || "";
  const contextFilter = pageContext?.presetFilter || "ALL";

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(contextSearch);
      setFilterVal(contextFilter);
      setSelectedCell(null);
    }, 0);
    return () => clearTimeout(t);
  }, [view, contextId, contextSearch, contextFilter]);

  const openCreateModal = (cfg: ItGrcRegisterConfig) => {
    const initial: Record<string, string | number | boolean> = {};
    for (const f of cfg.fields) {
      initial[f.key] =
        f.defaultValue !== undefined
          ? f.defaultValue
          : f.type === "number"
          ? 0
          : f.type === "boolean"
          ? false
          : "";
    }
    setActiveCollection(cfg.collection);
    setEditingId(null);
    setFormState(initial);
    setModalOpen(true);
  };

  const openEditModal = (cfg: ItGrcRegisterConfig, row: Record<string, unknown>) => {
    const initial: Record<string, string | number | boolean> = {};
    for (const f of cfg.fields) {
      const existing = row[f.key];
      if (f.type === "boolean") initial[f.key] = Boolean(existing);
      else if (f.type === "number") initial[f.key] = Number(existing ?? 0);
      else initial[f.key] = String(existing ?? "");
    }
    setActiveCollection(cfg.collection);
    setEditingId(Number(row.id));
    setFormState(initial);
    setModalOpen(true);
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCollection) return;
    setSaving(true);
    try {
      const res = editingId
        ? await apiFetch(`/it-grc/${activeCollection}/${editingId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(formState),
          })
        : await apiFetch("/it-grc", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ collection: activeCollection, record: formState }),
          });
      if (res.ok) {
        setModalOpen(false);
        onNotify(editingId ? "Record updated successfully." : "Record added to register.");
        await loadSnapshot();
      } else {
        onNotify("Save failed — check your role permissions and fields.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRecord = async (collection: ItGrcCollectionKey, id: number) => {
    const res = await apiFetch(`/it-grc/${collection}/${id}`, { method: "DELETE" });
    if (res.ok) {
      onNotify("Record removed.");
      await loadSnapshot();
    } else {
      onNotify("Unable to delete record.");
    }
  };

  const handleRequestApproval = async (
    cfg: ItGrcRegisterConfig,
    row: Record<string, unknown>
  ) => {
    const code = String(row[cfg.codeKey] || `${cfg.collection}-${row.id}`);
    const title = String(row[cfg.nameKey] || cfg.title);
    const res = await apiFetch("/approvals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entityType: cfg.approvalEntityType || "CONTROL",
        entityId: Number(row.id) || 0,
        entityCode: code,
        entityTitle: title,
        actionSummary: `Review IT GRC record ${code}`,
        proposedChange: `Checker sign-off requested from ${cfg.title}`,
        dueDate: null,
      }),
    });
    if (res.ok) {
      onNotify(`Queued ${code} in Maker/Checker Approvals Inbox.`);
    } else {
      onNotify("Unable to submit approval request.");
    }
  };

  const openReferralModal = (rfc: Record<string, unknown>) => {
    setReferralTarget(rfc);
    setReferralDraft({
      shariahImpactRequired: Boolean(rfc.shariah_impact_required),
      shariahClearance: String(rfc.shariah_clearance || "PENDING"),
      shariahReferralRef: String(rfc.shariah_referral_ref || ""),
      shariahReferredTo: String(
        rfc.shariah_referred_to || "Shariah Supervisory Board Secretariat"
      ),
      shariahReferralDate: String(rfc.shariah_referral_date || ""),
      shariahDecisionDate: String(rfc.shariah_decision_date || ""),
      shariahReferralNotes: String(rfc.shariah_referral_notes || ""),
    });
  };

  const handleSaveReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referralTarget) return;
    setSavingReferral(true);
    try {
      const res = await apiFetch(`/changes/${Number(referralTarget.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(referralDraft),
      });
      if (res.ok) {
        setReferralTarget(null);
        onNotify(`Updated IFB Shariah referral record for ${String(referralTarget.rfc_code)}.`);
        await loadSnapshot();
      } else {
        onNotify("Unable to update referral — check your role permissions.");
      }
    } finally {
      setSavingReferral(false);
    }
  };

  const triggerPrintBoardReport = () => {
    document.body.classList.add("it-grc-report-printing");
    window.print();
    setTimeout(() => {
      document.body.classList.remove("it-grc-report-printing");
    }, 300);
  };

  const renderRegulatoryReadinessStrip = () => {
    if (!data) return null;
    const targets = [
      { code: "NBE-IT", label: "NBE IT Directives", navId: "d02-nbe-comp" },
      { code: "INSA", label: "INSA National Cyber", navId: "d02-insa-req" },
      { code: "SWIFT-CSP", label: "SWIFT CSP", navId: "d02-swift-csp" },
      { code: "PCI-DSS", label: "PCI DSS v4.0.1", navId: "d02-pci-dss" },
    ];
    return (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 }}>
        {targets.map((t) => {
          const fw = data.itGrc.itFrameworks.find((f) => f.code === t.code);
          const pct = fw?.compliancePct ?? 0;
          const color = pct >= 85 ? "#0f766e" : pct >= 75 ? "#b45309" : "#b91c1c";
          const bg = pct >= 85 ? "#f0fdfa" : pct >= 75 ? "#fffbeb" : "#fef2f2";
          const bd = pct >= 85 ? "#99f6e4" : pct >= 75 ? "#fde68a" : "#fecaca";
          return (
            <button
              key={t.code}
              type="button"
              onClick={() => (onSelectNavId ? onSelectNavId(t.navId) : onNavigate("Tech Compliance Dashboard"))}
              style={{
                textAlign: "left",
                padding: "12px 14px",
                borderRadius: 10,
                border: `1px solid ${bd}`,
                background: bg,
                cursor: "pointer",
                display: "grid",
                gap: 4,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                <small style={{ fontSize: 10, fontWeight: 800, color: "#334155", letterSpacing: "0.04em" }}>
                  {t.label}
                </small>
                <span style={{ fontSize: 9.5, fontWeight: 700, color, border: `1px solid ${bd}`, background: "#fff", padding: "1px 6px", borderRadius: 4 }}>
                  {fw?.legalStatus || "REGULATORY"}
                </span>
              </div>
              <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color }}>
                {pct}%
              </div>
              <div style={{ height: 5, borderRadius: 999, background: "rgba(15,23,42,0.08)", overflow: "hidden" }}>
                <div style={{ width: `${Math.min(100, Math.max(0, pct))}%`, height: "100%", background: color }} />
              </div>
              <small style={{ fontSize: 10.5, color: "#475569" }}>
                {fw?.mappedControls ?? 0} mapped controls · {fw?.edition || "Active"}
              </small>
            </button>
          );
        })}
      </div>
    );
  };

  const renderRegister = (collection: ItGrcCollectionKey) => {
    const cfg = IT_GRC_REGISTER_CONFIGS[collection];
    if (!cfg || !data) return null;
    const rows = (data.itGrc[collection] as unknown as Array<Record<string, unknown>>) || [];
    const filterOptions = cfg.filterKey
      ? Array.from(new Set(rows.map((r) => String(r[cfg.filterKey!] || "")).filter(Boolean)))
      : [];
    const q = search.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (cfg.filterKey && filterVal !== "ALL" && String(row[cfg.filterKey] || "") !== filterVal) {
        return false;
      }
      if (q) {
        const hay = Object.values(row).map((v) => String(v ?? "")).join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return (
      <div className="panel" style={{ display: "grid", gap: 12 }}>
        <div className="panel-head" style={{ flexWrap: "wrap", gap: 10 }}>
          <div>
            <h3>{cfg.title}</h3>
            <p>{cfg.subtitle}</p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="secondary whitespace-nowrap"
              disabled={filtered.length === 0}
              onClick={() => {
                downloadCsvFile(
                  cfg.csvFilename,
                  cfg.columns.map((c) => c.label),
                  filtered.map((r) => cfg.columns.map((c) => fmtCell(r[c.key])))
                );
                onNotify(`${cfg.csvFilename} exported.`);
              }}
            >
              <Download size={14} /> Export CSV
            </button>
            {canEdit && (
              <button
                type="button"
                className="primary whitespace-nowrap"
                onClick={() => openCreateModal(cfg)}
              >
                <Plus size={14} /> Add record
              </button>
            )}
          </div>
        </div>

        <div className="list-tools" style={{ gap: 8, flexWrap: "wrap" }}>
          <div className="search" style={{ flex: 1, minWidth: 220 }}>
            <Search size={14} />
            <input
              placeholder={`Search ${cfg.title.toLowerCase()}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="iconbtn"
                aria-label="Clear search"
                onClick={() => setSearch("")}
                style={{ padding: 2 }}
              >
                <X size={13} />
              </button>
            )}
          </div>
          {cfg.filterKey && filterOptions.length > 0 && (
            <select
              className="ia-inline-select"
              value={filterVal}
              onChange={(e) => setFilterVal(e.target.value)}
            >
              <option value="ALL">All {cfg.filterLabel || "Filters"}</option>
              {filterOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                {cfg.columns.map((col) => (
                  <th key={col.key}>{col.label}</th>
                ))}
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={cfg.columns.length + 1} style={{ textAlign: "center", padding: 24, color: "#64748b" }}>
                    No matching records found.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={String(row.id)}>
                    {cfg.columns.map((col) => {
                      const raw = row[col.key];
                      const text =
                        col.numeric && col.key === "investmentEtb"
                          ? Number(raw || 0).toLocaleString()
                          : fmtCell(raw);
                      if (col.badge) {
                        const st = getBadgeStyle(text);
                        return (
                          <td key={col.key}>
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                padding: "2px 7px",
                                borderRadius: 5,
                                background: st.bg,
                                color: st.fg,
                                border: `1px solid ${st.bd}`,
                                whiteSpace: "nowrap",
                              }}
                            >
                              {text.replaceAll("_", " ")}
                            </span>
                          </td>
                        );
                      }
                      return (
                        <td
                          key={col.key}
                          className={`${col.mono ? "mono-cell" : ""} ${col.numeric ? "tabular-nums" : ""}`}
                        >
                          {text}
                          {col.suffix && text !== "—" ? col.suffix : ""}
                        </td>
                      );
                    })}
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="mini-btn whitespace-nowrap"
                          disabled={!canEdit}
                          onClick={() => openEditModal(cfg, row)}
                        >
                          <Edit3 size={12} /> Edit
                        </button>
                        {canEdit && cfg.approvalEntityType && (
                          <button
                            type="button"
                            className="mini-btn whitespace-nowrap"
                            onClick={() => void handleRequestApproval(cfg, row)}
                          >
                            Approve
                          </button>
                        )}
                        {canEdit && (
                          <button
                            type="button"
                            className="mini-btn whitespace-nowrap"
                            style={{ color: "#b91c1c", borderColor: "#fecaca" }}
                            title="Delete record"
                            onClick={() => void handleDeleteRecord(collection, Number(row.id))}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderDashboardCharts = () => {
    if (!data) return null;
    const vulnCounts = ["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((sev) => ({
      name: sev,
      count: data.itGrc.vulnerabilities.filter((v) => v.severity === sev && v.status !== "PATCHED").length,
      fill: sev === "CRITICAL" ? "#b91c1c" : sev === "HIGH" ? "#d97706" : sev === "MEDIUM" ? "#2563eb" : "#0f766e",
    }));
    const fwTop = [...data.itGrc.itFrameworks]
      .sort((a, b) => a.compliancePct - b.compliancePct)
      .slice(0, 8)
      .map((f) => ({ name: f.code, pct: f.compliancePct }));
    const uptimeData = data.itGrc.resilienceMetrics.map((m) => ({
      name: m.code,
      uptime: m.uptimePct,
      spof: m.spofIdentified,
    }));

    return (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 14 }}>
        <div className="panel" style={{ padding: 14 }}>
          <b style={{ fontSize: 12.5, color: "#0f172a" }}>Lowest Framework Compliance (%)</b>
          <div style={{ width: "100%", height: 220, marginTop: 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fwTop} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="name" width={78} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="pct" fill="#182e4b" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel" style={{ padding: 14 }}>
          <b style={{ fontSize: 12.5, color: "#0f172a" }}>Open Vulnerabilities by Severity</b>
          <div style={{ width: "100%", height: 220, marginTop: 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={vulnCounts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {vulnCounts.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel" style={{ padding: 14 }}>
          <b style={{ fontSize: 12.5, color: "#0f172a" }}>System Availability (%)</b>
          <div style={{ width: "100%", height: 220, marginTop: 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={uptimeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis domain={[99, 100]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="uptime" radius={[4, 4, 0, 0]}>
                  {uptimeData.map((entry) => (
                    <Cell key={entry.name} fill={entry.spof ? "#d97706" : "#0f766e"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    );
  };

  const activeRoleMeta = useMemo(
    () => IT_GRC_ROLE_DASHBOARDS.find((r) => r.role === roleView) || IT_GRC_ROLE_DASHBOARDS[0],
    [roleView]
  );

  const renderHeatmap = () => {
    const itRisks = data?.shared.itRisks || [];
    const cellRisks = selectedCell
      ? itRisks.filter(
          (r) =>
            (r.residual_likelihood ?? r.inherent_likelihood ?? 3) === selectedCell.l &&
            (r.residual_impact ?? r.inherent_impact ?? 3) === selectedCell.i
        )
      : itRisks;

    return (
      <div className="panel" style={{ display: "grid", gap: 14 }}>
        <div className="panel-head" style={{ flexWrap: "wrap", gap: 10 }}>
          <div>
            <h3>IT &amp; Technology Residual Risk Heatmap (5×5)</h3>
            <p>Live view of technology, cyber, cloud, API, infrastructure &amp; vendor risks linked to the shared Enterprise Risk Register.</p>
          </div>
          <button
            type="button"
            className="secondary whitespace-nowrap"
            onClick={() => onNavigate("Enterprise Risk")}
          >
            Open Shared Risk Register <ArrowRight size={14} />
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 6 }}>
          {[5, 4, 3, 2, 1].map((l) =>
            [1, 2, 3, 4, 5].map((i) => {
              const score = l * i;
              const cnt = itRisks.filter(
                (r) =>
                  (r.residual_likelihood ?? r.inherent_likelihood ?? 3) === l &&
                  (r.residual_impact ?? r.inherent_impact ?? 3) === i
              ).length;
              const bg =
                score >= 15
                  ? "#fee2e2"
                  : score >= 10
                  ? "#ffedd5"
                  : score >= 5
                  ? "#fef9c3"
                  : "#dcfce7";
              const isSelected = selectedCell?.l === l && selectedCell?.i === i;
              return (
                <button
                  key={`${l}-${i}`}
                  type="button"
                  onClick={() =>
                    setSelectedCell((prev) => (prev?.l === l && prev?.i === i ? null : { l, i }))
                  }
                  style={{
                    background: bg,
                    border: isSelected ? "2px solid #182e4b" : "1px solid rgba(15,23,42,0.12)",
                    borderRadius: 8,
                    padding: "12px 8px",
                    textAlign: "center",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ fontSize: 10, fontWeight: 700, color: "#475569" }}>
                    L{l} × I{i} ({score})
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
                    {cnt}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {selectedCell && (
          <button
            type="button"
            className="mini-btn"
            style={{ width: "fit-content" }}
            onClick={() => setSelectedCell(null)}
          >
            Clear cell filter (L{selectedCell.l} × I{selectedCell.i})
          </button>
        )}

        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>RISK CODE</th>
                <th>TITLE</th>
                <th>CATEGORY</th>
                <th>OWNER</th>
                <th>RESIDUAL</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {cellRisks.map((r) => {
                const sc =
                  (r.residual_likelihood ?? r.inherent_likelihood ?? 3) *
                  (r.residual_impact ?? r.inherent_impact ?? 3);
                const st = getBadgeStyle(r.status);
                return (
                  <tr key={r.id}>
                    <td className="mono-cell">{r.risk_code}</td>
                    <td><b>{r.title}</b></td>
                    <td>{r.category}</td>
                    <td>{r.owner}</td>
                    <td className="tabular-nums font-bold">{sc} / 25</td>
                    <td>
                      <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 5, background: st.bg, color: st.fg, border: `1px solid ${st.bd}` }}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderSharedProxy = (
    title: string,
    description: string,
    targetModule: string,
    rows: Array<Record<string, unknown>>,
    cols: Array<{ key: string; label: string; mono?: boolean; badge?: boolean }>,
    extraSection?: React.ReactNode
  ) => (
    <div className="panel" style={{ display: "grid", gap: 12 }}>
      <div className="panel-head" style={{ flexWrap: "wrap", gap: 10 }}>
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
        <button
          type="button"
          className="primary whitespace-nowrap"
          onClick={() => onNavigate(targetModule)}
        >
          Open {targetModule} <ArrowRight size={14} />
        </button>
      </div>
      {extraSection}
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c.key}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 15).map((r, idx) => (
              <tr key={String(r.id ?? idx)}>
                {cols.map((c) => {
                  const val = fmtCell(r[c.key]);
                  if (c.badge) {
                    const st = getBadgeStyle(val);
                    return (
                      <td key={c.key}>
                        <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 5, background: st.bg, color: st.fg, border: `1px solid ${st.bd}` }}>
                          {val.replaceAll("_", " ")}
                        </span>
                      </td>
                    );
                  }
                  return (
                    <td key={c.key} className={c.mono ? "mono-cell" : ""}>
                      {val}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const s = data?.summary;
  const boundCollection = VIEW_TO_COLLECTION[view];

  return (
    <MotionConfig reducedMotion="user">
      <motion.section
        key={view}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        style={{ display: "grid", gap: 14, marginBottom: 24 }}
      >
        {/* Dedicated Header Banner */}
        <div
          className="panel"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            padding: 16,
            background: "linear-gradient(125deg, #0f172a 0%, #182e4b 68%, #0f766e 100%)",
            color: "#fff",
            border: "none",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: "rgba(255,255,255,0.14)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Cpu size={20} color="#fff" />
            </span>
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", opacity: 0.85, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <span>HIJRA BANK · {pageContext?.domainLabel || "TECHNOLOGY & IT GRC 360"}</span>
                {pageContext?.subcatLabel && (
                  <>
                    <span style={{ opacity: 0.6 }}>›</span>
                    <span>{pageContext.subcatLabel}</span>
                  </>
                )}
                {pageContext?.sharedBadge && (
                  <span
                    style={{
                      fontSize: 9.5,
                      fontWeight: 700,
                      padding: "1px 7px",
                      borderRadius: 999,
                      background: "rgba(255,255,255,0.18)",
                      border: "1px solid rgba(255,255,255,0.28)",
                      color: "#fff",
                    }}
                  >
                    {pageContext.sharedBadge}
                  </span>
                )}
              </div>
              <h2 style={{ margin: "2px 0 0", fontSize: 18, color: "#fff" }}>
                {pageContext?.title || view}
              </h2>
              <small style={{ opacity: 0.84 }}>
                {pageContext?.contextNote ||
                  `Integrated with shared Enterprise Risks, Control Library (${s?.sharedControlsCount ?? 0}), Evidence (${s?.evidenceCount ?? 0}) & Approvals (${s?.pendingApprovalsCount ?? 0})`}
              </small>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {onOpenApprovals && (
              <button
                type="button"
                className="secondary"
                onClick={onOpenApprovals}
                style={{ fontSize: 11.5, background: "rgba(255,255,255,0.12)", color: "#fff", borderColor: "rgba(255,255,255,0.28)" }}
              >
                <ShieldCheck size={13} /> Approvals ({s?.pendingApprovalsCount ?? 0})
              </button>
            )}
            <button
              type="button"
              className="secondary"
              onClick={() => setReportModalOpen(true)}
              style={{ fontSize: 11.5, background: "rgba(255,255,255,0.16)", color: "#fff", borderColor: "rgba(255,255,255,0.34)" }}
            >
              <Printer size={13} /> Board / NBE Report
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => void loadSnapshot()}
              style={{ fontSize: 11.5, background: "rgba(255,255,255,0.12)", color: "#fff", borderColor: "rgba(255,255,255,0.28)" }}
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
          </div>
        </div>

        {/* IFB / Shariah Separation Notice for IFB-sensitive technology views */}
        {pageContext?.ifbBoundaryNote && (
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              padding: "10px 14px",
              borderRadius: 10,
              background: "#fffbeb",
              border: "1px solid #fde68a",
              color: "#78350f",
              fontSize: 11.5,
              lineHeight: 1.5,
            }}
          >
            <ShieldCheck size={16} color="#b45309" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <b>IFB Shariah Governance Separation:</b> Technology GRC records and tracks
              Shariah-impact referrals and approval status for technology changes (CBS, Murabaha /
              Mudarabah / Ijarah, profit distribution, payment integrations, and outsourcing). It
              does <b>not</b> independently issue Shariah rulings or replace the Shariah Supervisory
              Board or authorized Shariah function.
            </div>
          </div>
        )}

        {/* OVERVIEW DASHBOARD */}
        {view === "IT GRC Dashboard" && (
          <>
            {/* 4 Headline Technology Risk Overview KPIs */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
              {[
                { label: "Open IT Risks", value: s?.itRisksCount ?? "—", sub: `Live register integration (${s?.totalEnterpriseRisks ?? 0} enterprise)`, fg: "#182e4b", bg: "#f8fafc", bd: "#cbd5e1", target: "IT Risk Register" as ItGrcViewKey },
                { label: "Control Effectiveness", value: `${s?.controlCompliancePct ?? 0}%`, sub: "Based on tested controls", fg: "#0f766e", bg: "#f0fdfa", bd: "#99f6e4", target: "IT Control Testing" as ItGrcViewKey },
                { label: "Compliance Readiness", value: `${s?.avgFrameworkCompliancePct ?? 0}%`, sub: "Mapped regulatory obligations", fg: "#1d4ed8", bg: "#eff6ff", bd: "#bfdbfe", target: "Tech Compliance Dashboard" as ItGrcViewKey },
                { label: "Overdue Remediation", value: s?.overdueCapaCount ?? "—", sub: "Open CAPA actions (findings, CVEs & DR)", fg: "#b91c1c", bg: "#fef2f2", bd: "#fecaca", target: "IT Audit & Remediation" as ItGrcViewKey },
              ].map((kpi) => (
                <button
                  key={kpi.label}
                  type="button"
                  onClick={() => onNavigate(kpi.target)}
                  style={{
                    textAlign: "left",
                    background: kpi.bg,
                    border: `1px solid ${kpi.bd}`,
                    borderRadius: 11,
                    padding: "14px 16px",
                    cursor: "pointer",
                  }}
                >
                  <small style={{ color: "#475569", fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                    {kpi.label}
                  </small>
                  <div className="tabular-nums" style={{ fontSize: 28, fontWeight: 800, color: kpi.fg, marginTop: 3 }}>
                    {kpi.value}
                  </div>
                  <small style={{ color: "#64748b", fontSize: 11 }}>{kpi.sub}</small>
                </button>
              ))}
            </div>

            {/* Operational Telemetry Strip */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 10 }}>
              {[
                { label: "Open Findings", value: s?.openFindingsCount ?? "—", sub: "Audit & assessment gaps", fg: "#b45309", bg: "#fffbeb", bd: "#fde68a", target: "IT Audit & Remediation" as ItGrcViewKey },
                { label: "Critical/High CVEs", value: s?.criticalVulnsOpen ?? 0, sub: "Unpatched exposure", fg: "#991b1b", bg: "#fff5f5", bd: "#fecaca", target: "Vulnerability & Patch" as ItGrcViewKey },
                { label: "Active SOC Alerts", value: s?.socAlertsActive ?? 0, sub: "FortiSIEM / WAF / EDR", fg: "#1d4ed8", bg: "#eff6ff", bd: "#bfdbfe", target: "SOC & Security Assurance" as ItGrcViewKey },
                { label: "Change Success Rate", value: `${s?.changeSuccessRate ?? 0}%`, sub: "CAB approved/deployed", fg: "#166534", bg: "#f0fdf4", bd: "#bbf7d0", target: "Change & CAB Management" as ItGrcViewKey },
                { label: "Avg System Uptime", value: `${s?.avgUptimePct ?? 99.9}%`, sub: `${s?.spofCount ?? 0} SPOF flagged`, fg: "#0f766e", bg: "#f0fdfa", bd: "#99f6e4", target: "Technology Resilience" as ItGrcViewKey },
              ].map((kpi) => (
                <button
                  key={kpi.label}
                  type="button"
                  onClick={() => onNavigate(kpi.target)}
                  style={{
                    textAlign: "left",
                    background: kpi.bg,
                    border: `1px solid ${kpi.bd}`,
                    borderRadius: 10,
                    padding: "12px 14px",
                    cursor: "pointer",
                  }}
                >
                  <small style={{ color: "#475569", fontSize: 10.5, fontWeight: 700, textTransform: "uppercase" }}>
                    {kpi.label}
                  </small>
                  <div className="tabular-nums" style={{ fontSize: 23, fontWeight: 800, color: kpi.fg, marginTop: 2 }}>
                    {kpi.value}
                  </div>
                  <small style={{ color: "#64748b", fontSize: 10.5 }}>{kpi.sub}</small>
                </button>
              ))}
            </div>

            {/* Role-specific dashboard selector */}
            <div className="panel" style={{ padding: 14, display: "grid", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div>
                  <b style={{ fontSize: 13, color: "#0f172a" }}>Role-Specific Stakeholder Views</b>
                  <div className="muted" style={{ fontSize: 11 }}>
                    Audience: <b>{activeRoleMeta.audience}</b> — recommended modules below
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {activeRoleMeta.focusModules.map((mod) => (
                    <button
                      key={mod}
                      type="button"
                      className="primary"
                      style={{ fontSize: 11, padding: "4px 10px" }}
                      onClick={() => onNavigate(mod)}
                    >
                      {mod} <ArrowRight size={12} />
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {IT_GRC_ROLE_DASHBOARDS.map((r) => (
                  <button
                    key={r.role}
                    type="button"
                    onClick={() => setRoleView(r.role)}
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "4px 10px",
                      borderRadius: 6,
                      border: roleView === r.role ? "1px solid #182e4b" : "1px solid #cbd5e1",
                      background: roleView === r.role ? "#182e4b" : "#fff",
                      color: roleView === r.role ? "#fff" : "#334155",
                      cursor: "pointer",
                    }}
                  >
                    {r.role}
                  </button>
                ))}
              </div>
            </div>

            {/* Common Control Engine Pipeline */}
            <div className="panel" style={{ padding: 12 }}>
              <small style={{ fontWeight: 700, color: "#475569", textTransform: "uppercase", fontSize: 10 }}>
                Unified IT GRC Control &amp; Assurance Engine
              </small>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                {PIPELINE_STEPS.map((step, idx) => (
                  <div key={step} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: "5px 10px",
                        borderRadius: 7,
                        background: "#eff6ff",
                        border: "1px solid #bfdbfe",
                        color: "#1e3a8a",
                      }}
                    >
                      {step}
                    </span>
                    {idx < PIPELINE_STEPS.length - 1 && <ArrowRight size={13} color="#64748b" />}
                  </div>
                ))}
              </div>
            </div>

            {renderDashboardCharts()}

            {/* Key Technology Risk & Assurance Sections */}
            <div className="panel" style={{ padding: 14, display: "grid", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div>
                  <b style={{ fontSize: 13.5, color: "#0f172a" }}>Key Technology Risk &amp; Assurance Views</b>
                  <div className="muted" style={{ fontSize: 11 }}>
                    Direct access to all 11 executive oversight areas backed by live shared registers
                  </div>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 8 }}>
                {[
                  { title: "IT risk heatmap & top critical risks", navId: "top-heatmap", target: "IT Risk Heatmap" },
                  { title: "NBE / INSA regulatory compliance", navId: "d02-nbe-comp", target: "Tech Compliance Dashboard" },
                  { title: "ISO 27001 & cyber control effectiveness", navId: "d03-iso-assess", target: "ISMS / ISO 27001" },
                  { title: "CBS & digital banking risk indicators", navId: "d05-cbs-risk", target: "Digital Banking & API" },
                  { title: "Network, firewall, WAF & infra compliance", navId: "d04-firewall", target: "Network, DMZ & Firewall" },
                  { title: "Vulnerability & patch remediation trends", navId: "d03-vuln-mgmt", target: "Vulnerability & Patch" },
                  { title: "Third-party & payment integration risk", navId: "d05-payment-gw", target: "Third-Party IT Risk" },
                  { title: "IT audit findings & overdue CAPA", navId: "d08-findings-reg", target: "IT Audit & Remediation" },
                  { title: "DR readiness, RTO/RPO & availability", navId: "d07-rto-rpo", target: "BCP & Disaster Recovery" },
                  { title: "IT change & CAB security clearance", navId: "d06-sec-clear", target: "Change & CAB Management" },
                  { title: "Executive & Board technology risk reports", navId: "d09-exec-board", target: "IT GRC Analytics" },
                ].map((sec) => (
                  <button
                    key={sec.title}
                    type="button"
                    onClick={() => (onSelectNavId ? onSelectNavId(sec.navId) : onNavigate(sec.target))}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      padding: "9px 11px",
                      borderRadius: 8,
                      border: "1px solid #e2e8f0",
                      background: "#f8fafc",
                      color: "#182e4b",
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <span>{sec.title}</span>
                    <ArrowRight size={13} color="#0f766e" style={{ flexShrink: 0 }} />
                  </button>
                ))}
              </div>
            </div>

            {/* IFB Banking-Specific Technology GRC Scope */}
            <div className="panel" style={{ padding: 14, display: "grid", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
                <div>
                  <b style={{ fontSize: 13.5, color: "#0f172a" }}>IFB Banking-Specific Technology GRC Scope</b>
                  <div className="muted" style={{ fontSize: 11 }}>
                    Technology GRC tracks Shariah-impact referrals and approval status only — Shariah rulings remain exclusively with the authorized Shariah governance function.
                  </div>
                </div>
              </div>
              <div className="tablewrap">
                <table>
                  <thead>
                    <tr>
                      <th>BANKING TECHNOLOGY AREA</th>
                      <th>REQUIRED GRC TREATMENT</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {IFB_TECH_GRC_SCOPE_MATRIX.map((row) => (
                      <tr key={row.area}>
                        <td><b>{row.area}</b></td>
                        <td>{row.treatment}</td>
                        <td>
                          <button
                            type="button"
                            className="mini-btn whitespace-nowrap"
                            onClick={() =>
                              onSelectNavId ? onSelectNavId(row.navId) : onNavigate(row.targetView)
                            }
                          >
                            Open view <ArrowRight size={11} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 9-Domain Module Launcher Grid */}
            <div className="panel" style={{ padding: 14, display: "grid", gap: 12 }}>
              <b style={{ fontSize: 13.5, color: "#0f172a" }}>9 Technology &amp; IT GRC Domains</b>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 10 }}>
                {TECH_GRC_DOMAIN_GROUPS.map((dom) => (
                  <div
                    key={dom.id}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: 10,
                      padding: 12,
                      background: "#f8fafc",
                      display: "grid",
                      gap: 7,
                      alignContent: "start",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onExpandDomain?.(dom.id)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 6,
                        border: 0,
                        background: "transparent",
                        padding: 0,
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      <small style={{ fontSize: 10, fontWeight: 800, color: "#0f766e", letterSpacing: "0.06em" }}>
                        {dom.number} · {dom.label}
                      </small>
                      <ArrowRight size={12} color="#0f766e" />
                    </button>
                    <div style={{ display: "grid", gap: 5 }}>
                      {dom.subcategories.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() =>
                            onSelectNavId && sub.items[0]
                              ? onSelectNavId(sub.items[0].id)
                              : onNavigate(sub.items[0]?.targetView || "IT GRC Dashboard")
                          }
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "6px 8px",
                            borderRadius: 6,
                            border: "1px solid #e2e8f0",
                            background: "#fff",
                            color: "#0f172a",
                            fontSize: 11.2,
                            fontWeight: 600,
                            cursor: "pointer",
                            textAlign: "left",
                          }}
                        >
                          <span>{sub.label}</span>
                          <span style={{ fontSize: 10, color: "#64748b", fontWeight: 700 }}>
                            {sub.items.length}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* HEATMAP */}
        {view === "IT Risk Heatmap" && renderHeatmap()}

        {/* REGULATORY READINESS STRIP */}
        {view === "Tech Compliance Dashboard" && renderRegulatoryReadinessStrip()}

        {/* SCHEMA-DRIVEN REGISTERS */}
        {boundCollection && renderRegister(boundCollection)}

        {/* SHARED INTEGRATED VIEWS */}
        {view === "IT Policies & Standards" &&
          renderSharedProxy(
            "IT Policies, Standards & Procedures",
            "Integrated with the shared Policy Lifecycle register — zero duplicate policies.",
            "Governance",
            data?.shared.policies || [],
            [
              { key: "policy_code", label: "CODE", mono: true },
              { key: "title", label: "POLICY TITLE" },
              { key: "version", label: "VERSION", mono: true },
              { key: "owner", label: "OWNER" },
              { key: "review_date", label: "NEXT REVIEW", mono: true },
              { key: "status", label: "STATUS", badge: true },
            ],
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 6, padding: 10, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
              {IT_POLICY_CHECKLIST.map((pol) => (
                <div key={pol} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, color: "#334155" }}>
                  <CheckCircle2 size={13} color="#0f766e" /> {pol}
                </div>
              ))}
            </div>
          )}

        {view === "IT Risk Register" &&
          renderSharedProxy(
            "Technology & IT Risk Register (Shared Enterprise Link)",
            "Filtered live view of cyber, infrastructure, CBS, database, network, digital banking, and third-party IT risks.",
            "Enterprise Risk",
            (data?.shared.itRisks || []) as unknown as Array<Record<string, unknown>>,
            [
              { key: "risk_code", label: "RISK CODE", mono: true },
              { key: "title", label: "RISK TITLE" },
              { key: "category", label: "CATEGORY" },
              { key: "owner", label: "OWNER" },
              { key: "status", label: "STATUS", badge: true },
            ]
          )}

        {view === "IT Control Library" &&
          renderSharedProxy(
            "Unified IT Master Control Library (ITG-001 to ITG-010)",
            `Maps technology controls to all 15 frameworks and links to ${s?.sharedControlsCount ?? 0} enterprise catalog controls.`,
            "Control Management",
            IT_CORE_CONTROL_EXAMPLES.map((c, idx) => ({ id: idx + 1, ...c, status: "ACTIVE" })),
            [
              { key: "code", label: "CONTROL ID", mono: true },
              { key: "title", label: "TECHNOLOGY CONTROL" },
              { key: "evidence", label: "REQUIRED EVIDENCE" },
              { key: "status", label: "STATUS", badge: true },
            ]
          )}

        {view === "IT Infra Risk Assessment" && (
          <div className="panel" style={{ display: "grid", gap: 12 }}>
            <div className="panel-head" style={{ flexWrap: "wrap", gap: 10 }}>
              <div>
                <h3>IT Infrastructure Risk Assessment (371-Control Six-Domain Engine)</h3>
                <p>Use the full 371-control Six-Domain IT Infrastructure Assessment workspace for server, OS, network, virtualization, storage, and DB hardening.</p>
              </div>
              <button
                type="button"
                className="primary whitespace-nowrap"
                onClick={() => onNavigate("IT Infrastructure Assessment")}
              >
                Open 371-Control Assessment <ArrowRight size={14} />
              </button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
              <div style={{ padding: 12, borderRadius: 9, border: "1px solid #e2e8f0", background: "#f8fafc" }}>
                <Server size={16} color="#182e4b" />
                <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
                  {data?.itGrc.itAssets.length ?? 0}
                </div>
                <small className="muted">Tracked CMDB Assets ({s?.eolAssetsCount ?? 0} EOL / Extended)</small>
              </div>
              <div style={{ padding: 12, borderRadius: 9, border: "1px solid #e2e8f0", background: "#f8fafc" }}>
                <Network size={16} color="#0f766e" />
                <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
                  {data?.itGrc.networkRules.length ?? 0}
                </div>
                <small className="muted">Firewall Rules ({s?.overdueFirewallRules ?? 0} overdue/exceptions)</small>
              </div>
              <div style={{ padding: 12, borderRadius: 9, border: "1px solid #e2e8f0", background: "#f8fafc" }}>
                <LockKeyhole size={16} color="#b45309" />
                <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
                  {data?.itGrc.dcDbAssurance.length ?? 0}
                </div>
                <small className="muted">Data Centers, DBs &amp; Backup Vaults</small>
              </div>
            </div>
          </div>
        )}

        {view === "Change & CAB Management" && (
          <div className="panel" style={{ display: "grid", gap: 12 }}>
            <div className="panel-head" style={{ flexWrap: "wrap", gap: 10 }}>
              <div>
                <h3>IT Change, CAB &amp; IFB Shariah-Impact Referral Tracking</h3>
                <p>
                  Standard, Normal, and Emergency technology RFCs with security gate, CAB status,
                  and Shariah-impact referral tracking. Technology GRC only records referral status
                  and never issues Shariah rulings.
                </p>
              </div>
              <button
                type="button"
                className="primary whitespace-nowrap"
                onClick={() => onNavigate("Cybersecurity GRC")}
              >
                Open Cybersecurity GRC <ArrowRight size={14} />
              </button>
            </div>
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>RFC</th>
                    <th>CHANGE TITLE</th>
                    <th>SYSTEM TIER</th>
                    <th>SECURITY GATE</th>
                    <th>SHARIAH REFERRAL</th>
                    <th>REFERRAL REF / TO</th>
                    <th>CAB STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.shared.changeRequests || []).map((rfc, idx) => {
                    const secStyle = getBadgeStyle(String(rfc.security_clearance || "PENDING"));
                    const shStyle = getBadgeStyle(String(rfc.shariah_clearance || "NOT_REQUIRED"));
                    const cabStyle = getBadgeStyle(String(rfc.cab_status || "CAB_REVIEW"));
                    return (
                      <tr key={String(rfc.id ?? idx)}>
                        <td className="mono-cell">{fmtCell(rfc.rfc_code)}</td>
                        <td>
                          <b>{fmtCell(rfc.title)}</b>
                          {rfc.shariah_referral_date ? (
                            <div style={{ fontSize: 10, color: "#64748b" }}>
                              Referred: {fmtCell(rfc.shariah_referral_date)}
                              {rfc.shariah_decision_date
                                ? ` · Decision: ${fmtCell(rfc.shariah_decision_date)}`
                                : ""}
                            </div>
                          ) : null}
                        </td>
                        <td>{fmtCell(rfc.system_tier)}</td>
                        <td>
                          <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 5, background: secStyle.bg, color: secStyle.fg, border: `1px solid ${secStyle.bd}`, whiteSpace: "nowrap" }}>
                            {fmtCell(rfc.security_clearance).replaceAll("_", " ")}
                          </span>
                        </td>
                        <td>
                          <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 5, background: shStyle.bg, color: shStyle.fg, border: `1px solid ${shStyle.bd}`, whiteSpace: "nowrap" }}>
                            {fmtCell(rfc.shariah_clearance).replaceAll("_", " ")}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontSize: 11 }}>
                            <span className="mono-cell">{fmtCell(rfc.shariah_referral_ref)}</span>
                            <div style={{ fontSize: 10, color: "#64748b" }}>
                              {fmtCell(rfc.shariah_referred_to)}
                            </div>
                          </div>
                        </td>
                        <td>
                          <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 5, background: cabStyle.bg, color: cabStyle.fg, border: `1px solid ${cabStyle.bd}`, whiteSpace: "nowrap" }}>
                            {fmtCell(rfc.cab_status).replaceAll("_", " ")}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="mini-btn whitespace-nowrap"
                            disabled={!canEdit}
                            onClick={() => openReferralModal(rfc)}
                          >
                            <Edit3 size={12} /> Referral
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {view === "Tech Incident Management" &&
          renderSharedProxy(
            "Technology Incident & CAPA Management (Shared Register)",
            "Operational, cyber, and privacy incidents with root cause, CAPA actions, and SLA deadlines.",
            "Incident & Issue Management",
            data?.shared.incidents || [],
            [
              { key: "incident_code", label: "CODE", mono: true },
              { key: "title", label: "INCIDENT" },
              { key: "category", label: "CATEGORY" },
              { key: "severity", label: "SEVERITY", badge: true },
              { key: "status", label: "STATUS", badge: true },
            ]
          )}

        {view === "Third-Party IT Risk" &&
          renderSharedProxy(
            "Third-Party IT & Outsourcing Risk (Shared Vendor Register)",
            "IT vendors, fintech partners, TLS expiry alerts, SLAs, exit plans, and risk scores.",
            "Third-Party Risk",
            data?.shared.vendors || [],
            [
              { key: "vendor_code", label: "CODE", mono: true },
              { key: "name", label: "VENDOR / PARTNER" },
              { key: "api_integration", label: "INTEGRATION" },
              { key: "criticality", label: "CRITICALITY", badge: true },
              { key: "sla_status", label: "SLA", badge: true },
              { key: "exit_plan_status", label: "EXIT PLAN", badge: true },
            ]
          )}

        {view === "IT Audit & Remediation" &&
          renderSharedProxy(
            "IT Audit Management, Findings & CAPA (Shared Internal Audit)",
            "Live findings, remediation owners, due dates, and independent validation from the Internal Audit module.",
            "Findings Register",
            data?.shared.findings || [],
            [
              { key: "finding_code", label: "CODE", mono: true },
              { key: "title", label: "FINDING TITLE" },
              { key: "severity", label: "SEVERITY", badge: true },
              { key: "owner", label: "OWNER" },
              { key: "due_date", label: "DUE DATE", mono: true },
              { key: "status", label: "STATUS", badge: true },
            ]
          )}

        {/* ANALYTICS & INTELLIGENCE */}
        {view === "IT GRC Analytics" && (
          <div style={{ display: "grid", gap: 14 }}>
            <div className="panel" style={{ padding: 14, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <div>
                <h3 style={{ margin: 0 }}>Technology GRC Executive Analytics &amp; Board Reporting</h3>
                <p className="muted" style={{ margin: "2px 0 0", fontSize: 12 }}>
                  Consolidated posture across all 20 IT GRC modules, 15 frameworks, and live shared registers.
                </p>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    if (!data) return;
                    downloadCsvFile(
                      `hijra-it-grc-executive-summary-${data.asOfDate}.csv`,
                      ["Metric", "Value"],
                      [
                        ["IT Risks", data.summary.itRisksCount],
                        ["Control Test Compliance %", data.summary.controlCompliancePct],
                        ["Avg Framework Compliance %", data.summary.avgFrameworkCompliancePct],
                        ["Open Findings", data.summary.openFindingsCount],
                        ["Overdue CAPA", data.summary.overdueCapaCount],
                        ["Critical/High Open CVEs", data.summary.criticalVulnsOpen],
                        ["Active SOC Alerts", data.summary.socAlertsActive],
                        ["Overdue Firewall Rules", data.summary.overdueFirewallRules],
                        ["EOL/Extended Assets", data.summary.eolAssetsCount],
                        ["SPOF Systems", data.summary.spofCount],
                        ["Change Success Rate %", data.summary.changeSuccessRate],
                        ["Avg Uptime %", data.summary.avgUptimePct],
                      ]
                    );
                    onNotify("IT GRC Executive Summary CSV downloaded.");
                  }}
                >
                  <Download size={14} /> Export Summary CSV
                </button>
                <button
                  type="button"
                  className="primary"
                  onClick={() => setReportModalOpen(true)}
                >
                  <Printer size={14} /> Open Printable NBE / Board Report
                </button>
              </div>
            </div>

            {renderRegulatoryReadinessStrip()}

            {renderDashboardCharts()}

            <div className="panel" style={{ padding: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
              {[
                { icon: AlertTriangle, label: "Priority Action: Overdue CVEs", val: data?.itGrc.vulnerabilities.filter((v) => v.status === "OVERDUE").length ?? 0 },
                { icon: ShieldCheck, label: "Framework Readiness Avg", val: `${s?.avgFrameworkCompliancePct ?? 0}%` },
                { icon: Activity, label: "DR Plans Certified", val: `${data?.itGrc.bcpDrPlans.filter((p) => p.status === "CERTIFIED").length ?? 0} / ${data?.itGrc.bcpDrPlans.length ?? 0}` },
                { icon: Layers, label: "Digital APIs VAPT Passed", val: `${data?.itGrc.digitalApis.filter((a) => a.vaptStatus === "PASSED").length ?? 0} / ${data?.itGrc.digitalApis.length ?? 0}` },
                { icon: FileText, label: "ISO 27001 SoA Implemented", val: `${data?.itGrc.ismsSoa.filter((x) => x.implementationStatus === "IMPLEMENTED").length ?? 0} / ${data?.itGrc.ismsSoa.length ?? 0}` },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} style={{ padding: 12, borderRadius: 9, border: "1px solid #e2e8f0", background: "#f8fafc", display: "flex", alignItems: "center", gap: 10 }}>
                    <Icon size={18} color="#182e4b" />
                    <div>
                      <small className="muted" style={{ fontSize: 10.5 }}>{item.label}</small>
                      <div className="tabular-nums" style={{ fontSize: 17, fontWeight: 800, color: "#0f172a" }}>{item.val}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ADD / EDIT MODAL */}
        {modalOpen && activeCollection && IT_GRC_REGISTER_CONFIGS[activeCollection] && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setModalOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(15,23,42,0.45)",
              zIndex: 90,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
            }}
          >
            <form
              onSubmit={handleSaveRecord}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: 640,
                maxHeight: "86vh",
                overflowY: "auto",
                background: "#fff",
                borderRadius: 12,
                padding: 18,
                display: "grid",
                gap: 12,
                boxShadow: "0 20px 50px rgba(15,23,42,0.22)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ margin: 0, fontSize: 15 }}>
                  {editingId ? "Edit" : "Add"} — {IT_GRC_REGISTER_CONFIGS[activeCollection]!.title}
                </h3>
                <button type="button" className="iconbtn" onClick={() => setModalOpen(false)}>
                  <X size={16} />
                </button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                {IT_GRC_REGISTER_CONFIGS[activeCollection]!.fields.map((f) => (
                  <label key={f.key} style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
                    <span>
                      {f.label}
                      {f.required ? " *" : ""}
                    </span>
                    {f.type === "select" ? (
                      <select
                        value={String(formState[f.key] ?? "")}
                        onChange={(e) => setFormState((prev) => ({ ...prev, [f.key]: e.target.value }))}
                      >
                        {(f.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : f.type === "boolean" ? (
                      <input
                        type="checkbox"
                        checked={Boolean(formState[f.key])}
                        onChange={(e) => setFormState((prev) => ({ ...prev, [f.key]: e.target.checked }))}
                        style={{ width: 16, height: 16 }}
                      />
                    ) : (
                      <input
                        type={f.type}
                        step={f.type === "number" ? "any" : undefined}
                        required={f.required}
                        value={String(formState[f.key] ?? "")}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            [f.key]: f.type === "number" ? Number(e.target.value) : e.target.value,
                          }))
                        }
                      />
                    )}
                  </label>
                ))}
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 6, borderTop: "1px solid #e2e8f0" }}>
                <button type="button" className="secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Add Record"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* IFB SHARIAH-IMPACT REFERRAL MODAL */}
        {referralTarget && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setReferralTarget(null)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(15,23,42,0.45)",
              zIndex: 95,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
            }}
          >
            <form
              onSubmit={handleSaveReferral}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: 600,
                maxHeight: "88vh",
                overflowY: "auto",
                background: "#fff",
                borderRadius: 12,
                padding: 18,
                display: "grid",
                gap: 12,
                boxShadow: "0 20px 50px rgba(15,23,42,0.24)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: "#b45309", letterSpacing: "0.06em" }}>
                    IFB SHARIAH REFERRAL TRACKING
                  </div>
                  <h3 style={{ margin: "2px 0 0", fontSize: 15 }}>
                    {fmtCell(referralTarget.rfc_code)} — {fmtCell(referralTarget.title)}
                  </h3>
                </div>
                <button type="button" className="iconbtn" onClick={() => setReferralTarget(null)}>
                  <X size={16} />
                </button>
              </div>
              <div
                style={{
                  fontSize: 11,
                  padding: "8px 11px",
                  borderRadius: 8,
                  background: "#fffbeb",
                  border: "1px solid #fde68a",
                  color: "#78350f",
                }}
              >
                <b>Governance Separation Notice:</b> This record tracks referral dispatch and
                received approval status only. It does <b>not</b> issue Shariah rulings or replace
                the Shariah Supervisory Board.
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
                  <input
                    type="checkbox"
                    checked={referralDraft.shariahImpactRequired}
                    onChange={(e) =>
                      setReferralDraft((prev) => ({
                        ...prev,
                        shariahImpactRequired: e.target.checked,
                      }))
                    }
                    style={{ width: 16, height: 16 }}
                  />
                  Shariah-Impact Referral Required
                </label>
                <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
                  <span>Referral Status</span>
                  <select
                    value={referralDraft.shariahClearance}
                    onChange={(e) =>
                      setReferralDraft((prev) => ({ ...prev, shariahClearance: e.target.value }))
                    }
                  >
                    <option value="NOT_REQUIRED">NOT_REQUIRED</option>
                    <option value="PENDING">PENDING</option>
                    <option value="REFERRED">REFERRED</option>
                    <option value="CLEARED">CLEARED</option>
                    <option value="CONDITIONAL">CONDITIONAL</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </label>
                <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
                  <span>Referral Reference Code</span>
                  <input
                    type="text"
                    placeholder="e.g. SHR-REF-2026-014"
                    value={referralDraft.shariahReferralRef}
                    onChange={(e) =>
                      setReferralDraft((prev) => ({ ...prev, shariahReferralRef: e.target.value }))
                    }
                  />
                </label>
                <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
                  <span>Referred To (Authorized Function)</span>
                  <input
                    type="text"
                    value={referralDraft.shariahReferredTo}
                    onChange={(e) =>
                      setReferralDraft((prev) => ({ ...prev, shariahReferredTo: e.target.value }))
                    }
                  />
                </label>
                <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
                  <span>Referral Date</span>
                  <input
                    type="date"
                    value={referralDraft.shariahReferralDate}
                    onChange={(e) =>
                      setReferralDraft((prev) => ({ ...prev, shariahReferralDate: e.target.value }))
                    }
                  />
                </label>
                <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
                  <span>Decision Received Date</span>
                  <input
                    type="date"
                    value={referralDraft.shariahDecisionDate}
                    onChange={(e) =>
                      setReferralDraft((prev) => ({ ...prev, shariahDecisionDate: e.target.value }))
                    }
                  />
                </label>
              </div>
              <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
                <span>Referral Summary / Conditions Received</span>
                <textarea
                  rows={3}
                  placeholder="Record referral rationale, conditions, or memo summary..."
                  value={referralDraft.shariahReferralNotes}
                  onChange={(e) =>
                    setReferralDraft((prev) => ({ ...prev, shariahReferralNotes: e.target.value }))
                  }
                />
              </label>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 6, borderTop: "1px solid #e2e8f0" }}>
                <button type="button" className="secondary" onClick={() => setReferralTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="primary" disabled={savingReferral}>
                  {savingReferral ? "Saving..." : "Save Referral Status"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* PRINTABLE NBE / INSA & BOARD TECHNOLOGY RISK READINESS REPORT */}
        {reportModalOpen && data && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setReportModalOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(15,23,42,0.52)",
              zIndex: 96,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
            }}
          >
            <div
              id="it-grc-board-report-sheet"
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: 920,
                maxHeight: "90vh",
                overflowY: "auto",
                background: "#fff",
                borderRadius: 12,
                padding: 24,
                display: "grid",
                gap: 16,
                boxShadow: "0 24px 60px rgba(15,23,42,0.28)",
                color: "#0f172a",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, borderBottom: "2px solid #182e4b", paddingBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: "#0f766e", letterSpacing: "0.08em" }}>
                    HIJRA BANK · TECHNOLOGY &amp; IT GRC 360
                  </div>
                  <h2 style={{ margin: "2px 0 0", fontSize: 20 }}>
                    NBE / INSA &amp; Board Technology Risk Readiness Report
                  </h2>
                  <small style={{ color: "#475569" }}>
                    Generated as of {data.asOfDate} · Confidential — Board Risk &amp; IT Committee / CISO / CIO
                  </small>
                </div>
                <div className="no-print" style={{ display: "flex", gap: 8 }}>
                  <button type="button" className="primary" onClick={triggerPrintBoardReport}>
                    <Printer size={14} /> Print / Save PDF
                  </button>
                  <button type="button" className="iconbtn" onClick={() => setReportModalOpen(false)}>
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 10 }}>
                {[
                  { label: "Open IT Risks", value: data.summary.itRisksCount },
                  { label: "Control Effectiveness", value: `${data.summary.controlCompliancePct}%` },
                  { label: "Avg Regulatory Readiness", value: `${data.summary.avgFrameworkCompliancePct}%` },
                  { label: "Overdue CAPA / CVEs / DR", value: data.summary.overdueCapaCount },
                ].map((k) => (
                  <div key={k.label} style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "10px 12px", background: "#f8fafc" }}>
                    <small style={{ fontSize: 10, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                      {k.label}
                    </small>
                    <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: "#182e4b" }}>
                      {k.value}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <h4 style={{ margin: "0 0 6px", fontSize: 13 }}>1. Regulatory &amp; Mandatory Framework Readiness</h4>
                <div className="tablewrap">
                  <table>
                    <thead>
                      <tr>
                        <th>FRAMEWORK</th>
                        <th>EDITION</th>
                        <th>STATUS</th>
                        <th>MAPPED CONTROLS</th>
                        <th>READINESS</th>
                        <th>OWNER</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.itGrc.itFrameworks
                        .filter((f) => ["NBE-IT", "INSA", "SWIFT-CSP", "PCI-DSS", "ISO27001"].includes(f.code))
                        .map((f) => (
                          <tr key={f.code}>
                            <td><b>{f.name}</b></td>
                            <td className="mono-cell">{f.edition}</td>
                            <td>{f.legalStatus}</td>
                            <td className="tabular-nums">{f.mappedControls}</td>
                            <td className="tabular-nums"><b>{f.compliancePct}%</b></td>
                            <td>{f.owner}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
                <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 12 }}>
                  <h4 style={{ margin: "0 0 6px", fontSize: 12.5 }}>2. ISO/IEC 27001 SoA Summary</h4>
                  <div style={{ display: "grid", gap: 4, fontSize: 11.5 }}>
                    <div>Implemented: <b>{data.itGrc.ismsSoa.filter((x) => x.implementationStatus === "IMPLEMENTED").length}</b></div>
                    <div>Partial / Remediation: <b>{data.itGrc.ismsSoa.filter((x) => x.implementationStatus === "PARTIAL").length}</b></div>
                    <div>Planned: <b>{data.itGrc.ismsSoa.filter((x) => x.implementationStatus === "PLANNED").length}</b></div>
                    <div>IAM/SoD Overdue or Open Exceptions: <b>{data.itGrc.iamAccessReviews.filter((r) => r.status === "OVERDUE" || r.status === "OPEN_EXCEPTION").length}</b></div>
                  </div>
                </div>
                <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 12 }}>
                  <h4 style={{ margin: "0 0 6px", fontSize: 12.5 }}>3. Vulnerability, DR &amp; Availability</h4>
                  <div style={{ display: "grid", gap: 4, fontSize: 11.5 }}>
                    <div>Critical/High Open CVEs: <b>{data.summary.criticalVulnsOpen}</b></div>
                    <div>Overdue Firewall Rules: <b>{data.summary.overdueFirewallRules}</b></div>
                    <div>DR Plans Certified: <b>{data.itGrc.bcpDrPlans.filter((p) => p.status === "CERTIFIED").length} / {data.itGrc.bcpDrPlans.length}</b></div>
                    <div>Average Core System Uptime: <b>{data.summary.avgUptimePct}%</b> ({data.summary.spofCount} SPOF)</div>
                  </div>
                </div>
              </div>

              <div style={{ border: "1px solid #fde68a", background: "#fffbeb", borderRadius: 8, padding: 12 }}>
                <h4 style={{ margin: "0 0 4px", fontSize: 12.5, color: "#78350f" }}>
                  4. IFB Shariah-Impact Change Referrals Summary
                </h4>
                <div style={{ fontSize: 11.5, color: "#78350f" }}>
                  Total RFCs tracked: <b>{data.shared.changeRequests.length}</b> · Requiring Shariah
                  Referral:{" "}
                  <b>{data.shared.changeRequests.filter((c) => Boolean(c.shariah_impact_required)).length}</b>{" "}
                  · Pending / Referred:{" "}
                  <b>
                    {
                      data.shared.changeRequests.filter((c) =>
                        ["PENDING", "REFERRED"].includes(String(c.shariah_clearance || "").toUpperCase())
                      ).length
                    }
                  </b>{" "}
                  · Cleared:{" "}
                  <b>
                    {
                      data.shared.changeRequests.filter(
                        (c) => String(c.shariah_clearance || "").toUpperCase() === "CLEARED"
                      ).length
                    }
                  </b>
                  <div style={{ fontSize: 10.5, marginTop: 4 }}>
                    Boundary Note: Technology GRC logs referral status only. Shariah rulings remain
                    exclusively with the Shariah Supervisory Board / authorized Shariah function.
                  </div>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 16, paddingTop: 18, borderTop: "1px solid #cbd5e1", fontSize: 11 }}>
                <div>
                  <div style={{ borderBottom: "1px solid #475569", height: 28 }} />
                  <b style={{ display: "block", marginTop: 4 }}>Prepared By — CISO / IT Risk</b>
                </div>
                <div>
                  <div style={{ borderBottom: "1px solid #475569", height: 28 }} />
                  <b style={{ display: "block", marginTop: 4 }}>Reviewed By — Chief IS &amp; Tech Officer</b>
                </div>
                <div>
                  <div style={{ borderBottom: "1px solid #475569", height: 28 }} />
                  <b style={{ display: "block", marginTop: 4 }}>Acknowledged By — Board IT Risk Chair</b>
                </div>
              </div>
            </div>
          </div>
        )}
      </motion.section>
    </MotionConfig>
  );
}
