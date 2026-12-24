"use client";

import { useSyncExternalStore } from "react";
import { Download, FileText, Printer, ShieldAlert, X } from "lucide-react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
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
