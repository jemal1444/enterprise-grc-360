"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FileSpreadsheet,
  FileText,
  Info,
  Printer,
  Scale,
  ShieldCheck,
  X,
} from "lucide-react";
import type { EnterpriseRiskItem } from "@/components/EnterpriseRiskMatrix";
import {
  computeMatrixSummaryMetrics,
  type RiskExportContext,
  type RiskTrendPoint,
} from "@/lib/risk-export";

export interface DepartmentThresholdBreach {
  department: string;
  count: number;
  riskCodes: string[];
}

interface RiskMatrixReportModalProps {
  open: boolean;
  onClose: () => void;
  onNotify: (message: string) => void;
  onExportPdf?: () => void;
  onExportExcel?: () => void;
  basis: "INHERENT" | "RESIDUAL";
  activeOnly: boolean;
  categoryLabel: string;
  ownerLabel: string;
  scopeLabel: string;
  searchTerm: string;
  deptCriticalLimit: number;
  breachedDepartments: DepartmentThresholdBreach[];
  breachedCellKeys: string[];
  bandCounts: {
    ALL: number;
    CRITICAL: number;
    HIGH: number;
    MODERATE: number;
    LOW: number;
  };
  scopedRisks: EnterpriseRiskItem[];
  filteredRisks: EnterpriseRiskItem[];
  trendData: RiskTrendPoint[];
}

const LIKELIHOOD_CRITERIA = [
  {
    level: "L5",
    label: "Almost Certain",
    probability: ">80% annual probability",
    criteria: "Recurring pattern or active control threat observed in the current operating cycle.",
  },
  {
    level: "L4",
    label: "Likely",
    probability: "51% – 80% annual probability",
    criteria: "Anticipated at least once annually across core banking or branch operations.",
  },
  {
    level: "L3",
    label: "Possible",
    probability: "21% – 50% annual probability",
    criteria: "Plausible within a 1–3 year horizon under normal business or vendor variability.",
  },
  {
    level: "L2",
    label: "Unlikely",
    probability: "5% – 20% annual probability",
    criteria: "Expected only under stressed scenarios (1 in 5–10 years).",
  },
  {
    level: "L1",
    label: "Rare",
    probability: "<5% annual probability",
    criteria: "Isolated edge event expected less than once in 10 years.",
  },
];

const IMPACT_CRITERIA = [
  {
    level: "I1",
    label: "Negligible",
    criteria: "Minimal operational friction; <0.25% Tier-1 capital impact; no NBE or Shariah breach.",
  },
  {
    level: "I2",
    label: "Minor",
    criteria: "Localized channel/process delay; minor internal policy exception with rapid recovery.",
  },
  {
    level: "I3",
    label: "Moderate",
    criteria: "Material branch or service disruption; supervisory inquiry or contained financial loss.",
  },
  {
    level: "I4",
    label: "Major",
    criteria: "Core switch/ledger outage >4h, NBE directive breach, or significant Tier-1 capital hit.",
  },
  {
    level: "I5",
    label: "Severe",
    criteria: "Systemic operational outage, Shariah/regulatory sanction, or severe capital impairment.",
  },
];

function getCoords(risk: EnterpriseRiskItem, basis: "INHERENT" | "RESIDUAL") {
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
  const band =
    score >= 17
      ? "CRITICAL"
      : score >= 10
        ? "HIGH"
        : score >= 5
          ? "MODERATE"
          : "LOW";
  return { likelihood, impact, score, band };
}

export default function RiskMatrixReportModal({
  open,
  onClose,
  onNotify,
  onExportPdf,
  onExportExcel,
  basis,
  activeOnly,
  categoryLabel,
  ownerLabel,
  scopeLabel,
  searchTerm,
  deptCriticalLimit,
  breachedDepartments,
  breachedCellKeys,
  bandCounts,
  scopedRisks,
  filteredRisks,
  trendData,
}: RiskMatrixReportModalProps) {
  const [forumLabel, setForumLabel] = useState(
    "Board Risk & Shariah Assurance Committee"
  );
  const [evaluatorName, setEvaluatorName] = useState(
    "Enterprise Risk Management"
  );
  const [includeScoringNotes, setIncludeScoringNotes] = useState(true);
  const [includeThresholds, setIncludeThresholds] = useState(true);
  const [includeRegister, setIncludeRegister] = useState(true);
  const [includeSignoff, setIncludeSignoff] = useState(true);

  const dateStamp = new Date().toISOString().slice(0, 10);

  const summary = useMemo(() => {
    const ctx: RiskExportContext = {
      basis,
      activeOnly,
      categoryLabel,
      ownerLabel,
      searchTerm,
      scopeLabel,
      bandCounts,
      scopedRisks,
      filteredRisks,
      trendData,
    };
    return computeMatrixSummaryMetrics(ctx, dateStamp);
  }, [
    basis,
    activeOnly,
    categoryLabel,
    ownerLabel,
    searchTerm,
    scopeLabel,
    bandCounts,
    scopedRisks,
    filteredRisks,
    trendData,
    dateStamp,
  ]);

  const cellMap = useMemo(() => {
    const map = new Map<string, EnterpriseRiskItem[]>();
    for (const r of scopedRisks) {
      const c = getCoords(r, basis);
      const key = `${c.likelihood}-${c.impact}`;
      const list = map.get(key) ?? [];
      list.push(r);
      map.set(key, list);
    }
    return map;
  }, [scopedRisks, basis]);

  const breachedCellSet = useMemo(
    () => new Set(breachedCellKeys),
    [breachedCellKeys]
  );

  if (!open) return null;

  function handlePrintReport() {
    if (typeof window === "undefined") return;
    const prevTitle = document.title;
    document.title = `Enterprise-Risk-Matrix-Report-${dateStamp}`;
    document.body.classList.add("printing-board-report");

    const restore = () => {
      document.title = prevTitle;
      document.body.classList.remove("printing-board-report");
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
        setTimeout(restore, 1500);
      });
    });
    onNotify("Printer-friendly Enterprise Risk Matrix report opened");
  }

  return (
    <div
      className="overlay report-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rm-print-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="report-modal rm-print-modal">
        <div className="report-modal-head no-print">
          <div>
            <div className="eyebrow">PRINTER-FRIENDLY GOVERNANCE REPORT</div>
            <h2 id="rm-print-modal-title">
              5×5 Enterprise Risk Matrix &amp; Evaluation Criteria Report
            </h2>
            <p>
              Preview the formatted A4 report layout including heat map intersections, departmental threshold warnings, and evaluator scoring criteria before printing or saving as PDF.
            </p>
          </div>
          <div className="report-head-actions">
            <button
              type="button"
              className="primary"
              onClick={handlePrintReport}
            >
              <Printer size={15} /> Print / Save PDF
            </button>
            <button
              type="button"
              className="iconbtn"
              title="Close report preview"
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="report-controls no-print">
          <label className="report-field">
            <span>Governance Forum</span>
            <input
              type="text"
              className="report-board-input"
              style={{ width: "100%", padding: "7px 9px" }}
              value={forumLabel}
              onChange={(e) => setForumLabel(e.target.value)}
            />
          </label>
          <label className="report-field">
            <span>Prepared By / Evaluator</span>
            <input
              type="text"
              className="report-board-input"
              style={{ width: "100%", padding: "7px 9px" }}
              value={evaluatorName}
              onChange={(e) => setEvaluatorName(e.target.value)}
            />
          </label>
          <div className="report-toggles" style={{ gridColumn: "1 / -1", display: "flex", flexWrap: "wrap", gap: 14 }}>
            <label className="report-check">
              <input
                type="checkbox"
                checked={includeScoringNotes}
                onChange={(e) => setIncludeScoringNotes(e.target.checked)}
              />
              <span>Probability &amp; Impact criteria notes</span>
            </label>
            <label className="report-check">
              <input
                type="checkbox"
                checked={includeThresholds}
                onChange={(e) => setIncludeThresholds(e.target.checked)}
              />
              <span>Departmental critical threshold alerts</span>
            </label>
            <label className="report-check">
              <input
                type="checkbox"
                checked={includeRegister}
                onChange={(e) => setIncludeRegister(e.target.checked)}
              />
              <span>Filtered enterprise risk register ({filteredRisks.length})</span>
            </label>
            <label className="report-check">
              <input
                type="checkbox"
                checked={includeSignoff}
                onChange={(e) => setIncludeSignoff(e.target.checked)}
              />
              <span>Evaluator &amp; committee sign-off</span>
            </label>
          </div>
        </div>

        <div className="report-preview-scroll">
          <article className="report-sheet rm-print-sheet" id="printable-risk-matrix-report">
            <div className="report-sheet-banner">
              <div>
                <span className="report-kicker">
                  Enterprise GRC 360 · Hijra Bank Risk Governance Pack
                </span>
                <h3>5×5 Enterprise Risk Matrix &amp; Scoring Criteria Report</h3>
                <p>
                  {evaluatorName.trim() || "Enterprise Risk Management"} · {basis === "INHERENT" ? "Inherent Exposure Basis" : "Residual Exposure Basis"} · Scope: {categoryLabel} · {ownerLabel}
                </p>
              </div>
              <div className="report-date tabular-nums">
                Generated {dateStamp}
              </div>
            </div>

            <div className="report-board-banner">
              <div>
                <small>Governance Forum</small>
                <b>{forumLabel.trim() || "Board Risk & Shariah Assurance Committee"}</b>
              </div>
              <div>
                <small>Active Filter Scope</small>
                <b>
                  {activeOnly ? "Active Risks Only" : "All Statuses"} · {scopeLabel}
                </b>
              </div>
              <div>
                <small>Departmental Critical Cap</small>
                <b className="tabular-nums">
                  Max {deptCriticalLimit} active critical risk{deptCriticalLimit === 1 ? "" : "s"} / dept
                </b>
              </div>
            </div>

            <div className="rm-print-kpis">
              <div className="report-kpi">
                <small>Scoped Risks</small>
                <strong className="tabular-nums">{bandCounts.ALL}</strong>
              </div>
              <div className="report-kpi critical">
                <small>Critical (17–25)</small>
                <strong className="tabular-nums">{bandCounts.CRITICAL}</strong>
              </div>
              <div className="report-kpi high">
                <small>High (10–16)</small>
                <strong className="tabular-nums">{bandCounts.HIGH}</strong>
              </div>
              <div className="report-kpi moderate">
                <small>Moderate (5–9)</small>
                <strong className="tabular-nums">{bandCounts.MODERATE}</strong>
              </div>
              <div className="report-kpi low">
                <small>Low (1–4)</small>
                <strong className="tabular-nums">{bandCounts.LOW}</strong>
              </div>
            </div>

            <div className="rm-print-summary-strip tabular-nums">
              <span>
                Avg Inherent Score: <b>{summary.avgInherent.toFixed(1)}</b> / 25
              </span>
              <span>
                Avg Residual Score: <b>{summary.avgResidual.toFixed(1)}</b> / 25
              </span>
              <span>
                Control Mitigation Reduction: <b>{summary.riskReductionPct}%</b>
              </span>
              <span>
                Milestones: <b>{summary.milestoneCounts.completed}/{summary.milestoneCounts.total}</b> completed ({summary.milestoneCounts.overdue} overdue)
              </span>
            </div>

            {includeThresholds && (
              <section
                className={
                  breachedDepartments.length > 0
                    ? "rm-print-threshold-box breach"
                    : "rm-print-threshold-box ok"
                }
                aria-label="Departmental critical risk threshold assessment"
              >
                <div className="rm-print-threshold-head">
                  {breachedDepartments.length > 0 ? (
                    <AlertTriangle size={15} />
                  ) : (
                    <CheckCircle2 size={15} />
                  )}
                  <b>
                    {breachedDepartments.length > 0
                      ? `Departmental Critical Threshold Exceeded (${breachedDepartments.length} department${breachedDepartments.length === 1 ? "" : "s"} above limit of ${deptCriticalLimit})`
                      : `Departmental Critical Threshold Compliant (All departments within ${deptCriticalLimit} active critical risk limit)`}
                  </b>
                </div>
                {breachedDepartments.length > 0 ? (
                  <div className="rm-print-breach-list">
                    {breachedDepartments.map((b) => (
                      <span key={b.department} className="rm-print-breach-chip tabular-nums">
                        <b>{b.department}</b>: {b.count} active critical (limit {deptCriticalLimit}) · {b.riskCodes.join(", ")}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="rm-print-threshold-note">
                    No department or risk owner currently exceeds the configured active critical severity ceiling ({deptCriticalLimit} per department).
                  </p>
                )}
              </section>
            )}

            <section className="report-block rm-print-matrix-section">
              <div className="report-block-head">
                <Scale size={16} />
                <h4>
                  1. 5×5 Enterprise Risk Heat Map ({basis === "INHERENT" ? "Inherent" : "Residual"} Exposure)
                </h4>
              </div>

              <div className="rm-print-grid-wrap">
                <div className="rm-print-matrix">
                  <div className="rm-print-corner">Likelihood \ Impact</div>
                  {[
                    "I1 Negligible",
                    "I2 Minor",
                    "I3 Moderate",
                    "I4 Major",
                    "I5 Severe",
                  ].map((colLbl) => (
                    <div key={colLbl} className="rm-print-col-head">
                      {colLbl}
                    </div>
                  ))}

                  {[5, 4, 3, 2, 1].map((l) => {
                    const rowLabel =
                      l === 5
                        ? "L5 Almost Certain"
                        : l === 4
                          ? "L4 Likely"
                          : l === 3
                            ? "L3 Possible"
                            : l === 2
                              ? "L2 Unlikely"
                              : "L1 Rare";
                    return (
                      <div key={l} className="rm-print-row-group">
                        <div className="rm-print-row-head">{rowLabel}</div>
                        {[1, 2, 3, 4, 5].map((i) => {
                          const score = l * i;
                          const band =
                            score >= 17
                              ? "critical"
                              : score >= 10
                                ? "high"
                                : score >= 5
                                  ? "moderate"
                                  : "low";
                          const cellKey = `${l}-${i}`;
                          const list = cellMap.get(cellKey) ?? [];
                          const isBreached = breachedCellSet.has(cellKey);
                          return (
                            <div
                              key={cellKey}
                              className={[
                                "rm-print-cell",
                                band,
                                isBreached ? "breached" : "",
                              ]
                                .filter(Boolean)
                                .join(" ")}
                            >
                              <div className="rm-print-cell-top tabular-nums">
                                <span>Score {score}</span>
                                <b>{list.length}</b>
                              </div>
                              <div className="rm-print-cell-codes">
                                {list.length > 0
                                  ? list.map((r) => r.risk_code).join(", ")
                                  : "—"}
                              </div>
                              {isBreached && (
                                <span className="rm-print-cell-breach">
                                  LIMIT BREACH
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {includeScoringNotes && (
              <section className="report-block rm-print-criteria-section">
                <div className="report-block-head">
                  <Info size={16} />
                  <h4>
                    2. Probability &amp; Impact Scoring Criteria Notes (Evaluator Reference)
                  </h4>
                </div>
                <p className="rm-print-criteria-intro">
                  Bank evaluators assess each enterprise risk on two 1–5 dimensions (Composite Score = Likelihood × Impact, range 1–25).{" "}
                  <b>Inherent Risk</b> measures gross exposure before internal controls;{" "}
                  <b>Residual Risk</b> reflects net exposure after verified control execution and testing.
                </p>

                <div className="rm-print-criteria-grid">
                  <div className="report-table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>SCORE</th>
                          <th>PROBABILITY / LIKELIHOOD</th>
                          <th>ANNUAL BENCHMARK &amp; GUIDANCE</th>
                        </tr>
                      </thead>
                      <tbody>
                        {LIKELIHOOD_CRITERIA.map((item) => (
                          <tr key={item.level}>
                            <td className="mono-cell">
                              <b>{item.level}</b>
                            </td>
                            <td>
                              <b>{item.label}</b>
                              <small>{item.probability}</small>
                            </td>
                            <td>{item.criteria}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="report-table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>SCORE</th>
                          <th>IMPACT / SEVERITY</th>
                          <th>CAPITAL, SHARIAH &amp; NBE BENCHMARK</th>
                        </tr>
                      </thead>
                      <tbody>
                        {IMPACT_CRITERIA.map((item) => (
                          <tr key={item.level}>
                            <td className="mono-cell">
                              <b>{item.level}</b>
                            </td>
                            <td>
                              <b>{item.label}</b>
                            </td>
                            <td>{item.criteria}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rm-print-band-notes">
                  <div className="rm-guide-band low">
                    <b>1–4 Low</b> Routine first-line monitoring; annual review.
                  </div>
                  <div className="rm-guide-band moderate">
                    <b>5–9 Moderate</b> Control owner remediation plan; quarterly tracking.
                  </div>
                  <div className="rm-guide-band high">
                    <b>10–16 High</b> Executive remediation plan, named owner &amp; target milestone.
                  </div>
                  <div className="rm-guide-band critical">
                    <b>17–25 Critical</b> Mandatory Board Risk Committee escalation &amp; departmental cap check ({deptCriticalLimit}/dept).
                  </div>
                </div>
              </section>
            )}

            {includeRegister && (
              <section className="report-block">
                <div className="report-block-head">
                  <ClipboardList size={16} />
                  <h4>
                    {includeScoringNotes ? "3." : "2."} Filtered Enterprise Risk Register ({filteredRisks.length})
                  </h4>
                </div>
                {filteredRisks.length === 0 ? (
                  <p className="muted">No enterprise risks match the active report scope.</p>
                ) : (
                  <div className="report-table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>CODE</th>
                          <th>RISK TITLE &amp; CATEGORY</th>
                          <th>OWNER</th>
                          <th>REMEDIATION &amp; TARGET</th>
                          <th>INHERENT</th>
                          <th>RESIDUAL</th>
                          <th>TREATMENT / STATUS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRisks.map((r) => {
                          const inh = getCoords(r, "INHERENT");
                          const res = getCoords(r, "RESIDUAL");
                          return (
                            <tr key={r.id}>
                              <td className="mono-cell">{r.risk_code}</td>
                              <td>
                                <b>{r.title}</b>
                                <small>{r.category || "Enterprise"}</small>
                              </td>
                              <td>{r.owner || "Unassigned"}</td>
                              <td className="tabular-nums">
                                <b>{r.remediation_owner || r.owner || "Unassigned"}</b>
                                <small>{r.remediation_target_date || "No target date"}</small>
                              </td>
                              <td className="tabular-nums">
                                <span className={`rm-sev-tag ${inh.band.toLowerCase()}`}>
                                  {inh.score} (L{inh.likelihood}×I{inh.impact})
                                </span>
                              </td>
                              <td className="tabular-nums">
                                <span className={`rm-sev-tag ${res.band.toLowerCase()}`}>
                                  {res.score} (L{res.likelihood}×I{res.impact})
                                </span>
                              </td>
                              <td>
                                <b>{r.treatment || "MITIGATE"}</b>
                                <small>{r.status || "OPEN"}</small>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {includeSignoff && (
              <section
                className="report-signoff-grid"
                aria-label="Enterprise Risk report governance sign-off"
              >
                <div className="report-signoff-box">
                  <small>Prepared By · Enterprise Risk</small>
                  <b>{evaluatorName.trim() || "Enterprise Risk Management"}</b>
                  <div className="report-signoff-line">
                    Signature &amp; Date: _______________________
                  </div>
                </div>
                <div className="report-signoff-box">
                  <small>Assurance Review · Internal Audit</small>
                  <b>Chief Audit Executive / Reviewer</b>
                  <div className="report-signoff-line">
                    Signature &amp; Date: _______________________
                  </div>
                </div>
                <div className="report-signoff-box">
                  <small>Governance Endorsement</small>
                  <b>{forumLabel.trim() || "Board Risk & Shariah Committee"}</b>
                  <div className="report-signoff-line">
                    Chair Sign-Off: __________________________
                  </div>
                </div>
              </section>
            )}
          </article>
        </div>

        <div className="report-modal-foot no-print">
          <button type="button" className="secondary" onClick={onClose}>
            Close
          </button>
          <div className="report-export-actions">
            <span className="rm-print-foot-note">
              <ShieldCheck size={14} /> Includes Criteria Notes &amp; Threshold Alerts
            </span>
            {onExportPdf && (
              <button type="button" className="secondary" onClick={onExportPdf}>
                <FileText size={15} /> Export PDF
              </button>
            )}
            {onExportExcel && (
              <button type="button" className="secondary" onClick={onExportExcel}>
                <FileSpreadsheet size={15} /> Export Excel
              </button>
            )}
            <button
              type="button"
              className="primary"
              onClick={handlePrintReport}
            >
              <Printer size={15} /> Print Matrix Report
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
