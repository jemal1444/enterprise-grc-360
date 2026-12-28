"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  BookmarkPlus,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Columns3,
  Cpu,
  Download,
  Edit3,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  History,
  Keyboard,
  Landmark,
  Layers,
  LockKeyhole,
  Network,
  Paperclip,
  Plus,
  Presentation,
  Printer,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { refreshClientSession } from "@/lib/client-session";
import { downloadCsvFile } from "@/components/IfbCatalogChartsAndReport";
import {
  downloadFormattedXlsx,
  downloadMultiSheetXlsx,
  type XlsxSheetInput,
} from "@/lib/it-grc-xlsx";
import {
  ItGrcAuditExplorerModal,
  ItGrcBoardDeckModal,
  ItGrcQuickCreateModal,
  ItGrcRiskAppetitePanel,
  ItGrcThresholdsModal,
} from "@/components/ItGrcAdvancedSuite";
import {
  ItGrcCommandPalette,
  ItGrcShortcutsHelpModal,
} from "@/components/ItGrcCommandSuite";
import {
  ItGrcDependencyMapModal,
  ItGrcEvidenceRequestsModal,
  ItGrcPirTimelineModal,
  ItGrcPolicyAttestationsModal,
} from "@/components/ItGrcTrackersSuite";
import {
  ItGrcRbacSodMatrixModal,
  ItGrcWhatIfSimulatorModal,
} from "@/components/ItGrcIntelligenceSuite";
import {
  ItGrcCsvImportModal,
  ItGrcRecordHistoryDrawer,
  ItGrcRegulatorPacksModal,
  ItGrcRoleFocusStrip,
  ItGrcSlaAlertsBell,
  ItGrcSlaBanner,
  getWorkflowStageStyle,
  type RecordDrawerTarget,
  type SlaAlertPayload,
} from "@/components/ItGrcEnterpriseTools";
import type { GrcRole } from "@/lib/grc-store";
import {
  ItGrcBoardReportModal,
  ItGrcEvidenceModal,
  ItGrcExecutiveNarrativeCard,
  ItGrcExtendedCharts,
  ItGrcFrameworkGapAnalysis,
  ItGrcRfcModal,
  type ItGrcSnapshotData,
} from "@/components/ItGrcModalsAndAnalytics";
import {
  IT_CORE_CONTROL_EXAMPLES,
  IT_GRC_COLLECTION_KEYS,
  IT_GRC_ROLE_DASHBOARDS,
  type ItGrcCollectionKey,
  type ItGrcRoleDashboard,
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

type ItGrcApiPayload = ItGrcSnapshotData;

interface TechnologyItGrcWorkspaceProps {
  view: ItGrcViewKey;
  apiBase: string;
  token: string;
  role?: GrcRole;
  username?: string;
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

const AUTOSAVE_STORAGE_KEY = "hijra_it_grc_autosave_v1";
const RESTORED_SESSION_KEY = "hijra_it_grc_restored_once";
const PENDING_SEARCH_KEY = "hijra_it_grc_pending_search";
const ESCALATABLE_COLLECTIONS = new Set<ItGrcCollectionKey>([
  "controlTests",
  "vulnerabilities",
  "networkRules",
  "iamAccessReviews",
  "bcpDrPlans",
  "ismsSoa",
  "dcDbAssurance",
  "itRcsa",
]);

export default function TechnologyItGrcWorkspace({
  view,
  apiBase,
  token,
  role = "EXECUTIVE_VIEWER",
  username = "",
  canEdit,
  pageContext,
  onSelectNavId,
  onExpandDomain,
  onNavigate,
  onOpenApprovals,
  onNotify,
}: TechnologyItGrcWorkspaceProps) {
  const [data, setData] = useState<ItGrcApiPayload | null>(null);
  const [slaAlerts, setSlaAlerts] = useState<SlaAlertPayload | null>(null);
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

  // RFC Create & CAB Decision modal
  const [rfcModalOpen, setRfcModalOpen] = useState(false);
  const [rfcTarget, setRfcTarget] = useState<Record<string, unknown> | null>(null);

  // Evidence Attachment modal
  const [evidenceTarget, setEvidenceTarget] = useState<{
    entityType: string;
    entityId: number;
    code: string;
    title: string;
  } | null>(null);

  // Browser auto-save & JSON backup/restore state
  const [savedAtLabel, setSavedAtLabel] = useState<string>("");
  const [hasSavedDraft, setHasSavedDraft] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  // Enterprise GRC upgrades: Regulator packs, CSV import, Maker/Reviewer/Approver drawer, presets & column visibility
  const [regulatorPacksOpen, setRegulatorPacksOpen] = useState(false);
  const [csvImportCollection, setCsvImportCollection] = useState<ItGrcCollectionKey | null>(null);
  const [historyTarget, setHistoryTarget] = useState<RecordDrawerTarget | null>(null);
  const [colsMenuOpen, setColsMenuOpen] = useState(false);
  const [presetNameDraft, setPresetNameDraft] = useState("");
  const [hiddenColsByCol, setHiddenColsByCol] = useState<Record<string, string[]>>({});
  const [savedPresetsByCol, setSavedPresetsByCol] = useState<
    Record<string, Array<{ id: string; name: string; search: string; filterVal: string; hiddenCols: string[] }>>
  >({});

  // Advanced Suite: Global Audit Explorer, Thresholds Admin, Board Deck, Quick Create & Bulk Row Actions
  const [auditExplorerOpen, setAuditExplorerOpen] = useState(false);
  const [thresholdsOpen, setThresholdsOpen] = useState(false);
  const [boardDeckOpen, setBoardDeckOpen] = useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [selectedIdsByCol, setSelectedIdsByCol] = useState<Record<string, number[]>>({});
  const [bulkStatusVal, setBulkStatusVal] = useState("");
  const [bulkOwnerVal, setBulkOwnerVal] = useState("");
  const [bulkApplying, setBulkApplying] = useState(false);

  // Next-Gen Suite: Cmd+K Palette, Shortcuts, Density, Trackers, PIR, Dependency Map, Simulator & RBAC Matrix
  const [cmdPaletteOpen, setCmdPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [evRequestsOpen, setEvRequestsOpen] = useState(false);
  const [attestationsOpen, setAttestationsOpen] = useState(false);
  const [pirOpen, setPirOpen] = useState(false);
  const [depMapOpen, setDepMapOpen] = useState(false);
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [rbacMatrixOpen, setRbacMatrixOpen] = useState(false);
  const [compactDensity, setCompactDensity] = useState(false);

  const toggleCompactDensity = useCallback(() => {
    setCompactDensity((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("hijra_it_grc_compact_density_v1", next ? "1" : "0");
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const colsRaw = localStorage.getItem("hijra_it_grc_hidden_cols_v1");
        if (colsRaw) setHiddenColsByCol(JSON.parse(colsRaw) as Record<string, string[]>);
        const presetsRaw = localStorage.getItem("hijra_it_grc_table_presets_v1");
        if (presetsRaw) {
          setSavedPresetsByCol(
            JSON.parse(presetsRaw) as Record<
              string,
              Array<{ id: string; name: string; search: string; filterVal: string; hiddenCols: string[] }>
            >
          );
        }
        const densityRaw = localStorage.getItem("hijra_it_grc_compact_density_v1");
        if (densityRaw === "1") setCompactDensity(true);
      } catch {
        // Ignore malformed local preferences
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const typing = tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdPaletteOpen((o) => !o);
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.shiftKey && e.key.toLowerCase() === "n" && canEdit) {
        e.preventDefault();
        setQuickCreateOpen(true);
      } else if (e.shiftKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        setAuditExplorerOpen(true);
      } else if (e.shiftKey && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setBoardDeckOpen(true);
      } else if (e.shiftKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        setSimulatorOpen(true);
      } else if (e.shiftKey && e.key.toLowerCase() === "m") {
        e.preventDefault();
        setDepMapOpen(true);
      } else if (e.shiftKey && e.key.toLowerCase() === "d") {
        e.preventDefault();
        toggleCompactDensity();
      } else if (e.shiftKey && (e.key === "?" || e.key === "/")) {
        e.preventDefault();
        setShortcutsOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canEdit, toggleCompactDensity]);

  const toggleColumnVisibility = (collection: ItGrcCollectionKey, colKey: string) => {
    setHiddenColsByCol((prev) => {
      const current = prev[collection] || [];
      const nextList = current.includes(colKey)
        ? current.filter((k) => k !== colKey)
        : [...current, colKey];
      const next = { ...prev, [collection]: nextList };
      try {
        localStorage.setItem("hijra_it_grc_hidden_cols_v1", JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const saveTablePreset = (collection: ItGrcCollectionKey) => {
    const cleanName = presetNameDraft.trim();
    if (!cleanName) {
      onNotify("Enter a name for the filter preset.");
      return;
    }
    const preset = {
      id: `${Date.now()}`,
      name: cleanName,
      search,
      filterVal,
      hiddenCols: hiddenColsByCol[collection] || [],
    };
    setSavedPresetsByCol((prev) => {
      const nextList = [preset, ...(prev[collection] || []).filter((p) => p.name !== cleanName)].slice(0, 8);
      const next = { ...prev, [collection]: nextList };
      try {
        localStorage.setItem("hijra_it_grc_table_presets_v1", JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
    setPresetNameDraft("");
    onNotify(`Saved view preset "${cleanName}".`);
  };

  const deleteTablePreset = (collection: ItGrcCollectionKey, presetId: string) => {
    setSavedPresetsByCol((prev) => {
      const next = { ...prev, [collection]: (prev[collection] || []).filter((p) => p.id !== presetId) };
      try {
        localStorage.setItem("hijra_it_grc_table_presets_v1", JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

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

  const persistSnapshotToBrowser = useCallback((payload: ItGrcApiPayload) => {
    try {
      const snapshot = {
        version: 1,
        savedAt: new Date().toISOString(),
        itGrc: payload.itGrc,
        changeRequests: payload.shared.changeRequests,
        findings: payload.shared.findings,
      };
      localStorage.setItem(AUTOSAVE_STORAGE_KEY, JSON.stringify(snapshot));
      const d = new Date(snapshot.savedAt);
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");
      setSavedAtLabel(`${hh}:${mm}`);
      setHasSavedDraft(false);
    } catch {
      // Ignore storage quota errors silently
    }
  }, []);

  const loadSnapshot = useCallback(
    async (saveDraft = false) => {
      setLoading(true);
      try {
        const [res, alertRes] = await Promise.all([
          apiFetch("/it-grc"),
          apiFetch("/it-grc/sla-alerts").catch(() => null),
        ]);
        if (res.ok) {
          const payload = (await res.json()) as ItGrcApiPayload;
          setData(payload);
          if (saveDraft) {
            persistSnapshotToBrowser(payload);
          }
        } else {
          onNotify("Unable to load Technology & IT GRC 360 snapshot.");
        }
        if (alertRes && alertRes.ok) {
          const alertPayload = (await alertRes.json()) as SlaAlertPayload;
          setSlaAlerts(alertPayload);
        }
      } catch {
        onNotify("Network error loading Technology & IT GRC 360.");
      } finally {
        setLoading(false);
      }
    },
    [apiFetch, onNotify, persistSnapshotToBrowser]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const savedRaw = localStorage.getItem(AUTOSAVE_STORAGE_KEY);
        const alreadyRestored = sessionStorage.getItem(RESTORED_SESSION_KEY);
        if (savedRaw && !alreadyRestored) {
          setHasSavedDraft(true);
        }
      } catch {
        // Ignore storage errors
      }
      void loadSnapshot(false);
    }, 0);
    return () => clearTimeout(t);
  }, [loadSnapshot]);

  const contextId = pageContext?.id || view;
  const contextSearch = pageContext?.presetSearch || "";
  const contextFilter = pageContext?.presetFilter || "ALL";

  useEffect(() => {
    const t = setTimeout(() => {
      let pending: string | null = null;
      try {
        pending = sessionStorage.getItem(PENDING_SEARCH_KEY);
        if (pending !== null) sessionStorage.removeItem(PENDING_SEARCH_KEY);
      } catch {
        pending = null;
      }
      if (pending !== null) {
        setSearch(pending);
        setFilterVal("ALL");
      } else {
        setSearch(contextSearch);
        setFilterVal(contextFilter);
      }
      setSelectedCell(null);
      setBulkStatusVal("");
      setBulkOwnerVal("");
    }, 0);
    return () => clearTimeout(t);
  }, [view, contextId, contextSearch, contextFilter]);

  const jumpToCrossLink = (targetView: ItGrcViewKey | string, prefillSearch?: string) => {
    if (prefillSearch) {
      if (targetView === view) {
        setSearch(prefillSearch);
        setFilterVal("ALL");
        return;
      }
      try {
        sessionStorage.setItem(PENDING_SEARCH_KEY, prefillSearch);
      } catch {
        // Ignore storage errors
      }
    }
    onNavigate(targetView);
  };

  const handleExportBackup = async () => {
    try {
      const res = await apiFetch("/it-grc/snapshot");
      if (!res.ok) {
        onNotify("Unable to export backup JSON.");
        return;
      }
      const json = await res.json();
      const blob = new Blob([JSON.stringify(json, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hijra-it-grc-backup-${data?.asOfDate || new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onNotify("IT GRC JSON backup exported.");
    } catch {
      onNotify("Backup export failed.");
    }
  };

  const handleExportAllWorkbook = () => {
    if (!data) {
      onNotify("Wait for data snapshot to finish loading.");
      return;
    }
    const exportedAt = new Date().toISOString().slice(0, 19).replace("T", " ") + " UTC";
    const summarySheet: XlsxSheetInput = {
      sheetName: "Executive Summary",
      title: "Hijra Bank — Technology & IT GRC 360 Master Workbook",
      subtitle: `All 16 IT GRC Registers · As of ${data.asOfDate} · Exported ${exportedAt}`,
      headers: ["Metric / Register", "Value / Row Count", "Notes"],
      rows: [
        ["Open IT Risks", data.summary.itRisksCount, `Total enterprise risks: ${data.summary.totalEnterpriseRisks}`],
        ["Control Effectiveness (%)", data.summary.controlCompliancePct, "Tested controls"],
        ["Framework Readiness Avg (%)", data.summary.avgFrameworkCompliancePct, "Across 15 regulatory frameworks"],
        ["Open Findings", data.summary.openFindingsCount, "Internal Audit & assessments"],
        ["Overdue CAPA", data.summary.overdueCapaCount, "Findings, CVEs & DR"],
        ["Critical/High Open CVEs", data.summary.criticalVulnsOpen, "Unpatched exposure"],
        ["Active SOC Alerts", data.summary.socAlertsActive, "SIEM / WAF / EDR"],
        ["Overdue Firewall Rules", data.summary.overdueFirewallRules, "Recertification overdue or exception"],
        ["EOL / Extended Assets", data.summary.eolAssetsCount, "CMDB lifecycle exposure"],
        ["SPOF Systems", data.summary.spofCount, "Resilience single points of failure"],
        ["Change Success Rate (%)", data.summary.changeSuccessRate, "CAB approved/deployed"],
        ["Avg System Uptime (%)", data.summary.avgUptimePct, "Core & digital systems"],
        ...IT_GRC_COLLECTION_KEYS.map((key) => {
          const cfg = IT_GRC_REGISTER_CONFIGS[key];
          const rows = (data.itGrc[key] as unknown as Array<Record<string, unknown>>) || [];
          return [cfg?.title || key, rows.length, `Sheet: ${cfg?.title || key}`];
        }),
      ],
    };

    const registerSheets: XlsxSheetInput[] = IT_GRC_COLLECTION_KEYS.map((key) => {
      const cfg = IT_GRC_REGISTER_CONFIGS[key];
      const rows = (data.itGrc[key] as unknown as Array<Record<string, unknown>>) || [];
      if (cfg) {
        return {
          sheetName: cfg.title.slice(0, 28),
          title: `Hijra Bank — ${cfg.title}`,
          subtitle: `${cfg.subtitle} · ${rows.length} rows`,
          headers: [...cfg.columns.map((c) => c.label), "Workflow Stage"],
          rows: rows.map((r) => {
            const wf = data.itGrc.workflowStates?.[`${key}:${r.id}`];
            return [
              ...cfg.columns.map((c) => {
                const raw = r[c.key];
                return c.numeric && Number.isFinite(Number(raw)) ? Number(raw) : fmtCell(raw);
              }),
              getWorkflowStageStyle(wf?.stage).label,
            ];
          }),
        };
      }
      const fallbackKeys = rows.length > 0 ? Object.keys(rows[0]).filter((k) => k !== "id") : ["Record"];
      return {
        sheetName: key,
        title: `Hijra Bank — ${key}`,
        subtitle: `${rows.length} rows`,
        headers: fallbackKeys,
        rows: rows.map((r) => fallbackKeys.map((k) => fmtCell(r[k]))),
      };
    });

    downloadMultiSheetXlsx({
      filename: `hijra-it-grc-all-16-registers-${data.asOfDate}.xlsx`,
      sheets: [summarySheet, ...registerSheets],
    });
    onNotify("Exported multi-sheet Excel workbook (Executive Summary + all 16 registers).");
  };

  const handleBulkUpdate = async (collection: ItGrcCollectionKey, statusKey: string) => {
    const ids = selectedIdsByCol[collection] || [];
    if (ids.length === 0) return;
    if (!bulkStatusVal && !bulkOwnerVal.trim()) {
      onNotify("Select a new status or enter a new owner to apply.");
      return;
    }
    setBulkApplying(true);
    try {
      const res = await apiFetch("/it-grc/bulk-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collection,
          ids,
          statusKey: bulkStatusVal ? statusKey : undefined,
          statusValue: bulkStatusVal || undefined,
          owner: bulkOwnerVal.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        onNotify(err?.message || "Bulk update failed — check role permissions.");
        return;
      }
      const payload = (await res.json()) as { updatedCount?: number };
      onNotify(
        `Bulk update applied to ${payload.updatedCount ?? ids.length} record${(payload.updatedCount ?? ids.length) === 1 ? "" : "s"}.`
      );
      setSelectedIdsByCol((prev) => ({ ...prev, [collection]: [] }));
      setBulkStatusVal("");
      setBulkOwnerVal("");
      await loadSnapshot(true);
    } catch {
      onNotify("Network error applying bulk update.");
    } finally {
      setBulkApplying(false);
    }
  };

  const restoreSnapshotPayload = async (rawJson: unknown, successMsg: string) => {
    setRestoring(true);
    try {
      const res = await apiFetch("/it-grc/snapshot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rawJson),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        onNotify(err?.message || "Restore failed — check role permissions and JSON file.");
        return;
      }
      sessionStorage.setItem(RESTORED_SESSION_KEY, "1");
      setHasSavedDraft(false);
      onNotify(successMsg);
      await loadSnapshot(true);
    } finally {
      setRestoring(false);
    }
  };

  const handleRestoreBrowserDraft = async () => {
    try {
      const savedRaw = localStorage.getItem(AUTOSAVE_STORAGE_KEY);
      if (!savedRaw) {
        setHasSavedDraft(false);
        return;
      }
      const parsed = JSON.parse(savedRaw);
      await restoreSnapshotPayload(parsed, "Restored saved browser snapshot.");
    } catch {
      onNotify("Saved browser snapshot could not be parsed.");
    }
  };

  const handleRestoreFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await restoreSnapshotPayload(parsed, `Restored backup from ${file.name}.`);
    } catch {
      onNotify("Invalid JSON backup file.");
    }
  };

  const handleEscalateRow = async (cfg: ItGrcRegisterConfig, row: Record<string, unknown>) => {
    const refCode = String(row[cfg.codeKey] || `${cfg.collection}-${row.id}`);
    const title = String(row[cfg.nameKey] || cfg.title);
    const sevCandidate = String(row.severity || row.riskLevel || row.riskRating || "HIGH").toUpperCase();
    const severity = ["CRITICAL", "HIGH", "MEDIUM", "LOW"].includes(sevCandidate)
      ? sevCandidate
      : "HIGH";
    const owner = String(row.owner || row.tester || "IT Control Owner");
    const dueDate = String(row.slaDueDate || row.dueDate || row.reassessmentDate || "");
    const description = `Escalated from ${cfg.title} (${refCode}): ${title}. Status: ${fmtCell(
      row.status || row.recertStatus || row.implementationStatus || row.testResult
    )}.`;
    const res = await apiFetch("/remediation/escalate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sourceType: "IT_GRC_RECORD",
        sourceId: Number(row.id) || 0,
        refCode,
        collectionLabel: cfg.title,
        title,
        description,
        severity,
        owner,
        dueDate: /^\d{4}-\d{2}-\d{2}$/.test(dueDate) ? dueDate : undefined,
      }),
    });
    if (res.ok) {
      const body = await res.json().catch(() => ({}));
      const code = body?.finding?.finding_code || `FND-IT-${refCode}`;
      onNotify(
        body?.alreadyExists
          ? `Remediation finding ${code} already exists.`
          : `Escalated to Finding ${code} (due ${body?.dueDate || "in 30 days"}).`
      );
      await loadSnapshot(true);
    } else {
      onNotify("Unable to escalate record — check your role permissions.");
    }
  };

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
        await loadSnapshot(true);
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
      await loadSnapshot(true);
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
        await loadSnapshot(true);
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

    const hiddenCols = hiddenColsByCol[collection] || [];
    const visibleColumns = cfg.columns.filter((c) => !hiddenCols.includes(c.key));
    const colPresets = savedPresetsByCol[collection] || [];
    const selectedIds = selectedIdsByCol[collection] || [];
    const selectedSet = new Set(selectedIds);
    const filteredIds = filtered.map((r) => Number(r.id)).filter((n) => Number.isFinite(n));
    const allFilteredSelected =
      filteredIds.length > 0 && filteredIds.every((id) => selectedSet.has(id));
    const bulkStatusField =
      cfg.fields.find((f) => f.type === "select" && f.key === cfg.filterKey) ||
      cfg.fields.find((f) => f.type === "select" && /status/i.test(f.key)) ||
      null;
    const bulkStatusKey = bulkStatusField?.key || "status";
    const bulkStatusOptions = bulkStatusField?.options || [];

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
                  visibleColumns.map((c) => c.label),
                  filtered.map((r) => visibleColumns.map((c) => fmtCell(r[c.key])))
                );
                onNotify(`${cfg.csvFilename} exported.`);
              }}
            >
              <Download size={14} /> CSV
            </button>
            <button
              type="button"
              className="secondary whitespace-nowrap"
              disabled={filtered.length === 0}
              onClick={() => {
                downloadFormattedXlsx({
                  filename: cfg.csvFilename.replace(/\.csv$/i, ".xlsx"),
                  sheetName: cfg.title.slice(0, 28),
                  title: `Hijra Bank — ${cfg.title}`,
                  subtitle: cfg.subtitle,
                  headers: [...visibleColumns.map((c) => c.label), "Workflow Stage"],
                  rows: filtered.map((r) => {
                    const wf = data.itGrc.workflowStates?.[`${collection}:${r.id}`];
                    return [
                      ...visibleColumns.map((c) => {
                        const raw = r[c.key];
                        return c.numeric && Number.isFinite(Number(raw)) ? Number(raw) : fmtCell(raw);
                      }),
                      getWorkflowStageStyle(wf?.stage).label,
                    ];
                  }),
                  summaryMetrics: [
                    { label: "Total Records in Register", value: rows.length },
                    { label: "Filtered Rows Exported", value: filtered.length },
                  ],
                });
                onNotify(`Exported formatted Excel workbook for ${cfg.title}.`);
              }}
            >
              <FileSpreadsheet size={14} /> XLSX
            </button>
            {canEdit && (
              <button
                type="button"
                className="secondary whitespace-nowrap"
                onClick={() => setCsvImportCollection(collection)}
              >
                <Upload size={14} /> Import CSV
              </button>
            )}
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

        <div className="list-tools" style={{ gap: 8, flexWrap: "wrap", alignItems: "center" }}>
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
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className="secondary whitespace-nowrap"
              style={{ fontSize: 11.5 }}
              onClick={() => setColsMenuOpen((o) => !o)}
            >
              <Columns3 size={13} /> Columns ({visibleColumns.length}/{cfg.columns.length})
            </button>
            {colsMenuOpen && (
              <div
                style={{
                  position: "absolute",
                  right: 0,
                  top: "calc(100% + 6px)",
                  background: "#fff",
                  border: "1px solid #cbd5e1",
                  borderRadius: 10,
                  padding: 10,
                  boxShadow: "0 14px 32px rgba(15,23,42,0.18)",
                  zIndex: 55,
                  minWidth: 210,
                  display: "grid",
                  gap: 6,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 10.5, fontWeight: 700, color: "#475569" }}>
                  <span>TOGGLE COLUMNS</span>
                  <button type="button" className="iconbtn" onClick={() => setColsMenuOpen(false)}><X size={12} /></button>
                </div>
                {cfg.columns.map((c) => {
                  const visible = !hiddenCols.includes(c.key);
                  return (
                    <label key={c.key} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 11.5, cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={visible}
                        disabled={visible && visibleColumns.length <= 1}
                        onChange={() => toggleColumnVisibility(collection, c.key)}
                      />
                      <span>{c.label}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
          <div style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
            <input
              value={presetNameDraft}
              onChange={(e) => setPresetNameDraft(e.target.value)}
              placeholder="Save preset name..."
              style={{ width: 138, fontSize: 11.5, padding: "5px 8px", borderRadius: 6, border: "1px solid #cbd5e1" }}
            />
            <button
              type="button"
              className="secondary whitespace-nowrap"
              style={{ fontSize: 11.5, padding: "5px 9px" }}
              onClick={() => saveTablePreset(collection)}
              title="Save current search, filter, and column visibility"
            >
              <BookmarkPlus size={13} /> Save View
            </button>
          </div>
        </div>

        {colPresets.length > 0 && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", fontSize: 11 }}>
            <span className="muted" style={{ fontWeight: 600 }}>Saved Views:</span>
            {colPresets.map((p) => (
              <span
                key={p.id}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  borderRadius: 999,
                  padding: "2px 4px 2px 9px",
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSearch(p.search);
                    setFilterVal(p.filterVal);
                    setHiddenColsByCol((prev) => ({ ...prev, [collection]: p.hiddenCols }));
                    onNotify(`Applied preset "${p.name}".`);
                  }}
                  style={{ border: 0, background: "transparent", cursor: "pointer", fontSize: 11, fontWeight: 600, color: "#1e293b", padding: 0 }}
                >
                  {p.name}
                </button>
                <button
                  type="button"
                  onClick={() => deleteTablePreset(collection, p.id)}
                  aria-label={`Delete preset ${p.name}`}
                  style={{ border: 0, background: "transparent", cursor: "pointer", color: "#64748b", padding: "0 2px", display: "inline-flex" }}
                >
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>
        )}

        {canEdit && selectedIds.length > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              flexWrap: "wrap",
              padding: "9px 12px",
              borderRadius: 9,
              background: "#eff6ff",
              border: "1px solid #93c5fd",
              fontSize: 11.5,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <b style={{ color: "#1e3a8a" }}>
                {selectedIds.length} selected
              </b>
              {bulkStatusOptions.length > 0 && (
                <select
                  className="ia-inline-select"
                  value={bulkStatusVal}
                  onChange={(e) => setBulkStatusVal(e.target.value)}
                  aria-label="Bulk status value"
                >
                  <option value="">Set {bulkStatusField?.label || "Status"}...</option>
                  {bulkStatusOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              )}
              <input
                type="text"
                placeholder="Set new owner..."
                value={bulkOwnerVal}
                onChange={(e) => setBulkOwnerVal(e.target.value)}
                style={{ width: 170, fontSize: 11.5, padding: "5px 8px", borderRadius: 6, border: "1px solid #93c5fd", background: "#fff" }}
              />
              <button
                type="button"
                className="primary whitespace-nowrap"
                disabled={bulkApplying || (!bulkStatusVal && !bulkOwnerVal.trim())}
                onClick={() => void handleBulkUpdate(collection, bulkStatusKey)}
                style={{ fontSize: 11.5, padding: "5px 12px" }}
              >
                {bulkApplying ? "Applying..." : "Apply Bulk Update"}
              </button>
            </div>
            <button
              type="button"
              className="mini-btn"
              onClick={() => {
                setSelectedIdsByCol((prev) => ({ ...prev, [collection]: [] }));
                setBulkStatusVal("");
                setBulkOwnerVal("");
              }}
            >
              Clear Selection
            </button>
          </div>
        )}

        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                {canEdit && (
                  <th style={{ width: 32 }}>
                    <input
                      type="checkbox"
                      aria-label="Select all visible rows"
                      checked={allFilteredSelected}
                      onChange={(e) => {
                        setSelectedIdsByCol((prev) => ({
                          ...prev,
                          [collection]: e.target.checked ? filteredIds : [],
                        }));
                      }}
                    />
                  </th>
                )}
                {visibleColumns.map((col) => (
                  <th key={col.key}>{col.label}</th>
                ))}
                <th>WORKFLOW</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={visibleColumns.length + (canEdit ? 3 : 2)} style={{ textAlign: "center", padding: 24, color: "#64748b" }}>
                    No matching records found.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={String(row.id)}>
                    {canEdit && (
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Select row ${String(row[cfg.codeKey] || row.id)}`}
                          checked={selectedSet.has(Number(row.id))}
                          onChange={(e) => {
                            const rid = Number(row.id);
                            setSelectedIdsByCol((prev) => {
                              const cur = prev[collection] || [];
                              const next = e.target.checked
                                ? Array.from(new Set([...cur, rid]))
                                : cur.filter((x) => x !== rid);
                              return { ...prev, [collection]: next };
                            });
                          }}
                        />
                      </td>
                    )}
                    {visibleColumns.map((col) => {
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
                      if (
                        (col.key === "linkedControl" || col.key === "controlCode") &&
                        text !== "—" &&
                        collection !== "controlTests"
                      ) {
                        return (
                          <td key={col.key} className="mono-cell">
                            <button
                              type="button"
                              onClick={() => jumpToCrossLink("IT Control Testing", text)}
                              style={{
                                border: 0,
                                background: "transparent",
                                padding: 0,
                                color: "#1d4ed8",
                                textDecoration: "underline",
                                cursor: "pointer",
                                fontFamily: "inherit",
                                fontSize: "inherit",
                                fontWeight: 700,
                              }}
                              title={`Open IT Control Testing filtered by ${text}`}
                            >
                              {text}
                            </button>
                          </td>
                        );
                      }
                      if (col.key === "assetName" && text !== "—" && collection === "vulnerabilities") {
                        return (
                          <td key={col.key} className="mono-cell">
                            <button
                              type="button"
                              onClick={() => jumpToCrossLink("IT Asset & CMDB", text)}
                              style={{
                                border: 0,
                                background: "transparent",
                                padding: 0,
                                color: "#0f766e",
                                textDecoration: "underline",
                                cursor: "pointer",
                                fontFamily: "inherit",
                                fontSize: "inherit",
                                fontWeight: 600,
                              }}
                              title={`Open IT Asset & CMDB filtered by ${text}`}
                            >
                              {text}
                            </button>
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
                      {(() => {
                        const wf = data.itGrc.workflowStates?.[`${collection}:${row.id}`];
                        const st = getWorkflowStageStyle(wf?.stage);
                        return (
                          <button
                            type="button"
                            onClick={() =>
                              setHistoryTarget({
                                collection,
                                recordId: Number(row.id) || 0,
                                code: String(row[cfg.codeKey] || `${collection}-${row.id}`),
                                title: String(row[cfg.nameKey] || cfg.title),
                              })
                            }
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: 999,
                              background: st.bg,
                              color: st.fg,
                              border: `1px solid ${st.bd}`,
                              whiteSpace: "nowrap",
                              cursor: "pointer",
                            }}
                            title="Open Maker / Reviewer / Approver workflow & audit trail"
                          >
                            {st.label}
                          </button>
                        );
                      })()}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 5, flexWrap: "nowrap" }}>
                        <button
                          type="button"
                          className="mini-btn whitespace-nowrap"
                          title="Workflow approvals & change history timeline"
                          onClick={() =>
                            setHistoryTarget({
                              collection,
                              recordId: Number(row.id) || 0,
                              code: String(row[cfg.codeKey] || `${collection}-${row.id}`),
                              title: String(row[cfg.nameKey] || cfg.title),
                            })
                          }
                        >
                          <History size={12} />
                        </button>
                        <button
                          type="button"
                          className="mini-btn whitespace-nowrap"
                          disabled={!canEdit}
                          onClick={() => openEditModal(cfg, row)}
                        >
                          <Edit3 size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          className="mini-btn whitespace-nowrap"
                          title="Attach or view SHA-256 evidence"
                          onClick={() =>
                            setEvidenceTarget({
                              entityType: `IT_GRC_${collection.toUpperCase()}`,
                              entityId: Number(row.id) || 0,
                              code: String(row[cfg.codeKey] || `${collection}-${row.id}`),
                              title: String(row[cfg.nameKey] || cfg.title),
                            })
                          }
                        >
                          <Paperclip size={12} />
                        </button>
                        {canEdit && ESCALATABLE_COLLECTIONS.has(collection) && (
                          <button
                            type="button"
                            className="mini-btn whitespace-nowrap"
                            style={{ color: "#9a3412", borderColor: "#fed7aa", background: "#fff7ed" }}
                            title="Escalate to Master Finding & CAPA"
                            onClick={() => void handleEscalateRow(cfg, row)}
                          >
                            <AlertTriangle size={12} /> Escalate
                          </button>
                        )}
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
                    <td className="mono-cell">
                      <button
                        type="button"
                        onClick={() => onNavigate("Enterprise Risk")}
                        style={{
                          border: 0,
                          background: "transparent",
                          padding: 0,
                          color: "#1d4ed8",
                          textDecoration: "underline",
                          cursor: "pointer",
                          fontFamily: "inherit",
                          fontSize: "inherit",
                          fontWeight: 700,
                        }}
                        title="Open in Enterprise Risk Register"
                      >
                        {r.risk_code}
                      </button>
                    </td>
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
                  if ((c.key === "risk_code" || c.key === "finding_code") && val !== "—") {
                    const dest = c.key === "risk_code" ? "Enterprise Risk" : "Findings Register";
                    return (
                      <td key={c.key} className="mono-cell">
                        <button
                          type="button"
                          onClick={() => onNavigate(dest)}
                          style={{
                            border: 0,
                            background: "transparent",
                            padding: 0,
                            color: "#1d4ed8",
                            textDecoration: "underline",
                            cursor: "pointer",
                            fontFamily: "inherit",
                            fontSize: "inherit",
                            fontWeight: 700,
                          }}
                          title={`Open in ${dest}`}
                        >
                          {val}
                        </button>
                      </td>
                    );
                  }
                  if (c.key === "code" && targetModule === "Control Management" && val.startsWith("ITG-")) {
                    return (
                      <td key={c.key} className="mono-cell">
                        <button
                          type="button"
                          onClick={() => jumpToCrossLink("IT Control Testing", val)}
                          style={{
                            border: 0,
                            background: "transparent",
                            padding: 0,
                            color: "#0f766e",
                            textDecoration: "underline",
                            cursor: "pointer",
                            fontFamily: "inherit",
                            fontSize: "inherit",
                            fontWeight: 700,
                          }}
                          title={`View test results for ${val}`}
                        >
                          {val}
                        </button>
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
        className={compactDensity ? "it-grc-compact" : undefined}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        style={{ display: "grid", gap: 14, marginBottom: 24 }}
      >
        {compactDensity && (
          <style>{`.it-grc-compact table td, .it-grc-compact table th { padding: 4px 7px !important; font-size: 11px !important; line-height: 1.25 !important; }`}</style>
        )}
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
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <input
              ref={restoreInputRef}
              type="file"
              accept=".json,application/json"
              style={{ display: "none" }}
              onChange={(e) => void handleRestoreFileChange(e)}
            />
            {savedAtLabel && (
              <span
                style={{
                  fontSize: 10.5,
                  color: "rgba(255,255,255,0.85)",
                  background: "rgba(15,118,110,0.45)",
                  border: "1px solid rgba(255,255,255,0.22)",
                  padding: "3px 8px",
                  borderRadius: 6,
                }}
              >
                Saved {savedAtLabel}
              </span>
            )}
            {canEdit && hasSavedDraft && (
              <button
                type="button"
                className="secondary"
                disabled={restoring}
                onClick={() => void handleRestoreBrowserDraft()}
                style={{ fontSize: 11, background: "#fffbeb", color: "#92400e", borderColor: "#fde68a" }}
              >
                Restore browser draft
              </button>
            )}
            <button
              type="button"
              className="secondary"
              onClick={() => void handleExportBackup()}
              style={{ fontSize: 11.5, background: "rgba(255,255,255,0.12)", color: "#fff", borderColor: "rgba(255,255,255,0.28)" }}
            >
              <Download size={13} /> Backup JSON
            </button>
            {canEdit && (
              <button
                type="button"
                className="secondary"
                disabled={restoring}
                onClick={() => restoreInputRef.current?.click()}
                style={{ fontSize: 11.5, background: "rgba(255,255,255,0.12)", color: "#fff", borderColor: "rgba(255,255,255,0.28)" }}
              >
                <Upload size={13} /> Restore JSON
              </button>
            )}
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
            <ItGrcSlaAlertsBell
              alerts={slaAlerts}
              onNavigate={onNavigate}
              onNotify={onNotify}
            />
            {canEdit && (
              <button
                type="button"
                className="secondary"
                onClick={() => setQuickCreateOpen(true)}
                style={{ fontSize: 11.5, background: "#0f766e", color: "#fff", borderColor: "#14b8a6" }}
              >
                <Plus size={13} /> Quick Create
              </button>
            )}
            <button
              type="button"
              className="secondary"
              onClick={() => setAuditExplorerOpen(true)}
              style={{ fontSize: 11.5, background: "rgba(255,255,255,0.12)", color: "#fff", borderColor: "rgba(255,255,255,0.28)" }}
            >
              <History size={13} /> Audit Trail
            </button>
            <button
              type="button"
              className="secondary"
              disabled={!data}
              onClick={handleExportAllWorkbook}
              style={{ fontSize: 11.5, background: "rgba(255,255,255,0.12)", color: "#fff", borderColor: "rgba(255,255,255,0.28)" }}
              title="Export Executive Summary and all 16 registers in a formatted multi-sheet Excel workbook"
            >
              <FileSpreadsheet size={13} /> Export All XLSX
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => setBoardDeckOpen(true)}
              style={{ fontSize: 11.5, background: "rgba(255,255,255,0.16)", color: "#fff", borderColor: "rgba(255,255,255,0.34)" }}
            >
              <Presentation size={13} /> Board Deck
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => setRegulatorPacksOpen(true)}
              style={{ fontSize: 11.5, background: "rgba(255,255,255,0.16)", color: "#fff", borderColor: "rgba(255,255,255,0.34)" }}
            >
              <Landmark size={13} /> Regulator Packs
            </button>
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
              onClick={() => void loadSnapshot(false)}
              style={{ fontSize: 11.5, background: "rgba(255,255,255,0.12)", color: "#fff", borderColor: "rgba(255,255,255,0.28)" }}
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
          </div>
        </div>

        {/* Governance, Trackers & Intelligence Quick Toolbar */}
        <div
          className="panel"
          style={{
            padding: "8px 12px",
            display: "flex",
            gap: 7,
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap", alignItems: "center" }}>
            <button type="button" className="secondary whitespace-nowrap" style={{ fontSize: 11.2, padding: "5px 10px" }} onClick={() => setCmdPaletteOpen(true)}>
              <Search size={13} /> Search <kbd style={{ fontSize: 9.5, opacity: 0.72, marginLeft: 3 }}>⌘K</kbd>
            </button>
            <button type="button" className="secondary whitespace-nowrap" style={{ fontSize: 11.2, padding: "5px 10px" }} onClick={() => setEvRequestsOpen(true)}>
              <ClipboardCheck size={13} /> Evidence Requests ({data?.itGrc.evidenceRequests?.length ?? 0})
            </button>
            <button type="button" className="secondary whitespace-nowrap" style={{ fontSize: 11.2, padding: "5px 10px" }} onClick={() => setAttestationsOpen(true)}>
              <FileCheck2 size={13} /> Policy Attestations ({data?.itGrc.policyAttestations?.length ?? 0})
            </button>
            <button type="button" className="secondary whitespace-nowrap" style={{ fontSize: 11.2, padding: "5px 10px" }} onClick={() => setPirOpen(true)}>
              <Clock size={13} /> PIR Timeline ({data?.itGrc.postIncidentReviews?.length ?? 0})
            </button>
            <button type="button" className="secondary whitespace-nowrap" style={{ fontSize: 11.2, padding: "5px 10px" }} onClick={() => setDepMapOpen(true)}>
              <Network size={13} /> Dependency Map
            </button>
            <button type="button" className="secondary whitespace-nowrap" style={{ fontSize: 11.2, padding: "5px 10px" }} onClick={() => setSimulatorOpen(true)}>
              <SlidersHorizontal size={13} /> What-If Simulator
            </button>
            <button type="button" className="secondary whitespace-nowrap" style={{ fontSize: 11.2, padding: "5px 10px" }} onClick={() => setRbacMatrixOpen(true)}>
              <Users size={13} /> RBAC &amp; SoD Matrix
            </button>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <button
              type="button"
              className="mini-btn whitespace-nowrap"
              onClick={toggleCompactDensity}
              title="Toggle compact table density (Shift+D)"
            >
              {compactDensity ? "Comfortable" : "Compact"}
            </button>
            <button
              type="button"
              className="mini-btn whitespace-nowrap"
              onClick={() => setShortcutsOpen(true)}
              title="View keyboard shortcuts (Shift+?)"
            >
              <Keyboard size={13} />
            </button>
          </div>
        </div>

        {/* Dismissible Automated SLA Overdue Banner */}
        <ItGrcSlaBanner
          alerts={slaAlerts}
          onNavigate={onNavigate}
          onCopyDigest={() => {
            if (slaAlerts?.digestEmailText) {
              void navigator.clipboard
                .writeText(slaAlerts.digestEmailText)
                .then(() => onNotify("Copied SLA escalation digest email to clipboard."))
                .catch(() => onNotify("Could not copy digest email."));
            }
          }}
        />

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
            {/* Role-Tailored Home Dashboard Strip */}
            {data && (
              <ItGrcRoleFocusStrip
                role={role}
                data={data}
                alerts={slaAlerts}
                onNavigate={onNavigate}
                onOpenRegulatorPacks={() => setRegulatorPacksOpen(true)}
              />
            )}

            {/* Risk Appetite & KRI Threshold Breach Tracking + Dynamic Risk Recalculation */}
            {data && (
              <ItGrcRiskAppetitePanel
                data={data}
                role={role}
                apiFetch={apiFetch}
                onOpenThresholds={() => setThresholdsOpen(true)}
                onRecalculated={async () => {
                  await loadSnapshot(true);
                }}
                onNotify={onNotify}
              />
            )}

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
            {data && <ItGrcExtendedCharts data={data} />}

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

        {/* REGULATORY READINESS STRIP & GAP ANALYSIS */}
        {view === "Tech Compliance Dashboard" && (
          <>
            {renderRegulatoryReadinessStrip()}
            {data && <ItGrcFrameworkGapAnalysis data={data} onNotify={onNotify} />}
          </>
        )}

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
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {canEdit && (
                  <button
                    type="button"
                    className="primary whitespace-nowrap"
                    onClick={() => {
                      setRfcTarget(null);
                      setRfcModalOpen(true);
                    }}
                  >
                    <Plus size={14} /> New RFC
                  </button>
                )}
                <button
                  type="button"
                  className="secondary whitespace-nowrap"
                  onClick={() => onNavigate("Cybersecurity GRC")}
                >
                  Open Cybersecurity GRC <ArrowRight size={14} />
                </button>
              </div>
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
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              type="button"
                              className="mini-btn whitespace-nowrap"
                              disabled={!canEdit}
                              onClick={() => {
                                setRfcTarget(rfc);
                                setRfcModalOpen(true);
                              }}
                            >
                              <ShieldCheck size={12} /> CAB Review
                            </button>
                            <button
                              type="button"
                              className="mini-btn whitespace-nowrap"
                              disabled={!canEdit}
                              onClick={() => openReferralModal(rfc)}
                            >
                              <Edit3 size={12} /> Referral
                            </button>
                          </div>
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
            {data && <ItGrcExtendedCharts data={data} />}
            {data && <ItGrcExecutiveNarrativeCard data={data} />}
            {data && <ItGrcFrameworkGapAnalysis data={data} onNotify={onNotify} />}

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

        {/* ENRICHED PRINTABLE NBE / INSA & BOARD TECHNOLOGY RISK READINESS REPORT */}
        <ItGrcBoardReportModal
          open={reportModalOpen}
          data={data}
          onClose={() => setReportModalOpen(false)}
          onPrint={triggerPrintBoardReport}
        />

        {/* RFC CREATE & CAB DECISION MODAL */}
        <ItGrcRfcModal
          open={rfcModalOpen}
          target={rfcTarget}
          onClose={() => setRfcModalOpen(false)}
          apiFetch={apiFetch}
          onSaved={async (msg) => {
            onNotify(msg);
            await loadSnapshot(true);
          }}
        />

        {/* EVIDENCE ATTACHMENT MODAL */}
        <ItGrcEvidenceModal
          target={evidenceTarget}
          apiBase={apiBase}
          canEdit={canEdit}
          onClose={() => setEvidenceTarget(null)}
          apiFetch={apiFetch}
          onUploaded={async () => {
            await loadSnapshot(true);
          }}
          onNotify={onNotify}
        />

        {/* MAKER / REVIEWER / APPROVER WORKFLOW & PER-RECORD AUDIT TRAIL DRAWER */}
        <ItGrcRecordHistoryDrawer
          target={historyTarget}
          currentUsername={username}
          canEdit={canEdit}
          onClose={() => setHistoryTarget(null)}
          apiFetch={apiFetch}
          onWorkflowChanged={async () => {
            await loadSnapshot(true);
          }}
          onNotify={onNotify}
        />

        {/* BULK CSV IMPORT MODAL WITH PREVIEW */}
        <ItGrcCsvImportModal
          open={Boolean(csvImportCollection)}
          config={csvImportCollection ? (IT_GRC_REGISTER_CONFIGS[csvImportCollection] ?? null) : null}
          onClose={() => setCsvImportCollection(null)}
          apiFetch={apiFetch}
          onImported={async (msg) => {
            onNotify(msg);
            await loadSnapshot(true);
          }}
        />

        {/* DEDICATED PRINTABLE REGULATOR PACKS (NBE | INSA | SWIFT | PCI) */}
        <ItGrcRegulatorPacksModal
          open={regulatorPacksOpen}
          data={data}
          onClose={() => setRegulatorPacksOpen(false)}
          onNotify={onNotify}
        />

        {/* GLOBAL AUDIT TRAIL EXPLORER */}
        <ItGrcAuditExplorerModal
          open={auditExplorerOpen}
          onClose={() => setAuditExplorerOpen(false)}
          apiFetch={apiFetch}
          onNotify={onNotify}
        />

        {/* ADMIN SLA WARNING & RISK APPETITE THRESHOLDS MODAL */}
        <ItGrcThresholdsModal
          open={thresholdsOpen}
          thresholds={data?.itGrc.thresholds}
          onClose={() => setThresholdsOpen(false)}
          apiFetch={apiFetch}
          onSaved={async () => {
            await loadSnapshot(true);
          }}
          onNotify={onNotify}
        />

        {/* INTERACTIVE BOARD COMMITTEE PRESENTATION MODE */}
        <ItGrcBoardDeckModal
          open={boardDeckOpen}
          data={data}
          onClose={() => setBoardDeckOpen(false)}
        />

        {/* QUICK-CREATE MENU (RISK | RFC | CVE | AUDIT FINDING) */}
        <ItGrcQuickCreateModal
          open={quickCreateOpen}
          role={role}
          onClose={() => setQuickCreateOpen(false)}
          apiFetch={apiFetch}
          onOpenRfcModal={() => {
            setRfcTarget(null);
            setRfcModalOpen(true);
          }}
          onCreated={async () => {
            await loadSnapshot(true);
          }}
          onNotify={onNotify}
        />

        {/* GLOBAL CMD+K SEARCH PALETTE */}
        <ItGrcCommandPalette
          open={cmdPaletteOpen}
          data={data}
          onClose={() => setCmdPaletteOpen(false)}
          onJump={(targetView, prefillSearch) => jumpToCrossLink(targetView, prefillSearch)}
        />

        {/* KEYBOARD SHORTCUTS HELP */}
        <ItGrcShortcutsHelpModal
          open={shortcutsOpen}
          onClose={() => setShortcutsOpen(false)}
        />

        {/* QUARTERLY EVIDENCE REQUEST TRACKER */}
        <ItGrcEvidenceRequestsModal
          open={evRequestsOpen}
          items={data?.itGrc.evidenceRequests || []}
          canEdit={canEdit}
          onClose={() => setEvRequestsOpen(false)}
          apiFetch={apiFetch}
          onRefresh={async () => {
            await loadSnapshot(true);
          }}
          onNotify={onNotify}
        />

        {/* POLICY ATTESTATION & SIGN-OFF TRACKER */}
        <ItGrcPolicyAttestationsModal
          open={attestationsOpen}
          items={data?.itGrc.policyAttestations || []}
          canEdit={canEdit}
          onClose={() => setAttestationsOpen(false)}
          apiFetch={apiFetch}
          onRefresh={async () => {
            await loadSnapshot(true);
          }}
          onNotify={onNotify}
        />

        {/* POST-INCIDENT REVIEW (PIR) & NBE/INSA NOTIFICATION TIMELINE */}
        <ItGrcPirTimelineModal
          open={pirOpen}
          items={data?.itGrc.postIncidentReviews || []}
          canEdit={canEdit}
          onClose={() => setPirOpen(false)}
          apiFetch={apiFetch}
          onRefresh={async () => {
            await loadSnapshot(true);
          }}
          onNotify={onNotify}
        />

        {/* INTERACTIVE RISK-CONTROL-ASSET DEPENDENCY MAP */}
        <ItGrcDependencyMapModal
          open={depMapOpen}
          data={data}
          onClose={() => setDepMapOpen(false)}
          onJump={(targetView, prefillSearch) => jumpToCrossLink(targetView, prefillSearch)}
        />

        {/* WHAT-IF GAP CLOSURE SIMULATOR */}
        <ItGrcWhatIfSimulatorModal
          open={simulatorOpen}
          data={data}
          onClose={() => setSimulatorOpen(false)}
        />

        {/* 7-ROLE RBAC & SOD CONFLICT MATRIX */}
        <ItGrcRbacSodMatrixModal
          open={rbacMatrixOpen}
          currentRole={role}
          onClose={() => setRbacMatrixOpen(false)}
        />
      </motion.section>
    </MotionConfig>
  );
}
