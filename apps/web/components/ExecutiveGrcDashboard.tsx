"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Download,
  FolderOpen,
  Layers,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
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
  Pie,
  PieChart,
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
  data: ExecutiveDashboardData | null;
  loading: boolean;
  filters: DashboardFilters;
  onFiltersChange: (next: DashboardFilters) => void;
  onNavigateModule: (moduleKey: string) => void;
}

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
  data,
  loading,
  filters,
  onFiltersChange,
  onNavigateModule,
}: ExecutiveGrcDashboardProps) {
  const router = useRouter();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [showOperatingModel, setShowOperatingModel] = useState(false);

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

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            className="dash-reset-btn"
            onClick={handleExportBriefCsv}
            title="Download Executive GRC Brief as CSV"
            style={{ background: "rgba(255,255,255,0.14)", borderColor: "rgba(255,255,255,0.28)" }}
          >
            <Download size={13} /> Export Brief CSV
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

      {/* 6-Card KPI Strip matching the attached GRC Dashboard layout */}
      <div className="dash-kpi-strip">
        <button
          type="button"
          className="dash-kpi-card kpi-blue"
          onClick={() => onNavigateModule("Enterprise Risk")}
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
          onClick={() => onNavigateModule("Enterprise Risk")}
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
          onClick={() => onNavigateModule("Findings Register")}
        >
          <span className="dash-kpi-icon amber">
            <FolderOpen size={18} />
          </span>
          <small>Open Issues</small>
          <strong className="tabular-nums">{loading ? "—" : kpis.openIssues}</strong>
        </button>

        <Link href="/grc-catalog" className="dash-kpi-card kpi-green">
          <span className="dash-kpi-icon green">
            <CheckCircle2 size={18} />
          </span>
          <small>Control Effectiveness</small>
          <strong className="tabular-nums">
            {loading ? "—" : `${kpis.controlEffectivenessPct}%`}
          </strong>
        </Link>

        <button
          type="button"
          className="dash-kpi-card kpi-indigo"
          onClick={() => onNavigateModule("NBE Audit Checklist")}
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
          onClick={() => onNavigateModule("NBE Follow-up Tracker")}
        >
          <span className="dash-kpi-icon rose">
            <CalendarClock size={18} />
          </span>
          <small>Overdue Actions</small>
          <strong className="tabular-nums">{loading ? "—" : kpis.overdueActions}</strong>
        </button>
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
                  <th>Due Date</th>
                  <th>Priority</th>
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
                  return (
                    <tr
                      key={issue?.issueId || idx}
                      onClick={() =>
                        onNavigateModule(
                          issue?.source === "Audit Finding" ? "Findings Register" : "Workflow Center"
                        )
                      }
                      style={{ cursor: "pointer" }}
                    >
                      <td className="mono-cell tabular-nums">{issue?.issueId || `GRC-${idx + 1}`}</td>
                      <td>
                        <b className="dash-issue-desc">{issue?.description || "Untitled issue"}</b>
                      </td>
                      <td>{issue?.owner || "Unassigned"}</td>
                      <td className="tabular-nums">{issue?.dueDate || "—"}</td>
                      <td>
                        <span className={`priority ${prioClass}`}>{prioText}</span>
                      </td>
                    </tr>
                  );
                })}
                {(!data?.topOpenIssues || data.topOpenIssues.length === 0) && (
                  <tr>
                    <td colSpan={5} className="empty">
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

          <div
            className="tabular-nums"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              gap: 8,
              padding: "9px 10px",
              borderRadius: 9,
              background: "#f4f8fc",
              border: "1px solid #e2e8f0",
              marginTop: 8,
            }}
          >
            <div style={{ textAlign: "center" }}>
              <b style={{ display: "block", fontSize: 14, color: "#0f766e" }}>
                {data?.catalogSummary?.weightedCoveragePct ?? 0}%
              </b>
              <small style={{ display: "block", fontSize: 9, color: "#475569" }}>
                Weighted Coverage
              </small>
            </div>
            <div style={{ textAlign: "center" }}>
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
            <div style={{ textAlign: "center" }}>
              <b style={{ display: "block", fontSize: 14, color: "#b91c1c" }}>
                {data?.catalogSummary?.highWeightCriticalCount ?? 0}
              </b>
              <small style={{ display: "block", fontSize: 9, color: "#475569" }}>
                High-Wt Critical (&ge;8)
              </small>
            </div>
            <div style={{ textAlign: "center" }}>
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
                Cybersecurity Landscape 2027 &amp; Technology IT GRC 360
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
                IT GRC 360 <ArrowRight size={13} />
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
              <div
                key={label}
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: 10,
                  padding: "10px 12px",
                }}
              >
                <small style={{ color: "rgba(203,213,225,0.85)", fontSize: 10, fontWeight: 700, textTransform: "uppercase" }}>
                  {label}
                </small>
                <div style={{ fontSize: 20, fontWeight: 800, color, marginTop: 2 }}>{val}</div>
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
    </section>
  );
}
