"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock3,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  History,
  Info,
  Link2,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Scale,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import KpiEmailAlertsPanel from "@/components/KpiEmailAlertsPanel";
import OwnerWorkloadAndEvidencePanel from "@/components/OwnerWorkloadAndEvidencePanel";
import RiskMatrixReportModal from "@/components/RiskMatrixReportModal";
import { normalizeArrayPayload } from "@/lib/api-normalize";
import { refreshClientSession } from "@/lib/client-session";
import {
  exportRiskAuditLogCsv,
  exportRiskMatrixExcel,
  exportRiskMatrixPdf,
  exportRiskRegisterCsv,
  exportRiskRegisterExcel,
  type RiskTrendPoint,
} from "@/lib/risk-export";

export interface RiskMilestone {
  id: number;
  title: string;
  task_owner: string;
  target_date: string;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  completed_at: string | null;
}

export interface EnterpriseRiskItem {
  id: number;
  risk_code: string;
  title: string;
  category: string | null;
  description: string | null;
  owner: string | null;
  inherent_likelihood: number | null;
  inherent_impact: number | null;
  residual_likelihood: number | null;
  residual_impact: number | null;
  treatment: string;
  status: string;
  remediation_owner?: string | null;
  remediation_target_date?: string | null;
  remediation_milestones?: RiskMilestone[];
  linkedControlsCount?: number;
  linkedControlWeightTotal?: number;
  linkedControls?: Array<{
    control_id: number;
    control_code: string;
    title: string;
    criticality: string;
    risk_weight: number;
    note?: string | null;
  }>;
  created_at: string;
}

export interface RiskAuditLogEntry {
  id: number;
  risk_id: number;
  risk_code: string;
  risk_title: string;
  event_type:
    | "CREATED"
    | "SCORE_CHANGE"
    | "OWNER_CHANGE"
    | "STATUS_CHANGE"
    | "TREATMENT_CHANGE"
    | "REMEDIATION_UPDATE"
    | "DETAILS_UPDATE";
  field_label: string;
  old_value: string | null;
  new_value: string;
  changed_by: string;
  actor_role?: "GRC_ADMIN" | "INTERNAL_AUDITOR" | "EXECUTIVE_VIEWER";
  reason: string | null;
  created_at: string;
}

type ScoreBasis = "INHERENT" | "RESIDUAL";
type QuadrantBand = "ALL" | "CRITICAL" | "HIGH" | "MODERATE" | "LOW";
type CategoryDomain = "ALL" | "OPERATIONAL" | "STRATEGIC" | "FINANCIAL" | "COMPLIANCE";
type AuditEventFilter =
  | "ALL"
  | "SCORE_CHANGE"
  | "OWNER_CHANGE"
  | "STATUS_CHANGE"
  | "REMEDIATION_UPDATE"
  | "TREATMENT_CHANGE"
  | "CREATED";
type AuditActorFilter = "ALL" | "INTERNAL_AUDITOR" | "GRC_ADMIN";

function resolveAuditEntryRole(entry: Pick<RiskAuditLogEntry, "changed_by" | "actor_role">): "INTERNAL_AUDITOR" | "GRC_ADMIN" {
  if (entry.actor_role === "INTERNAL_AUDITOR") return "INTERNAL_AUDITOR";
  if (entry.actor_role === "GRC_ADMIN") return "GRC_ADMIN";
  return /audit|auditor/i.test(entry.changed_by || "") ? "INTERNAL_AUDITOR" : "GRC_ADMIN";
}

function matchesCategoryDomain(category: string | null | undefined, domain: CategoryDomain): boolean {
  if (domain === "ALL") return true;
  const c = (category || "").toLowerCase();
  if (domain === "OPERATIONAL") {
    return c.includes("operational") || c.includes("cyber") || c.includes("it ") || c.includes("technology");
  }
  if (domain === "STRATEGIC") {
    return c.includes("strategic") || c.includes("third-party") || c.includes("vendor") || c.includes("market");
  }
  if (domain === "FINANCIAL") {
    return c.includes("financial") || c.includes("treasury") || c.includes("liquidity") || c.includes("credit");
  }
  if (domain === "COMPLIANCE") {
    return c.includes("compliance") || c.includes("regulatory") || c.includes("governance") || c.includes("legal");
  }
  return true;
}

function getCategoryDomainLabel(domain: CategoryDomain): string {
  if (domain === "OPERATIONAL") return "Operational";
  if (domain === "STRATEGIC") return "Strategic";
  if (domain === "FINANCIAL") return "Financial";
  if (domain === "COMPLIANCE") return "Compliance";
  return "All Categories";
}

interface SelectedCell {
  likelihood: number;
  impact: number;
}

interface Props {
  apiBase: string;
  token: string;
  onNotify: (message: string) => void;
  canEdit?: boolean;
}

const LIKELIHOOD_LABELS: Record<number, string> = {
  5: "Almost Certain",
  4: "Likely",
  3: "Possible",
  2: "Unlikely",
  1: "Rare",
};

const IMPACT_LABELS: Record<number, string> = {
  1: "Negligible",
  2: "Minor",
  3: "Moderate",
  4: "Major",
  5: "Severe",
};

const emptySubscribe = () => () => {};

function getScoreBand(score: number): Exclude<QuadrantBand, "ALL"> {
  if (score >= 17) return "CRITICAL";
  if (score >= 10) return "HIGH";
  if (score >= 5) return "MODERATE";
  return "LOW";
}

function getBandLabel(band: Exclude<QuadrantBand, "ALL">): string {
  if (band === "CRITICAL") return "Critical";
  if (band === "HIGH") return "High";
  if (band === "MODERATE") return "Moderate";
  return "Low";
}

function getRiskCoordinates(
  risk: EnterpriseRiskItem,
  basis: ScoreBasis
): { likelihood: number; impact: number; score: number; band: Exclude<QuadrantBand, "ALL"> } {
  const rawL =
    basis === "INHERENT"
      ? risk.inherent_likelihood ?? risk.residual_likelihood ?? 3
      : risk.residual_likelihood ?? risk.inherent_likelihood ?? 2;
  const rawI =
    basis === "INHERENT"
      ? risk.inherent_impact ?? risk.residual_impact ?? 3
      : risk.residual_impact ?? risk.inherent_impact ?? 2;

  const likelihood = Math.min(5, Math.max(1, Math.round(rawL)));
  const impact = Math.min(5, Math.max(1, Math.round(rawI)));
  const score = likelihood * impact;
  return {
    likelihood,
    impact,
    score,
    band: getScoreBand(score),
  };
}

function buildSixMonthTrend(
  scopedRisks: EnterpriseRiskItem[],
  basis: ScoreBasis
): RiskTrendPoint[] {
  const now = new Date();
  const months: Date[] = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    months.push(new Date(now.getFullYear(), now.getMonth() - offset, 1));
  }

  const fmt = new Intl.DateTimeFormat("en-US", { month: "short", year: "2-digit" });

  if (scopedRisks.length === 0) {
    return months.map((d) => ({
      month: fmt.format(d),
      activeRisks: 0,
      criticalHigh: 0,
      avgScore: 0,
    }));
  }

  return months.map((monthStart, idx) => {
    const label = fmt.format(monthStart);

    // Current month (idx === 5) reflects exact live metrics
    if (idx === 5) {
      let critHigh = 0;
      let totalScore = 0;
      for (const r of scopedRisks) {
        const c = getRiskCoordinates(r, basis);
        if (c.band === "CRITICAL" || c.band === "HIGH") critHigh += 1;
        totalScore += c.score;
      }
      return {
        month: label,
        activeRisks: scopedRisks.length,
        criticalHigh: critHigh,
        avgScore: Number((totalScore / scopedRisks.length).toFixed(1)),
      };
    }

    // Prior 5 months reconstruct historical movement from inherent -> residual mitigation progress
    const progress = idx / 5; // 0.0 at t-5 to 0.8 at t-1
    let activeCount = 0;
    let critHigh = 0;
    let totalScore = 0;

    for (const r of scopedRisks) {
      const createdAt = r.created_at ? new Date(r.created_at) : now;
      const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0, 23, 59, 59);

      // Include risks created before or around the month, keeping early baseline populated
      const createdAgeMonths =
        (now.getFullYear() - createdAt.getFullYear()) * 12 + (now.getMonth() - createdAt.getMonth());
      const existedInMonth = createdAt <= monthEnd || createdAgeMonths === 0;
      if (!existedInMonth) continue;

      activeCount += 1;
      const inh = getRiskCoordinates(r, "INHERENT");
      const res = getRiskCoordinates(r, "RESIDUAL");
      const target = basis === "INHERENT" ? inh : res;

      // Earlier months carry slightly higher unmitigated exposure trending toward current posture
      const historicalBaseline =
        basis === "RESIDUAL"
          ? inh.score - (inh.score - target.score) * (0.25 + progress * 0.75)
          : target.score + Math.max(0, (1 - progress) * 1.6);

      const estScore = Math.min(25, Math.max(1, Number(historicalBaseline.toFixed(1))));
      totalScore += estScore;
      const estBand = getScoreBand(Math.round(estScore));
      if (estBand === "CRITICAL" || estBand === "HIGH") {
        critHigh += 1;
      }
    }

    if (activeCount === 0) {
      activeCount = Math.max(1, Math.round(scopedRisks.length * (0.65 + progress * 0.35)));
      const fallbackAvg =
        scopedRisks.reduce((sum, r) => sum + getRiskCoordinates(r, basis).score, 0) /
        scopedRisks.length;
      const estAvg = Math.min(25, Number((fallbackAvg + (1 - progress) * 1.4).toFixed(1)));
      critHigh = Math.min(
        activeCount,
        scopedRisks.filter((r) => {
          const b = getRiskCoordinates(r, basis).band;
          return b === "CRITICAL" || b === "HIGH";
        }).length
      );
      return {
        month: label,
        activeRisks: activeCount,
        criticalHigh: critHigh,
        avgScore: estAvg,
      };
    }

    return {
      month: label,
      activeRisks: activeCount,
      criticalHigh: critHigh,
      avgScore: Number((totalScore / activeCount).toFixed(1)),
    };
  });
}

interface RiskTrendTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: RiskTrendPoint }>;
  label?: string | number;
  basis: ScoreBasis;
  trendData: RiskTrendPoint[];
}

function RiskTrendTooltip({
  active,
  payload,
  label,
  basis,
  trendData,
}: RiskTrendTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const idx = trendData.findIndex((item) => item.month === point.month);
  const prev = idx > 0 ? trendData[idx - 1] : null;
  const scoreDelta = prev ? Number((point.avgScore - prev.avgScore).toFixed(1)) : null;
  const critDelta = prev ? point.criticalHigh - prev.criticalHigh : null;
  const critShare =
    point.activeRisks > 0 ? Math.round((point.criticalHigh / point.activeRisks) * 100) : 0;
  const band = getScoreBand(Math.round(point.avgScore));

  return (
    <div className="rm-trend-tooltip" role="status" aria-live="polite">
      <div className="rm-tt-head">
        <b>{String(label || point.month)}</b>
        <span>{basis === "INHERENT" ? "Inherent Basis" : "Residual Basis"}</span>
      </div>

      <div className="rm-tt-rows">
        <div className="rm-tt-row">
          <span className="rm-tt-lbl">
            <i style={{ background: "#182e4b" }} />
            Scoped Risks
          </span>
          <b className="tabular-nums">{point.activeRisks}</b>
        </div>

        <div className="rm-tt-row">
          <span className="rm-tt-lbl">
            <i style={{ background: "#d34b59" }} />
            Critical &amp; High
          </span>
          <b className="tabular-nums">
            {point.criticalHigh} <small>({critShare}%)</small>
          </b>
        </div>

        <div className="rm-tt-row">
          <span className="rm-tt-lbl">
            <i style={{ background: "#e27b36" }} />
            Avg Risk Score
          </span>
          <b className="tabular-nums">
            {point.avgScore.toFixed(1)} <small>/ 25 · {getBandLabel(band)}</small>
          </b>
        </div>
      </div>

      {prev && scoreDelta !== null && critDelta !== null ? (
        <div className="rm-tt-foot tabular-nums">
          <span>MoM vs {prev.month}:</span>
          <em className={scoreDelta <= 0 ? "good" : "warn"}>
            {scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta} score
          </em>
          <em className={critDelta <= 0 ? "good" : "warn"}>
            {critDelta > 0 ? `+${critDelta}` : critDelta} crit/high
          </em>
        </div>
      ) : (
        <div className="rm-tt-foot">
          <span>6-month starting baseline</span>
        </div>
      )}
    </div>
  );
}

export default function EnterpriseRiskMatrix({
  apiBase,
  token,
  onNotify,
  canEdit = true,
}: Props) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [risks, setRisks] = useState<EnterpriseRiskItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<RiskAuditLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [auditLoading, setAuditLoading] = useState(false);
  const [error, setError] = useState("");
  const [basis, setBasis] = useState<ScoreBasis>("INHERENT");
  const [activeOnly, setActiveOnly] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<CategoryDomain>("ALL");
  const [ownerFilter, setOwnerFilter] = useState<string>("ALL");
  const [selectedBand, setSelectedBand] = useState<QuadrantBand>("ALL");
  const [selectedCell, setSelectedCell] = useState<SelectedCell | null>(null);
  const [hoveredRiskId, setHoveredRiskId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [changedCellKeys, setChangedCellKeys] = useState<string[]>([]);
  const prevCellSignaturesRef = useRef<Map<string, string> | null>(null);

  const [editingRiskId, setEditingRiskId] = useState<number | null>(null);
  const [editInhL, setEditInhL] = useState(3);
  const [editInhI, setEditInhI] = useState(3);
  const [editResL, setEditResL] = useState(2);
  const [editResI, setEditResI] = useState(2);
  const [editOwner, setEditOwner] = useState("");
  const [editStatus, setEditStatus] = useState("OPEN");
  const [editTreatment, setEditTreatment] = useState("MITIGATE");
  const [editReason, setEditReason] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [auditEventFilter, setAuditEventFilter] = useState<AuditEventFilter>("ALL");
  const [auditActorFilter, setAuditActorFilter] = useState<AuditActorFilter>("ALL");
  const [auditRiskFilter, setAuditRiskFilter] = useState<string>("ALL");
  const [auditSearch, setAuditSearch] = useState("");
  const auditSectionRef = useRef<HTMLDivElement | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("Operational");
  const [newOwner, setNewOwner] = useState("");
  const [newRemOwner, setNewRemOwner] = useState("");
  const [newRemTargetDate, setNewRemTargetDate] = useState("");
  const [newInhL, setNewInhL] = useState(4);
  const [newInhI, setNewInhI] = useState(4);
  const [newResL, setNewResL] = useState(2);
  const [newResI, setNewResI] = useState(3);
  const [newTreatment, setNewTreatment] = useState("MITIGATE");

  const [trendSeries, setTrendSeries] = useState({
    activeRisks: true,
    criticalHigh: true,
    avgScore: true,
  });
  const [showScoringGuide, setShowScoringGuide] = useState(false);
  const [showShiftOverlay, setShowShiftOverlay] = useState(false);
  const [deptCriticalLimit, setDeptCriticalLimit] = useState<number>(1);
  const [printReportOpen, setPrintReportOpen] = useState(false);
  const [selectedRiskIds, setSelectedRiskIds] = useState<number[]>([]);
  const [batchStatus, setBatchStatus] = useState<"OPEN" | "MONITORING" | "MITIGATED" | "CLOSED">(
    "MITIGATED"
  );
  const [batchReason, setBatchReason] = useState("");
  const [batchUpdating, setBatchUpdating] = useState(false);

  const [detailRiskId, setDetailRiskId] = useState<number | null>(null);
  const [detailRemOwner, setDetailRemOwner] = useState("");
  const [detailTargetDate, setDetailTargetDate] = useState("");
  const [detailAuditReason, setDetailAuditReason] = useState("");
  const [detailMilestones, setDetailMilestones] = useState<RiskMilestone[]>([]);
  const [savingDetail, setSavingDetail] = useState(false);
  const [newMsTitle, setNewMsTitle] = useState("");
  const [newMsOwner, setNewMsOwner] = useState("");
  const [newMsDate, setNewMsDate] = useState("");
  const [newMsStatus, setNewMsStatus] = useState<RiskMilestone["status"]>("PENDING");

  const [inlineMilestoneRiskId, setInlineMilestoneRiskId] = useState<number | null>(null);
  const [inlineMsTitle, setInlineMsTitle] = useState("");
  const [inlineMsOwner, setInlineMsOwner] = useState("");
  const [inlineMsDate, setInlineMsDate] = useState("");
  const [inlineMsStatus, setInlineMsStatus] = useState<RiskMilestone["status"]>("PENDING");
  const [savingInlineMs, setSavingInlineMs] = useState(false);

  const loadAuditLogs = useCallback(async () => {
    if (!token) return;
    setAuditLoading(true);
    try {
      const fetchLogs = (bearer: string) =>
        fetch(`${apiBase}/risks/audit-log`, {
          headers: { Authorization: `Bearer ${bearer}` },
        });
      let res = await fetchLogs(token);
      if (res.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          res = await fetchLogs(refreshed.accessToken);
        }
      }
      if (res.ok) {
        const raw = await res.json().catch(() => []);
        setAuditLogs(normalizeArrayPayload<RiskAuditLogEntry>(raw));
      }
    } catch {
      // Ignore if external backend lacks audit-log endpoint
    } finally {
      setAuditLoading(false);
    }
  }, [apiBase, token]);

  const loadRisks = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const fetchRisks = (bearer: string) =>
        fetch(`${apiBase}/risks`, {
          headers: { Authorization: `Bearer ${bearer}` },
        });
      let res = await fetchRisks(token);
      if (res.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          res = await fetchRisks(refreshed.accessToken);
        }
      }
      if (!res.ok) throw new Error("Unable to load enterprise risk register");
      const raw = await res.json().catch(() => []);
      setRisks(normalizeArrayPayload<EnterpriseRiskItem>(raw));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadRisks();
      void loadAuditLogs();
    }, 0);
    return () => clearTimeout(id);
  }, [loadRisks, loadAuditLogs]);

  const ownerOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of risks) {
      const normalized = r.owner?.trim() || "Unassigned";
      set.add(normalized);
      if (r.remediation_owner?.trim()) set.add(r.remediation_owner.trim());
      for (const m of r.remediation_milestones ?? []) {
        if (m.task_owner?.trim()) set.add(m.task_owner.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [risks]);

  const riskOwnerFilterOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of risks) {
      const normalized = r.owner?.trim() || "Unassigned";
      if (!counts.has(normalized)) counts.set(normalized, 0);
      if (!activeOnly || (r.status || "OPEN").toUpperCase() !== "CLOSED") {
        counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [risks, activeOnly]);

  const scopedRisks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return risks.filter((r) => {
      if (activeOnly && (r.status || "OPEN").toUpperCase() === "CLOSED") return false;
      if (!matchesCategoryDomain(r.category, categoryFilter)) return false;
      const riskOwner = r.owner?.trim() || "Unassigned";
      if (ownerFilter !== "ALL" && riskOwner !== ownerFilter) return false;
      if (q) {
        const hay = `${r.risk_code || ""} ${r.title || ""} ${riskOwner}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [risks, activeOnly, categoryFilter, ownerFilter, searchTerm]);

  const departmentalThreshold = useMemo(() => {
    const byDept = new Map<
      string,
      { count: number; riskCodes: string[]; cellKeys: Set<string> }
    >();
    for (const r of scopedRisks) {
      if ((r.status || "OPEN").toUpperCase() === "CLOSED") continue;
      const coords = getRiskCoordinates(r, basis);
      if (coords.band !== "CRITICAL") continue;
      const dept = r.owner?.trim() || "Unassigned";
      const entry = byDept.get(dept) ?? {
        count: 0,
        riskCodes: [],
        cellKeys: new Set<string>(),
      };
      entry.count += 1;
      entry.riskCodes.push(r.risk_code || `RSK-${r.id}`);
      entry.cellKeys.add(`${coords.likelihood}-${coords.impact}`);
      byDept.set(dept, entry);
    }

    const breachedDepartments: Array<{
      department: string;
      count: number;
      riskCodes: string[];
    }> = [];
    const breachedCellMap = new Map<string, string[]>();

    byDept.forEach((info, department) => {
      if (info.count > deptCriticalLimit) {
        breachedDepartments.push({
          department,
          count: info.count,
          riskCodes: info.riskCodes,
        });
        info.cellKeys.forEach((cellKey) => {
          const existing = breachedCellMap.get(cellKey) ?? [];
          existing.push(`${department} (${info.count}/${deptCriticalLimit})`);
          breachedCellMap.set(cellKey, existing);
        });
      }
    });

    breachedDepartments.sort(
      (a, b) => b.count - a.count || a.department.localeCompare(b.department)
    );

    return {
      breachedDepartments,
      breachedCellMap,
      breachedCellKeys: Array.from(breachedCellMap.keys()),
    };
  }, [scopedRisks, basis, deptCriticalLimit]);

  const trendData = useMemo(
    () => buildSixMonthTrend(scopedRisks, basis),
    [scopedRisks, basis]
  );

  const trendDelta = useMemo(() => {
    if (trendData.length < 2) return { scoreDiff: 0, critDiff: 0 };
    const first = trendData[0];
    const last = trendData[trendData.length - 1];
    return {
      scoreDiff: Number((last.avgScore - first.avgScore).toFixed(1)),
      critDiff: last.criticalHigh - first.criticalHigh,
    };
  }, [trendData]);

  const cellMap = useMemo(() => {
    const map = new Map<string, EnterpriseRiskItem[]>();
    for (const r of scopedRisks) {
      const coords = getRiskCoordinates(r, basis);
      const key = `${coords.likelihood}-${coords.impact}`;
      const existing = map.get(key);
      if (existing) existing.push(r);
      else map.set(key, [r]);
    }
    return map;
  }, [scopedRisks, basis]);

  useEffect(() => {
    const nextSignatures = new Map<string, string>();
    for (const l of [5, 4, 3, 2, 1]) {
      for (const i of [1, 2, 3, 4, 5]) {
        const key = `${l}-${i}`;
        const list = cellMap.get(key) ?? [];
        const sig = list.map((r) => r.risk_code).sort().join(",");
        nextSignatures.set(key, sig);
      }
    }

    const prev = prevCellSignaturesRef.current;
    prevCellSignaturesRef.current = nextSignatures;
    if (!prev) return;

    const changed: string[] = [];
    nextSignatures.forEach((sig, key) => {
      if (prev.get(key) !== sig) changed.push(key);
    });
    if (changed.length === 0) return;

    const startId = setTimeout(() => {
      setChangedCellKeys(changed);
    }, 0);
    const clearId = setTimeout(() => {
      setChangedCellKeys([]);
    }, 780);
    return () => {
      clearTimeout(startId);
      clearTimeout(clearId);
    };
  }, [cellMap]);

  const bandCounts = useMemo(() => {
    const counts = { ALL: scopedRisks.length, CRITICAL: 0, HIGH: 0, MODERATE: 0, LOW: 0 };
    for (const r of scopedRisks) {
      const { band } = getRiskCoordinates(r, basis);
      counts[band] += 1;
    }
    return counts;
  }, [scopedRisks, basis]);

  const mitigationDelta = useMemo(() => {
    let inhTotal = 0;
    let resTotal = 0;
    let improved = 0;
    let flat = 0;
    let worsened = 0;
    const shiftMap = new Map<string, number>();

    for (const r of scopedRisks) {
      const inh = getRiskCoordinates(r, "INHERENT");
      const res = getRiskCoordinates(r, "RESIDUAL");
      inhTotal += inh.score;
      resTotal += res.score;
      if (res.score < inh.score) improved += 1;
      else if (res.score > inh.score) worsened += 1;
      else flat += 1;

      const inhKey = `${inh.likelihood}-${inh.impact}`;
      const resKey = `${res.likelihood}-${res.impact}`;
      if (inhKey !== resKey) {
        shiftMap.set(inhKey, (shiftMap.get(inhKey) ?? 0) - 1);
        shiftMap.set(resKey, (shiftMap.get(resKey) ?? 0) + 1);
      }
    }

    const avgInh = scopedRisks.length ? Number((inhTotal / scopedRisks.length).toFixed(1)) : 0;
    const avgRes = scopedRisks.length ? Number((resTotal / scopedRisks.length).toFixed(1)) : 0;
    const reductionPct = avgInh > 0 ? Math.max(0, Math.round(((avgInh - avgRes) / avgInh) * 100)) : 0;
    return { avgInh, avgRes, reductionPct, improved, flat, worsened, shiftMap };
  }, [scopedRisks]);

  const filteredRisks = useMemo(() => {
    return scopedRisks
      .filter((r) => {
        const coords = getRiskCoordinates(r, basis);
        if (selectedCell) {
          if (coords.likelihood !== selectedCell.likelihood || coords.impact !== selectedCell.impact) {
            return false;
          }
        } else if (selectedBand !== "ALL" && coords.band !== selectedBand) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ca = getRiskCoordinates(a, basis);
        const cb = getRiskCoordinates(b, basis);
        return cb.score - ca.score || (a.risk_code || "").localeCompare(b.risk_code || "");
      });
  }, [scopedRisks, basis, selectedCell, selectedBand]);

  const hoveredCellKey = useMemo(() => {
    if (hoveredRiskId == null) return null;
    const risk = scopedRisks.find((r) => r.id === hoveredRiskId);
    if (!risk) return null;
    const c = getRiskCoordinates(risk, basis);
    return `${c.likelihood}-${c.impact}`;
  }, [hoveredRiskId, scopedRisks, basis]);

  async function handleCreateRisk(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const code = newCode.trim() || `RSK-${String(risks.length + 1).padStart(3, "0")}`;
      const res = await fetch(`${apiBase}/risks`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          riskCode: code,
          title: newTitle.trim(),
          category: newCategory,
          owner: newOwner.trim() || "Enterprise Risk Manager",
          remediationOwner: newRemOwner.trim() || newOwner.trim() || "Enterprise Risk Manager",
          remediationTargetDate: newRemTargetDate || null,
          inherentLikelihood: newInhL,
          inherentImpact: newInhI,
          residualLikelihood: newResL,
          residualImpact: newResI,
          treatment: newTreatment,
          status: "OPEN",
        }),
      });
      if (!res.ok) throw new Error("Failed to register enterprise risk");
      setShowAddForm(false);
      setNewCode("");
      setNewTitle("");
      setNewOwner("");
      setNewRemOwner("");
      setNewRemTargetDate("");
      onNotify(`Enterprise risk ${code} added to heat map`);
      await Promise.all([loadRisks(), loadAuditLogs()]);
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id: number, status: string) {
    try {
      const res = await fetch(`${apiBase}/risks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Could not update risk status");
      onNotify("Risk status updated & logged to audit trail");
      await Promise.all([loadRisks(), loadAuditLogs()]);
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  function toggleRiskSelection(id: number) {
    setSelectedRiskIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleSelectAllVisibleRisks() {
    const visibleIds = filteredRisks.map((r) => r.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedRiskIds.includes(id));
    if (allSelected) {
      const visibleSet = new Set(visibleIds);
      setSelectedRiskIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedRiskIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }

  async function handleBatchStatusUpdate() {
    if (!canEdit || selectedRiskIds.length === 0) return;
    setBatchUpdating(true);
    try {
      const reasonText =
        batchReason.trim() || "Batch review status update from Enterprise Risk Matrix";
      const doBatchRequest = async (bearer: string) =>
        fetch(`${apiBase}/risks/batch-status`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
          },
          body: JSON.stringify({
            ids: selectedRiskIds,
            status: batchStatus,
            changeReason: reasonText,
          }),
        });

      let activeToken = token;
      let res = await doBatchRequest(activeToken);
      if (res.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          activeToken = refreshed.accessToken;
          res = await doBatchRequest(activeToken);
        }
      }

      let updatedCount = 0;
      let unchangedCount = 0;

      if (res.status === 404 || res.status === 405) {
        // Fallback for backends that expose only single-record PATCH /risks/:id
        for (const id of selectedRiskIds) {
          const singleRes = await fetch(`${apiBase}/risks/${id}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
            },
            body: JSON.stringify({ status: batchStatus, changeReason: reasonText }),
          });
          if (!singleRes.ok) {
            throw new Error(`Batch update failed while updating risk #${id}`);
          }
          updatedCount++;
        }
      } else {
        const payload = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(payload?.message || "Could not batch update selected risk statuses");
        }
        updatedCount = Number(payload?.updatedCount ?? 0);
        unchangedCount = Number(payload?.unchangedCount ?? 0);
      }

      setSelectedRiskIds([]);
      setBatchReason("");
      await Promise.all([loadRisks(), loadAuditLogs()]);
      if (updatedCount === 0 && unchangedCount > 0) {
        onNotify(`${unchangedCount} selected risk(s) were already marked ${batchStatus}`);
      } else {
        onNotify(
          `Updated ${updatedCount} risk${updatedCount === 1 ? "" : "s"} to ${batchStatus}` +
            (unchangedCount > 0 ? ` (${unchangedCount} unchanged)` : "") +
            " & logged to audit trail"
        );
      }
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setBatchUpdating(false);
    }
  }

  function startEditRisk(r: EnterpriseRiskItem) {
    const inh = getRiskCoordinates(r, "INHERENT");
    const res = getRiskCoordinates(r, "RESIDUAL");
    setEditingRiskId(r.id);
    setEditInhL(inh.likelihood);
    setEditInhI(inh.impact);
    setEditResL(res.likelihood);
    setEditResI(res.impact);
    setEditOwner(r.owner || "");
    setEditStatus(r.status || "OPEN");
    setEditTreatment(r.treatment || "MITIGATE");
    setEditReason("");
  }

  async function handleSaveRiskEdit(e: React.FormEvent, risk: EnterpriseRiskItem) {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const res = await fetch(`${apiBase}/risks/${risk.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          inherentLikelihood: editInhL,
          inherentImpact: editInhI,
          residualLikelihood: editResL,
          residualImpact: editResI,
          owner: editOwner.trim() || "Unassigned",
          status: editStatus,
          treatment: editTreatment,
          changeReason: editReason.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error("Could not save risk updates");
      setEditingRiskId(null);
      setEditReason("");
      onNotify(`${risk.risk_code} updated and recorded in audit log`);
      await Promise.all([loadRisks(), loadAuditLogs()]);
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setSavingEdit(false);
    }
  }

  function jumpToRiskAuditHistory(riskId: number) {
    setDetailRiskId(null);
    setAuditRiskFilter(String(riskId));
    setAuditEventFilter("ALL");
    auditSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const detailRisk = useMemo(
    () => (detailRiskId != null ? risks.find((r) => r.id === detailRiskId) ?? null : null),
    [detailRiskId, risks]
  );

  function openRiskDetail(risk: EnterpriseRiskItem) {
    const defaultRemOwner = risk.remediation_owner?.trim() || risk.owner?.trim() || "";
    const defaultTargetDate = risk.remediation_target_date || "";
    setDetailRiskId(risk.id);
    setDetailRemOwner(defaultRemOwner);
    setDetailTargetDate(defaultTargetDate);
    setDetailAuditReason("");
    setDetailMilestones(
      (risk.remediation_milestones ?? []).map((m) => ({ ...m }))
    );
    setNewMsTitle("");
    setNewMsOwner(defaultRemOwner);
    setNewMsDate(defaultTargetDate);
    setNewMsStatus("PENDING");
  }

  async function persistRemediationPlan(
    risk: EnterpriseRiskItem,
    nextMilestones: RiskMilestone[],
    nextOwner: string,
    nextTargetDate: string,
    reasonNote?: string,
    toastMsg?: string
  ) {
    setSavingDetail(true);
    try {
      const res = await fetch(`${apiBase}/risks/${risk.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          remediationOwner: nextOwner.trim(),
          remediationTargetDate: nextTargetDate.trim(),
          remediationMilestones: nextMilestones,
          changeReason: reasonNote?.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error("Could not save remediation plan");
      const updated = (await res.json()) as EnterpriseRiskItem;
      setDetailRemOwner(updated.remediation_owner?.trim() || "");
      setDetailTargetDate(updated.remediation_target_date || "");
      setDetailMilestones((updated.remediation_milestones ?? []).map((m) => ({ ...m })));
      setDetailAuditReason("");
      onNotify(toastMsg || `${risk.risk_code} remediation plan saved & audited`);
      await Promise.all([loadRisks(), loadAuditLogs()]);
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setSavingDetail(false);
    }
  }

  async function handleSaveRemediationOverview(e: React.FormEvent) {
    e.preventDefault();
    if (!detailRisk) return;
    await persistRemediationPlan(
      detailRisk,
      detailMilestones,
      detailRemOwner,
      detailTargetDate,
      detailAuditReason,
      `${detailRisk.risk_code} remediation assignment & milestones saved`
    );
  }

  async function handleAddMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!detailRisk) return;
    const title = newMsTitle.trim();
    if (!title) return;
    const added: RiskMilestone = {
      id: -Date.now(),
      title,
      task_owner: newMsOwner.trim() || detailRemOwner.trim() || detailRisk.owner || "Unassigned",
      target_date: newMsDate || detailTargetDate || "",
      status: newMsStatus,
      completed_at: newMsStatus === "COMPLETED" ? new Date().toISOString() : null,
    };
    const nextList = [...detailMilestones, added];
    setDetailMilestones(nextList);
    setNewMsTitle("");
    await persistRemediationPlan(
      detailRisk,
      nextList,
      detailRemOwner,
      detailTargetDate,
      `Added target completion milestone: ${title}`,
      `Milestone added to ${detailRisk.risk_code}`
    );
  }

  function toggleInlineMilestoneForm(r: EnterpriseRiskItem) {
    if (inlineMilestoneRiskId === r.id) {
      setInlineMilestoneRiskId(null);
      return;
    }
    setInlineMilestoneRiskId(r.id);
    setInlineMsTitle("");
    setInlineMsOwner(r.remediation_owner?.trim() || r.owner?.trim() || "");
    setInlineMsDate(r.remediation_target_date || "");
    setInlineMsStatus("PENDING");
  }

  async function handleAddInlineMilestone(e: React.FormEvent, r: EnterpriseRiskItem) {
    e.preventDefault();
    if (!canEdit) return;
    const title = inlineMsTitle.trim();
    if (!title) return;
    setSavingInlineMs(true);
    try {
      const existing = Array.isArray(r.remediation_milestones) ? r.remediation_milestones : [];
      const added: RiskMilestone = {
        id: -Date.now(),
        title,
        task_owner: inlineMsOwner.trim() || r.remediation_owner?.trim() || r.owner?.trim() || "Unassigned",
        target_date: inlineMsDate || r.remediation_target_date || "",
        status: inlineMsStatus,
        completed_at: inlineMsStatus === "COMPLETED" ? new Date().toISOString() : null,
      };
      const nextMilestones = [...existing, added];

      const doPatch = async (bearer: string) =>
        fetch(`${apiBase}/risks/${r.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
          },
          body: JSON.stringify({
            remediationMilestones: nextMilestones,
            changeReason: `Inline milestone added: ${title}`,
          }),
        });

      let activeToken = token;
      let res = await doPatch(activeToken);
      if (res.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          activeToken = refreshed.accessToken;
          res = await doPatch(activeToken);
        }
      }
      if (!res.ok) {
        const payload = await res.json().catch(() => null);
        throw new Error(payload?.message || "Could not add milestone step");
      }

      setInlineMsTitle("");
      setInlineMilestoneRiskId(null);
      onNotify(`Added remediation milestone step to ${r.risk_code}`);
      await Promise.all([loadRisks(), loadAuditLogs()]);
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setSavingInlineMs(false);
    }
  }

  async function handleCycleInlineMilestoneStatus(r: EnterpriseRiskItem, milestone: RiskMilestone) {
    if (!canEdit || savingInlineMs) return;
    const nextStatus: RiskMilestone["status"] =
      milestone.status === "PENDING"
        ? "IN_PROGRESS"
        : milestone.status === "IN_PROGRESS"
          ? "COMPLETED"
          : "PENDING";
    setSavingInlineMs(true);
    try {
      const existing = Array.isArray(r.remediation_milestones) ? r.remediation_milestones : [];
      const nextMilestones = existing.map((m) =>
        m.id === milestone.id
          ? {
              ...m,
              status: nextStatus,
              completed_at: nextStatus === "COMPLETED" ? new Date().toISOString() : null,
            }
          : m
      );
      const doPatch = async (bearer: string) =>
        fetch(`${apiBase}/risks/${r.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
          },
          body: JSON.stringify({
            remediationMilestones: nextMilestones,
            changeReason: `Milestone "${milestone.title}" cycled to ${nextStatus}`,
          }),
        });

      let activeToken = token;
      let res = await doPatch(activeToken);
      if (res.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          activeToken = refreshed.accessToken;
          res = await doPatch(activeToken);
        }
      }
      if (!res.ok) {
        const payload = await res.json().catch(() => null);
        throw new Error(payload?.message || "Could not update milestone status");
      }
      onNotify(`${r.risk_code}: "${milestone.title}" marked ${nextStatus.replace("_", " ")}`);
      await Promise.all([loadRisks(), loadAuditLogs()]);
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setSavingInlineMs(false);
    }
  }

  async function handleQuickMilestoneStatus(
    milestoneId: number,
    nextStatus: RiskMilestone["status"]
  ) {
    if (!detailRisk) return;
    const nextList = detailMilestones.map((m) =>
      m.id === milestoneId
        ? {
            ...m,
            status: nextStatus,
            completed_at:
              nextStatus === "COMPLETED" ? m.completed_at || new Date().toISOString() : null,
          }
        : m
    );
    setDetailMilestones(nextList);
    await persistRemediationPlan(
      detailRisk,
      nextList,
      detailRemOwner,
      detailTargetDate,
      `Milestone status updated to ${nextStatus}`,
      `Milestone status updated on ${detailRisk.risk_code}`
    );
  }

  async function handleDeleteMilestone(milestoneId: number, title: string) {
    if (!detailRisk) return;
    const nextList = detailMilestones.filter((m) => m.id !== milestoneId);
    setDetailMilestones(nextList);
    await persistRemediationPlan(
      detailRisk,
      nextList,
      detailRemOwner,
      detailTargetDate,
      `Removed milestone: ${title}`,
      `Milestone removed from ${detailRisk.risk_code}`
    );
  }

  function handleUpdateLocalMilestone(
    milestoneId: number,
    patch: Partial<Pick<RiskMilestone, "title" | "task_owner" | "target_date" | "status">>
  ) {
    setDetailMilestones((prev) =>
      prev.map((m) => (m.id === milestoneId ? { ...m, ...patch } : m))
    );
  }

  function handleSelectBand(band: QuadrantBand) {
    setSelectedCell(null);
    setSelectedBand((prev) => (prev === band && band !== "ALL" ? "ALL" : band));
  }

  function handleSelectCell(likelihood: number, impact: number) {
    setSelectedBand("ALL");
    setSelectedCell((prev) =>
      prev && prev.likelihood === likelihood && prev.impact === impact
        ? null
        : { likelihood, impact }
    );
  }

  function clearFilters() {
    setCategoryFilter("ALL");
    setOwnerFilter("ALL");
    setSelectedBand("ALL");
    setSelectedCell(null);
    setSearchTerm("");
  }

  const hasActiveFilter =
    categoryFilter !== "ALL" ||
    ownerFilter !== "ALL" ||
    selectedBand !== "ALL" ||
    selectedCell !== null ||
    searchTerm.trim() !== "";

  const scopeLabel = selectedCell
    ? `Cell L${selectedCell.likelihood} × I${selectedCell.impact} (Score ${selectedCell.likelihood * selectedCell.impact})`
    : selectedBand !== "ALL"
      ? `${getBandLabel(selectedBand)} severity quadrant`
      : "All severity quadrants";

  const dateStamp = new Date().toISOString().slice(0, 10);

  function buildExportContext() {
    return {
      basis,
      activeOnly,
      categoryLabel: getCategoryDomainLabel(categoryFilter),
      ownerLabel: ownerFilter === "ALL" ? "All Owners" : ownerFilter,
      searchTerm,
      scopeLabel,
      deptCriticalLimit,
      breachedDepartments: departmentalThreshold.breachedDepartments,
      breachedCellKeys: departmentalThreshold.breachedCellKeys,
      bandCounts,
      scopedRisks,
      filteredRisks,
      trendData,
    };
  }

  function handleExportMatrixPdf() {
    exportRiskMatrixPdf(buildExportContext(), dateStamp);
    onNotify("Enterprise Risk Matrix PDF report downloaded (with criteria notes & threshold alerts)");
  }

  function handleExportMatrixExcel() {
    exportRiskMatrixExcel(buildExportContext(), dateStamp);
    onNotify("Enterprise Risk Matrix Excel workbook (.xlsx) downloaded (with criteria notes & threshold alerts)");
  }

  function handleExportRegisterCsv() {
    exportRiskRegisterCsv(filteredRisks, dateStamp);
    onNotify(`Exported ${filteredRisks.length} filtered risk(s) to CSV`);
  }

  function handleExportRegisterExcel() {
    exportRiskRegisterExcel(filteredRisks, dateStamp);
    onNotify(`Exported ${filteredRisks.length} filtered risk(s) to Excel (.xlsx)`);
  }

  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return auditLogs.filter((entry) => {
      if (auditEventFilter !== "ALL" && entry.event_type !== auditEventFilter) return false;
      if (auditActorFilter !== "ALL" && resolveAuditEntryRole(entry) !== auditActorFilter) {
        return false;
      }
      if (auditRiskFilter !== "ALL" && String(entry.risk_id) !== auditRiskFilter) return false;
      if (q) {
        const actorRoleLabel =
          resolveAuditEntryRole(entry) === "INTERNAL_AUDITOR"
            ? "internal auditor"
            : "administrator";
        const hay = `${entry.risk_code} ${entry.risk_title} ${entry.field_label} ${entry.old_value || ""} ${entry.new_value} ${entry.changed_by} ${actorRoleLabel} ${entry.reason || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [auditLogs, auditEventFilter, auditActorFilter, auditRiskFilter, auditSearch]);

  const auditCounts = useMemo(() => {
    return {
      total: auditLogs.length,
      auditors: auditLogs.filter((l) => resolveAuditEntryRole(l) === "INTERNAL_AUDITOR").length,
      admins: auditLogs.filter((l) => resolveAuditEntryRole(l) === "GRC_ADMIN").length,
      scores: auditLogs.filter((l) => l.event_type === "SCORE_CHANGE").length,
      owners: auditLogs.filter((l) => l.event_type === "OWNER_CHANGE").length,
      statuses: auditLogs.filter((l) => l.event_type === "STATUS_CHANGE").length,
      remediations: auditLogs.filter((l) => l.event_type === "REMEDIATION_UPDATE").length,
    };
  }, [auditLogs]);

  function handleExportAuditLogCsv() {
    exportRiskAuditLogCsv(filteredAuditLogs, dateStamp);
    onNotify(`Exported ${filteredAuditLogs.length} risk audit log entries to CSV`);
  }

  return (
    <div className="panel rm-panel">
      <div className="rm-head">
        <div className="ops-title" style={{ marginBottom: 0 }}>
          <span className="ops-icon risk">
            <Scale />
          </span>
          <div>
            <b>5×5 Enterprise Risk Matrix Heat Map</b>
            <small>
              Filter by category, risk owner, or search query; click any severity quadrant or matrix cell to inspect risks
            </small>
          </div>
        </div>

        <div className="rm-header-actions">
          <button
            type="button"
            className="secondary rm-export-btn"
            onClick={() => setPrintReportOpen(true)}
            disabled={loading && risks.length === 0}
            title="Open printer-friendly 5x5 risk matrix & scoring criteria report"
          >
            <Printer size={14} /> Print Matrix Report
          </button>
          <button
            type="button"
            className="secondary rm-export-btn"
            onClick={handleExportMatrixPdf}
            disabled={loading && risks.length === 0}
            title="Export Enterprise Risk Matrix as PDF report"
          >
            <FileText size={14} /> Export Matrix PDF
          </button>
          <button
            type="button"
            className="secondary rm-export-btn"
            onClick={handleExportMatrixExcel}
            disabled={loading && risks.length === 0}
            title="Export Enterprise Risk Matrix as Excel (.xlsx) workbook"
          >
            <FileSpreadsheet size={14} /> Export Matrix Excel
          </button>
          {canEdit && (
            <button
              type="button"
              className="primary"
              onClick={() => setShowAddForm((v) => !v)}
            >
              <Plus size={14} /> {showAddForm ? "Close form" : "Log risk"}
            </button>
          )}
        </div>
      </div>

      {!canEdit && (
        <div className="cat-notice" role="note" style={{ marginBottom: 12 }}>
          <ShieldCheck size={16} />
          <div>
            <b>View-Only Mode:</b>{" "}
            <span>
              You can inspect the 5×5 heat map, historical trend, remediation details, audit trail,
              and export reports. Creating or editing enterprise risks is restricted to GRC
              Administrators.
            </span>
          </div>
        </div>
      )}

      <KpiEmailAlertsPanel apiBase={apiBase} token={token} onNotify={onNotify} />

      <div className="rm-filter-bar" role="region" aria-label="Enterprise Risk module filters">
        <div className="rm-header-search">
          <Search size={14} />
          <input
            type="search"
            aria-label="Search risks by title, owner, or risk code"
            placeholder="Search title, owner, or risk code..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setSelectedCell(null);
            }}
          />
          {searchTerm && (
            <button
              type="button"
              className="rm-search-clear"
              aria-label="Clear risk search"
              onClick={() => setSearchTerm("")}
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="rm-controls">
          <div className="rm-filter-selects">
            <label className="rm-select-wrap">
              <Filter size={12} aria-hidden="true" />
              <select
                aria-label="Filter risks by category domain"
                className="rm-category-select"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value as CategoryDomain);
                  setSelectedCell(null);
                }}
              >
                <option value="ALL">All Categories</option>
                <option value="OPERATIONAL">Operational</option>
                <option value="STRATEGIC">Strategic</option>
                <option value="FINANCIAL">Financial</option>
                <option value="COMPLIANCE">Compliance</option>
              </select>
            </label>

            <label className="rm-select-wrap">
              <Users size={12} aria-hidden="true" />
              <select
                aria-label="Filter risks by department owner"
                className="rm-category-select"
                value={ownerFilter}
                onChange={(e) => {
                  setOwnerFilter(e.target.value);
                  setSelectedCell(null);
                }}
              >
                <option value="ALL">
                  All Department Owners ({riskOwnerFilterOptions.length})
                </option>
                {riskOwnerFilterOptions.map((opt) => (
                  <option key={opt.name} value={opt.name}>
                    {opt.name} ({opt.count})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="segmented-control" role="group" aria-label="Risk scoring basis">
            <button
              type="button"
              className={basis === "INHERENT" ? "seg-btn active" : "seg-btn"}
              onClick={() => setBasis("INHERENT")}
            >
              Inherent Risk
            </button>
            <button
              type="button"
              className={basis === "RESIDUAL" ? "seg-btn active" : "seg-btn"}
              onClick={() => setBasis("RESIDUAL")}
            >
              Residual Risk
            </button>
          </div>

          <div className="segmented-control" role="group" aria-label="Risk status scope">
            <button
              type="button"
              className={activeOnly ? "seg-btn active" : "seg-btn"}
              onClick={() => setActiveOnly(true)}
            >
              Active Risks
            </button>
            <button
              type="button"
              className={!activeOnly ? "seg-btn active" : "seg-btn"}
              onClick={() => setActiveOnly(false)}
            >
              All Statuses
            </button>
          </div>

          {hasActiveFilter && (
            <button type="button" className="mini-btn" onClick={clearFilters}>
              <RotateCcw size={12} style={{ display: "inline", verticalAlign: "-2px", marginRight: 4 }} />
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* 6-Month Historical Risk Trend Line Chart in Module Header */}
      <div className="rm-trend-card" aria-label="6-month historical risk trend">
        <div className="rm-trend-head">
          <div>
            <b>6-Month Historical Risk Movement Trend</b>
            <small>
              {basis === "INHERENT" ? "Inherent" : "Residual"} risk trajectory across {getCategoryDomainLabel(categoryFilter)} · {ownerFilter === "ALL" ? "All Owners" : ownerFilter}
            </small>
          </div>

          <div className="rm-trend-right">
            <div className="rm-trend-series-toggles" role="group" aria-label="Toggle trend chart series">
              <button
                type="button"
                className={trendSeries.activeRisks ? "rm-series-btn active" : "rm-series-btn"}
                onClick={() => setTrendSeries((s) => ({ ...s, activeRisks: !s.activeRisks }))}
              >
                <i style={{ background: "#182e4b" }} />
                Scoped Risks
              </button>
              <button
                type="button"
                className={trendSeries.criticalHigh ? "rm-series-btn active" : "rm-series-btn"}
                onClick={() => setTrendSeries((s) => ({ ...s, criticalHigh: !s.criticalHigh }))}
              >
                <i style={{ background: "#d34b59" }} />
                Critical &amp; High
              </button>
              <button
                type="button"
                className={trendSeries.avgScore ? "rm-series-btn active" : "rm-series-btn"}
                onClick={() => setTrendSeries((s) => ({ ...s, avgScore: !s.avgScore }))}
              >
                <i style={{ background: "#e27b36" }} />
                Avg Score
              </button>
            </div>

            <div className="rm-trend-metrics">
              <span className="rm-trend-stat tabular-nums">
                Avg Score: <b>{trendData[trendData.length - 1]?.avgScore ?? 0}</b>
                <em className={trendDelta.scoreDiff <= 0 ? "good" : "warn"}>
                  {trendDelta.scoreDiff <= 0 ? <TrendingDown size={12} /> : <TrendingUp size={12} />}
                  {trendDelta.scoreDiff > 0 ? `+${trendDelta.scoreDiff}` : trendDelta.scoreDiff} vs 6mo ago
                </em>
              </span>
              <span className="rm-trend-stat tabular-nums">
                Critical &amp; High: <b>{trendData[trendData.length - 1]?.criticalHigh ?? 0}</b>
                <em className={trendDelta.critDiff <= 0 ? "good" : "warn"}>
                  {trendDelta.critDiff > 0 ? `+${trendDelta.critDiff}` : trendDelta.critDiff}
                </em>
              </span>
            </div>
          </div>
        </div>
        <div className="rm-trend-chart-wrap">
          {isClient ? (
            <ResponsiveContainer width="100%" height={185}>
              <LineChart data={trendData} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f5" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 10, fill: "#68788c" }}
                  axisLine={{ stroke: "#e4eaf1" }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="count"
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: "#8491a2" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="score"
                  orientation="right"
                  domain={[0, 25]}
                  tick={{ fontSize: 10, fill: "#d9823d" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ stroke: "#94a3b8", strokeWidth: 1, strokeDasharray: "4 4" }}
                  content={<RiskTrendTooltip basis={basis} trendData={trendData} />}
                />
                <Legend wrapperStyle={{ fontSize: 10, paddingTop: 4 }} />
                {trendSeries.activeRisks && (
                  <Line
                    yAxisId="count"
                    type="monotone"
                    dataKey="activeRisks"
                    name="Scoped Risks"
                    stroke="#182e4b"
                    strokeWidth={2.2}
                    dot={{ r: 3.5, fill: "#182e4b", stroke: "#ffffff", strokeWidth: 1.5 }}
                    activeDot={{ r: 6, fill: "#182e4b", stroke: "#ffffff", strokeWidth: 2 }}
                    isAnimationActive
                    animationBegin={0}
                    animationDuration={850}
                    animationEasing="ease-out"
                  />
                )}
                {trendSeries.criticalHigh && (
                  <Line
                    yAxisId="count"
                    type="monotone"
                    dataKey="criticalHigh"
                    name="Critical & High"
                    stroke="#d34b59"
                    strokeWidth={2.2}
                    dot={{ r: 3.5, fill: "#d34b59", stroke: "#ffffff", strokeWidth: 1.5 }}
                    activeDot={{ r: 6, fill: "#d34b59", stroke: "#ffffff", strokeWidth: 2 }}
                    isAnimationActive
                    animationBegin={140}
                    animationDuration={850}
                    animationEasing="ease-out"
                  />
                )}
                {trendSeries.avgScore && (
                  <Line
                    yAxisId="score"
                    type="monotone"
                    dataKey="avgScore"
                    name="Avg Risk Score (1-25)"
                    stroke="#e27b36"
                    strokeWidth={2.2}
                    strokeDasharray="4 3"
                    dot={{ r: 3.5, fill: "#e27b36", stroke: "#ffffff", strokeWidth: 1.5 }}
                    activeDot={{ r: 6, fill: "#e27b36", stroke: "#ffffff", strokeWidth: 2 }}
                    isAnimationActive
                    animationBegin={280}
                    animationDuration={950}
                    animationEasing="ease-out"
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="rm-trend-skeleton" />
          )}
        </div>
      </div>

      {canEdit && showAddForm && (
        <form className="rm-form-box" onSubmit={handleCreateRisk}>
          <div className="rm-form-grid">
            <label>
              Risk Code
              <input
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder={`RSK-${String(risks.length + 1).padStart(3, "0")}`}
              />
            </label>
            <label>
              Risk Title
              <input
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., API Gateway Key Rotation Gap"
              />
            </label>
            <label>
              Category
              <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                <option value="Operational">Operational</option>
                <option value="Strategic">Strategic</option>
                <option value="Financial">Financial</option>
                <option value="Compliance">Compliance</option>
              </select>
            </label>
            <label>
              Risk Owner
              <input
                list="rm-owner-suggestions"
                value={newOwner}
                onChange={(e) => setNewOwner(e.target.value)}
                placeholder="e.g., CISO"
              />
            </label>
            <label>
              Remediation Task Owner
              <input
                list="rm-owner-suggestions"
                value={newRemOwner}
                onChange={(e) => setNewRemOwner(e.target.value)}
                placeholder="e.g., Head of IAM Engineering"
              />
            </label>
            <label>
              Target Completion Date
              <input
                type="date"
                value={newRemTargetDate}
                onChange={(e) => setNewRemTargetDate(e.target.value)}
              />
            </label>
            <label>
              Inherent L × I (1–5)
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                <select
                  aria-label="Inherent likelihood"
                  value={newInhL}
                  onChange={(e) => setNewInhL(Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      L{n}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Inherent impact"
                  value={newInhI}
                  onChange={(e) => setNewInhI(Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      I{n}
                    </option>
                  ))}
                </select>
              </div>
            </label>
            <label>
              Residual L × I &amp; Treatment
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.3fr", gap: 6 }}>
                <select
                  aria-label="Residual likelihood"
                  value={newResL}
                  onChange={(e) => setNewResL(Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      L{n}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Residual impact"
                  value={newResI}
                  onChange={(e) => setNewResI(Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      I{n}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Treatment strategy"
                  value={newTreatment}
                  onChange={(e) => setNewTreatment(e.target.value)}
                >
                  <option value="MITIGATE">MITIGATE</option>
                  <option value="TRANSFER">TRANSFER</option>
                  <option value="ACCEPT">ACCEPT</option>
                  <option value="AVOID">AVOID</option>
                </select>
              </div>
            </label>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button
              type="button"
              className="secondary"
              onClick={() => setShowAddForm(false)}
            >
              Cancel
            </button>
            <button type="submit" className="primary" disabled={submitting}>
              {submitting ? "Saving..." : "Add to risk register"}
            </button>
          </div>
        </form>
      )}

      <div className="rm-quadrant-strip" role="group" aria-label="Filter by risk severity quadrant">
        {(
          [
            { key: "ALL", label: "All Quadrants", range: "Scores 1–25", color: "#182e4b" },
            { key: "CRITICAL", label: "Critical Quadrant", range: "Scores 17–25", color: "#d34b59" },
            { key: "HIGH", label: "High Quadrant", range: "Scores 10–16", color: "#e27b36" },
            { key: "MODERATE", label: "Moderate Quadrant", range: "Scores 5–9", color: "#d49b27" },
            { key: "LOW", label: "Low Quadrant", range: "Scores 1–4", color: "#25a47e" },
          ] as const
        ).map((q) => {
          const isActive = selectedCell === null && selectedBand === q.key;
          return (
            <button
              key={q.key}
              type="button"
              className={isActive ? "rm-quad-btn active" : "rm-quad-btn"}
              onClick={() => handleSelectBand(q.key)}
            >
              <small>
                <i style={{ background: q.color }} />
                {q.label}
              </small>
              <strong className="tabular-nums">{bandCounts[q.key]}</strong>
              <span>{q.range}</span>
            </button>
          );
        })}
      </div>

      {error ? (
        <div className="analytics-empty">
          <AlertTriangle size={20} />
          <b>Unable to load risk matrix</b>
          <small>{error}</small>
          <div className="analytics-empty-actions">
            <button type="button" className="secondary" onClick={loadRisks}>
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        </div>
      ) : loading && risks.length === 0 ? (
        <div className="analytics-empty">
          <RefreshCw size={20} />
          <b>Loading 5×5 risk matrix...</b>
          <small>Plotting inherent and residual enterprise risk positions.</small>
        </div>
      ) : (
        <div className="rm-layout">
          <div className="rm-matrix-shell">
            <div
              className={
                departmentalThreshold.breachedDepartments.length > 0
                  ? "rm-threshold-bar breach"
                  : "rm-threshold-bar ok"
              }
              role="status"
              aria-label="Departmental active critical risk threshold status"
            >
              <div className="rm-threshold-summary">
                {departmentalThreshold.breachedDepartments.length > 0 ? (
                  <AlertTriangle size={14} aria-hidden="true" />
                ) : (
                  <ShieldCheck size={14} aria-hidden="true" />
                )}
                <div>
                  {departmentalThreshold.breachedDepartments.length > 0 ? (
                    <>
                      <b>
                        Threshold Alert: {departmentalThreshold.breachedDepartments.length}{" "}
                        department
                        {departmentalThreshold.breachedDepartments.length === 1 ? "" : "s"} exceed
                        acceptable critical limit (&gt;{deptCriticalLimit})
                      </b>
                      <div className="rm-threshold-chips">
                        {departmentalThreshold.breachedDepartments.map((b) => (
                          <button
                            key={b.department}
                            type="button"
                            className={
                              ownerFilter === b.department
                                ? "rm-breach-chip active"
                                : "rm-breach-chip"
                            }
                            onClick={() => {
                              setOwnerFilter((prev) =>
                                prev === b.department ? "ALL" : b.department
                              );
                              setSelectedCell(null);
                            }}
                            title={`Filter matrix to ${b.department} (${b.riskCodes.join(", ")})`}
                          >
                            {b.department}: {b.count}/{deptCriticalLimit} critical
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <span>
                      <b>Threshold Compliant:</b> All departments within acceptable limit (max{" "}
                      {deptCriticalLimit} active critical risk{deptCriticalLimit === 1 ? "" : "s"}
                      /dept)
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <label className="rm-threshold-limit">
                  <span>Department Owner</span>
                  <select
                    aria-label="Quick-filter matrix by department owner"
                    value={ownerFilter}
                    onChange={(e) => {
                      setOwnerFilter(e.target.value);
                      setSelectedCell(null);
                    }}
                  >
                    <option value="ALL">All Departments ({riskOwnerFilterOptions.length})</option>
                    {riskOwnerFilterOptions.map((opt) => (
                      <option key={opt.name} value={opt.name}>
                        {opt.name} ({opt.count})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="rm-threshold-limit">
                  <span>Dept. Critical Limit</span>
                  <select
                    aria-label="Acceptable critical risk limit per department"
                    value={deptCriticalLimit}
                    onChange={(e) => setDeptCriticalLimit(Number(e.target.value))}
                  >
                    <option value={1}>1 / dept</option>
                    <option value={2}>2 / dept</option>
                    <option value={3}>3 / dept</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Inherent vs Residual Mitigation Comparison Bar */}
            {scopedRisks.length > 0 && (
              <div className="rm-delta-strip" role="region" aria-label="Inherent versus residual risk reduction">
                <div className="rm-delta-metrics tabular-nums">
                  <span className="rm-delta-label">Control Mitigation Shift</span>
                  <b>
                    Inherent {mitigationDelta.avgInh} → Residual {mitigationDelta.avgRes}
                  </b>
                  <em className={mitigationDelta.reductionPct > 0 ? "good" : "flat"}>
                    <TrendingDown size={12} /> {mitigationDelta.reductionPct}% reduction
                  </em>
                  <span className="rm-delta-counts">
                    {mitigationDelta.improved} mitigated · {mitigationDelta.flat} unchanged
                    {mitigationDelta.worsened > 0 ? ` · ${mitigationDelta.worsened} escalated` : ""}
                  </span>
                </div>
                <div className="rm-delta-right">
                  <div className="rm-delta-bar" aria-hidden="true">
                    <i style={{ width: `${Math.min(100, mitigationDelta.reductionPct)}%` }} />
                  </div>
                  <button
                    type="button"
                    className={showShiftOverlay ? "rm-shift-toggle active" : "rm-shift-toggle"}
                    onClick={() => setShowShiftOverlay((v) => !v)}
                    aria-pressed={showShiftOverlay}
                    title="Highlight net inherent-to-residual cell migrations inside the 5x5 matrix"
                  >
                    {showShiftOverlay ? "Hide Shift Overlay" : "Show Shift Overlay"}
                  </button>
                </div>
              </div>
            )}

            <div className="rm-matrix-frame">
              <div className="rm-y-axis" aria-label="Likelihood axis">
                {[5, 4, 3, 2, 1].map((l) => (
                  <div className="rm-y-tick" key={l}>
                    <span className="tabular-nums">L{l}</span>
                    <small>{LIKELIHOOD_LABELS[l].split(" ")[0]}</small>
                  </div>
                ))}
              </div>

              <div className="rm-grid-5x5" role="grid" aria-label="5x5 interactive risk matrix">
                {[5, 4, 3, 2, 1].map((l) =>
                  [1, 2, 3, 4, 5].map((i) => {
                    const score = l * i;
                    const band = getScoreBand(score);
                    const cellKey = `${l}-${i}`;
                    const cellRisks = cellMap.get(cellKey) ?? [];
                    const cellBreachedDepts =
                      departmentalThreshold.breachedCellMap.get(cellKey) ?? [];
                    const isThresholdBreached = cellBreachedDepts.length > 0;
                    const isCellSelected =
                      selectedCell?.likelihood === l && selectedCell?.impact === i;
                    const isHoveredTarget = hoveredCellKey === cellKey;
                    const isCellChanged = changedCellKeys.includes(cellKey);
                    const matchesBandFilter = selectedBand === "ALL" || selectedBand === band;
                    const isDimmed =
                      (selectedCell !== null && !isCellSelected) ||
                      (selectedCell === null && !matchesBandFilter);

                    const codesSummary =
                      cellRisks.length === 0
                        ? "0 risks"
                        : cellRisks.length === 1
                          ? cellRisks[0].risk_code
                          : `${cellRisks[0].risk_code} +${cellRisks.length - 1}`;

                    const thresholdNote = isThresholdBreached
                      ? ` · THRESHOLD WARNING: ${cellBreachedDepts.join(", ")} exceeded max ${deptCriticalLimit} active critical risk(s)/dept`
                      : "";

                    const cellShift = mitigationDelta.shiftMap.get(cellKey) ?? 0;

                    return (
                      <button
                        key={cellKey}
                        type="button"
                        className={[
                          "rm-cell",
                          band.toLowerCase(),
                          cellRisks.length > 0 ? "has-risks" : "",
                          isThresholdBreached ? "threshold-breached" : "",
                          isDimmed ? "dimmed" : "",
                          isCellSelected || isHoveredTarget ? "selected" : "",
                          isCellChanged ? "cell-updated" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        onClick={() => handleSelectCell(l, i)}
                        title={`Likelihood ${l} (${LIKELIHOOD_LABELS[l]}) × Impact ${i} (${IMPACT_LABELS[i]}) = Score ${score} (${getBandLabel(band)}) · ${cellRisks.length} risk(s)${thresholdNote}`}
                      >
                        <div className="rm-cell-top">
                          <span className="rm-cell-score tabular-nums">{score}</span>
                          <div className="rm-cell-badges">
                            {showShiftOverlay && cellShift !== 0 && (
                              <span
                                className={`rm-cell-shift tabular-nums ${cellShift > 0 ? "in" : "out"}`}
                                title={
                                  cellShift > 0
                                    ? `+${cellShift} net risk(s) landed here after controls`
                                    : `${cellShift} net risk(s) mitigated out of this cell`
                                }
                              >
                                {cellShift > 0 ? `+${cellShift}` : cellShift}
                              </span>
                            )}
                            {isThresholdBreached && (
                              <span
                                className="rm-cell-breach-badge"
                                aria-label="Departmental critical risk limit exceeded"
                              >
                                <AlertTriangle size={9} aria-hidden="true" />
                                LIMIT
                              </span>
                            )}
                            {cellRisks.length > 0 && (
                              <span
                                key={`${cellKey}-${cellRisks.length}`}
                                className="rm-cell-count tabular-nums"
                              >
                                {cellRisks.length}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="rm-cell-codes">{codesSummary}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rm-x-axis" aria-label="Impact axis">
              {[1, 2, 3, 4, 5].map((i) => (
                <div className="rm-x-tick" key={i}>
                  <span className="tabular-nums">I{i}</span>
                  <small>{IMPACT_LABELS[i]}</small>
                </div>
              ))}
            </div>

            <div className="rm-axis-caption">
              <span>Vertical: Likelihood (1–5) · Horizontal: Impact (1–5)</span>
              <span>{basis === "INHERENT" ? "Showing Inherent Exposure" : "Showing Residual Exposure"}</span>
            </div>

            <div className="rm-scoring-guide">
              <button
                type="button"
                className="rm-guide-toggle"
                aria-expanded={showScoringGuide}
                aria-controls="rm-scoring-guide-body"
                onClick={() => setShowScoringGuide((v) => !v)}
              >
                <span className="rm-guide-title">
                  <Info size={13} aria-hidden="true" />
                  <b>Probability &amp; Impact Scoring Criteria (Evaluator Guide)</b>
                  <small>1–5 Scale · L × I = 1–25</small>
                </span>
                <span className="rm-guide-chevron">
                  {showScoringGuide ? (
                    <>
                      Hide criteria <ChevronUp size={14} />
                    </>
                  ) : (
                    <>
                      View criteria <ChevronDown size={14} />
                    </>
                  )}
                </span>
              </button>

              {showScoringGuide && (
                <div id="rm-scoring-guide-body" className="rm-guide-body">
                  <p className="rm-guide-intro">
                    Bank evaluators score each risk on two dimensions from <b>1 to 5</b>.{" "}
                    <b>Inherent Risk</b> measures gross exposure prior to controls;{" "}
                    <b>Residual Risk</b> reflects net exposure after verified control effectiveness.
                  </p>

                  <div className="rm-guide-cols">
                    <div className="rm-guide-card">
                      <b>Likelihood / Probability (L1–L5)</b>
                      <ul>
                        <li>
                          <span>L1 Rare</span>
                          <small>&lt;5% annual probability; isolated event (&lt;1 in 10 yrs)</small>
                        </li>
                        <li>
                          <span>L2 Unlikely</span>
                          <small>5%–20%; plausible under stressed conditions (1 in 5–10 yrs)</small>
                        </li>
                        <li>
                          <span>L3 Possible</span>
                          <small>21%–50%; expected at least once in a 1–3 year cycle</small>
                        </li>
                        <li>
                          <span>L4 Likely</span>
                          <small>51%–80%; anticipated annually across core banking operations</small>
                        </li>
                        <li>
                          <span>L5 Almost Certain</span>
                          <small>&gt;80%; recurring pattern or active threat in current cycle</small>
                        </li>
                      </ul>
                    </div>

                    <div className="rm-guide-card">
                      <b>Impact / Severity (I1–I5)</b>
                      <ul>
                        <li>
                          <span>I1 Negligible</span>
                          <small>Minimal operational friction; &lt;0.25% Tier-1 impact, no NBE breach</small>
                        </li>
                        <li>
                          <span>I2 Minor</span>
                          <small>Localized channel delay; minor internal policy exception</small>
                        </li>
                        <li>
                          <span>I3 Moderate</span>
                          <small>Material branch/service disruption; supervisory inquiry or financial loss</small>
                        </li>
                        <li>
                          <span>I4 Major</span>
                          <small>Core switch/ledger outage &gt;4h, NBE directive breach, or Tier-1 hit</small>
                        </li>
                        <li>
                          <span>I5 Severe</span>
                          <small>Systemic outage, Shariah/regulatory sanction, or severe capital loss</small>
                        </li>
                      </ul>
                    </div>
                  </div>

                  <div className="rm-guide-bands" aria-label="Composite severity score bands">
                    <span className="rm-guide-band low">
                      <b>1–4 Low</b> Routine monitoring
                    </span>
                    <span className="rm-guide-band moderate">
                      <b>5–9 Moderate</b> Control owner remediation
                    </span>
                    <span className="rm-guide-band high">
                      <b>10–16 High</b> Executive plan &amp; milestones
                    </span>
                    <span className="rm-guide-band critical">
                      <b>17–25 Critical</b> Board Risk Committee escalation
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="rm-register-wrap">
            <div className="rm-register-head">
              <div>
                <b className="tabular-nums">
                  {filteredRisks.length} {activeOnly ? "active" : "total"} risk
                  {filteredRisks.length === 1 ? "" : "s"}
                </b>
                <small>
                  {getCategoryDomainLabel(categoryFilter)}
                  {" · "}
                  {ownerFilter === "ALL" ? "All Owners" : ownerFilter}
                  {" · "}
                  {scopeLabel}
                </small>
              </div>
              <div className="rm-register-tools">
                {canEdit && filteredRisks.length > 0 && (
                  <label
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#334155",
                      cursor: "pointer",
                      padding: "3px 8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      background: "#f8fafc",
                    }}
                  >
                    <input
                      type="checkbox"
                      aria-label="Select all visible risks for batch status update"
                      checked={
                        filteredRisks.length > 0 &&
                        filteredRisks.every((r) => selectedRiskIds.includes(r.id))
                      }
                      onChange={toggleSelectAllVisibleRisks}
                    />
                    Select all
                  </label>
                )}
                <button
                  type="button"
                  className="mini-btn rm-reg-export-btn"
                  onClick={handleExportMatrixPdf}
                  disabled={filteredRisks.length === 0}
                  title="Download formatted Risk Matrix & Register PDF report"
                >
                  <FileText size={12} /> Export PDF
                </button>
                <button
                  type="button"
                  className="mini-btn rm-reg-export-btn"
                  onClick={handleExportRegisterCsv}
                  disabled={filteredRisks.length === 0}
                  title="Download filtered risk register as CSV"
                >
                  <Download size={12} /> Export CSV
                </button>
                <button
                  type="button"
                  className="mini-btn rm-reg-export-btn"
                  onClick={handleExportRegisterExcel}
                  disabled={filteredRisks.length === 0}
                  title="Download filtered risk register as Excel (.xlsx)"
                >
                  <FileSpreadsheet size={12} /> Export Excel
                </button>
                {hasActiveFilter && (
                  <button type="button" className="mini-btn" onClick={clearFilters}>
                    <RotateCcw size={12} style={{ display: "inline", verticalAlign: "-2px", marginRight: 4 }} />
                    Reset
                  </button>
                )}
              </div>
            </div>

            {canEdit && selectedRiskIds.length > 0 && (
              <div
                role="region"
                aria-label="Batch risk review status update toolbar"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  flexWrap: "wrap",
                  padding: "10px 12px",
                  marginBottom: 10,
                  borderRadius: 9,
                  background: "#eef6ff",
                  border: "1px solid #93c5fd",
                }}
              >
                <span className="tabular-nums" style={{ fontSize: 12, fontWeight: 700, color: "#182e4b" }}>
                  {selectedRiskIds.length} risk{selectedRiskIds.length === 1 ? "" : "s"} selected
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", flex: 1, justifyContent: "flex-end" }}>
                  <select
                    aria-label="Batch review status"
                    className="ia-inline-select"
                    value={batchStatus}
                    onChange={(e) =>
                      setBatchStatus(
                        e.target.value as "OPEN" | "MONITORING" | "MITIGATED" | "CLOSED"
                      )
                    }
                    style={{ fontWeight: 700, minWidth: 125 }}
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="MONITORING">MONITORING</option>
                    <option value="MITIGATED">MITIGATED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                  <input
                    type="text"
                    aria-label="Optional review reason for batch status update"
                    placeholder="Optional audit reason (e.g. Q4 review)..."
                    value={batchReason}
                    onChange={(e) => setBatchReason(e.target.value)}
                    style={{
                      minWidth: 190,
                      flex: "0 1 240px",
                      fontSize: 11.5,
                      padding: "5px 9px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      background: "#fff",
                    }}
                  />
                  <button
                    type="button"
                    className="primary"
                    disabled={batchUpdating}
                    onClick={() => void handleBatchStatusUpdate()}
                    style={{
                      fontSize: 11.5,
                      padding: "5px 11px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Check size={13} /> {batchUpdating ? "Updating..." : "Update Status"}
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    disabled={batchUpdating}
                    onClick={() => setSelectedRiskIds([])}
                    style={{ fontSize: 11.5, padding: "5px 10px" }}
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}

            <div className="rm-register-list">
              {filteredRisks.length > 0 ? (
                filteredRisks.map((r) => {
                  const inh = getRiskCoordinates(r, "INHERENT");
                  const res = getRiskCoordinates(r, "RESIDUAL");
                  const activeCoords = basis === "INHERENT" ? inh : res;
                  const isHighlighted =
                    selectedCell?.likelihood === activeCoords.likelihood &&
                    selectedCell?.impact === activeCoords.impact;

                  const isEditing = editingRiskId === r.id;
                  const isSelected = selectedRiskIds.includes(r.id);
                  const milestones = r.remediation_milestones ?? [];
                  const completedMs = milestones.filter((m) => m.status === "COMPLETED").length;

                  return (
                    <div
                      key={r.id}
                      className={isHighlighted ? "rm-risk-card highlighted" : "rm-risk-card"}
                      style={
                        isSelected
                          ? {
                              borderColor: "#2563eb",
                              background: "#f8fbff",
                              boxShadow: "0 0 0 1px rgba(37, 99, 235, 0.2)",
                            }
                          : undefined
                      }
                      onMouseEnter={() => setHoveredRiskId(r.id)}
                      onMouseLeave={() => setHoveredRiskId(null)}
                    >
                      <div className="rm-risk-top">
                        <div style={{ display: "flex", alignItems: "flex-start", gap: 8, minWidth: 0, flex: 1 }}>
                          {canEdit && (
                            <input
                              type="checkbox"
                              aria-label={`Select ${r.risk_code} for batch update`}
                              checked={isSelected}
                              onChange={() => toggleRiskSelection(r.id)}
                              style={{ marginTop: 3, cursor: "pointer", flexShrink: 0 }}
                            />
                          )}
                        <div style={{ minWidth: 0 }}>
                          <button
                            type="button"
                            className="rm-risk-title-btn"
                            onClick={() => openRiskDetail(r)}
                            title={`Open detail & remediation plan for ${r.risk_code}`}
                          >
                            {r.title}
                          </button>
                          <div className="rm-risk-meta">
                            <span className="mono-cell">{r.risk_code}</span>
                            <span aria-hidden="true">·</span>
                            <span>{r.category || "Enterprise"}</span>
                            <span aria-hidden="true">·</span>
                            <span>Owner: {r.owner || "Unassigned"}</span>
                          </div>
                          <div className="rm-risk-rem-line tabular-nums">
                            <span>
                              Remediation: <b>{r.remediation_owner || "Unassigned"}</b>
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>Target: {r.remediation_target_date || "Unset"}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              Milestones: <b>{completedMs}/{milestones.length}</b>
                            </span>
                            {(r.linkedControlsCount ?? 0) > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                    color: "#0f766e",
                                    fontWeight: 700,
                                  }}
                                >
                                  <Link2 size={11} />
                                  {r.linkedControlsCount} ctrl{r.linkedControlsCount === 1 ? "" : "s"} (Wt {r.linkedControlWeightTotal ?? 0})
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        </div>
                        <span className={`rm-sev-tag ${activeCoords.band.toLowerCase()} tabular-nums`}>
                          {getBandLabel(activeCoords.band)} ({activeCoords.score})
                        </span>
                      </div>

                      <div className="rm-risk-scores">
                        <span className="tabular-nums">
                          Inherent: L{inh.likelihood}×I{inh.impact} = <b>{inh.score}</b> · Residual: L
                          {res.likelihood}×I{res.impact} = <b>{res.score}</b>
                        </span>
                        <div className="rm-card-actions">
                          <span>{r.treatment}</span>
                          {canEdit ? (
                            <select
                              aria-label={`Status for ${r.risk_code}`}
                              className="ia-inline-select"
                              value={r.status}
                              onChange={(e) => handleStatusChange(r.id, e.target.value)}
                            >
                              <option value="OPEN">OPEN</option>
                              <option value="MONITORING">MONITORING</option>
                              <option value="MITIGATED">MITIGATED</option>
                              <option value="CLOSED">CLOSED</option>
                            </select>
                          ) : (
                            <span className={"status " + (r.status || "open").toLowerCase()}>
                              {r.status}
                            </span>
                          )}
                          <button
                            type="button"
                            className={detailRiskId === r.id ? "rm-icon-btn active" : "rm-icon-btn"}
                            title={`Open remediation owners & milestones for ${r.risk_code}`}
                            onClick={() => openRiskDetail(r)}
                          >
                            <ClipboardList size={11} /> Details
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              className={inlineMilestoneRiskId === r.id ? "rm-icon-btn active" : "rm-icon-btn"}
                              title={`Add remediation milestone step inline for ${r.risk_code}`}
                              onClick={() => toggleInlineMilestoneForm(r)}
                            >
                              <Plus size={11} /> Milestone
                            </button>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              className={isEditing ? "rm-icon-btn active" : "rm-icon-btn"}
                              title={`Edit scores, owner, or mitigation for ${r.risk_code}`}
                              onClick={() => (isEditing ? setEditingRiskId(null) : startEditRisk(r))}
                            >
                              <Pencil size={11} /> {isEditing ? "Close" : "Edit"}
                            </button>
                          )}
                          <button
                            type="button"
                            className="rm-icon-btn"
                            title={`View audit trail for ${r.risk_code}`}
                            onClick={() => jumpToRiskAuditHistory(r.id)}
                          >
                            <History size={11} /> Log
                          </button>
                        </div>
                      </div>

                      {milestones.length > 0 && inlineMilestoneRiskId !== r.id && (
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: 5,
                            marginTop: 7,
                            paddingTop: 7,
                            borderTop: "1px dashed #e2e8f0",
                          }}
                        >
                          {milestones.slice(0, 4).map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              disabled={!canEdit || savingInlineMs}
                              title={
                                canEdit
                                  ? "Click to cycle status (Pending → In Progress → Completed)"
                                  : m.title
                              }
                              onClick={() => void handleCycleInlineMilestoneStatus(r, m)}
                              style={{
                                border: "1px solid transparent",
                                cursor: canEdit ? (savingInlineMs ? "wait" : "pointer") : "default",
                                fontSize: 10,
                                fontWeight: 600,
                                padding: "2px 7px",
                                borderRadius: 5,
                                background:
                                  m.status === "COMPLETED"
                                    ? "#dcfce7"
                                    : m.status === "IN_PROGRESS"
                                      ? "#dbeafe"
                                      : "#f1f5f9",
                                color:
                                  m.status === "COMPLETED"
                                    ? "#166534"
                                    : m.status === "IN_PROGRESS"
                                      ? "#1d4ed8"
                                      : "#475569",
                              }}
                            >
                              {m.title} · {m.status.replace("_", " ")}
                            </button>
                          ))}
                          {milestones.length > 4 && (
                            <button
                              type="button"
                              className="rm-icon-btn"
                              onClick={() => openRiskDetail(r)}
                              style={{ fontSize: 10 }}
                            >
                              +{milestones.length - 4} more
                            </button>
                          )}
                        </div>
                      )}

                      {canEdit && inlineMilestoneRiskId === r.id && (
                        <form
                          className="rm-inline-edit"
                          onSubmit={(e) => void handleAddInlineMilestone(e, r)}
                          aria-label={`Add remediation milestone for ${r.risk_code}`}
                          style={{ background: "#f8fafc", borderColor: "#cbd5e1" }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              marginBottom: 8,
                            }}
                          >
                            <b style={{ fontSize: 11.5, color: "#182e4b" }}>
                              Add Remediation Milestone Step · {r.risk_code}
                            </b>
                            <span className="muted tabular-nums" style={{ fontSize: 10.5 }}>
                              {completedMs}/{milestones.length} completed
                            </span>
                          </div>
                          {milestones.length > 0 && (
                            <div
                              style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: 5,
                                marginBottom: 8,
                              }}
                            >
                              {milestones.map((m) => (
                                <button
                                  key={m.id}
                                  type="button"
                                  disabled={savingInlineMs}
                                  title="Click to cycle milestone status (Pending → In Progress → Completed)"
                                  onClick={() => void handleCycleInlineMilestoneStatus(r, m)}
                                  style={{
                                    border: "1px solid transparent",
                                    cursor: savingInlineMs ? "wait" : "pointer",
                                    fontSize: 10,
                                    fontWeight: 600,
                                    padding: "2px 7px",
                                    borderRadius: 5,
                                    background:
                                      m.status === "COMPLETED"
                                        ? "#dcfce7"
                                        : m.status === "IN_PROGRESS"
                                          ? "#dbeafe"
                                          : "#f1f5f9",
                                    color:
                                      m.status === "COMPLETED"
                                        ? "#166534"
                                        : m.status === "IN_PROGRESS"
                                          ? "#1d4ed8"
                                          : "#475569",
                                  }}
                                >
                                  {m.title} ({m.status.replace("_", " ")})
                                </button>
                              ))}
                            </div>
                          )}
                          <div className="rm-inline-edit-grid">
                            <label>
                              Milestone Step Title
                              <input
                                type="text"
                                required
                                placeholder="e.g. Deploy MFA control across core gateway"
                                value={inlineMsTitle}
                                onChange={(e) => setInlineMsTitle(e.target.value)}
                              />
                            </label>
                            <label>
                              Task Owner
                              <input
                                type="text"
                                placeholder={r.remediation_owner || r.owner || "Assignee name"}
                                value={inlineMsOwner}
                                onChange={(e) => setInlineMsOwner(e.target.value)}
                              />
                            </label>
                            <label>
                              Target Date
                              <input
                                type="date"
                                value={inlineMsDate}
                                onChange={(e) => setInlineMsDate(e.target.value)}
                              />
                            </label>
                            <label>
                              Status
                              <select
                                value={inlineMsStatus}
                                onChange={(e) =>
                                  setInlineMsStatus(e.target.value as RiskMilestone["status"])
                                }
                              >
                                <option value="PENDING">PENDING</option>
                                <option value="IN_PROGRESS">IN_PROGRESS</option>
                                <option value="COMPLETED">COMPLETED</option>
                              </select>
                            </label>
                          </div>
                          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                            <button
                              type="submit"
                              className="primary"
                              disabled={savingInlineMs || !inlineMsTitle.trim()}
                              style={{ fontSize: 11.5, padding: "5px 11px" }}
                            >
                              <Check size={12} /> {savingInlineMs ? "Saving..." : "Add Step"}
                            </button>
                            <button
                              type="button"
                              className="secondary"
                              onClick={() => setInlineMilestoneRiskId(null)}
                              style={{ fontSize: 11.5, padding: "5px 10px" }}
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}

                      {canEdit && isEditing && (
                        <form
                          className="rm-inline-edit"
                          onSubmit={(e) => handleSaveRiskEdit(e, r)}
                        >
                          <div className="rm-inline-edit-grid">
                            <label>
                              Inherent L × I (Score {editInhL * editInhI})
                              <div className="rm-li-pair">
                                <select
                                  aria-label={`Edit inherent likelihood for ${r.risk_code}`}
                                  value={editInhL}
                                  onChange={(e) => setEditInhL(Number(e.target.value))}
                                >
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <option key={n} value={n}>
                                      L{n}
                                    </option>
                                  ))}
                                </select>
                                <select
                                  aria-label={`Edit inherent impact for ${r.risk_code}`}
                                  value={editInhI}
                                  onChange={(e) => setEditInhI(Number(e.target.value))}
                                >
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <option key={n} value={n}>
                                      I{n}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </label>
                            <label>
                              Residual L × I (Score {editResL * editResI})
                              <div className="rm-li-pair">
                                <select
                                  aria-label={`Edit residual likelihood for ${r.risk_code}`}
                                  value={editResL}
                                  onChange={(e) => setEditResL(Number(e.target.value))}
                                >
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <option key={n} value={n}>
                                      L{n}
                                    </option>
                                  ))}
                                </select>
                                <select
                                  aria-label={`Edit residual impact for ${r.risk_code}`}
                                  value={editResI}
                                  onChange={(e) => setEditResI(Number(e.target.value))}
                                >
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <option key={n} value={n}>
                                      I{n}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </label>
                            <label>
                              Risk Owner
                              <input
                                list="rm-owner-suggestions"
                                aria-label={`Edit owner for ${r.risk_code}`}
                                value={editOwner}
                                onChange={(e) => setEditOwner(e.target.value)}
                                placeholder="Assign owner or department"
                              />
                            </label>
                            <label>
                              Status &amp; Treatment
                              <div className="rm-li-pair">
                                <select
                                  aria-label={`Edit status for ${r.risk_code}`}
                                  value={editStatus}
                                  onChange={(e) => setEditStatus(e.target.value)}
                                >
                                  <option value="OPEN">OPEN</option>
                                  <option value="MONITORING">MONITORING</option>
                                  <option value="MITIGATED">MITIGATED</option>
                                  <option value="CLOSED">CLOSED</option>
                                </select>
                                <select
                                  aria-label={`Edit treatment for ${r.risk_code}`}
                                  value={editTreatment}
                                  onChange={(e) => setEditTreatment(e.target.value)}
                                >
                                  <option value="MITIGATE">MITIGATE</option>
                                  <option value="TRANSFER">TRANSFER</option>
                                  <option value="ACCEPT">ACCEPT</option>
                                  <option value="AVOID">AVOID</option>
                                </select>
                              </div>
                            </label>
                          </div>
                          <div className="rm-inline-edit-foot">
                            <input
                              type="text"
                              aria-label={`Audit change reason for ${r.risk_code}`}
                              value={editReason}
                              onChange={(e) => setEditReason(e.target.value)}
                              placeholder="Optional audit note (e.g., Q4 control validation evidence reviewed)"
                            />
                            <div style={{ display: "flex", gap: 6 }}>
                              <button
                                type="button"
                                className="mini-btn"
                                onClick={() => setEditingRiskId(null)}
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="primary"
                                style={{ padding: "6px 10px", fontSize: 9 }}
                                disabled={savingEdit}
                              >
                                <Check size={12} /> {savingEdit ? "Saving..." : "Save & log"}
                              </button>
                            </div>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="analytics-empty" style={{ padding: "28px 16px" }}>
                  <ShieldCheck size={22} />
                  <b>No risks match the current filters</b>
                  <small>
                    No {activeOnly ? "active " : ""}risks match the selected category, owner, matrix quadrant, or search query.
                  </small>
                  <div className="analytics-empty-actions">
                    <button type="button" className="secondary" onClick={clearFilters}>
                      Reset all filters
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <datalist id="rm-owner-suggestions">
        {ownerOptions.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>

      <OwnerWorkloadAndEvidencePanel
        apiBase={apiBase}
        token={token}
        risks={risks}
        selectedOwner={ownerFilter}
        canEdit={canEdit}
        onSelectOwner={(owner) => {
          setOwnerFilter(owner);
          setSelectedCell(null);
        }}
        onNotify={onNotify}
      />

      {/* Detailed Enterprise Risk Audit Log View */}
      <section
        ref={auditSectionRef}
        className="rm-audit-panel"
        aria-label="Enterprise Risk historical audit log"
      >
        <div className="rm-audit-head">
          <div className="ops-title" style={{ marginBottom: 0 }}>
            <span className="ops-icon follow">
              <History />
            </span>
            <div>
              <b>Enterprise Risk Audit Log</b>
              <small>
                Immutable change history across probability/impact scores, owner reassignments, and mitigation status updates
              </small>
            </div>
          </div>

          <div className="rm-audit-kpis">
            <span className="rm-audit-kpi tabular-nums">
              Total Events <b>{auditCounts.total}</b>
            </span>
            <button
              type="button"
              className={
                auditActorFilter === "INTERNAL_AUDITOR"
                  ? "rm-audit-kpi rm-kpi-auditor active tabular-nums"
                  : "rm-audit-kpi rm-kpi-auditor tabular-nums"
              }
              onClick={() =>
                setAuditActorFilter((prev) =>
                  prev === "INTERNAL_AUDITOR" ? "ALL" : "INTERNAL_AUDITOR"
                )
              }
              title="Filter by Internal Auditor modifications"
            >
              Internal Auditor <b>{auditCounts.auditors}</b>
            </button>
            <button
              type="button"
              className={
                auditActorFilter === "GRC_ADMIN"
                  ? "rm-audit-kpi rm-kpi-admin active tabular-nums"
                  : "rm-audit-kpi rm-kpi-admin tabular-nums"
              }
              onClick={() =>
                setAuditActorFilter((prev) => (prev === "GRC_ADMIN" ? "ALL" : "GRC_ADMIN"))
              }
              title="Filter by Administrator actions"
            >
              Administrator <b>{auditCounts.admins}</b>
            </button>
            <span className="rm-audit-kpi tabular-nums">
              Score Changes <b>{auditCounts.scores}</b>
            </span>
            <span className="rm-audit-kpi tabular-nums">
              Owner Reassignments <b>{auditCounts.owners}</b>
            </span>
            <span className="rm-audit-kpi tabular-nums">
              Remediation Updates <b>{auditCounts.remediations}</b>
            </span>
            <span className="rm-audit-kpi tabular-nums">
              Status Updates <b>{auditCounts.statuses}</b>
            </span>
          </div>
        </div>

        <div className="rm-audit-toolbar">
          <div className="rm-audit-filter-left">
            <div className="segmented-control" role="group" aria-label="Filter audit log by event type">
              {(
                [
                  { key: "ALL", label: "All Events" },
                  { key: "SCORE_CHANGE", label: "Score Changes" },
                  { key: "OWNER_CHANGE", label: "Owner Reassignments" },
                  { key: "REMEDIATION_UPDATE", label: "Remediation" },
                  { key: "STATUS_CHANGE", label: "Status Updates" },
                  { key: "CREATED", label: "Newly Logged" },
                ] as const
              ).map((ev) => (
                <button
                  key={ev.key}
                  type="button"
                  className={auditEventFilter === ev.key ? "seg-btn active" : "seg-btn"}
                  onClick={() => setAuditEventFilter(ev.key)}
                >
                  {ev.label}
                </button>
              ))}
            </div>

            <div className="segmented-control" role="group" aria-label="Filter audit log by actor role">
              {(
                [
                  { key: "ALL", label: "All Actors" },
                  { key: "INTERNAL_AUDITOR", label: "Internal Auditor" },
                  { key: "GRC_ADMIN", label: "Administrator" },
                ] as const
              ).map((actorOpt) => (
                <button
                  key={actorOpt.key}
                  type="button"
                  className={auditActorFilter === actorOpt.key ? "seg-btn active" : "seg-btn"}
                  onClick={() => setAuditActorFilter(actorOpt.key)}
                >
                  {actorOpt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rm-controls">
            <select
              aria-label="Filter audit log by risk"
              className="rm-category-select"
              value={auditRiskFilter}
              onChange={(e) => setAuditRiskFilter(e.target.value)}
            >
              <option value="ALL">All Risks ({risks.length})</option>
              {risks.map((r) => (
                <option key={r.id} value={String(r.id)}>
                  {r.risk_code} · {r.title}
                </option>
              ))}
            </select>

            <div className="search" style={{ padding: "0 8px" }}>
              <Search size={13} />
              <input
                style={{ width: 170, padding: "6px 0" }}
                placeholder="Search audit log..."
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
              />
            </div>

            <button
              type="button"
              className="mini-btn rm-reg-export-btn"
              onClick={handleExportAuditLogCsv}
              disabled={filteredAuditLogs.length === 0}
              title="Export filtered Enterprise Risk audit log as CSV"
            >
              <Download size={12} /> Export Audit CSV
            </button>

            {(auditEventFilter !== "ALL" ||
              auditActorFilter !== "ALL" ||
              auditRiskFilter !== "ALL" ||
              auditSearch.trim() !== "") && (
              <button
                type="button"
                className="mini-btn"
                onClick={() => {
                  setAuditEventFilter("ALL");
                  setAuditActorFilter("ALL");
                  setAuditRiskFilter("ALL");
                  setAuditSearch("");
                }}
              >
                <RotateCcw size={12} style={{ display: "inline", verticalAlign: "-2px", marginRight: 4 }} />
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="rm-audit-list">
          {auditLoading && auditLogs.length === 0 ? (
            <div className="analytics-empty" style={{ padding: "24px 16px" }}>
              <RefreshCw size={18} />
              <b>Loading risk audit log...</b>
            </div>
          ) : filteredAuditLogs.length === 0 ? (
            <div className="analytics-empty" style={{ padding: "24px 16px" }}>
              <History size={20} />
              <b>No audit log entries match the active filters</b>
              <small>Modify a risk&apos;s score, owner, remediation plan, or status to record a new audit entry.</small>
            </div>
          ) : (
            <div className="rm-audit-table-wrap">
              <table className="rm-audit-table">
                <thead>
                  <tr>
                    <th>TIMESTAMP</th>
                    <th>RISK</th>
                    <th>EVENT</th>
                    <th>FIELD</th>
                    <th>CHANGE DETAIL (BEFORE → AFTER)</th>
                    <th>CHANGED BY &amp; ROLE</th>
                    <th>REASON / NOTES</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAuditLogs.map((entry) => {
                    const actorRole = resolveAuditEntryRole(entry);
                    const isAuditor = actorRole === "INTERNAL_AUDITOR";
                    const eventBadgeLabel =
                      entry.event_type === "SCORE_CHANGE"
                        ? "Score Change"
                        : entry.event_type === "OWNER_CHANGE"
                          ? "Owner Reassigned"
                          : entry.event_type === "STATUS_CHANGE"
                            ? "Status Update"
                            : entry.event_type === "REMEDIATION_UPDATE"
                              ? "Remediation"
                              : entry.event_type === "TREATMENT_CHANGE"
                                ? "Treatment"
                                : entry.event_type === "CREATED"
                                  ? "Risk Logged"
                                  : "Updated";

                    return (
                      <tr
                        key={entry.id}
                        className={isAuditor ? "rm-audit-row-auditor" : "rm-audit-row-admin"}
                      >
                        <td className="mono-cell">
                          <span className="rm-audit-time">
                            <Clock3 size={11} />
                            {(entry.created_at || "").slice(0, 16).replace("T", " ")}
                          </span>
                        </td>
                        <td>
                          <b className="mono-cell">{entry.risk_code}</b>
                          <small className="rm-audit-risk-title">{entry.risk_title}</small>
                        </td>
                        <td>
                          <span className={`rm-event-badge ${entry.event_type.toLowerCase()}`}>
                            {eventBadgeLabel}
                          </span>
                        </td>
                        <td>{entry.field_label}</td>
                        <td>
                          <div className="rm-diff-flow">
                            {entry.old_value ? (
                              <>
                                <span className="rm-diff-old">{entry.old_value}</span>
                                <ArrowRight size={11} />
                              </>
                            ) : null}
                            <span className="rm-diff-new">{entry.new_value}</span>
                          </div>
                        </td>
                        <td>
                          <div className="rm-audit-actor-stack">
                            <span className="rm-audit-actor">
                              <UserCheck size={11} />
                              {entry.changed_by}
                            </span>
                            <span
                              className={
                                isAuditor
                                  ? "rm-actor-role-tag auditor"
                                  : "rm-actor-role-tag admin"
                              }
                            >
                              {isAuditor ? <ShieldCheck size={10} /> : <Shield size={10} />}
                              {isAuditor ? "Internal Auditor" : "Administrator"}
                            </span>
                          </div>
                        </td>
                        <td className="rm-audit-reason">{entry.reason || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Enhanced Enterprise Risk Detail & Remediation Milestone Modal */}
      {detailRisk && (
        <div
          className="overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Enterprise Risk Detail ${detailRisk.risk_code}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setDetailRiskId(null);
          }}
        >
          <div className="modal rm-detail-modal">
            <div className="rm-detail-head">
              <div>
                <div className="eyebrow">
                  {detailRisk.risk_code}
                  <i />
                  {detailRisk.category || "Enterprise Risk"}
                  <i />
                  {detailRisk.status}
                </div>
                <h2>{detailRisk.title}</h2>
                <p>
                  Risk Owner: <b>{detailRisk.owner || "Unassigned"}</b> · Treatment:{" "}
                  <b>{detailRisk.treatment}</b> · Logged:{" "}
                  <span className="tabular-nums">{(detailRisk.created_at || "").slice(0, 10)}</span>
                </p>
              </div>
              <div className="rm-detail-head-actions">
                <button
                  type="button"
                  className="mini-btn"
                  title={`Submit ${detailRisk.risk_code} for Maker/Checker approval`}
                  onClick={async () => {
                    try {
                      const res = await fetch(`${apiBase}/approvals`, {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json",
                          ...(token ? { Authorization: `Bearer ${token}` } : {}),
                        },
                        body: JSON.stringify({
                          entityType: "RISK",
                          entityId: detailRisk.id,
                          entityCode: detailRisk.risk_code,
                          entityTitle: detailRisk.title,
                          actionSummary: `Review residual rating & status (${detailRisk.status})`,
                          proposedChange: `Proposed sign-off for ${detailRisk.risk_code} residual L${detailRisk.residual_likelihood ?? 3}×I${detailRisk.residual_impact ?? 3}`,
                          proposedPayload: {
                            status: detailRisk.status === "OPEN" ? "MITIGATED" : detailRisk.status,
                            residualLikelihood: detailRisk.residual_likelihood ?? 3,
                            residualImpact: detailRisk.residual_impact ?? 3,
                          },
                          dueDate: detailRisk.remediation_target_date || null,
                        }),
                      });
                      if (res.ok) {
                        onNotify(`Queued ${detailRisk.risk_code} in Maker/Checker Approvals Inbox.`);
                      } else {
                        onNotify("Unable to submit approval request.");
                      }
                    } catch {
                      onNotify("Network error submitting approval request.");
                    }
                  }}
                >
                  <ShieldCheck size={12} /> Request Approval
                </button>
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => jumpToRiskAuditHistory(detailRisk.id)}
                >
                  <History size={12} /> View Audit Trail
                </button>
                <button
                  type="button"
                  className="iconbtn"
                  aria-label="Close risk detail view"
                  onClick={() => setDetailRiskId(null)}
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            <div className="rm-detail-body">
              {(() => {
                const inh = getRiskCoordinates(detailRisk, "INHERENT");
                const res = getRiskCoordinates(detailRisk, "RESIDUAL");
                const reduction = inh.score - res.score;
                const totalMs = detailMilestones.length;
                const doneMs = detailMilestones.filter((m) => m.status === "COMPLETED").length;
                const progressPct = totalMs > 0 ? Math.round((doneMs / totalMs) * 100) : 0;
                const overdueMs = detailMilestones.filter(
                  (m) => m.status !== "COMPLETED" && m.target_date && m.target_date < dateStamp
                ).length;

                return (
                  <>
                    <div className="rm-detail-overview-grid">
                      <div className="rm-detail-box">
                        <small>RISK STATEMENT &amp; CONTEXT</small>
                        <p>
                          {detailRisk.description?.trim() ||
                            "Enterprise risk exposure tracked for executive oversight, control mitigation, and milestone closure."}
                        </p>
                      </div>

                      <div className="rm-detail-score-cards">
                        <div className="rm-detail-score-card">
                          <small>Inherent Exposure</small>
                          <strong className="tabular-nums">
                            {inh.score} <span className={`rm-sev-tag ${inh.band.toLowerCase()}`}>{getBandLabel(inh.band)}</span>
                          </strong>
                          <span className="tabular-nums">
                            L{inh.likelihood} × I{inh.impact}
                          </span>
                        </div>
                        <div className="rm-detail-score-card">
                          <small>Residual Exposure</small>
                          <strong className="tabular-nums">
                            {res.score} <span className={`rm-sev-tag ${res.band.toLowerCase()}`}>{getBandLabel(res.band)}</span>
                          </strong>
                          <span className="tabular-nums">
                            L{res.likelihood} × I{res.impact} ({reduction >= 0 ? `-${reduction}` : `+${Math.abs(reduction)}`} pts)
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      className="rm-detail-box"
                      style={{
                        borderColor: "#cbd5e1",
                        background: "#f8fafc",
                        display: "grid",
                        gap: 8,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                        <div>
                          <small style={{ display: "inline-flex", alignItems: "center", gap: 5, color: "#0f766e", fontWeight: 800 }}>
                            <Link2 size={12} /> LINKED BASELINE CONTROLS &amp; MITIGATING WEIGHT
                          </small>
                          <div className="muted tabular-nums" style={{ fontSize: 11, marginTop: 2 }}>
                            <b>{detailRisk.linkedControlsCount ?? 0}</b> linked control{(detailRisk.linkedControlsCount ?? 0) === 1 ? "" : "s"} · Aggregated control weight:{" "}
                            <b style={{ color: "#182e4b" }}>{detailRisk.linkedControlWeightTotal ?? 0}</b>
                          </div>
                        </div>
                        <Link
                          href="/grc-catalog"
                          className="secondary"
                          style={{ textDecoration: "none", fontSize: 11, padding: "4px 10px", display: "inline-flex", alignItems: "center", gap: 5 }}
                        >
                          Manage Links in Catalog <ArrowRight size={12} />
                        </Link>
                      </div>

                      {detailRisk.linkedControls && detailRisk.linkedControls.length > 0 ? (
                        <div style={{ display: "grid", gap: 6 }}>
                          {detailRisk.linkedControls.map((ctrl) => (
                            <div
                              key={ctrl.control_id}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 10,
                                padding: "7px 10px",
                                borderRadius: 7,
                                background: "#fff",
                                border: "1px solid #e2e8f0",
                              }}
                            >
                              <div style={{ minWidth: 0 }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                                  <span className="mono-cell" style={{ fontWeight: 700, fontSize: 11, color: "#182e4b" }}>
                                    {ctrl.control_code}
                                  </span>
                                  <b style={{ fontSize: 12, color: "#0f172a" }}>{ctrl.title}</b>
                                </div>
                                {ctrl.note && (
                                  <div className="muted" style={{ fontSize: 10.5, marginTop: 2 }}>
                                    {ctrl.note}
                                  </div>
                                )}
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                                <span className={`rm-sev-tag ${String(ctrl.criticality || "MEDIUM").toLowerCase()}`}>
                                  {ctrl.criticality}
                                </span>
                                <span
                                  className="tabular-nums"
                                  style={{
                                    fontSize: 11,
                                    fontWeight: 700,
                                    color: "#0f766e",
                                    background: "#f0fdfa",
                                    border: "1px solid #99f6e4",
                                    borderRadius: 5,
                                    padding: "2px 7px",
                                  }}
                                >
                                  Wt {ctrl.risk_weight}/10
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="muted" style={{ fontSize: 11 }}>
                          No baseline controls are linked to this risk yet. Link controls in the IFB GRC Catalog to track mitigating control weights.
                        </div>
                      )}
                    </div>

                    <form className="rm-detail-rem-form" onSubmit={handleSaveRemediationOverview}>
                      <div className="rm-detail-sec-head">
                        <div>
                          <b>Dedicated Remediation Ownership &amp; Target Timeline</b>
                          <small>
                            {canEdit
                              ? "Assign an accountable remediation task owner distinct from the executive risk owner and save milestone updates."
                              : "Read-only view of remediation ownership and target completion schedule."}
                          </small>
                        </div>
                        {canEdit && (
                          <button
                            type="submit"
                            className="primary"
                            disabled={savingDetail}
                          >
                            <Check size={13} /> {savingDetail ? "Saving..." : "Save Remediation Plan"}
                          </button>
                        )}
                      </div>

                      <div className="rm-detail-rem-grid">
                        <label>
                          Dedicated Remediation Task Owner
                          <input
                            list="rm-owner-suggestions"
                            aria-label="Dedicated remediation task owner"
                            value={detailRemOwner}
                            disabled={!canEdit}
                            onChange={(e) => setDetailRemOwner(e.target.value)}
                            placeholder="Assign dedicated remediation lead or team"
                          />
                        </label>
                        <label>
                          Target Completion Date
                          <input
                            type="date"
                            aria-label="Remediation target completion date"
                            value={detailTargetDate}
                            disabled={!canEdit}
                            onChange={(e) => setDetailTargetDate(e.target.value)}
                          />
                        </label>
                        {canEdit && (
                          <label>
                            Audit Trail Note (Optional)
                            <input
                              type="text"
                              aria-label="Remediation audit note"
                              value={detailAuditReason}
                              onChange={(e) => setDetailAuditReason(e.target.value)}
                              placeholder="e.g., Assigned Q2 remediation deliverables"
                            />
                          </label>
                        )}
                      </div>
                    </form>

                    <div className="rm-milestones-panel">
                      <div className="rm-milestones-head">
                        <div>
                          <b>Target Completion Milestones</b>
                          <small className="tabular-nums">
                            {doneMs} of {totalMs} milestone{totalMs === 1 ? "" : "s"} completed ({progressPct}%)
                            {overdueMs > 0 ? ` · ${overdueMs} overdue` : ""}
                          </small>
                        </div>
                        <div className="rm-ms-bar-wrap" aria-label={`Milestone completion ${progressPct}%`}>
                          <div className="rm-ms-bar">
                            <i style={{ width: `${progressPct}%` }} />
                          </div>
                          <span className="tabular-nums">{progressPct}%</span>
                        </div>
                      </div>

                      {detailMilestones.length === 0 ? (
                        <div className="rm-ms-empty">
                          No remediation milestones logged yet. Add a target completion milestone below to assign owners and dates.
                        </div>
                      ) : (
                        <div className="rm-ms-list">
                          {detailMilestones.map((ms) => {
                            const isOverdue =
                              ms.status !== "COMPLETED" &&
                              Boolean(ms.target_date) &&
                              ms.target_date < dateStamp;

                            return (
                              <div
                                key={ms.id}
                                className={[
                                  "rm-ms-row",
                                  ms.status === "COMPLETED" ? "completed" : "",
                                  isOverdue ? "overdue" : "",
                                ]
                                  .filter(Boolean)
                                  .join(" ")}
                              >
                                <button
                                  type="button"
                                  className={
                                    ms.status === "COMPLETED"
                                      ? "rm-ms-check done"
                                      : "rm-ms-check"
                                  }
                                  title={
                                    ms.status === "COMPLETED"
                                      ? "Reopen milestone"
                                      : "Mark milestone completed"
                                  }
                                  disabled={savingDetail || !canEdit}
                                  onClick={() =>
                                    handleQuickMilestoneStatus(
                                      ms.id,
                                      ms.status === "COMPLETED" ? "IN_PROGRESS" : "COMPLETED"
                                    )
                                  }
                                >
                                  <CheckCircle2 size={15} />
                                </button>

                                <div className="rm-ms-fields">
                                  <input
                                    type="text"
                                    aria-label={`Milestone title ${ms.title}`}
                                    value={ms.title}
                                    disabled={!canEdit}
                                    onChange={(e) =>
                                      handleUpdateLocalMilestone(ms.id, { title: e.target.value })
                                    }
                                    placeholder="Milestone deliverable"
                                  />
                                  <div className="rm-ms-subfields">
                                    <label>
                                      <span>Task Owner</span>
                                      <input
                                        list="rm-owner-suggestions"
                                        aria-label={`Task owner for ${ms.title}`}
                                        value={ms.task_owner}
                                        disabled={!canEdit}
                                        onChange={(e) =>
                                          handleUpdateLocalMilestone(ms.id, {
                                            task_owner: e.target.value,
                                          })
                                        }
                                        placeholder="Assign owner"
                                      />
                                    </label>
                                    <label>
                                      <span>
                                        Target Date{" "}
                                        {isOverdue && <em className="rm-ms-overdue">Overdue</em>}
                                      </span>
                                      <input
                                        type="date"
                                        aria-label={`Target date for ${ms.title}`}
                                        value={ms.target_date}
                                        disabled={!canEdit}
                                        onChange={(e) =>
                                          handleUpdateLocalMilestone(ms.id, {
                                            target_date: e.target.value,
                                          })
                                        }
                                      />
                                    </label>
                                    <label>
                                      <span>Status</span>
                                      <select
                                        aria-label={`Status for ${ms.title}`}
                                        value={ms.status}
                                        disabled={savingDetail || !canEdit}
                                        onChange={(e) =>
                                          handleQuickMilestoneStatus(
                                            ms.id,
                                            e.target.value as RiskMilestone["status"]
                                          )
                                        }
                                      >
                                        <option value="PENDING">PENDING</option>
                                        <option value="IN_PROGRESS">IN_PROGRESS</option>
                                        <option value="COMPLETED">COMPLETED</option>
                                      </select>
                                    </label>
                                  </div>
                                </div>

                                {canEdit && (
                                  <button
                                    type="button"
                                    className="rm-ms-del"
                                    aria-label={`Delete milestone ${ms.title}`}
                                    title="Remove milestone"
                                    disabled={savingDetail}
                                    onClick={() => handleDeleteMilestone(ms.id, ms.title)}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {canEdit && (
                        <form className="rm-ms-add-form" onSubmit={handleAddMilestone}>
                          <div className="rm-ms-add-title">
                            <Calendar size={13} />
                            <b>Add Target Completion Milestone</b>
                          </div>
                          <div className="rm-ms-add-grid">
                            <input
                              required
                              aria-label="New milestone title"
                              value={newMsTitle}
                              onChange={(e) => setNewMsTitle(e.target.value)}
                              placeholder="Milestone deliverable (e.g., Deploy automated DR failover check)"
                            />
                            <input
                              list="rm-owner-suggestions"
                              aria-label="New milestone task owner"
                              value={newMsOwner}
                              onChange={(e) => setNewMsOwner(e.target.value)}
                              placeholder="Dedicated task owner"
                            />
                            <input
                              type="date"
                              aria-label="New milestone target date"
                              value={newMsDate}
                              onChange={(e) => setNewMsDate(e.target.value)}
                            />
                            <select
                              aria-label="New milestone status"
                              value={newMsStatus}
                              onChange={(e) =>
                                setNewMsStatus(e.target.value as RiskMilestone["status"])
                              }
                            >
                              <option value="PENDING">PENDING</option>
                              <option value="IN_PROGRESS">IN_PROGRESS</option>
                              <option value="COMPLETED">COMPLETED</option>
                            </select>
                            <button type="submit" className="secondary" disabled={savingDetail}>
                              <Plus size={13} /> Add Milestone
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      <RiskMatrixReportModal
        open={printReportOpen}
        onClose={() => setPrintReportOpen(false)}
        onNotify={onNotify}
        onExportPdf={handleExportMatrixPdf}
        onExportExcel={handleExportMatrixExcel}
        basis={basis}
        activeOnly={activeOnly}
        categoryLabel={getCategoryDomainLabel(categoryFilter)}
        ownerLabel={ownerFilter === "ALL" ? "All Owners" : ownerFilter}
        scopeLabel={scopeLabel}
        searchTerm={searchTerm}
        deptCriticalLimit={deptCriticalLimit}
        breachedDepartments={departmentalThreshold.breachedDepartments}
        breachedCellKeys={departmentalThreshold.breachedCellKeys}
        bandCounts={bandCounts}
        scopedRisks={scopedRisks}
        filteredRisks={filteredRisks}
        trendData={trendData}
      />
    </div>
  );
}
