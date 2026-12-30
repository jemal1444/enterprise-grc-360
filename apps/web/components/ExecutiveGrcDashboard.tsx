"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpCircle,
  Bookmark,
  BookOpenCheck,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Download,
  FileText,
  FolderOpen,
  Layers,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  Upload,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import DashboardDrilldownDrawer, {
  type DrilldownItem,
  type DrilldownPayload,
} from "@/components/DashboardDrilldownDrawer";
import ExecutiveBriefPrintModal from "@/components/ExecutiveBriefPrintModal";
import SlaBadge from "@/components/SlaBadge";
import type { GrcRole } from "@/lib/grc-store";
import {
  DomainRiskScoreChart,
  downloadCsvFile,
  type DomainScoreChartRow,
} from "@/components/IfbCatalogChartsAndReport";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface ExecutiveDashboardData {
  workItems: number;
  open: number;
  inProgress: number;
  closed: number;
  kpis: {
    totalRisks: number;
    highRisks: number;
    openIssues: number;
    controlEffectivenessPct: number;
    complianceGaps: number;
    overdueActions: number;
  };
  practicalKpis: {
    controlTestPassPct: number;
    passedTests: number;
    completedTests: number;
    obligationsMetPct: number;
    obligationsMet: number;
    obligationsAssessed: number;
    onTimeClosurePct: number;
    closedOnTime: number;
    actionsDue: number;
  };
  riskByStatus: Array<{
    label: string;
    statusKey: string;
    count: number;
    pct: number;
    color: string;
  }>;
  riskByCategory: Array<{
    label: string;
    count: number;
    pct: number;
    color: string;
  }>;
  complianceByDepartment: Array<{
    department: string;
    score: number;
    color: string;
  }>;
  monthlyTrend: Array<{
    month: string;
    identified: number;
    mitigated: number;
    trend: number;
  }>;
  kriTrend12m?: Array<{
    month: string;
    kriRiskExposure: number;
    controlEffectiveness: number;
    complianceRate: number;
    highRiskCount: number;
    overdueCount: number;
  }>;
  topOpenIssues: Array<{
    issueId: string;
    description: string;
    owner: string;
    department: string;
    dueDate: string;
    priority: string;
    status: string;
    source: string;
  }>;
  catalogSummary: {
    domains: number;
    controls: number;
    frameworks: number;
    ifbControls: number;
    approvedCoveragePct: number;
    unmappedControls: number;
    totalRiskWeight?: number;
    avgRiskWeight?: number;
    weightedCoveragePct?: number;
    highWeightCriticalCount?: number;
    traceabilityLinksCount?: number;
  };
  domainRiskScores?: Array<{
    code: string;
    name: string;
    controlCount: number;
    totalRiskWeight: number;
    avgRiskWeight: number;
    approvedRiskWeight: number;
    weightedCoveragePct: number;
  }>;
  cyberAndItSummary?: {
    cyberTotal: number;
    cyberCoveragePct: number;
    cyberMaturity: number;
    cyberImplemented: number;
    cyberAtRisk: number;
    criticalVulnsOpen: number;
    socAlertsActive: number;
    avgFrameworkCompliancePct: number;
    avgUptimePct: number;
  };
  filterOptions: {
    years: string[];
    categories: string[];
    departments: string[];
    statuses: string[];
  };
}

export interface DashboardFilters {
  year: string;
  category: string;
  department: string;
  status: string;
}

interface ExecutiveGrcDashboardProps {
  username: string;
  role?: GrcRole;
  apiBase?: string;
  token?: string;
  canEscalate?: boolean;
  canBulkImport?: boolean;
  data: ExecutiveDashboardData | null;
  loading: boolean;
  filters: DashboardFilters;
  onFiltersChange: (next: DashboardFilters) => void;
  onNavigateModule: (moduleKey: string) => void;
  onOpenCsvImport?: () => void;
  onOpenBoardPack?: () => void;
  onOpenApprovals?: () => void;
  onNotify?: (msg: string) => void;
  onEscalated?: () => void;
}

interface FilterPreset {
  id: string;
  name: string;
  filters: DashboardFilters;
  builtIn?: boolean;
}

const PRESET_STORAGE_KEY = "grc_dashboard_presets_v1";
const KRI_EXPOSURE_LIMIT_KEY = "grc_kri_exposure_limit_v1";
const DEFAULT_PRESETS: FilterPreset[] = [
  {
    id: "preset-all-open",
    name: "All Open Risks",
    filters: { year: "ALL", category: "ALL", department: "ALL", status: "Open" },
    builtIn: true,
  },
  {
    id: "preset-it-cyber",
    name: "IT Cyber 2026",
    filters: { year: "2026", category: "Cybersecurity", department: "IT", status: "ALL" },
    builtIn: true,
  },
];

const emptySubscribe = () => () => {};

const OPERATING_CYCLE = [
  { step: "1. Identify", detail: "Context, objectives, risks & obligations" },
  { step: "2. Assess", detail: "Inherent/residual exposure & compliance gaps" },
  { step: "3. Design", detail: "Controls, Shariah gates & operating processes" },
  { step: "4. Implement", detail: "Deploy controls, owners & evidence capture" },
  { step: "5. Monitor", detail: "KRIs, test results & continuous assurance" },
  { step: "6. Review", detail: "Evaluate outcomes & drive remediation" },
];

const GRC_ROLES = [
  {
    role: "Chief GRC Officer",
    scope: "Board Oversight & Risk Strategy",
    pillars: [
      "Board Governance: Set risk appetite & oversight cadence",
      "Enterprise Risk: Quantify impact & align KRIs to strategy",
      "Regulatory Intelligence: Map rules & brief leadership early",
      "AI & Data Governance: Approve guardrails & accountability",
      "Resilience & Third Parties: Govern critical supplier dependencies",
    ],
  },
  {
    role: "Enterprise GRC Manager",
    scope: "Control Architecture & Assurance",
    pillars: [
      "Control Architecture: Maintain 104-control library & ownership",
      "Policy & Obligations: Translate directives & refresh attestations",
      "Issues & Remediation: Prioritize control gaps & closure proof",
      "Audit & Reporting: Prepare Board packs & align assurance",
    ],
  },
  {
    role: "GRC Operations Specialist",
    scope: "Evidence & Register Execution",
    pillars: [
      "Evidence Collection: Collect control proofs & audit artifacts",
      "Register Hygiene: Update risk records & fix ownership gaps",
      "Exception Handling: Log compliance events & notify owners",
      "Training & Attestation: Track sign-offs & awareness completion",
    ],
  },
];

export default function ExecutiveGrcDashboard({
  username,
  role = "EXECUTIVE_VIEWER",
  apiBase = "/api",
  token = "",
  canEscalate = false,
  canBulkImport = false,
  data,
  loading,
  filters,
  onFiltersChange,
  onNavigateModule,
  onOpenCsvImport,
  onOpenBoardPack,
  onOpenApprovals,
  onNotify,
  onEscalated,
}: ExecutiveGrcDashboardProps) {
  const router = useRouter();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [showOperatingModel, setShowOperatingModel] = useState(false);
  const [kriViewMode, setKriViewMode] = useState<"rates" | "counts">("rates");
  const [drilldown, setDrilldown] = useState<DrilldownPayload | null>(null);
  const [briefOpen, setBriefOpen] = useState(false);
  const [escalatingRowId, setEscalatingRowId] = useState<string | null>(null);
  const [savingPreset, setSavingPreset] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [presets, setPresets] = useState<FilterPreset[]>(() => {
    if (typeof window === "undefined") return DEFAULT_PRESETS;
    try {
      const saved = window.localStorage.getItem(PRESET_STORAGE_KEY);
      if (!saved) return DEFAULT_PRESETS;
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PRESETS;
  });
  const [showThresholdEditor, setShowThresholdEditor] = useState(false);
  const [riskExposureLimit, setRiskExposureLimit] = useState<number>(() => {
    if (typeof window === "undefined") return 65;
    const raw = Number(window.localStorage.getItem(KRI_EXPOSURE_LIMIT_KEY));
    return Number.isFinite(raw) && raw >= 20 && raw <= 95 ? Math.round(raw) : 65;
  });
  const [controlTargetPct, setControlTargetPct] = useState<number>(85);
  const [draftExposureLimit, setDraftExposureLimit] = useState<string>(() => {
    if (typeof window === "undefined") return "65";
    const raw = Number(window.localStorage.getItem(KRI_EXPOSURE_LIMIT_KEY));
    return String(Number.isFinite(raw) && raw >= 20 && raw <= 95 ? Math.round(raw) : 65);
  });
  const [draftControlTarget, setDraftControlTarget] = useState<string>("85");
  const [savingThresholds, setSavingThresholds] = useState(false);
  const canEditThresholds =
    role === "GRC_ADMIN" ||
    role === "IT_RISK_MANAGER" ||
    role === "COMPLIANCE_OFFICER";

  useEffect(() => {
    if (!token) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`${apiBase}/it-grc/thresholds`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || !active) return;
        const json = await res.json().catch(() => null);
        const serverTarget = Number(json?.thresholds?.minControlEffectivenessPct);
        if (active && Number.isFinite(serverTarget) && serverTarget >= 10 && serverTarget <= 100) {
          const rounded = Math.round(serverTarget);
          setControlTargetPct(rounded);
          setDraftControlTarget(String(rounded));
        }
      } catch {
        // leave default target on transient network issue
      }
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [apiBase, token]);

  const handleSaveThresholds = async () => {
    const nextExposure = Math.min(95, Math.max(20, Math.round(Number(draftExposureLimit) || 65)));
    const nextControl = Math.min(100, Math.max(10, Math.round(Number(draftControlTarget) || 85)));

    if (!canEditThresholds) {
      onNotify?.("Read-only role cannot update risk appetite thresholds.");
      return;
    }

    setSavingThresholds(true);
    try {
      setRiskExposureLimit(nextExposure);
      setDraftExposureLimit(String(nextExposure));
      try {
        window.localStorage.setItem(KRI_EXPOSURE_LIMIT_KEY, String(nextExposure));
      } catch {
        // ignore storage errors
      }

      if (token) {
        const res = await fetch(`${apiBase}/it-grc/thresholds`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ minControlEffectivenessPct: nextControl }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          onNotify?.(json?.message || "Failed to persist control target threshold.");
          return;
        }
        const saved = Number(json?.thresholds?.minControlEffectivenessPct ?? nextControl);
        setControlTargetPct(saved);
        setDraftControlTarget(String(saved));
      } else {
        setControlTargetPct(nextControl);
        setDraftControlTarget(String(nextControl));
      }

      setShowThresholdEditor(false);
      onNotify?.(`Updated KRI thresholds (Exposure ${nextExposure}, Control Target ${nextControl}%).`);
    } catch {
      onNotify?.("Network error while saving risk appetite thresholds.");
    } finally {
      setSavingThresholds(false);
    }
  };

  const handleResetThresholds = () => {
    setDraftExposureLimit("65");
    setDraftControlTarget("85");
  };

  const hasActiveFilter =
    filters.year !== "2026" ||
    filters.category !== "ALL" ||
    filters.department !== "ALL" ||
    filters.status !== "ALL";

  const years = Array.isArray(data?.filterOptions?.years)
    ? data.filterOptions.years
    : ["2026", "2025", "ALL"];
  const categories = Array.isArray(data?.filterOptions?.categories)
    ? data.filterOptions.categories
    : [
        "ALL",
        "Cybersecurity",
        "Compliance",
        "Operational",
        "Financial",
        "Third Party",
      ];
  const departments = Array.isArray(data?.filterOptions?.departments)
    ? data.filterOptions.departments
    : [
        "ALL",
        "IT",
        "Finance",
        "HR",
        "Operations",
        "Procurement",
        "Legal",
      ];
  const statuses = Array.isArray(data?.filterOptions?.statuses)
    ? data.filterOptions.statuses
    : [
        "ALL",
        "Open",
        "In Progress",
        "Mitigated",
        "Closed",
      ];

  const kpis = data?.kpis || {
    totalRisks: 0,
    highRisks: 0,
    openIssues: 0,
    controlEffectivenessPct: 0,
    complianceGaps: 0,
    overdueActions: 0,
  };

  const totalRiskInDonuts = useMemo(() => {
    const list = Array.isArray(data?.riskByStatus) ? data.riskByStatus : [];
    return list.reduce((acc, s) => acc + (Number(s?.count) || 0), 0);
  }, [data]);

  const domainChartRows = useMemo<DomainScoreChartRow[]>(() => {
    const list = Array.isArray(data?.domainRiskScores) ? data.domainRiskScores : [];
    return list.map((d) => ({
      code: d.code,
      name: d.name,
      controlCount: Number(d.controlCount) || 0,
      totalRiskWeight: Number(d.totalRiskWeight) || 0,
      approvedRiskWeight: Number(d.approvedRiskWeight) || 0,
      avgRiskWeight: Number(d.avgRiskWeight) || 0,
      weightedCoveragePct: Number(d.weightedCoveragePct) || 0,
      unmappedCount: 0,
      isIfb: d.code === "IFB",
    }));
  }, [data]);

  const kriTrendRows = useMemo(
    () => (Array.isArray(data?.kriTrend12m) ? data.kriTrend12m : []),
    [data]
  );

  const kriDeltas = useMemo(() => {
    if (kriTrendRows.length < 2) {
      return null;
    }
    const first = kriTrendRows[0];
    const last = kriTrendRows[kriTrendRows.length - 1];
    return {
      exposureDelta: last.kriRiskExposure - first.kriRiskExposure,
      controlDelta: last.controlEffectiveness - first.controlEffectiveness,
      complianceDelta: last.complianceRate - first.complianceRate,
      highRiskDelta: last.highRiskCount - first.highRiskCount,
      overdueDelta: last.overdueCount - first.overdueCount,
      latestExposure: last.kriRiskExposure,
      latestControl: last.controlEffectiveness,
      latestCompliance: last.complianceRate,
      latestHighRisk: last.highRiskCount,
      latestOverdue: last.overdueCount,
    };
  }, [kriTrendRows]);

  const persistPresets = (next: FilterPreset[]) => {
    setPresets(next);
    try {
      window.localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleSavePreset = () => {
    const clean = presetName.trim();
    if (!clean) return;
    const next: FilterPreset[] = [
      ...presets.filter((p) => p.name.toLowerCase() !== clean.toLowerCase()),
      { id: `preset-${Date.now()}`, name: clean, filters: { ...filters } },
    ];
    persistPresets(next);
    setPresetName("");
    setSavingPreset(false);
    onNotify?.(`Saved dashboard preset "${clean}".`);
  };

  const handleDeletePreset = (id: string) => {
    persistPresets(presets.filter((p) => p.id !== id));
  };

  const issueDrilldownItems = useMemo<DrilldownItem[]>(() => {
    return (Array.isArray(data?.topOpenIssues) ? data.topOpenIssues : []).map((issue, idx) => ({
      id: issue.issueId || `GRC-${idx + 1}`,
      numericId: 5000 + idx,
      title: issue.description,
      subtitle: `${issue.source} · ${issue.department}`,
      owner: issue.owner,
      department: issue.department,
      dueDate: issue.dueDate,
      priority: issue.priority,
      status: issue.status,
      source: issue.source,
    }));
  }, [data]);

  const openKpiDrilldown = (
    title: string,
    subtitle: string,
    accentColor: string,
    targetModule: string,
    metrics: Array<{ label: string; value: string }>,
    filterFn?: (item: DrilldownItem) => boolean
  ) => {
    const filteredItems = filterFn ? issueDrilldownItems.filter(filterFn) : issueDrilldownItems;
    setDrilldown({
      kind: "kpi",
      title,
      subtitle,
      accentColor,
      targetModule,
      metrics,
      items: filteredItems,
    });
  };

  const handleQuickEscalateIssue = async (issue: ExecutiveDashboardData["topOpenIssues"][number], idx: number) => {
    if (!canEscalate) {
      onNotify?.("Read-only role cannot escalate remediation items.");
      return;
    }
    setEscalatingRowId(issue.issueId);
    try {
      const res = await fetch(`${apiBase}/remediation/escalate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          sourceType: "IT_GRC_RECORD",
          sourceId: 7000 + idx,
          refCode: issue.issueId,
          collectionLabel: issue.source || "Executive Dashboard",
          title: issue.description,
          description: `Escalated directly from Top 5 Open GRC Issues table (${issue.department}).`,
          severity: String(issue.priority || "HIGH").toUpperCase(),
          owner: issue.owner,
          dueDate: /^\d{4}-\d{2}-\d{2}$/.test(issue.dueDate) ? issue.dueDate : undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify?.(json?.message || "Failed to escalate issue.");
        return;
      }
      onNotify?.(
        json?.alreadyExists
          ? `Issue ${issue.issueId} is already in Audit Findings.`
          : `Escalated ${issue.issueId} to Audit Findings & Approvals Inbox.`
      );
      onEscalated?.();
    } catch {
      onNotify?.("Network error while escalating issue.");
    } finally {
      setEscalatingRowId(null);
    }
  };

  const roleQuickActions = useMemo(() => {
    switch (role) {
      case "GRC_ADMIN":
        return [
          { label: "Board Summary", onClick: () => setBriefOpen(true), icon: FileText },
          ...(onOpenCsvImport && canBulkImport ? [{ label: "Bulk CSV Import", onClick: onOpenCsvImport, icon: Upload }] : []),
          ...(onOpenApprovals ? [{ label: "Approvals Inbox", onClick: onOpenApprovals, icon: ClipboardCheck }] : []),
          { label: "Backup & Config", onClick: () => onNavigateModule("Configuration"), icon: ShieldCheck },
        ];
      case "INTERNAL_AUDITOR":
        return [
          { label: "Findings Register", onClick: () => onNavigateModule("Findings Register"), icon: AlertTriangle },
          { label: "NBE Checklist", onClick: () => onNavigateModule("NBE Audit Checklist"), icon: BookOpenCheck },
          ...(onOpenCsvImport && canBulkImport ? [{ label: "Import Audit CSV", onClick: onOpenCsvImport, icon: Upload }] : []),
          { label: "Board Summary", onClick: () => setBriefOpen(true), icon: FileText },
        ];
      case "IT_RISK_MANAGER":
      case "IS_SECURITY_OFFICER":
        return [
          { label: "Enterprise Risk", onClick: () => onNavigateModule("Enterprise Risk"), icon: ShieldAlert },
          { label: "Cyber Landscape", onClick: () => onNavigateModule("Cybersecurity Landscape 2027"), icon: Activity },
          { label: "SLA & Deadlines", onClick: () => onNavigateModule("SLA & Deadlines"), icon: CalendarClock },
          { label: "Board Summary", onClick: () => setBriefOpen(true), icon: FileText },
        ];
      case "COMPLIANCE_OFFICER":
        return [
          { label: "NBE Audit Checklist", onClick: () => onNavigateModule("NBE Audit Checklist"), icon: BookOpenCheck },
          { label: "NBE Follow-ups", onClick: () => onNavigateModule("NBE Follow-up Tracker"), icon: CalendarClock },
          ...(onOpenApprovals ? [{ label: "Approvals Inbox", onClick: onOpenApprovals, icon: ClipboardCheck }] : []),
          { label: "Board Summary", onClick: () => setBriefOpen(true), icon: FileText },
        ];
      default:
        return [
          { label: "Board Summary", onClick: () => setBriefOpen(true), icon: FileText },
          ...(onOpenBoardPack ? [{ label: "Open Board Pack", onClick: onOpenBoardPack, icon: Download }] : []),
          { label: "SLA & Deadlines", onClick: () => onNavigateModule("SLA & Deadlines"), icon: CalendarClock },
          { label: "Enterprise Risk", onClick: () => onNavigateModule("Enterprise Risk"), icon: ShieldCheck },
        ];
    }
  }, [role, canBulkImport, onNavigateModule, onOpenCsvImport, onOpenApprovals, onOpenBoardPack]);

  const handleExportKriCsv = () => {
    downloadCsvFile(
      `grc-kri-12m-trend-${filters.year.toLowerCase()}.csv`,
      [
        "Month",
        "Risk Exposure Index (%)",
        "Control Effectiveness (%)",
        "Compliance Rate (%)",
        "High / Critical Risks",
        "Overdue Actions",
      ],
      kriTrendRows.map((row) => [
        row.month,
        row.kriRiskExposure,
        row.controlEffectiveness,
        row.complianceRate,
        row.highRiskCount,
        row.overdueCount,
      ])
    );
  };

  const handleExportBriefCsv = () => {
    const rows: unknown[][] = [
      ["EXECUTIVE KPI", "Total Risks", kpis.totalRisks, `Filter: ${filters.year} / ${filters.category} / ${filters.department} / ${filters.status}`],
      ["EXECUTIVE KPI", "High / Critical Risks", kpis.highRisks, ""],
      ["EXECUTIVE KPI", "Open Issues", kpis.openIssues, ""],
      ["EXECUTIVE KPI", "Control Effectiveness (%)", `${kpis.controlEffectivenessPct}%`, `${data?.practicalKpis?.passedTests ?? 0}/${data?.practicalKpis?.completedTests ?? 0} tests passed`],
      ["EXECUTIVE KPI", "Compliance Gaps", kpis.complianceGaps, `${data?.practicalKpis?.obligationsMet ?? 0}/${data?.practicalKpis?.obligationsAssessed ?? 0} obligations met`],
      ["EXECUTIVE KPI", "Overdue Actions", kpis.overdueActions, `${data?.practicalKpis?.onTimeClosurePct ?? 0}% on-time closure`],
      ["CATALOG SCORING", "Baseline Controls", data?.catalogSummary?.controls ?? 0, `${data?.catalogSummary?.domains ?? 13} domains, ${data?.catalogSummary?.frameworks ?? 16} frameworks`],
      ["CATALOG SCORING", "Approved Mapping (%)", `${data?.catalogSummary?.approvedCoveragePct ?? 0}%`, `${data?.catalogSummary?.unmappedControls ?? 0} unmapped controls`],
      ["CATALOG SCORING", "Weighted Coverage (%)", `${data?.catalogSummary?.weightedCoveragePct ?? 0}%`, `Total Risk Weight: ${data?.catalogSummary?.totalRiskWeight ?? 0}`],
      ["CATALOG SCORING", "Avg Risk Weight (1-10)", data?.catalogSummary?.avgRiskWeight ?? 0, `${data?.catalogSummary?.highWeightCriticalCount ?? 0} high-weight critical (>=8)`],
      ["CATALOG SCORING", "Cross-Module Traceability Links", data?.catalogSummary?.traceabilityLinksCount ?? 0, "Controls linked to risks, findings & evidence"],
      ...domainChartRows.map((d) => [
        "DOMAIN RISK SCORE",
        `${d.code} — ${d.name}`,
        `${d.totalRiskWeight} wt (avg ${d.avgRiskWeight})`,
        `${d.controlCount} controls | ${d.approvedRiskWeight} approved wt | ${d.weightedCoveragePct}% weighted coverage`,
      ]),
      ...(Array.isArray(data?.topOpenIssues) ? data.topOpenIssues : []).map((issue) => [
        "TOP OPEN ISSUE",
        `${issue.issueId} — ${issue.description}`,
        `${issue.priority} (${issue.status})`,
        `Owner: ${issue.owner} | Dept: ${issue.department} | Due: ${issue.dueDate} | Source: ${issue.source}`,
      ]),
    ];
    downloadCsvFile(
      `grc-executive-brief-${filters.year.toLowerCase()}.csv`,
      ["Section", "Metric / Item", "Value", "Details"],
      rows
    );
  };

  return (
    <section className="dash-wrap" aria-label="GRC Executive Dashboard">
      {/* Top Navy Filter Bar inspired by attached GRC Dashboard blueprint */}
      <div className="dash-topbar">
        <div className="dash-topbar-brand">
          <span className="dash-shield">
            <ShieldCheck size={17} />
          </span>
          <b>GRC DASHBOARD</b>
        </div>

        <div className="dash-filters">
          <label className="dash-filter-item">
            <span>Year</span>
            <select
              aria-label="Filter dashboard by Year"
              value={filters.year}
              onChange={(e) => onFiltersChange({ ...filters, year: e.target.value })}
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y === "ALL" ? "All Years" : y}
                </option>
              ))}
            </select>
          </label>

          <label className="dash-filter-item">
            <span>Risk Category</span>
            <select
              aria-label="Filter dashboard by Risk Category"
              value={filters.category}
              onChange={(e) => onFiltersChange({ ...filters, category: e.target.value })}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === "ALL" ? "All" : c}
                </option>
              ))}
            </select>
          </label>

          <label className="dash-filter-item">
            <span>Department</span>
            <select
              aria-label="Filter dashboard by Department"
              value={filters.department}
              onChange={(e) => onFiltersChange({ ...filters, department: e.target.value })}
            >
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d === "ALL" ? "All" : d}
                </option>
              ))}
            </select>
          </label>

          <label className="dash-filter-item">
            <span>Status</span>
            <select
              aria-label="Filter dashboard by Status"
              value={filters.status}
              onChange={(e) => onFiltersChange({ ...filters, status: e.target.value })}
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s === "ALL" ? "All" : s}
                </option>
              ))}
            </select>
          </label>

          {hasActiveFilter && (
            <button
              type="button"
              className="dash-reset-btn"
              onClick={() =>
                onFiltersChange({ year: "2026", category: "ALL", department: "ALL", status: "ALL" })
              }
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="dash-reset-btn"
            onClick={() => setBriefOpen(true)}
            title="Open printable one-page Executive Board Summary"
            style={{ background: "rgba(255,255,255,0.2)", borderColor: "rgba(255,255,255,0.34)" }}
          >
            <FileText size={13} /> Board Summary
          </button>
          <button
            type="button"
            className="dash-reset-btn"
            onClick={handleExportBriefCsv}
            title="Download Executive GRC Brief as CSV"
            style={{ background: "rgba(255,255,255,0.14)", borderColor: "rgba(255,255,255,0.28)" }}
          >
            <Download size={13} /> Export CSV
          </button>
          <div className="dash-user-welcome">
            <span className="dash-user-avatar">
              <UserCheck size={14} />
            </span>
            <div>
              <small>Welcome</small>
              <b>{username}</b>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Filter Presets + Role-Aware Quick Actions Strip */}
      <div className="dash-presets-bar">
        <div className="dash-presets-list">
          <span className="dash-presets-label">
            <Bookmark size={12} /> Presets:
          </span>
          {presets.map((p) => {
            const isActive =
              p.filters.year === filters.year &&
              p.filters.category === filters.category &&
              p.filters.department === filters.department &&
              p.filters.status === filters.status;
            return (
              <span key={p.id} className={`dash-preset-chip${isActive ? " active" : ""}`}>
                <button
                  type="button"
                  onClick={() => {
                    onFiltersChange({ ...p.filters });
                    onNotify?.(`Applied preset "${p.name}".`);
                  }}
                >
                  {p.name}
                </button>
                {!p.builtIn && (
                  <button
                    type="button"
                    className="dash-preset-del"
                    aria-label={`Remove preset ${p.name}`}
                    onClick={() => handleDeletePreset(p.id)}
                  >
                    <Trash2 size={10} />
                  </button>
                )}
              </span>
            );
          })}
          {savingPreset ? (
            <span className="dash-preset-form">
              <input
                type="text"
                placeholder="Preset name..."
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSavePreset();
                  if (e.key === "Escape") setSavingPreset(false);
                }}
                autoFocus
              />
              <button type="button" className="dash-preset-save-btn" onClick={handleSavePreset}>
                Save
              </button>
              <button
                type="button"
                className="dash-preset-del"
                onClick={() => setSavingPreset(false)}
                aria-label="Cancel preset save"
              >
                <X size={11} />
              </button>
            </span>
          ) : (
            <button
              type="button"
              className="dash-preset-add"
              onClick={() => setSavingPreset(true)}
            >
              <Plus size={11} /> Save view
            </button>
          )}
        </div>

        <div className="dash-role-actions">
          {roleQuickActions.map((act) => {
            const Icon = act.icon;
            return (
              <button key={act.label} type="button" className="dash-role-btn" onClick={act.onClick}>
                <Icon size={12} />
                <span>{act.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 6-Card KPI Strip — Click any card to open slide-over drill-down */}
      <div className="dash-kpi-strip">
        <button
          type="button"
          className="dash-kpi-card kpi-blue"
          onClick={() =>
            openKpiDrilldown(
              "Total Risks Overview",
              `Active risk portfolio under ${filters.year} / ${filters.category} / ${filters.department}`,
              "#1d4ed8",
              "Enterprise Risk",
              [
                { label: "Total Risks", value: String(kpis.totalRisks) },
                { label: "High / Critical", value: String(kpis.highRisks) },
                { label: "Control Eff.", value: `${kpis.controlEffectivenessPct}%` },
              ]
            )
          }
        >
          <span className="dash-kpi-icon blue">
            <ShieldCheck size={18} />
          </span>
          <small>Total Risks</small>
          <strong className="tabular-nums">{loading ? "—" : kpis.totalRisks}</strong>
        </button>

        <button
          type="button"
          className="dash-kpi-card kpi-red"
          onClick={() =>
            openKpiDrilldown(
              "High & Critical Risks",
              "Elevated exposures requiring immediate executive monitoring and treatment",
              "#dc2626",
              "Enterprise Risk",
              [
                { label: "High Risks", value: String(kpis.highRisks) },
                { label: "Open Issues", value: String(kpis.openIssues) },
                { label: "Overdue", value: String(kpis.overdueActions) },
              ],
              (item) => ["CRITICAL", "HIGH"].includes(String(item.priority || "").toUpperCase())
            )
          }
        >
          <span className="dash-kpi-icon red">
            <AlertTriangle size={18} />
          </span>
          <small>High Risks</small>
          <strong className="tabular-nums">{loading ? "—" : kpis.highRisks}</strong>
        </button>

        <button
          type="button"
          className="dash-kpi-card kpi-amber"
          onClick={() =>
            openKpiDrilldown(
              "Open Audit & GRC Issues",
              "Active findings and control remediation actions awaiting closure proof",
              "#ea580c",
              "Findings Register",
              [
                { label: "Open Issues", value: String(kpis.openIssues) },
                { label: "Overdue", value: String(kpis.overdueActions) },
                { label: "On-Time", value: `${data?.practicalKpis?.onTimeClosurePct ?? 0}%` },
              ]
            )
          }
        >
          <span className="dash-kpi-icon amber">
            <FolderOpen size={18} />
          </span>
          <small>Open Issues</small>
          <strong className="tabular-nums">{loading ? "—" : kpis.openIssues}</strong>
        </button>

        <button
          type="button"
          className="dash-kpi-card kpi-green"
          onClick={() =>
            openKpiDrilldown(
              "Control Effectiveness",
              "Live test pass rate across baseline controls and mapped regulatory frameworks",
              "#16a34a",
              "IFB Core GRC Catalog",
              [
                { label: "Effectiveness", value: `${kpis.controlEffectivenessPct}%` },
                { label: "Passed Tests", value: `${data?.practicalKpis?.passedTests ?? 0}/${data?.practicalKpis?.completedTests ?? 0}` },
                { label: "Coverage", value: `${data?.catalogSummary?.approvedCoveragePct ?? 0}%` },
              ]
            )
          }
        >
          <span className="dash-kpi-icon green">
            <CheckCircle2 size={18} />
          </span>
          <small>Control Effectiveness</small>
          <strong className="tabular-nums">
            {loading ? "—" : `${kpis.controlEffectivenessPct}%`}
          </strong>
        </button>

        <button
          type="button"
          className="dash-kpi-card kpi-indigo"
          onClick={() =>
            openKpiDrilldown(
              "Compliance Gaps",
              "Regulatory obligations and NBE directive requirements needing remediation",
              "#4f46e5",
              "NBE Audit Checklist",
              [
                { label: "Open Gaps", value: String(kpis.complianceGaps) },
                { label: "Obligations Met", value: `${data?.practicalKpis?.obligationsMetPct ?? 0}%` },
                { label: "Unmapped", value: String(data?.catalogSummary?.unmappedControls ?? 0) },
              ]
            )
          }
        >
          <span className="dash-kpi-icon indigo">
            <ClipboardCheck size={18} />
          </span>
          <small>Compliance Gaps</small>
          <strong className="tabular-nums">{loading ? "—" : kpis.complianceGaps}</strong>
        </button>

        <button
          type="button"
          className="dash-kpi-card kpi-rose"
          onClick={() =>
            openKpiDrilldown(
              "Overdue Remediation Actions",
              "SLA-breached actions and follow-up commitments escalated for closure",
              "#e11d48",
              "NBE Follow-up Tracker",
              [
                { label: "Overdue", value: String(kpis.overdueActions) },
                { label: "On-Time", value: `${data?.practicalKpis?.onTimeClosurePct ?? 0}%` },
                { label: "Actions Due", value: String(data?.practicalKpis?.actionsDue ?? 0) },
              ]
            )
          }
        >
          <span className="dash-kpi-icon rose">
            <CalendarClock size={18} />
          </span>
          <small>Overdue Actions</small>
          <strong className="tabular-nums">{loading ? "—" : kpis.overdueActions}</strong>
        </button>
      </div>

      {/* 12-Month Historical KRI Trend Line Chart */}
      <div className="panel dash-kri-trend-card" aria-label="12-month KRI historical trend">
        <div className="dash-card-head dash-kri-trend-head">
          <div className="dash-kri-title-block">
            <span className="panel-icon dash-kri-title-icon">
              <Activity size={16} />
            </span>
            <div>
              <h3>12-Month Key Risk Indicator (KRI) Trend</h3>
              <small>
                Rolling annual trajectory across risk exposure, control effectiveness, compliance, and escalation counts
              </small>
            </div>
          </div>

          <div className="dash-kri-controls">
            <div className="segmented-control" role="tablist" aria-label="KRI trend metric view">
              <button
                type="button"
                role="tab"
                aria-selected={kriViewMode === "rates"}
                className={kriViewMode === "rates" ? "seg-btn active" : "seg-btn"}
                onClick={() => setKriViewMode("rates")}
              >
                Exposure &amp; Effectiveness (%)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={kriViewMode === "counts"}
                className={kriViewMode === "counts" ? "seg-btn active" : "seg-btn"}
                onClick={() => setKriViewMode("counts")}
              >
                High Risks &amp; Overdue
              </button>
            </div>
            <button
              type="button"
              className={
                showThresholdEditor
                  ? "secondary dash-kri-export-btn active"
                  : "secondary dash-kri-export-btn"
              }
              onClick={() => {
                setDraftExposureLimit(String(riskExposureLimit));
                setDraftControlTarget(String(controlTargetPct));
                setShowThresholdEditor((prev) => !prev);
              }}
              title="Configure Risk Exposure & Control Effectiveness appetite lines"
              aria-expanded={showThresholdEditor}
            >
              <SlidersHorizontal size={13} /> Thresholds
            </button>
            {kriTrendRows.length > 0 && (
              <button
                type="button"
                className="secondary dash-kri-export-btn"
                onClick={handleExportKriCsv}
                title="Download 12-month KRI trend as CSV"
              >
                <Download size={13} /> CSV
              </button>
            )}
          </div>
        </div>

        {showThresholdEditor && (
          <div className="kri-thresh-editor" role="region" aria-label="Edit risk appetite thresholds">
            <div className="kri-thresh-grid">
              <label className="kri-thresh-field">
                <span>Risk Exposure Limit (20–95)</span>
                <input
                  type="number"
                  min={20}
                  max={95}
                  value={draftExposureLimit}
                  disabled={!canEditThresholds || savingThresholds}
                  onChange={(e) => setDraftExposureLimit(e.target.value)}
                />
              </label>
              <label className="kri-thresh-field">
                <span>Control Effectiveness Target (%)</span>
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={draftControlTarget}
                  disabled={!canEditThresholds || savingThresholds}
                  onChange={(e) => setDraftControlTarget(e.target.value)}
                />
              </label>
              <div className="kri-thresh-actions">
                {canEditThresholds ? (
                  <>
                    <button
                      type="button"
                      className="primary"
                      disabled={savingThresholds}
                      onClick={() => void handleSaveThresholds()}
                    >
                      <Check size={13} /> {savingThresholds ? "Saving..." : "Apply"}
                    </button>
                    <button
                      type="button"
                      className="secondary"
                      disabled={savingThresholds}
                      onClick={handleResetThresholds}
                    >
                      Defaults
                    </button>
                  </>
                ) : (
                  <small className="kri-thresh-readonly">
                    View-only (Admin, Risk Manager, or Compliance Officer can edit)
                  </small>
                )}
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setShowThresholdEditor(false)}
                  aria-label="Close threshold editor"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          </div>
        )}

        {kriDeltas && (
          <div className="dash-kri-summary-strip tabular-nums">
            <div className="dash-kri-pill tone-blue">
              <span>Risk Exposure Index</span>
              <b>{kriDeltas.latestExposure}</b>
              <em className={kriDeltas.exposureDelta <= 0 ? "good" : "warn"}>
                {kriDeltas.exposureDelta > 0 ? `+${kriDeltas.exposureDelta}` : kriDeltas.exposureDelta} vs Jan
              </em>
            </div>
            <div className="dash-kri-pill tone-green">
              <span>Control Effectiveness</span>
              <b>{kriDeltas.latestControl}%</b>
              <em className={kriDeltas.controlDelta >= 0 ? "good" : "warn"}>
                {kriDeltas.controlDelta >= 0 ? `+${kriDeltas.controlDelta}` : kriDeltas.controlDelta}% vs Jan
              </em>
            </div>
            <div className="dash-kri-pill tone-indigo">
              <span>Compliance Rate</span>
              <b>{kriDeltas.latestCompliance}%</b>
              <em className={kriDeltas.complianceDelta >= 0 ? "good" : "warn"}>
                {kriDeltas.complianceDelta >= 0 ? `+${kriDeltas.complianceDelta}` : kriDeltas.complianceDelta}% vs Jan
              </em>
            </div>
            <div className="dash-kri-pill tone-rose">
              <span>High Risks / Overdue</span>
              <b>
                {kriDeltas.latestHighRisk} / {kriDeltas.latestOverdue}
              </b>
              <em className={kriDeltas.overdueDelta <= 0 ? "good" : "warn"}>
                {kriDeltas.overdueDelta > 0 ? `+${kriDeltas.overdueDelta}` : kriDeltas.overdueDelta} overdue vs Jan
              </em>
            </div>
          </div>
        )}

        <div className="chart-box dash-kri-chart-box">
          {!isClient || loading ? (
            <div className="chart-skeleton" style={{ height: 245 }} />
          ) : kriTrendRows.length === 0 ? (
            <div className="empty" style={{ padding: "28px 12px" }}>
              <b>No 12-month KRI history available for the active filter selection</b>
              <small>Reset dashboard filters to view the full annual KRI trend.</small>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={245}>
              {kriViewMode === "rates" ? (
                <LineChart
                  data={kriTrendRows}
                  margin={{ top: 12, right: 18, left: -12, bottom: 2 }}
                  onClick={(state) => {
                    const label = state?.activeLabel;
                    if (!label) return;
                    const row = kriTrendRows.find((r) => r.month === String(label));
                    if (!row) return;
                    setDrilldown({
                      kind: "kri",
                      title: `KRI Snapshot — ${row.month} ${filters.year === "ALL" ? "2026" : filters.year}`,
                      subtitle: "Monthly risk exposure, control performance, and overdue escalation posture",
                      accentColor: "#0a46c6",
                      targetModule: "Enterprise Risk",
                      metrics: [
                        { label: "Risk Exposure", value: String(row.kriRiskExposure) },
                        { label: "Control Eff.", value: `${row.controlEffectiveness}%` },
                        { label: "Compliance", value: `${row.complianceRate}%` },
                        { label: "High Risks / Overdue", value: `${row.highRiskCount} / ${row.overdueCount}` },
                      ],
                      items: issueDrilldownItems,
                    });
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f5" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 10.5, fill: "#64748b" }}
                    axisLine={{ stroke: "#e2e8f0" }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 10.5, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    formatter={(value, name) => [`${value ?? 0}%`, String(name ?? "")]}
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid #dbe4ee",
                      fontSize: 11.5,
                      boxShadow: "0 10px 26px rgba(15,23,42,0.10)",
                    }}
                    labelStyle={{ fontWeight: 700, color: "#0f172a", marginBottom: 4 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                  <ReferenceLine
                    y={riskExposureLimit}
                    stroke="#ef4444"
                    strokeDasharray="4 4"
                    label={{
                      value: `Risk Threshold (${riskExposureLimit})`,
                      position: "insideTopRight",
                      fill: "#b91c1c",
                      fontSize: 9.5,
                      fontWeight: 700,
                    }}
                  />
                  <ReferenceLine
                    y={controlTargetPct}
                    stroke="#16a34a"
                    strokeDasharray="4 4"
                    label={{
                      value: `Control Target (${controlTargetPct}%)`,
                      position: "insideBottomRight",
                      fill: "#15803d",
                      fontSize: 9.5,
                      fontWeight: 700,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="kriRiskExposure"
                    name="Risk Exposure Index"
                    stroke="#dc2626"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "#fff", stroke: "#dc2626", strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: "#dc2626", stroke: "#fff", strokeWidth: 2 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="controlEffectiveness"
                    name="Control Effectiveness"
                    stroke="#16a34a"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "#fff", stroke: "#16a34a", strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: "#16a34a", stroke: "#fff", strokeWidth: 2 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="complianceRate"
                    name="Compliance Rate"
                    stroke="#0a46c6"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "#fff", stroke: "#0a46c6", strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: "#0a46c6", stroke: "#fff", strokeWidth: 2 }}
                  />
                </LineChart>
              ) : (
                <LineChart
                  data={kriTrendRows}
                  margin={{ top: 12, right: 18, left: -12, bottom: 2 }}
                  onClick={(state) => {
                    const label = state?.activeLabel;
                    if (!label) return;
                    const row = kriTrendRows.find((r) => r.month === String(label));
                    if (!row) return;
                    setDrilldown({
                      kind: "kri",
                      title: `Escalation Count Snapshot — ${row.month} ${filters.year === "ALL" ? "2026" : filters.year}`,
                      subtitle: "High/critical risk count and overdue remediation actions for this month",
                      accentColor: "#ea580c",
                      targetModule: "NBE Follow-up Tracker",
                      metrics: [
                        { label: "High Risks", value: String(row.highRiskCount) },
                        { label: "Overdue Actions", value: String(row.overdueCount) },
                        { label: "Risk Exposure", value: String(row.kriRiskExposure) },
                      ],
                      items: issueDrilldownItems,
                    });
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f5" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 10.5, fill: "#64748b" }}
                    axisLine={{ stroke: "#e2e8f0" }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10.5, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value, name) => [`${value ?? 0} items`, String(name ?? "")]}
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid #dbe4ee",
                      fontSize: 11.5,
                      boxShadow: "0 10px 26px rgba(15,23,42,0.10)",
                    }}
                    labelStyle={{ fontWeight: 700, color: "#0f172a", marginBottom: 4 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                  <Line
                    type="monotone"
                    dataKey="highRiskCount"
                    name="High / Critical Risks"
                    stroke="#ea580c"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "#fff", stroke: "#ea580c", strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: "#ea580c", stroke: "#fff", strokeWidth: 2 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="overdueCount"
                    name="Overdue Remediation Actions"
                    stroke="#e11d48"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "#fff", stroke: "#e11d48", strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: "#e11d48", stroke: "#fff", strokeWidth: 2 }}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Middle 3-Chart Row: Risk by Status, Risk by Category, Compliance by Department */}
      <div className="dash-mid-grid">
        {/* 1. Risk by Status Donut */}
        <div className="panel dash-chart-card">
          <div className="dash-card-head">
            <h3>Risk by Status</h3>
            {filters.status !== "ALL" && (
              <button
                type="button"
                className="ia-link-btn"
                onClick={() => onFiltersChange({ ...filters, status: "ALL" })}
              >
                Clear
              </button>
            )}
          </div>
          <div className="dash-donut-split">
            <div className="dash-donut-box">
              {isClient ? (
                <ResponsiveContainer width="100%" height={190}>
                  <PieChart>
                    <Pie
                      data={data?.riskByStatus || []}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={2}
                      onClick={(_, idx) => {
                        const clicked = (data?.riskByStatus || [])[idx];
                        if (clicked) {
                          onFiltersChange({
                            ...filters,
                            status:
                              filters.status === clicked.statusKey ? "ALL" : clicked.statusKey,
                          });
                        }
                      }}
                      style={{ cursor: "pointer" }}
                    >
                      {(data?.riskByStatus || []).map((entry) => (
                        <Cell
                          key={entry.label}
                          fill={entry.color}
                          stroke="#ffffff"
                          strokeWidth={2}
                          opacity={
                            filters.status !== "ALL" && filters.status !== entry.statusKey ? 0.35 : 1
                          }
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val, name) => [`${val ?? 0} risks`, String(name ?? "")]}
                      contentStyle={{
                        borderRadius: 8,
                        border: "1px solid #e4eaf1",
                        fontSize: 11,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="chart-skeleton" style={{ height: 190 }} />
              )}
              <div className="dash-donut-center">
                <strong className="tabular-nums">{totalRiskInDonuts}</strong>
                <small>Total</small>
              </div>
            </div>

            <div className="dash-donut-legend">
              {(data?.riskByStatus || []).map((row) => (
                <button
                  key={row.label}
                  type="button"
                  className={
                    filters.status === row.statusKey ? "dash-legend-item active" : "dash-legend-item"
                  }
                  onClick={() =>
                    onFiltersChange({
                      ...filters,
                      status: filters.status === row.statusKey ? "ALL" : row.statusKey,
                    })
                  }
                >
                  <i style={{ background: row.color }} />
                  <span>{row.label}</span>
                  <b className="tabular-nums">
                    {row.count} <small>({row.pct}%)</small>
                  </b>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 2. Risk by Category Donut */}
        <div className="panel dash-chart-card">
          <div className="dash-card-head">
            <h3>Risk by Category</h3>
            {filters.category !== "ALL" && (
              <button
                type="button"
                className="ia-link-btn"
                onClick={() => onFiltersChange({ ...filters, category: "ALL" })}
              >
                Clear
              </button>
            )}
          </div>
          <div className="dash-donut-split">
            <div className="dash-donut-box">
              {isClient ? (
                <ResponsiveContainer width="100%" height={190}>
                  <PieChart>
                    <Pie
                      data={data?.riskByCategory || []}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={2}
                      onClick={(_, idx) => {
                        const clicked = (data?.riskByCategory || [])[idx];
                        if (clicked) {
                          onFiltersChange({
                            ...filters,
                            category:
                              filters.category === clicked.label ? "ALL" : clicked.label,
                          });
                        }
                      }}
                      style={{ cursor: "pointer" }}
                    >
                      {(data?.riskByCategory || []).map((entry) => (
                        <Cell
                          key={entry.label}
                          fill={entry.color}
                          stroke="#ffffff"
                          strokeWidth={2}
                          opacity={
                            filters.category !== "ALL" && filters.category !== entry.label
                              ? 0.35
                              : 1
                          }
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val, name) => [`${val ?? 0} risks`, String(name ?? "")]}
                      contentStyle={{
                        borderRadius: 8,
                        border: "1px solid #e4eaf1",
                        fontSize: 11,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="chart-skeleton" style={{ height: 190 }} />
              )}
              <div className="dash-donut-center">
                <strong className="tabular-nums">{totalRiskInDonuts}</strong>
                <small>Total</small>
              </div>
            </div>

            <div className="dash-donut-legend">
              {(data?.riskByCategory || []).map((row) => (
                <button
                  key={row.label}
                  type="button"
                  className={
                    filters.category === row.label ? "dash-legend-item active" : "dash-legend-item"
                  }
                  onClick={() =>
                    onFiltersChange({
                      ...filters,
                      category: filters.category === row.label ? "ALL" : row.label,
                    })
                  }
                >
                  <i style={{ background: row.color }} />
                  <span>{row.label}</span>
                  <b className="tabular-nums">
                    {row.count} <small>({row.pct}%)</small>
                  </b>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Compliance by Department Horizontal Progress Bars */}
        <div className="panel dash-chart-card">
          <div className="dash-card-head">
            <h3>Compliance by Department</h3>
            {filters.department !== "ALL" && (
              <button
                type="button"
                className="ia-link-btn"
                onClick={() => onFiltersChange({ ...filters, department: "ALL" })}
              >
                All depts
              </button>
            )}
          </div>
          <div className="dash-dept-bars">
            {(data?.complianceByDepartment || []).map((row) => (
              <button
                key={row.department}
                type="button"
                className={
                  filters.department === row.department
                    ? "dash-dept-row selected"
                    : "dash-dept-row"
                }
                onClick={() =>
                  onFiltersChange({
                    ...filters,
                    department: filters.department === row.department ? "ALL" : row.department,
                  })
                }
              >
                <span className="dash-dept-name">{row.department}</span>
                <div className="dash-dept-track">
                  <i style={{ width: `${row.score}%`, background: row.color }} />
                </div>
                <b className="tabular-nums">{row.score}%</b>
              </button>
            ))}
            <div className="dash-dept-scale tabular-nums">
              <span>0%</span>
              <span>25%</span>
              <span>50%</span>
              <span>75%</span>
              <span>100%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Monthly GRC Trend + Top 5 Open GRC Issues */}
      <div className="dash-bottom-grid">
        <div className="panel dash-chart-card">
          <div className="dash-card-head">
            <div>
              <h3>Monthly GRC Trend</h3>
              <small>Identified vs. mitigated risks and remediation velocity</small>
            </div>
            <span className="panel-icon">
              <TrendingUp size={16} />
            </span>
          </div>

          <div className="chart-box" style={{ marginTop: 8 }}>
            {isClient ? (
              <ResponsiveContainer width="100%" height={235}>
                <ComposedChart
                  data={data?.monthlyTrend || []}
                  margin={{ top: 10, right: 12, left: -16, bottom: 2 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f5" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 10, fill: "#68788c" }}
                    axisLine={{ stroke: "#e8edf3" }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: "#8491a2" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid #e4eaf1",
                      fontSize: 11,
                      boxShadow: "0 8px 20px rgba(24,36,58,0.08)",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 10, paddingTop: 4 }} />
                  <Bar
                    dataKey="identified"
                    name="Identified"
                    fill="#1d4ed8"
                    barSize={11}
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="mitigated"
                    name="Mitigated"
                    fill="#22c55e"
                    barSize={11}
                    radius={[3, 3, 0, 0]}
                  />
                  <Line
                    type="monotone"
                    dataKey="trend"
                    name="Net Activity Index"
                    stroke="#0f3460"
                    strokeWidth={2}
                    dot={{ r: 3, fill: "#1d4ed8", stroke: "#fff", strokeWidth: 1.5 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div className="chart-skeleton" />
            )}
          </div>
        </div>

        <div className="panel dash-chart-card">
          <div className="dash-card-head">
            <div>
              <h3>Top 5 Open GRC Issues</h3>
              <small>Prioritized audit findings and open control remediation items</small>
            </div>
            <button
              type="button"
              className="ia-link-btn"
              onClick={() => onNavigateModule("Findings Register")}
            >
              View register <ArrowRight size={13} />
            </button>
          </div>

          <div className="dash-issues-table-wrap">
            <table className="dash-issues-table">
              <thead>
                <tr>
                  <th>Issue ID</th>
                  <th>Description</th>
                  <th>Owner</th>
                  <th>SLA</th>
                  <th>Priority</th>
                  <th>Escalate</th>
                </tr>
              </thead>
              <tbody>
                {(data?.topOpenIssues || []).map((issue, idx) => {
                  const prioText = String(issue?.priority || "MEDIUM");
                  const prio = prioText.toUpperCase();
                  const prioClass =
                    prio === "CRITICAL"
                      ? "critical"
                      : prio === "HIGH"
                        ? "high"
                        : prio === "LOW"
                          ? "low"
                          : "medium";
                  const busyRow = escalatingRowId === issue?.issueId;
                  return (
                    <tr
                      key={issue?.issueId || idx}
                      onClick={() =>
                        setDrilldown({
                          kind: "issue",
                          title: issue?.issueId || `GRC-${idx + 1}`,
                          subtitle: issue?.description || "Open GRC remediation item",
                          accentColor: prioClass === "critical" ? "#dc2626" : "#ea580c",
                          targetModule:
                            issue?.source === "Audit Finding" ? "Findings Register" : "Workflow Center",
                          metrics: [
                            { label: "Priority", value: prioText },
                            { label: "Department", value: issue?.department || "Operations" },
                            { label: "Due Date", value: issue?.dueDate || "—" },
                          ],
                          items: [
                            {
                              id: issue.issueId,
                              numericId: 7000 + idx,
                              title: issue.description,
                              subtitle: `${issue.source} · ${issue.department}`,
                              owner: issue.owner,
                              department: issue.department,
                              dueDate: issue.dueDate,
                              priority: issue.priority,
                              status: issue.status,
                              source: issue.source,
                            },
                          ],
                        })
                      }
                      style={{ cursor: "pointer" }}
                    >
                      <td className="mono-cell tabular-nums">{issue?.issueId || `GRC-${idx + 1}`}</td>
                      <td>
                        <b className="dash-issue-desc">{issue?.description || "Untitled issue"}</b>
                      </td>
                      <td>{issue?.owner || "Unassigned"}</td>
                      <td>
                        <SlaBadge dueDate={issue?.dueDate} status={issue?.status} />
                      </td>
                      <td>
                        <span className={`priority ${prioClass}`}>{prioText}</span>
                      </td>
                      <td
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                      >
                        <button
                          type="button"
                          className="dd-escalate-btn"
                          disabled={busyRow || !canEscalate}
                          title={
                            canEscalate
                              ? "Escalate to Audit Findings & Approvals"
                              : "Read-only role cannot escalate"
                          }
                          onClick={() => void handleQuickEscalateIssue(issue, idx)}
                        >
                          <ArrowUpCircle size={12} /> {busyRow ? "..." : "Escalate"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {(!data?.topOpenIssues || data.topOpenIssues.length === 0) && (
                  <tr>
                    <td colSpan={6} className="empty">
                      <b>No open GRC issues match the active filters</b>
                      <small>Reset filters to display the full enterprise queue.</small>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Practical GRC KPIs + R1.8 IFB Control & Framework Catalog Launch Strip */}
      <div className="dash-framework-strip">
        <div className="panel dash-practical-card">
          <div className="dash-card-head">
            <div>
              <h3>Practical GRC KPIs</h3>
              <small>Computed from live test executions, obligations, and remediation trackers</small>
            </div>
            <button
              type="button"
              className="mini-btn"
              onClick={() => setShowOperatingModel((v) => !v)}
            >
              <Compass size={13} /> {showOperatingModel ? "Hide" : "Show"} GRC Operating Model
            </button>
          </div>

          <div className="dash-formula-grid">
            <div className="dash-formula-box">
              <small>CONTROL TEST PASS (%)</small>
              <strong className="tabular-nums">
                {data?.practicalKpis?.controlTestPassPct ?? 0}%
              </strong>
              <span>
                {data?.practicalKpis?.passedTests ?? 0} passed /{" "}
                {data?.practicalKpis?.completedTests ?? 0} completed tests × 100
              </span>
            </div>
            <div className="dash-formula-box">
              <small>OBLIGATIONS MET (%)</small>
              <strong className="tabular-nums">
                {data?.practicalKpis?.obligationsMetPct ?? 0}%
              </strong>
              <span>
                {data?.practicalKpis?.obligationsMet ?? 0} met /{" "}
                {data?.practicalKpis?.obligationsAssessed ?? 0} obligations assessed × 100
              </span>
            </div>
            <div className="dash-formula-box">
              <small>ON-TIME CLOSURE (%)</small>
              <strong className="tabular-nums">
                {data?.practicalKpis?.onTimeClosurePct ?? 0}%
              </strong>
              <span>
                {data?.practicalKpis?.closedOnTime ?? 0} closed /{" "}
                {data?.practicalKpis?.actionsDue ?? 0} actions due × 100
              </span>
            </div>
          </div>
        </div>

        <div className="panel dash-catalog-callout">
          <div className="dash-card-head">
            <div>
              <h3>IFB Core GRC Controls &amp; Major Frameworks (R1.8)</h3>
              <small>
                13 control domains including Islamic Finance &amp; Shariah Governance, 104 baseline
                controls, and 16 framework references
              </small>
            </div>
            <span className="panel-icon teal">
              <BookOpenCheck size={17} />
            </span>
          </div>

          <div className="dash-catalog-metrics tabular-nums">
            <div>
              <b>{data?.catalogSummary?.domains ?? 13}</b>
              <small>Control Domains</small>
            </div>
            <div>
              <b>{data?.catalogSummary?.controls ?? 104}</b>
              <small>Baseline Controls</small>
            </div>
            <div>
              <b>{data?.catalogSummary?.frameworks ?? 16}</b>
              <small>Frameworks</small>
            </div>
            <div>
              <b>{data?.catalogSummary?.ifbControls ?? 8}</b>
              <small>IFB Shariah Controls</small>
            </div>
            <div>
              <b>{data?.catalogSummary?.approvedCoveragePct ?? 0}%</b>
              <small>Approved Mapping</small>
            </div>
            <div>
              <b>{data?.catalogSummary?.unmappedControls ?? 0}</b>
              <small>Unmapped Controls</small>
            </div>
          </div>

          <div className="dash-catalog-weight-grid tabular-nums">
            <div className="dash-catalog-weight-card">
              <b style={{ display: "block", fontSize: 14, color: "#0f766e" }}>
                {data?.catalogSummary?.weightedCoveragePct ?? 0}%
              </b>
              <small style={{ display: "block", fontSize: 9, color: "#475569" }}>
                Weighted Coverage
              </small>
            </div>
            <div className="dash-catalog-weight-card">
              <b style={{ display: "block", fontSize: 14, color: "#182e4b" }}>
                {data?.catalogSummary?.totalRiskWeight ?? 0}{" "}
                <span style={{ fontSize: 10, fontWeight: 600, color: "#64748b" }}>
                  (avg {data?.catalogSummary?.avgRiskWeight ?? 0})
                </span>
              </b>
              <small style={{ display: "block", fontSize: 9, color: "#475569" }}>
                Total Risk Wt
              </small>
            </div>
            <div className="dash-catalog-weight-card">
              <b style={{ display: "block", fontSize: 14, color: "#b91c1c" }}>
                {data?.catalogSummary?.highWeightCriticalCount ?? 0}
              </b>
              <small style={{ display: "block", fontSize: 9, color: "#475569" }}>
                High-Wt Critical (&ge;8)
              </small>
            </div>
            <div className="dash-catalog-weight-card">
              <b style={{ display: "block", fontSize: 14, color: "#1d4ed8" }}>
                {data?.catalogSummary?.traceabilityLinksCount ?? 0}
              </b>
              <small style={{ display: "block", fontSize: 9, color: "#475569" }}>
                Traceability Links
              </small>
            </div>
          </div>

          <div className="dash-catalog-foot">
            <span className="muted">
              Mapping is not automatic proof of compliance; evidence testing is tracked separately.
            </span>
            <Link href="/grc-catalog" className="primary" style={{ textDecoration: "none" }}>
              <Layers size={15} /> Open /grc-catalog <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>

      {domainChartRows.length > 0 && (
        <div className="panel" style={{ padding: 14 }}>
          <div className="dash-card-head" style={{ marginBottom: 8 }}>
            <div>
              <h3>Weighted Control Scoring by Domain</h3>
              <small>
                Click any domain bar to inspect baseline controls, risk weights, and cross-module
                traceability links
              </small>
            </div>
            <Link
              href="/grc-catalog"
              className="secondary"
              style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, padding: "5px 10px" }}
            >
              View Full Catalog <ArrowRight size={13} />
            </Link>
          </div>
          <DomainRiskScoreChart
            rows={domainChartRows}
            onSelectDomain={(code) => router.push(`/grc-catalog?domain=${encodeURIComponent(code)}`)}
          />
        </div>
      )}

      {data?.cyberAndItSummary && (
        <div
          className="panel"
          style={{
            padding: 14,
            background: "linear-gradient(135deg, #111827 0%, #182e4b 100%)",
            color: "#f8fafc",
            border: "1px solid rgba(217, 164, 65, 0.35)",
          }}
        >
          <div className="dash-card-head" style={{ marginBottom: 12 }}>
            <div>
              <h3 style={{ color: "#fff" }}>
                Hijra Bank Technology GRC · Cybersecurity Posture
              </h3>
              <small style={{ color: "rgba(226, 232, 240, 0.85)" }}>
                Unified cyber posture across 5 landscape pillars, vulnerability exposure, SOC operations, and resilience uptime
              </small>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="secondary"
                onClick={() => onNavigateModule("Cybersecurity Landscape 2027")}
                style={{
                  background: "rgba(217,164,65,0.2)",
                  color: "#fde68a",
                  border: "1px solid rgba(217,164,65,0.55)",
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                Cyber Landscape 2027 <ArrowRight size={13} />
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => onNavigateModule("IT GRC Dashboard")}
                style={{
                  background: "#fff",
                  color: "#0f172a",
                  border: "none",
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                IT GRC Hub <ArrowRight size={13} />
              </button>
            </div>
          </div>

          <div
            className="tabular-nums"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: 10,
            }}
          >
            {[
              ["Cyber Readiness", `${data.cyberAndItSummary.cyberCoveragePct}%`, `Maturity ${data.cyberAndItSummary.cyberMaturity} / 5`, "#fbbf24"],
              ["Capabilities Live", `${data.cyberAndItSummary.cyberImplemented}/${data.cyberAndItSummary.cyberTotal}`, `${data.cyberAndItSummary.cyberAtRisk} at risk`, "#2dd4bf"],
              ["IT Framework Avg", `${data.cyberAndItSummary.avgFrameworkCompliancePct}%`, "15 frameworks tracked", "#60a5fa"],
              ["Open High/Crit Vulns", String(data.cyberAndItSummary.criticalVulnsOpen), `${data.cyberAndItSummary.socAlertsActive} active SOC alerts`, "#fb7185"],
              ["Resilience Uptime", `${data.cyberAndItSummary.avgUptimePct}%`, "Tier-0 / digital channels", "#a3e635"],
            ].map(([label, val, sub, color]) => (
              <div key={label} className="dash-cyber-kpi">
                <small style={{ color: "rgba(203,213,225,0.85)", fontSize: 10, fontWeight: 700, textTransform: "uppercase" }}>
                  {label}
                </small>
                <div className="dash-cyber-kpi-val" style={{ color }}>{val}</div>
                <span style={{ fontSize: 10.5, color: "rgba(226,232,240,0.8)" }}>{sub}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Expandable GRC Operating Cycle, Value Formula & Roles Hierarchy (from attached infographics) */}
      {showOperatingModel && (
        <div className="dash-model-drawer">
          <div className="panel">
            <div className="dash-card-head">
              <div>
                <h3>GRC Continuous Improvement Operating Cycle</h3>
                <small>
                  Governance Clarity + Risk Intelligence + Control Evidence + Compliance Discipline +
                  Assurance Confidence = Trusted Decisions
                </small>
              </div>
              <span className="panel-icon">
                <ShieldAlert size={16} />
              </span>
            </div>
            <div className="dash-cycle-grid">
              {OPERATING_CYCLE.map((c) => (
                <div key={c.step} className="dash-cycle-step">
                  <b>{c.step}</b>
                  <small>{c.detail}</small>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="dash-card-head">
              <div>
                <h3>GRC Roles &amp; Responsibilities Hierarchy</h3>
                <small>
                  Clear accountability across executive oversight, control architecture, and daily
                  GRC operations
                </small>
              </div>
              <span className="panel-icon orange">
                <Users size={16} />
              </span>
            </div>
            <div className="dash-roles-grid">
              {GRC_ROLES.map((tier) => (
                <div key={tier.role} className="dash-role-card">
                  <div className="dash-role-head">
                    <Building2 size={14} />
                    <div>
                      <b>{tier.role}</b>
                      <small>{tier.scope}</small>
                    </div>
                  </div>
                  <ul>
                    {tier.pillars.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <DashboardDrilldownDrawer
        payload={drilldown}
        apiBase={apiBase}
        token={token}
        canEscalate={canEscalate}
        onClose={() => setDrilldown(null)}
        onNavigateModule={(mod) => {
          if (mod === "IFB Core GRC Catalog") {
            router.push("/grc-catalog");
          } else {
            onNavigateModule(mod);
          }
        }}
        onNotify={onNotify}
        onEscalated={onEscalated}
      />

      <ExecutiveBriefPrintModal
        open={briefOpen}
        data={data}
        filters={filters}
        username={username}
        onClose={() => setBriefOpen(false)}
      />
    </section>
  );
}
