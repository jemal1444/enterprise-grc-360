"use client";

import { Activity, Check, Download, SlidersHorizontal, X } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface KriTrendRow {
  month: string;
  kriRiskExposure: number;
  controlEffectiveness: number;
  complianceRate: number;
  highRiskCount: number;
  overdueCount: number;
}

export interface KriDeltaSummary {
  latestExposure: number;
  exposureDelta: number;
  latestControl: number;
  controlDelta: number;
  latestCompliance: number;
  complianceDelta: number;
  latestHighRisk: number;
  latestOverdue: number;
  overdueDelta: number;
}

interface HistoricalKriTrendChartProps {
  rows: KriTrendRow[];
  deltas: KriDeltaSummary | null;
  loading: boolean;
  isClient: boolean;
  viewMode: "rates" | "counts";
  onViewModeChange: (mode: "rates" | "counts") => void;
  showThresholdEditor: boolean;
  onToggleThresholdEditor: () => void;
  onCloseThresholdEditor: () => void;
  riskExposureLimit: number;
  controlTargetPct: number;
  draftExposureLimit: string;
  draftControlTarget: string;
  onDraftExposureLimitChange: (value: string) => void;
  onDraftControlTargetChange: (value: string) => void;
  canEditThresholds: boolean;
  savingThresholds: boolean;
  onSaveThresholds: () => void;
  onResetThresholds: () => void;
  onExportCsv: () => void;
  onSelectMonth: (row: KriTrendRow, mode: "rates" | "counts") => void;
}

export default function HistoricalKriTrendChart({
  rows,
  deltas,
  loading,
  isClient,
  viewMode,
  onViewModeChange,
  showThresholdEditor,
  onToggleThresholdEditor,
  onCloseThresholdEditor,
  riskExposureLimit,
  controlTargetPct,
  draftExposureLimit,
  draftControlTarget,
  onDraftExposureLimitChange,
  onDraftControlTargetChange,
  canEditThresholds,
  savingThresholds,
  onSaveThresholds,
  onResetThresholds,
  onExportCsv,
  onSelectMonth,
}: HistoricalKriTrendChartProps) {
  return (
    <div className="panel dash-kri-trend-card" aria-label="12-month KRI historical trend">
      <div className="dash-card-head dash-kri-trend-head">
        <div className="dash-kri-title-block">
          <span className="panel-icon dash-kri-title-icon">
            <Activity size={16} />
          </span>
          <div>
            <h3>12-Month Historical KRI &amp; Compliance Trend</h3>
            <small>
              Rolling annual compliance, control effectiveness, risk exposure, and overdue escalation trajectory
            </small>
          </div>
        </div>

        <div className="dash-kri-controls">
          <div className="segmented-control" role="tablist" aria-label="KRI trend metric view">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "rates"}
              className={viewMode === "rates" ? "seg-btn active" : "seg-btn"}
              onClick={() => onViewModeChange("rates")}
            >
              Exposure &amp; Effectiveness (%)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "counts"}
              className={viewMode === "counts" ? "seg-btn active" : "seg-btn"}
              onClick={() => onViewModeChange("counts")}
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
            onClick={onToggleThresholdEditor}
            title="Configure Risk Exposure & Control Effectiveness appetite lines"
            aria-expanded={showThresholdEditor}
          >
            <SlidersHorizontal size={13} /> Thresholds
          </button>
          {rows.length > 0 && (
            <button
              type="button"
              className="secondary dash-kri-export-btn"
              onClick={onExportCsv}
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
                onChange={(e) => onDraftExposureLimitChange(e.target.value)}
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
                onChange={(e) => onDraftControlTargetChange(e.target.value)}
              />
            </label>
            <div className="kri-thresh-actions">
              {canEditThresholds ? (
                <>
                  <button
                    type="button"
                    className="primary"
                    disabled={savingThresholds}
                    onClick={onSaveThresholds}
                  >
                    <Check size={13} /> {savingThresholds ? "Saving..." : "Apply"}
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    disabled={savingThresholds}
                    onClick={onResetThresholds}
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
                onClick={onCloseThresholdEditor}
                aria-label="Close threshold editor"
              >
                <X size={13} />
              </button>
            </div>
          </div>
        </div>
      )}

      {deltas && (
        <div className="dash-kri-summary-strip tabular-nums">
          <div className="dash-kri-pill tone-blue">
            <span>Risk Exposure Index</span>
            <b>{deltas.latestExposure}</b>
            <em className={deltas.exposureDelta <= 0 ? "good" : "warn"}>
              {deltas.exposureDelta > 0 ? `+${deltas.exposureDelta}` : deltas.exposureDelta} vs Jan
            </em>
          </div>
          <div className="dash-kri-pill tone-green">
            <span>Control Effectiveness</span>
            <b>{deltas.latestControl}%</b>
            <em className={deltas.controlDelta >= 0 ? "good" : "warn"}>
              {deltas.controlDelta >= 0 ? `+${deltas.controlDelta}` : deltas.controlDelta}% vs Jan
            </em>
          </div>
          <div className="dash-kri-pill tone-indigo">
            <span>Compliance Rate</span>
            <b>{deltas.latestCompliance}%</b>
            <em className={deltas.complianceDelta >= 0 ? "good" : "warn"}>
              {deltas.complianceDelta >= 0 ? `+${deltas.complianceDelta}` : deltas.complianceDelta}% vs Jan
            </em>
          </div>
          <div className="dash-kri-pill tone-rose">
            <span>High Risks / Overdue</span>
            <b>
              {deltas.latestHighRisk} / {deltas.latestOverdue}
            </b>
            <em className={deltas.overdueDelta <= 0 ? "good" : "warn"}>
              {deltas.overdueDelta > 0 ? `+${deltas.overdueDelta}` : deltas.overdueDelta} overdue vs Jan
            </em>
          </div>
        </div>
      )}

      <div className="chart-box dash-kri-chart-box">
        {!isClient || loading ? (
          <div className="chart-skeleton" style={{ height: 225 }} />
        ) : rows.length === 0 ? (
          <div className="empty" style={{ padding: "24px 12px" }}>
            <b>No 12-month KRI history available for the active filter selection</b>
            <small>Reset dashboard filters to view the full annual KRI trend.</small>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={225}>
            {viewMode === "rates" ? (
              <LineChart
                data={rows}
                margin={{ top: 10, right: 18, left: -12, bottom: 2 }}
                onClick={(state) => {
                  const label = state?.activeLabel;
                  if (!label) return;
                  const row = rows.find((r) => r.month === String(label));
                  if (row) onSelectMonth(row, "rates");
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
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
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
                  stroke="#059669"
                  strokeDasharray="4 4"
                  label={{
                    value: `Control Target (${controlTargetPct}%)`,
                    position: "insideBottomRight",
                    fill: "#047857",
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
                  stroke="#059669"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#fff", stroke: "#059669", strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: "#059669", stroke: "#fff", strokeWidth: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey="complianceRate"
                  name="Compliance Rate"
                  stroke="#0a4dc2"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#fff", stroke: "#0a4dc2", strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: "#0a4dc2", stroke: "#fff", strokeWidth: 2 }}
                />
              </LineChart>
            ) : (
              <LineChart
                data={rows}
                margin={{ top: 10, right: 18, left: -12, bottom: 2 }}
                onClick={(state) => {
                  const label = state?.activeLabel;
                  if (!label) return;
                  const row = rows.find((r) => r.month === String(label));
                  if (row) onSelectMonth(row, "counts");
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
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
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
  );
}
