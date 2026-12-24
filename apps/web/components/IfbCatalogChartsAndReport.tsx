"use client";

import { useState, useSyncExternalStore } from "react";
import {
  BarChart3,
  Download,
  FileText,
  PieChart as PieChartIcon,
  Printer,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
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

export interface DomainScoreChartRow {
  code: string;
  name: string;
  controlCount: number;
  totalRiskWeight: number;
  approvedRiskWeight: number;
  avgRiskWeight: number;
  weightedCoveragePct: number;
  unmappedCount: number;
  isIfb?: boolean;
}

export interface BoardReportCriticalControl {
  control_code: string;
  title: string;
  domain: string;
  owner: string | null;
  criticality: string;
  riskWeight: number;
  mappedCount: number;
  linkedCount: number;
}

const emptySubscribe = () => () => {};

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}

export function downloadCsvFile(filename: string, headers: string[], rows: unknown[][]) {
  const csv = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function DomainRiskScoreChart({
  rows,
  onSelectDomain,
}: {
  rows: DomainScoreChartRow[];
  onSelectDomain?: (code: string) => void;
}) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  return (
    <div className="cat-chart-card">
      <div className="cat-filter-toolbar">
        <div>
          <h3 style={{ margin: 0, fontSize: 13, color: "#182e4b" }}>
            Weighted Domain Risk Exposure vs. Approved Assurance
          </h3>
          <small className="muted">
            Aggregated 1–10 risk weights per domain compared with approved framework-mapped weight
            and weighted coverage percentage.
          </small>
        </div>
      </div>

      <div style={{ width: "100%", height: 270 }}>
        {isClient ? (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={rows}
              margin={{ top: 10, right: 18, left: -10, bottom: 8 }}
              onClick={(state) => {
                if (onSelectDomain && state && typeof state.activeLabel === "string") {
                  onSelectDomain(state.activeLabel);
                }
              }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f5" />
              <XAxis
                dataKey="code"
                tick={{ fontSize: 10, fill: "#475569", fontWeight: 700 }}
                axisLine={{ stroke: "#e2e8f0" }}
                tickLine={false}
              />
              <YAxis
                yAxisId="weight"
                allowDecimals={false}
                tick={{ fontSize: 10, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="pct"
                orientation="right"
                domain={[0, 100]}
                unit="%"
                tick={{ fontSize: 10, fill: "#0f766e" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  fontSize: 11,
                  boxShadow: "0 10px 24px rgba(15, 23, 42, 0.08)",
                }}
                formatter={(val, name) => {
                  if (name === "Weighted Coverage (%)") return [`${val}%`, name];
                  return [val, name];
                }}
              />
              <Legend wrapperStyle={{ fontSize: 10, paddingTop: 4 }} />
              <Bar
                yAxisId="weight"
                dataKey="totalRiskWeight"
                name="Total Risk Weight"
                fill="#182e4b"
                radius={[4, 4, 0, 0]}
                barSize={16}
                style={{ cursor: onSelectDomain ? "pointer" : "default" }}
              />
              <Bar
                yAxisId="weight"
                dataKey="approvedRiskWeight"
                name="Approved Mapped Weight"
                fill="#16a34a"
                radius={[4, 4, 0, 0]}
                barSize={16}
                style={{ cursor: onSelectDomain ? "pointer" : "default" }}
              />
              <Line
                yAxisId="pct"
                type="monotone"
                dataKey="weightedCoveragePct"
                name="Weighted Coverage (%)"
                stroke="#0f766e"
                strokeWidth={2}
                dot={{ r: 3, fill: "#0f766e", stroke: "#fff", strokeWidth: 1.5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <div className="chart-skeleton" />
        )}
      </div>
    </div>
  );
}

export interface RiskWeightDistributionRow {
  weight: number;
  label: string;
  count: number;
  pct: number;
  band: "Low" | "Moderate" | "High" | "Critical";
  color: string;
}

function getRiskWeightBandColor(weight: number): {
  band: RiskWeightDistributionRow["band"];
  color: string;
} {
  if (weight >= 9) return { band: "Critical", color: "#dc2626" };
  if (weight >= 7) return { band: "High", color: "#d97706" };
  if (weight >= 4) return { band: "Moderate", color: "#2563eb" };
  return { band: "Low", color: "#0f766e" };
}

export function RiskWeightDistributionChart({
  rows,
  activeWeight,
  scopeLabel,
  onSelectWeight,
}: {
  rows: RiskWeightDistributionRow[];
  activeWeight: number | null;
  scopeLabel?: string;
  onSelectWeight?: (weight: number) => void;
}) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const totalControls = rows.reduce((sum, r) => sum + r.count, 0);
  const weightedSum = rows.reduce((sum, r) => sum + r.weight * r.count, 0);
  const avgWeight = totalControls > 0 ? (weightedSum / totalControls).toFixed(1) : "0.0";
  const highCriticalCount = rows
    .filter((r) => r.weight >= 7)
    .reduce((sum, r) => sum + r.count, 0);

  return (
    <div className="cat-chart-card" style={{ marginBottom: 10 }}>
      <div
        className="cat-filter-toolbar"
        style={{ gap: 10, alignItems: "flex-start", flexWrap: "wrap" }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: 13, color: "#182e4b" }}>
            Risk Weight Distribution Across Baseline Controls (1–10)
          </h3>
          <small className="muted">
            {scopeLabel
              ? `Showing distribution for ${scopeLabel}. Click any bar to filter the table by exact risk weight.`
              : "Click any bar to filter the table by exact risk weight score."}
          </small>
        </div>
        <div
          className="tabular-nums"
          style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: 11 }}
        >
          <span
            style={{
              background: "#f1f5f9",
              border: "1px solid #e2e8f0",
              borderRadius: 6,
              padding: "3px 8px",
              color: "#1e293b",
              fontWeight: 700,
            }}
          >
            Avg Weight: {avgWeight} / 10
          </span>
          <span
            style={{
              background: "#fef2f2",
              border: "1px solid #fecaca",
              borderRadius: 6,
              padding: "3px 8px",
              color: "#991b1b",
              fontWeight: 700,
            }}
          >
            High / Critical (7–10): {highCriticalCount}
          </span>
          {activeWeight !== null && onSelectWeight && (
            <button
              type="button"
              className="mini-btn"
              onClick={() => onSelectWeight(activeWeight)}
              style={{ fontSize: 10.5 }}
            >
              Clear W{activeWeight}
            </button>
          )}
        </div>
      </div>

      <div style={{ width: "100%", height: 190 }}>
        {isClient ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows}
              margin={{ top: 10, right: 12, left: -18, bottom: 2 }}
              onClick={(state) => {
                if (!onSelectWeight || !state) return;
                const rawLabel = state.activeLabel;
                const parsed =
                  typeof rawLabel === "string"
                    ? Number(rawLabel.replace(/^W/i, ""))
                    : Number(rawLabel);
                if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 10) {
                  onSelectWeight(parsed);
                }
              }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f5" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10.5, fill: "#475569", fontWeight: 700 }}
                axisLine={{ stroke: "#e2e8f0" }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 10, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(24, 46, 75, 0.06)" }}
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  fontSize: 11.5,
                  boxShadow: "0 10px 24px rgba(15, 23, 42, 0.08)",
                }}
                formatter={(val, _name, item) => {
                  const row = item?.payload as RiskWeightDistributionRow | undefined;
                  const share = row ? ` (${row.pct}%) · ${row.band} Risk` : "";
                  return [`${val} control${Number(val) === 1 ? "" : "s"}${share}`, "Controls"];
                }}
                labelFormatter={(label) => `Risk Weight ${String(label).replace(/^W/, "")} / 10`}
              />
              <Bar
                dataKey="count"
                name="Baseline Controls"
                radius={[5, 5, 0, 0]}
                maxBarSize={42}
                animationDuration={420}
                style={{ cursor: onSelectWeight ? "pointer" : "default" }}
              >
                {rows.map((entry) => {
                  const dimmed = activeWeight !== null && activeWeight !== entry.weight;
                  const isSelected = activeWeight === entry.weight;
                  return (
                    <Cell
                      key={`cell-${entry.weight}`}
                      fill={entry.color || getRiskWeightBandColor(entry.weight).color}
                      fillOpacity={dimmed ? 0.28 : 1}
                      stroke={isSelected ? "#0f172a" : "none"}
                      strokeWidth={isSelected ? 1.5 : 0}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="chart-skeleton" style={{ height: 190 }} />
        )}
      </div>

      <div
        style={{
          display: "flex",
          gap: 14,
          flexWrap: "wrap",
          fontSize: 10.5,
          color: "#475569",
          marginTop: 6,
        }}
      >
        {[
          { label: "Low (1–3)", color: "#0f766e" },
          { label: "Moderate (4–6)", color: "#2563eb" },
          { label: "High (7–8)", color: "#d97706" },
          { label: "Critical (9–10)", color: "#dc2626" },
        ].map((band) => (
          <span key={band.label} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: 2,
                background: band.color,
                display: "inline-block",
              }}
            />
            {band.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export interface DomainDistributionRow {
  code: string;
  name: string;
  controlCount: number;
  shariahCount: number;
  pct: number;
  isIfb: boolean;
  color: string;
}

export function IslamicDomainDistributionChart({
  rows,
  activeDomain,
  scopeLabel,
  onSelectDomain,
}: {
  rows: DomainDistributionRow[];
  activeDomain: string;
  scopeLabel?: string;
  onSelectDomain?: (code: string) => void;
}) {
  const [chartMode, setChartMode] = useState<"bar" | "donut">("bar");
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const visibleRows = rows.filter((r) => r.controlCount > 0);
  const totalControls = rows.reduce((sum, r) => sum + r.controlCount, 0);
  const ifbControls = rows.filter((r) => r.isIfb).reduce((sum, r) => sum + r.controlCount, 0);
  const shariahControls = rows.reduce((sum, r) => sum + r.shariahCount, 0);
  const activeRow =
    activeDomain && activeDomain !== "ALL"
      ? rows.find((r) => r.code === activeDomain) || null
      : null;

  return (
    <div className="cat-chart-card">
      <div
        className="cat-filter-toolbar"
        style={{ gap: 10, alignItems: "flex-start", flexWrap: "wrap" }}
      >
        <div style={{ minWidth: 220, flex: 1 }}>
          <h3 style={{ margin: 0, fontSize: 13, color: "#182e4b" }}>
            Control Distribution by Islamic Finance Regulatory Domain
          </h3>
          <small className="muted">
            {scopeLabel
              ? `Scoped to ${scopeLabel}. Click any ${chartMode === "bar" ? "bar" : "slice"} to filter controls by domain.`
              : `Visualize IFB-specific vs. core banking domains. Click any ${chartMode === "bar" ? "bar" : "slice"} to filter by domain.`}
          </small>
        </div>

        <div
          className="tabular-nums"
          style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", fontSize: 10.5 }}
        >
          <span
            style={{
              background: "#f0fdfa",
              border: "1px solid #99f6e4",
              borderRadius: 6,
              padding: "3px 7px",
              color: "#0f766e",
              fontWeight: 700,
            }}
          >
            IFB: {ifbControls}
          </span>
          <span
            style={{
              background: "#eff6ff",
              border: "1px solid #bfdbfe",
              borderRadius: 6,
              padding: "3px 7px",
              color: "#1d4ed8",
              fontWeight: 700,
            }}
          >
            Shariah: {shariahControls}
          </span>
          <div className="cat-chart-mode-toggle" role="group" aria-label="Chart view mode">
            <button
              type="button"
              className={`cat-chart-mode-btn${chartMode === "bar" ? " active" : ""}`}
              onClick={() => setChartMode("bar")}
              aria-pressed={chartMode === "bar"}
            >
              <BarChart3 size={12} /> Bar
            </button>
            <button
              type="button"
              className={`cat-chart-mode-btn${chartMode === "donut" ? " active" : ""}`}
              onClick={() => setChartMode("donut")}
              aria-pressed={chartMode === "donut"}
            >
              <PieChartIcon size={12} /> Donut
            </button>
          </div>
          {activeRow && onSelectDomain && (
            <button
              type="button"
              className="mini-btn"
              onClick={() => onSelectDomain(activeRow.code)}
              style={{ fontSize: 10.5 }}
            >
              Clear {activeRow.code}
            </button>
          )}
        </div>
      </div>

      {totalControls === 0 ? (
        <div
          style={{
            height: 210,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
            color: "#64748b",
            fontSize: 11.5,
            background: "#f8fafc",
            borderRadius: 8,
            border: "1px dashed #cbd5e1",
          }}
        >
          <b style={{ color: "#334155" }}>No controls match the active framework or filters</b>
          <small>Adjust or clear filters to visualize domain distribution.</small>
        </div>
      ) : chartMode === "bar" ? (
        <div style={{ width: "100%", height: 210 }}>
          {isClient ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={rows}
                margin={{ top: 10, right: 12, left: -18, bottom: 4 }}
                onClick={(state) => {
                  if (onSelectDomain && state && typeof state.activeLabel === "string") {
                    onSelectDomain(state.activeLabel);
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f5" />
                <XAxis
                  dataKey="code"
                  tick={{ fontSize: 9.5, fill: "#475569", fontWeight: 700 }}
                  axisLine={{ stroke: "#e2e8f0" }}
                  tickLine={false}
                  interval={0}
                  angle={-22}
                  textAnchor="end"
                  height={38}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "rgba(15, 118, 110, 0.06)" }}
                  contentStyle={{
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    fontSize: 11.5,
                    boxShadow: "0 10px 24px rgba(15, 23, 42, 0.08)",
                  }}
                  labelFormatter={(label) => {
                    const match = rows.find((r) => r.code === String(label));
                    return match ? `${match.code} — ${match.name}` : String(label);
                  }}
                  formatter={(val, _name, item) => {
                    const row = item?.payload as DomainDistributionRow | undefined;
                    if (!row) return [val, "Controls"];
                    const typeTag = row.isIfb ? "IFB-Specific" : "Core GRC";
                    return [
                      `${val} control${Number(val) === 1 ? "" : "s"} (${row.pct}%) · ${row.shariahCount} Shariah · ${typeTag}`,
                      "Distribution",
                    ];
                  }}
                />
                <Bar
                  dataKey="controlCount"
                  name="Controls"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={34}
                  animationDuration={420}
                  style={{ cursor: onSelectDomain ? "pointer" : "default" }}
                >
                  {rows.map((entry) => {
                    const isSelected = activeDomain === entry.code;
                    const dimmed = activeDomain !== "ALL" && !isSelected;
                    return (
                      <Cell
                        key={`dom-bar-${entry.code}`}
                        fill={entry.color}
                        fillOpacity={dimmed ? 0.28 : 1}
                        stroke={isSelected ? "#0f172a" : "none"}
                        strokeWidth={isSelected ? 1.5 : 0}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-skeleton" style={{ height: 210 }} />
          )}
        </div>
      ) : (
        <div className="cat-donut-wrap">
          {isClient ? (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={visibleRows}
                    dataKey="controlCount"
                    nameKey="code"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={84}
                    paddingAngle={2}
                    animationDuration={420}
                    onClick={(_data, index) => {
                      const target = visibleRows[index];
                      if (onSelectDomain && target) {
                        onSelectDomain(target.code);
                      }
                    }}
                    style={{ cursor: onSelectDomain ? "pointer" : "default" }}
                  >
                    {visibleRows.map((entry) => {
                      const isSelected = activeDomain === entry.code;
                      const dimmed = activeDomain !== "ALL" && !isSelected;
                      return (
                        <Cell
                          key={`dom-pie-${entry.code}`}
                          fill={entry.color}
                          fillOpacity={dimmed ? 0.28 : 1}
                          stroke={isSelected ? "#0f172a" : "#ffffff"}
                          strokeWidth={isSelected ? 2 : 1.5}
                        />
                      );
                    })}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid #e2e8f0",
                      fontSize: 11.5,
                      boxShadow: "0 10px 24px rgba(15, 23, 42, 0.08)",
                    }}
                    formatter={(val, _name, item) => {
                      const row = item?.payload as DomainDistributionRow | undefined;
                      if (!row) return [val, "Controls"];
                      const typeTag = row.isIfb ? "IFB-Specific" : "Core GRC";
                      return [
                        `${val} control${Number(val) === 1 ? "" : "s"} (${row.pct}%) · ${row.shariahCount} Shariah · ${typeTag}`,
                        `${row.code} — ${row.name}`,
                      ];
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="cat-donut-center tabular-nums">
                <strong>{activeRow ? activeRow.controlCount : totalControls}</strong>
                <span>{activeRow ? activeRow.code : "Controls"}</span>
              </div>
            </>
          ) : (
            <div className="chart-skeleton" style={{ height: 210 }} />
          )}
        </div>
      )}

      <div
        style={{
          display: "flex",
          gap: 14,
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: 10.5,
          color: "#475569",
          marginTop: 4,
        }}
      >
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: 2,
                background: "#0f766e",
                display: "inline-block",
              }}
            />
            IFB-Specific Domains
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: 2,
                background: "#182e4b",
                display: "inline-block",
              }}
            />
            Core Banking &amp; GRC Domains
          </span>
        </div>
        <span className="tabular-nums" style={{ color: "#64748b", fontWeight: 600 }}>
          {visibleRows.length} / {rows.length} active domains · {totalControls} total
        </span>
      </div>
    </div>
  );
}

interface CatalogBoardReportModalProps {
  open: boolean;
  onClose: () => void;
  totalControls: number;
  totalRiskWeight: number;
  avgRiskWeight: number;
  weightedCoveragePct: number;
  approvedCoveragePct: number;
  unmappedControls: number;
  traceabilityLinksCount: number;
  domainRows: DomainScoreChartRow[];
  criticalHighWeightControls: BoardReportCriticalControl[];
  governanceNotice: string;
  onExportScorecardCsv: () => void;
}

export function CatalogBoardReportModal({
  open,
  onClose,
  totalControls,
  totalRiskWeight,
  avgRiskWeight,
  weightedCoveragePct,
  approvedCoveragePct,
  unmappedControls,
  traceabilityLinksCount,
  domainRows,
  criticalHighWeightControls,
  governanceNotice,
  onExportScorecardCsv,
}: CatalogBoardReportModalProps) {
  if (!open) return null;

  const generatedDate = new Date().toISOString().slice(0, 10);

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="IFB GRC Board Report">
      <div className="modal cat-report-modal">
        <div className="modal-top cat-no-print">
          <div>
            <div className="eyebrow">BOARD-READY EXECUTIVE BRIEF · {generatedDate}</div>
            <h2>IFB GRC Control &amp; Risk-Weighted Scorecard</h2>
            <p>
              Consolidated control coverage, weighted risk scoring, and cross-module assurance
              summary ready for Board Risk &amp; Audit Committee distribution.
            </p>
          </div>
          <button type="button" className="iconbtn" onClick={onClose} aria-label="Close report">
            <X size={18} />
          </button>
        </div>

        <div className="cat-report-sheet">
          <div className="cat-report-kpis tabular-nums">
            <div>
              <small>Baseline Controls</small>
              <strong>{totalControls}</strong>
            </div>
            <div>
              <small>Total Risk Weight</small>
              <strong>{totalRiskWeight}</strong>
              <span>avg {avgRiskWeight} / 10</span>
            </div>
            <div>
              <small>Weighted Coverage</small>
              <strong>{weightedCoveragePct}%</strong>
              <span>{approvedCoveragePct}% unweighted</span>
            </div>
            <div>
              <small>Unmapped Controls</small>
              <strong>{unmappedControls}</strong>
            </div>
            <div>
              <small>Traceability Links</small>
              <strong>{traceabilityLinksCount}</strong>
              <span>Risks / Findings / Evidence</span>
            </div>
          </div>

          <div className="cat-report-section">
            <h3>
              <FileText size={14} /> Domain Risk-Weighted Scorecard (13 Domains)
            </h3>
            <div className="cat-table-wrap" style={{ maxHeight: 240 }}>
              <table className="cat-table" style={{ minWidth: 640 }}>
                <thead>
                  <tr>
                    <th>Domain</th>
                    <th>Controls</th>
                    <th>Total Risk Wt</th>
                    <th>Avg Wt</th>
                    <th>Approved Wt</th>
                    <th>Weighted Cov.</th>
                    <th>Unmapped</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {domainRows.map((d) => (
                    <tr key={d.code}>
                      <td>
                        <b>{d.code}</b> — {d.name}
                      </td>
                      <td>{d.controlCount}</td>
                      <td>{d.totalRiskWeight}</td>
                      <td>{d.avgRiskWeight} / 10</td>
                      <td>{d.approvedRiskWeight}</td>
                      <td>{d.weightedCoveragePct}%</td>
                      <td>{d.unmappedCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="cat-report-section">
            <h3>
              <ShieldAlert size={14} /> High-Weight Critical Controls (≥8 / 10) —{" "}
              {criticalHighWeightControls.length}
            </h3>
            {criticalHighWeightControls.length === 0 ? (
              <p className="muted" style={{ fontSize: 10 }}>
                No critical controls currently meet or exceed the 8/10 risk weight threshold.
              </p>
            ) : (
              <div className="cat-table-wrap" style={{ maxHeight: 210 }}>
                <table className="cat-table" style={{ minWidth: 640 }}>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Control</th>
                      <th>Domain</th>
                      <th>Owner</th>
                      <th>Weight</th>
                      <th>Mappings</th>
                      <th>Linked Records</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {criticalHighWeightControls.map((c) => (
                      <tr key={c.control_code}>
                        <td className="mono-cell">{c.control_code}</td>
                        <td>{c.title}</td>
                        <td>{c.domain}</td>
                        <td>{c.owner || "Unassigned"}</td>
                        <td>
                          <b style={{ color: "#b91c1c" }}>{c.riskWeight} / 10</b>
                        </td>
                        <td>{c.mappedCount}</td>
                        <td>{c.linkedCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="cat-report-disclaimer">{governanceNotice}</p>
        </div>

        <div className="actions cat-no-print">
          <button type="button" className="secondary" onClick={onExportScorecardCsv}>
            <Download size={14} /> Export Scorecard CSV
          </button>
          <button type="button" className="primary" onClick={() => window.print()}>
            <Printer size={14} /> Print / Save as PDF
          </button>
        </div>
      </div>
    </div>
  );
}
