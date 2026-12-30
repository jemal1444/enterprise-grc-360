"use client";

import { useEffect } from "react";
import { Printer, ShieldCheck, X } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardFilters, ExecutiveDashboardData } from "@/components/ExecutiveGrcDashboard";
import SlaBadge from "@/components/SlaBadge";

interface ExecutiveBriefPrintModalProps {
  open: boolean;
  data: ExecutiveDashboardData | null;
  filters: DashboardFilters;
  username: string;
  onClose: () => void;
}

export default function ExecutiveBriefPrintModal({
  open,
  data,
  filters,
  username,
  onClose,
}: ExecutiveBriefPrintModalProps) {
  useEffect(() => {
    if (!open) return;
    document.body.classList.add("printing-board-report");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.classList.remove("printing-board-report");
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || !data) return null;

  const generatedDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const kriRows = Array.isArray(data.kriTrend12m) ? data.kriTrend12m : [];

  return (
    <div
      className="report-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Printable Executive Board Summary"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="report-modal eb-modal">
        <div className="eb-toolbar no-print">
          <div>
            <b>One-Page Executive Board Summary</b>
            <small>Print-ready briefing formatted for A4 / Letter PDF export</small>
          </div>
          <div className="eb-toolbar-actions">
            <button type="button" className="primary" onClick={() => window.print()}>
              <Printer size={14} /> Print / Save PDF
            </button>
            <button type="button" className="secondary" onClick={onClose}>
              <X size={14} /> Close
            </button>
          </div>
        </div>

        <div className="report-preview-scroll">
          <article className="report-sheet eb-sheet">
            <div className="eb-banner">
              <div className="eb-brand">
                <span className="eb-shield">
                  <ShieldCheck size={20} />
                </span>
                <div>
                  <span className="eb-kicker">HIJRA BANK · TECHNOLOGY GRC</span>
                  <h1>Executive Assurance &amp; Risk Summary</h1>
                  <p>
                    Scope: Year {filters.year} · Category: {filters.category} · Dept: {filters.department} · Status: {filters.status}
                  </p>
                </div>
              </div>
              <div className="eb-meta tabular-nums">
                <div><span>Prepared</span><b>{generatedDate}</b></div>
                <div><span>Prepared By</span><b>{username}</b></div>
                <div><span>Classification</span><b>Board Confidential</b></div>
              </div>
            </div>

            <div className="eb-kpi-row tabular-nums">
              <div className="eb-kpi"><span>Total Risks</span><strong>{data.kpis.totalRisks}</strong></div>
              <div className="eb-kpi danger"><span>High / Critical</span><strong>{data.kpis.highRisks}</strong></div>
              <div className="eb-kpi warn"><span>Open Issues</span><strong>{data.kpis.openIssues}</strong></div>
              <div className="eb-kpi ok"><span>Control Eff.</span><strong>{data.kpis.controlEffectivenessPct}%</strong></div>
              <div className="eb-kpi indigo"><span>Compliance Gaps</span><strong>{data.kpis.complianceGaps}</strong></div>
              <div className="eb-kpi danger"><span>Overdue Actions</span><strong>{data.kpis.overdueActions}</strong></div>
            </div>

            <div className="eb-two-col">
              <div className="eb-card">
                <h3>12-Month KRI Trajectory</h3>
                <div style={{ width: "100%", height: 170 }}>
                  {kriRows.length > 0 ? (
                    <ResponsiveContainer width="100%" height={170}>
                      <LineChart data={kriRows} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="month" tick={{ fontSize: 9, fill: "#475569" }} tickLine={false} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 9, fill: "#475569" }} tickLine={false} />
                        <Line type="monotone" dataKey="kriRiskExposure" stroke="#dc2626" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="controlEffectiveness" stroke="#16a34a" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="complianceRate" stroke="#0a46c6" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="eb-empty">No KRI series available for active filter.</div>
                  )}
                </div>
                <div className="eb-legend">
                  <span><i style={{ background: "#dc2626" }} /> Risk Exposure</span>
                  <span><i style={{ background: "#16a34a" }} /> Control Effectiveness</span>
                  <span><i style={{ background: "#0a46c6" }} /> Compliance Rate</span>
                </div>
              </div>

              <div className="eb-card">
                <h3>Compliance by Department</h3>
                <div className="eb-dept-list tabular-nums">
                  {(data.complianceByDepartment || []).map((d) => (
                    <div key={d.department} className="eb-dept-item">
                      <span>{d.department}</span>
                      <div className="eb-dept-bar">
                        <i style={{ width: `${d.score}%`, background: d.color }} />
                      </div>
                      <b>{d.score}%</b>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="eb-card">
              <h3>Top Priority Open Issues &amp; SLA Status</h3>
              <table className="eb-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Description</th>
                    <th>Owner</th>
                    <th>Priority</th>
                    <th>Due Date</th>
                    <th>SLA Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.topOpenIssues || []).slice(0, 5).map((issue) => (
                    <tr key={issue.issueId}>
                      <td className="mono-cell tabular-nums">{issue.issueId}</td>
                      <td><b>{issue.description}</b></td>
                      <td>{issue.owner}</td>
                      <td>{issue.priority}</td>
                      <td className="tabular-nums">{issue.dueDate}</td>
                      <td><SlaBadge dueDate={issue.dueDate} status={issue.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="eb-signoff">
              <div>
                <span>Chief Information Security &amp; Risk Officer</span>
                <div className="eb-sig-line" />
              </div>
              <div>
                <span>Head of Internal Audit</span>
                <div className="eb-sig-line" />
              </div>
              <div>
                <span>Chief Executive Officer / Board Chair</span>
                <div className="eb-sig-line" />
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
