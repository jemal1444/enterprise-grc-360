"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Layers,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  ACTION_PLAN_PREP_GUIDE,
  ANNUAL_PLAN_2026_2027,
  AUDIT_REPORT_FORMAT_APPENDIX_B,
  CAPA_FOLLOWUP_CONTROLS,
  CONTINUOUS_AUDIT_CADENCE,
  ENGAGEMENT_LIFECYCLE_STEPS,
  EVIDENCE_REQUEST_CATALOG_APPENDIX_A,
  EVIDENCE_WORKPAPER_STANDARDS,
  FINDING_RATINGS_SEED,
  FRAMEWORK_APPLICABILITY_RULES,
  GOVERNANCE_RACI_ROWS,
  IS_AUDIT_DASHBOARD_KPIS,
  IS_AUDIT_FRAMEWORK_META,
  IS_AUDIT_UNIVERSE_36,
  PLANNING_TRIGGERS,
  RISK_BANDS_AND_CYCLES,
  RISK_SCORING_FACTORS,
  SAMPLE_AUDIT_PROGRAMS,
  type AnnualPlanItemSeed,
  type IsAuditUniverseDomainSeed,
  type SampleAuditProgramSeed,
} from "@/lib/is-audit-universe-seed";

const PLAN_EASE = [0.16, 1, 0.3, 1] as const;

export type IsPlanSubTab = "universe36" | "annual2026" | "programs8" | "governance";

export interface PlanUniverseRow {
  id: number;
  entity_code: string;
  name: string;
  business_unit: string;
  risk_rating: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  inherent_score: number;
  last_audit_date: string | null;
  audit_frequency: string;
  coverage_status: "COVERED" | "IN_PROGRESS" | "DUE" | "UNAUDITED";
  owner: string;
}

export interface PlanEngagementRow {
  id: number;
  audit_code: string;
  title: string;
}

interface Props {
  activeSubTab: IsPlanSubTab;
  apiBase: string;
  token: string;
  canEdit: boolean;
  universe: PlanUniverseRow[];
  engagements: PlanEngagementRow[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  onAddUniverseLocal: (entity: PlanUniverseRow) => void;
  onPrefillEngagementModal: (prefill: {
    auditCode: string;
    title: string;
    entityName: string;
    auditType: string;
    riskRating: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
    scope: string;
    objectives: string;
    auditProgram: string;
    startDate: string;
    endDate: string;
  }) => void;
}

export default function IsAuditPlanFramework({
  activeSubTab,
  apiBase,
  token,
  canEdit,
  universe,
  engagements,
  onRefresh,
  onNotify,
  onAddUniverseLocal,
  onPrefillEngagementModal,
}: Props) {
  // 36 Domains filter states
  const [domainQuery, setDomainQuery] = useState("");
  const [domainCategory, setDomainCategory] = useState<string>("ALL");
  const [domainTier, setDomainTier] = useState<string>("ALL");
  const [expandedDomainCode, setExpandedDomainCode] = useState<string | null>("ISU-01");
  const [busyCode, setBusyCode] = useState<string | null>(null);

  // Annual Plan filters
  const [quarterFilter, setQuarterFilter] = useState<string>("ALL");
  const [planTierFilter, setPlanTierFilter] = useState<string>("ALL");

  // 7-Factor Interactive Risk Calculator state (1-5 ratings)
  const [scores, setScores] = useState<Record<string, number>>({
    financial: 5,
    cyber: 5,
    criticality: 5,
    regulatory: 4,
    complexity: 4,
    thirdParty: 4,
    prior: 3,
  });

  // Sample Audit Program selector
  const [activeProgramId, setActiveProgramId] = useState<string>("6.1");

  const filteredDomains = useMemo(() => {
    const q = domainQuery.trim().toLowerCase();
    return IS_AUDIT_UNIVERSE_36.filter((d) => {
      if (domainCategory !== "ALL" && d.categoryGroup !== domainCategory) return false;
      if (domainTier !== "ALL" && d.tier !== domainTier) return false;
      if (q) {
        const hay = `${d.code} ${d.name} ${d.coverage} ${d.defaultOwner} ${d.auditTasks.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [domainQuery, domainCategory, domainTier]);

  const filteredAnnualPlan = useMemo(() => {
    return ANNUAL_PLAN_2026_2027.filter((item) => {
      if (quarterFilter !== "ALL" && item.quarter !== quarterFilter) return false;
      if (planTierFilter !== "ALL" && item.tier !== planTierFilter) return false;
      return true;
    });
  }, [quarterFilter, planTierFilter]);

  const calculatedRisk = useMemo(() => {
    const weighted = RISK_SCORING_FACTORS.reduce((sum, f) => {
      const rating = scores[f.key] ?? 3;
      return sum + rating * f.weight;
    }, 0);
    const rounded = Math.round(weighted * 100) / 100;
    const band =
      rounded >= 4.2
        ? RISK_BANDS_AND_CYCLES[0]
        : rounded >= 3.5
          ? RISK_BANDS_AND_CYCLES[1]
          : rounded >= 2.6
            ? RISK_BANDS_AND_CYCLES[2]
            : RISK_BANDS_AND_CYCLES[3];
    const riskRating: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" =
      rounded >= 4.2 ? "CRITICAL" : rounded >= 3.5 ? "HIGH" : rounded >= 2.6 ? "MEDIUM" : "LOW";
    return {
      score: rounded.toFixed(2),
      inherentOutOf25: Math.round(rounded * 5),
      band,
      riskRating,
    };
  }, [scores]);

  const activeProgram: SampleAuditProgramSeed = useMemo(
    () => SAMPLE_AUDIT_PROGRAMS.find((p) => p.id === activeProgramId) || SAMPLE_AUDIT_PROGRAMS[0],
    [activeProgramId]
  );

  function toRiskRating(tier: string): "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" {
    if (tier.includes("CRITICAL")) return "CRITICAL";
    if (tier.includes("HIGH")) return "HIGH";
    if (tier.includes("MEDIUM")) return "MEDIUM";
    return "LOW";
  }

  async function addDomainToUniverse(domain: IsAuditUniverseDomainSeed) {
    if (!canEdit) {
      onNotify("View-only access: Cannot add Audit Universe entities.");
      return;
    }
    const alreadyExists = universe.some(
      (u) =>
        (u.entity_code || "").toUpperCase() === domain.code.toUpperCase() ||
        (u.name || "").toLowerCase() === domain.name.toLowerCase()
    );
    if (alreadyExists) {
      onNotify(`${domain.code} (${domain.name}) is already in the Audit Universe register.`);
      return;
    }

    setBusyCode(domain.code);
    const riskRating = toRiskRating(domain.tier);
    try {
      const res = await fetch(`${apiBase}/audit/universe`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          entityCode: domain.code,
          name: domain.name,
          businessUnit: domain.categoryLabel,
          riskRating,
          inherentScore: domain.inherentScore,
          auditFrequency: domain.cycle,
          coverageStatus: "DUE",
          owner: domain.defaultOwner,
        }),
      });
      if (res.ok) {
        onNotify(`Added ${domain.code} — ${domain.name} to Audit Universe`);
        await onRefresh();
      } else {
        onAddUniverseLocal({
          id: 10000 + domain.number,
          entity_code: domain.code,
          name: domain.name,
          business_unit: domain.categoryLabel,
          risk_rating: riskRating,
          inherent_score: domain.inherentScore,
          last_audit_date: null,
          audit_frequency: domain.cycle,
          coverage_status: "DUE",
          owner: domain.defaultOwner,
        });
        onNotify(`Added ${domain.code} — ${domain.name} to active Audit Universe view`);
      }
    } catch {
      onAddUniverseLocal({
        id: 10000 + domain.number,
        entity_code: domain.code,
        name: domain.name,
        business_unit: domain.categoryLabel,
        risk_rating: riskRating,
        inherent_score: domain.inherentScore,
        last_audit_date: null,
        audit_frequency: domain.cycle,
        coverage_status: "DUE",
        owner: domain.defaultOwner,
      });
      onNotify(`Added ${domain.code} — ${domain.name} to active Audit Universe view`);
    } finally {
      setBusyCode(null);
    }
  }

  function scheduleFromDomain(domain: IsAuditUniverseDomainSeed) {
    onPrefillEngagementModal({
      auditCode: `ISA-2027-${String(domain.number).padStart(2, "0")}`,
      title: `${domain.name} IS Audit`,
      entityName: domain.name,
      auditType: "IS Audit (RBIA)",
      riskRating: toRiskRating(domain.tier),
      scope: domain.coverage,
      objectives: `Independently assess control design, operating effectiveness, and evidence sufficiency for ${domain.name}.`,
      auditProgram: domain.auditTasks.map((t, i) => `${i + 1}. ${t}`).join("\n"),
      startDate: "2027-01-15",
      endDate: "2027-02-28",
    });
  }

  function scheduleFromAnnualPlan(item: AnnualPlanItemSeed) {
    onPrefillEngagementModal({
      auditCode: item.auditCode,
      title: item.engagement,
      entityName: item.auditee,
      auditType: item.auditType,
      riskRating: toRiskRating(item.tier),
      scope: item.scope,
      objectives: item.objectives,
      auditProgram: item.auditProgram,
      startDate: item.startDate,
      endDate: item.endDate,
    });
  }

  function scheduleFromSampleProgram(program: SampleAuditProgramSeed) {
    onPrefillEngagementModal({
      auditCode: program.code,
      title: `${program.title.replace(/^\d+\.\d+\s*/, "")} Audit`,
      entityName: program.domainRef.split("·")[0].trim(),
      auditType: "IS Audit Program",
      riskRating: program.domainRef.includes("CRITICAL") || program.domainRef.includes("Critical") ? "CRITICAL" : "HIGH",
      scope: program.summary,
      objectives: `Execute risk-based testing procedures across ${program.rows.length} control test areas for ${program.title}.`,
      auditProgram: program.rows
        .map((r, i) => `${i + 1}. [${r.test}] ${r.procedure} (Evidence: ${r.evidence})`)
        .join("\n"),
      startDate: "2026-10-01",
      endDate: "2026-12-15",
    });
  }

  return (
    <AnimatePresence mode="wait">
      {/* SUBTAB 1: 36 INTERNAL IS AUDIT DOMAINS */}
      {activeSubTab === "universe36" && (
        <motion.div
          key="subtab-universe36"
          initial={{ opacity: 0, y: 8, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.99 }}
          transition={{ duration: 0.2, ease: PLAN_EASE }}
          className="panel"
        >
          <div className="panel-head" style={{ marginBottom: 10 }}>
            <div>
              <div className="eyebrow">
                {IS_AUDIT_FRAMEWORK_META.header} · {IS_AUDIT_FRAMEWORK_META.institution}
              </div>
              <h3 style={{ marginTop: 4 }}>
                36 Internal IS Audit Universe Domains (Islamic Financial Banking)
              </h3>
              <p>
                Complete risk-based IS audit taxonomy covering Core Banking (CBS), EthSwitch/Telebirr/Safaricom/MFI integrations, digital channels, Secure SDLC, SOC/SIEM, security tools, NBE compliance, AI governance, and IFB/Shariah technology.
              </p>
            </div>
          </div>

          <div className="ia-univ-toolbar">
            <div className="rm-header-search" style={{ maxWidth: 340 }}>
              <Search size={15} />
              <input
                placeholder="Search domain, EthSwitch, CBS, Fortinet, Kaspersky..."
                value={domainQuery}
                onChange={(e) => setDomainQuery(e.target.value)}
              />
              {domainQuery && (
                <button
                  type="button"
                  className="rm-search-clear"
                  onClick={() => setDomainQuery("")}
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="ia-univ-filters">
              <select
                className="rm-category-select"
                aria-label="Filter IS domains by area"
                value={domainCategory}
                onChange={(e) => setDomainCategory(e.target.value)}
              >
                <option value="ALL">All 4 Technology Pillars (36)</option>
                <option value="CORE_PAYMENTS">Core Banking &amp; Payments (7)</option>
                <option value="CYBER_ACCESS_SOC">Cyber, SOC &amp; Access (9)</option>
                <option value="APPS_CHANGE_INFRA">Apps, Change &amp; Infra (9)</option>
                <option value="CORP_GOV_IFB">Corporate, Governance &amp; IFB (11)</option>
              </select>

              <select
                className="rm-category-select"
                aria-label="Filter IS domains by risk tier"
                value={domainTier}
                onChange={(e) => setDomainTier(e.target.value)}
              >
                <option value="ALL">All Risk Tiers</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH/CRITICAL">High / Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM/HIGH">Medium / High</option>
                <option value="MEDIUM">Medium</option>
              </select>

              {(domainQuery || domainCategory !== "ALL" || domainTier !== "ALL") && (
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => {
                    setDomainQuery("");
                    setDomainCategory("ALL");
                    setDomainTier("ALL");
                  }}
                >
                  <RotateCcw size={12} /> Reset
                </button>
              )}
            </div>
          </div>

          <div className="cat-result-meta tabular-nums" style={{ marginBottom: 10 }}>
            Showing <b>{filteredDomains.length}</b> of <b>36</b> auditable IS domains
          </div>

          <div className="ia-univ-grid">
            {filteredDomains.map((d, idx) => {
              const isExpanded = expandedDomainCode === d.code;
              const inRegister = universe.some(
                (u) =>
                  (u.entity_code || "").toUpperCase() === d.code.toUpperCase() ||
                  (u.name || "").toLowerCase() === d.name.toLowerCase()
              );
              const badgeClass = d.tier.includes("CRITICAL")
                ? "critical"
                : d.tier.includes("HIGH")
                  ? "high"
                  : "medium";
              return (
                <motion.div
                  key={d.code}
                  className="ia-univ-card"
                  initial={{ opacity: 0, y: 8, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.18,
                    delay: Math.min(idx * 0.012, 0.15),
                    ease: PLAN_EASE,
                  }}
                >
                  <div className="ia-univ-card-head">
                    <div>
                      <div className="ia-univ-meta tabular-nums">
                        <span className="ia-code">{d.code}</span>
                        <span>Domain {String(d.number).padStart(2, "0")}</span>
                        <span>·</span>
                        <span>{d.categoryLabel}</span>
                      </div>
                      <h4>{d.name}</h4>
                      <div className="ia-univ-meta">
                        <span>Owner: {d.defaultOwner}</span>
                        <span>·</span>
                        <span>Cycle: {d.cycle}</span>
                      </div>
                    </div>
                    <span className={`priority ${badgeClass}`}>{d.tier}</span>
                  </div>

                  <p className="ia-univ-coverage">{d.coverage}</p>

                  {d.specialNote && <p className="ia-univ-note">{d.specialNote}</p>}

                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.16, ease: PLAN_EASE }}
                      style={{ display: "grid", gap: 8 }}
                    >
                      <div>
                        <small style={{ fontSize: 8.5, fontWeight: 800, color: "#64748b", letterSpacing: ".5px" }}>
                          AUDIT TASKS &amp; PROCEDURES
                        </small>
                        <ul className="ia-univ-tasks" style={{ marginTop: 4 }}>
                          {d.auditTasks.map((t) => (
                            <li key={t}>{t}</li>
                          ))}
                        </ul>
                      </div>
                      {d.auditTests && d.auditTests.length > 0 && (
                        <div className="tablewrap" style={{ boxShadow: "none" }}>
                          <table>
                            <thead>
                              <tr>
                                <th>HIGH-VALUE TEST</th>
                                <th>AUDIT OBJECTIVE</th>
                              </tr>
                            </thead>
                            <tbody>
                              {d.auditTests.map((t) => (
                                <tr key={t.test}>
                                  <td>
                                    <b>{t.test}</b>
                                  </td>
                                  <td>{t.objective}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </motion.div>
                  )}

                  <div className="ia-univ-card-actions">
                    <button
                      type="button"
                      className="mini-btn"
                      onClick={() => setExpandedDomainCode(isExpanded ? null : d.code)}
                    >
                      <Layers size={12} /> {isExpanded ? "Hide Tasks" : `Tasks (${d.auditTasks.length})`}
                    </button>
                    {canEdit && (
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className={inRegister ? "mini-btn cat-approve-btn" : "mini-btn"}
                          disabled={busyCode === d.code || inRegister}
                          onClick={() => void addDomainToUniverse(d)}
                        >
                          <CheckCircle2 size={12} />{" "}
                          {inRegister ? "In Register" : busyCode === d.code ? "Adding..." : "Add to Register"}
                        </button>
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => scheduleFromDomain(d)}
                        >
                          <Calendar size={12} /> Plan Engagement
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* SUBTAB 2: 2026/2027 ANNUAL PLAN & RISK-BASED SCORING */}
      {activeSubTab === "annual2026" && (
        <motion.div
          key="subtab-annual2026"
          initial={{ opacity: 0, y: 8, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.99 }}
          transition={{ duration: 0.2, ease: PLAN_EASE }}
          style={{ display: "grid", gap: 16 }}
        >
          {/* Risk Scoring Calculator & Bands */}
          <div className="panel">
            <div className="panel-head" style={{ marginBottom: 12 }}>
              <div>
                <div className="eyebrow">SECTION 3 · RISK-BASED AUDIT SCORING &amp; FREQUENCY</div>
                <h3>Weighted IS Audit Risk Calculator (Weighted Score = Σ Factor × Weight)</h3>
                <p>
                  Rate each auditable entity from 1 (Lowest) to 5 (Highest) across the 7 approved risk factors to compute its tier and assurance cadence.
                </p>
              </div>
            </div>

            <div className="ia-score-calc">
              <div className="ia-score-factors">
                {RISK_SCORING_FACTORS.map((f) => (
                  <div key={f.key} className="ia-score-factor-row">
                    <div>
                      <b>
                        {f.label} ({f.weightPct}%)
                      </b>
                      <small>{f.assessment}</small>
                    </div>
                    <span className="tabular-nums" style={{ fontSize: 10, fontWeight: 800, color: "#64748b" }}>
                      × {f.weight.toFixed(2)}
                    </span>
                    <select
                      aria-label={f.label}
                      value={scores[f.key] ?? 3}
                      onChange={(e) =>
                        setScores((prev) => ({ ...prev, [f.key]: Number(e.target.value) }))
                      }
                    >
                      <option value={5}>5 — Severe / Core Exposure</option>
                      <option value={4}>4 — High Exposure</option>
                      <option value={3}>3 — Moderate Exposure</option>
                      <option value={2}>2 — Low Exposure</option>
                      <option value={1}>1 — Minimal Exposure</option>
                    </select>
                  </div>
                ))}
              </div>

              <div className="ia-score-summary">
                <div className="ia-score-readout">
                  <div>
                    <small style={{ fontSize: 9, fontWeight: 800, color: "#64748b" }}>
                      CALCULATED WEIGHTED SCORE
                    </small>
                    <strong className="tabular-nums" style={{ display: "block", marginTop: 2 }}>
                      {calculatedRisk.score} / 5.00
                    </strong>
                    <small className="tabular-nums" style={{ fontSize: 9.5, color: "#64748b" }}>
                      Normalized Register Score: {calculatedRisk.inherentOutOf25} / 25
                    </small>
                  </div>
                  <span className={`priority ${calculatedRisk.band.badge}`}>
                    {calculatedRisk.band.tier}
                  </span>
                </div>

                <div style={{ fontSize: 10, color: "#334155", lineHeight: 1.5 }}>
                  <b>Recommended Cycle:</b> {calculatedRisk.band.cycle}
                  <br />
                  <b>Assurance Treatment:</b> {calculatedRisk.band.treatment}
                </div>

                <div className="tablewrap" style={{ boxShadow: "none" }}>
                  <table>
                    <thead>
                      <tr>
                        <th>TIER</th>
                        <th>BAND</th>
                        <th>CYCLE</th>
                        <th>TREATMENT</th>
                      </tr>
                    </thead>
                    <tbody>
                      {RISK_BANDS_AND_CYCLES.map((b) => (
                        <tr key={b.tier}>
                          <td>
                            <span className={`priority ${b.badge}`}>{b.tier}</span>
                          </td>
                          <td className="tabular-nums">{b.band}</td>
                          <td>{b.cycle}</td>
                          <td>{b.treatment}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Q1-Q4 2026/2027 Annual Plan */}
          <div className="panel">
            <div className="ia-univ-toolbar">
              <div>
                <div className="eyebrow">SECTION 4 &amp; 21 · ROLLING 12-MONTH PLAN</div>
                <h3 style={{ margin: "2px 0" }}>
                  Illustrative 2026/2027 Annual IS Audit Plan (18 Engagements)
                </h3>
                <p style={{ margin: 0, fontSize: 10, color: "#64748b" }}>
                  Risk-based Q1–Q4 engagement schedule; reschedule dynamically when major incidents, CBS/channel changes, or NBE updates occur.
                </p>
              </div>
              <div className="ia-univ-filters">
                <div className="segmented-control">
                  {["ALL", "Q1", "Q2", "Q3", "Q4"].map((q) => (
                    <button
                      key={q}
                      type="button"
                      className={quarterFilter === q ? "seg-btn active" : "seg-btn"}
                      onClick={() => setQuarterFilter(q)}
                    >
                      {q === "ALL" ? "All Quarters (18)" : q}
                    </button>
                  ))}
                </div>
                <select
                  className="rm-category-select"
                  aria-label="Filter annual plan by priority tier"
                  value={planTierFilter}
                  onChange={(e) => setPlanTierFilter(e.target.value)}
                >
                  <option value="ALL">All Tiers</option>
                  <option value="CRITICAL">Critical</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM/HIGH">Medium / High</option>
                </select>
              </div>
            </div>

            <div className="tablewrap" style={{ boxShadow: "none" }}>
              <table>
                <thead>
                  <tr>
                    <th>PERIOD</th>
                    <th>CODE &amp; ENGAGEMENT</th>
                    <th>TIER</th>
                    <th>SCOPE SUMMARY</th>
                    <th>AUDITEE</th>
                    <th>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAnnualPlan.map((item) => {
                    const scheduled = engagements.some(
                      (e) =>
                        (e.audit_code || "").toUpperCase() === item.auditCode.toUpperCase() ||
                        (e.title || "").toLowerCase() === item.engagement.toLowerCase()
                    );
                    const badgeClass =
                      item.tier === "CRITICAL" ? "critical" : item.tier === "HIGH" ? "high" : "medium";
                    return (
                      <tr key={item.auditCode}>
                        <td className="tabular-nums">
                          <b>{item.quarter}</b>
                        </td>
                        <td>
                          <span className="ia-code">{item.auditCode}</span>
                          <b style={{ display: "block", marginTop: 2 }}>{item.engagement}</b>
                          <small className="muted tabular-nums">
                            {item.startDate} to {item.endDate}
                          </small>
                        </td>
                        <td>
                          <span className={`priority ${badgeClass}`}>{item.tier}</span>
                        </td>
                        <td>{item.scope}</td>
                        <td>{item.auditee}</td>
                        <td>
                          {canEdit ? (
                            <button
                              type="button"
                              className={scheduled ? "mini-btn cat-approve-btn" : "mini-btn"}
                              onClick={() => scheduleFromAnnualPlan(item)}
                            >
                              {scheduled ? (
                                <>
                                  <CheckCircle2 size={12} /> Scheduled
                                </>
                              ) : (
                                <>
                                  <Plus size={12} /> Schedule
                                </>
                              )}
                            </button>
                          ) : (
                            <span className="muted">View only</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Planning Triggers & Continuous Audit */}
          <div className="ia-ref-grid">
            <div className="panel">
              <div className="eyebrow">SECTION 11 · DYNAMIC RE-PLANNING TRIGGERS</div>
              <h3 style={{ margin: "4px 0 8px" }}>IS Audit Planning Triggers</h3>
              <ul className="ia-ref-list">
                {PLANNING_TRIGGERS.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="panel">
              <div className="eyebrow">SECTION 11 &amp; 22 · CONTINUOUS ASSURANCE CADENCE</div>
              <h3 style={{ margin: "4px 0 8px" }}>Continuous &amp; Periodic Audit Activities</h3>
              <div className="tablewrap" style={{ boxShadow: "none" }}>
                <table>
                  <thead>
                    <tr>
                      <th>FREQUENCY</th>
                      <th>CONTINUOUS ASSURANCE ACTIVITY</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CONTINUOUS_AUDIT_CADENCE.map((row) => (
                      <tr key={row.frequency}>
                        <td>
                          <b>{row.frequency}</b>
                        </td>
                        <td>{row.activity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p style={{ margin: "8px 0 0", fontSize: 9.5, color: "#64748b" }}>
                Continuous audit should use controlled, read-only access to reporting and evidence wherever possible.
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* SUBTAB 3: 8 SAMPLE AUDIT PROGRAMS & 11-STEP ENGAGEMENT LIFECYCLE */}
      {activeSubTab === "programs8" && (
        <motion.div
          key="subtab-programs8"
          initial={{ opacity: 0, y: 8, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.99 }}
          transition={{ duration: 0.2, ease: PLAN_EASE }}
          style={{ display: "grid", gap: 16 }}
        >
          <div className="panel">
            <div className="ia-univ-toolbar">
              <div>
                <div className="eyebrow">SECTION 6 · REPEATABLE FIELDWORK AUDIT PROGRAMS</div>
                <h3 style={{ margin: "2px 0" }}>
                  Sample IS Audit Programs &amp; Test Procedures (6.1 – 6.8)
                </h3>
                <p style={{ margin: 0, fontSize: 10, color: "#64748b" }}>
                  Select any banking technology program to inspect sample procedures and required audit evidence, or instantiate it directly into the Annual Plan.
                </p>
              </div>
              {canEdit && (
                <button
                  type="button"
                  className="primary ia-navy-btn"
                  onClick={() => scheduleFromSampleProgram(activeProgram)}
                >
                  <Plus size={14} /> Create Engagement with {activeProgram.code}
                </button>
              )}
            </div>

            <div className="ia-prog-selector" role="tablist" aria-label="Sample Audit Programs">
              {SAMPLE_AUDIT_PROGRAMS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={activeProgram.id === p.id}
                  className={activeProgram.id === p.id ? "ia-prog-tab active" : "ia-prog-tab"}
                  onClick={() => setActiveProgramId(p.id)}
                >
                  {p.title}
                </button>
              ))}
            </div>

            <motion.div
              key={activeProgram.id}
              initial={{ opacity: 0, y: 6, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.18, ease: PLAN_EASE }}
            >
              <div style={{ marginBottom: 10 }}>
                <div className="ia-univ-meta">
                  <span className="ia-code">{activeProgram.code}</span>
                  <span>{activeProgram.domainRef}</span>
                </div>
                <h4 style={{ margin: "4px 0 2px", fontSize: 14, color: "#182e4b" }}>
                  {activeProgram.title}
                </h4>
                <p style={{ margin: 0, fontSize: 10.5, color: "#475569" }}>
                  {activeProgram.summary}
                </p>
              </div>

              <div className="tablewrap" style={{ boxShadow: "none" }}>
                <table>
                  <thead>
                    <tr>
                      <th>TEST AREA</th>
                      <th>AUDIT PROCEDURE</th>
                      <th>REQUIRED AUDIT EVIDENCE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeProgram.rows.map((r) => (
                      <tr key={r.test}>
                        <td>
                          <b>{r.test}</b>
                        </td>
                        <td>{r.procedure}</td>
                        <td>{r.evidence}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </div>

          <div className="panel">
            <div className="eyebrow">SECTION 5 · STANDARDIZED EXECUTION FLOW</div>
            <h3 style={{ margin: "4px 0 10px" }}>11-Step IS Audit Engagement Lifecycle</h3>
            <ol className="ia-lifecycle-list">
              {ENGAGEMENT_LIFECYCLE_STEPS.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        </motion.div>
      )}

      {/* SUBTAB 4: GOVERNANCE, RACI, CAPA, KPIS & APPENDICES */}
      {activeSubTab === "governance" && (
        <motion.div
          key="subtab-governance"
          initial={{ opacity: 0, y: 8, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.99 }}
          transition={{ duration: 0.2, ease: PLAN_EASE }}
          style={{ display: "grid", gap: 16 }}
        >
          {/* Executive Mandate & Governance RACI */}
          <div className="ia-ref-grid">
            <div className="panel">
              <div className="eyebrow">SECTION 1 · MANDATE, OBJECTIVES &amp; INDEPENDENCE</div>
              <h3 style={{ margin: "4px 0 8px" }}>IS Audit Mandate &amp; Core Principles</h3>
              <p style={{ margin: "0 0 8px", fontSize: 10, color: "#475569", lineHeight: 1.55 }}>
                {IS_AUDIT_FRAMEWORK_META.executiveSummary}
              </p>
              <ul className="ia-ref-list">
                {IS_AUDIT_FRAMEWORK_META.mandatePrinciples.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>

            <div className="panel">
              <div className="eyebrow">SECTION 9 · RACI &amp; INDEPENDENCE MATRIX</div>
              <h3 style={{ margin: "4px 0 8px" }}>Three-Line Governance Accountability</h3>
              <div className="tablewrap" style={{ boxShadow: "none" }}>
                <table>
                  <thead>
                    <tr>
                      <th>ACTIVITY</th>
                      <th>MANAGEMENT / OWNER</th>
                      <th>IS AUDIT</th>
                      <th>AUDIT GOVERNANCE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {GOVERNANCE_RACI_ROWS.map((r) => (
                      <tr key={r.activity}>
                        <td>
                          <b>{r.activity}</b>
                        </td>
                        <td>{r.management}</td>
                        <td>{r.audit}</td>
                        <td>{r.board}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Finding Ratings & CAPA Follow-Up */}
          <div className="ia-ref-grid">
            <div className="panel">
              <div className="eyebrow">SECTION 7 · FINDING SEVERITY &amp; RESPONSE</div>
              <h3 style={{ margin: "4px 0 8px" }}>IS Audit Finding Ratings</h3>
              <div className="tablewrap" style={{ boxShadow: "none" }}>
                <table>
                  <thead>
                    <tr>
                      <th>RATING</th>
                      <th>INDICATIVE DEFINITION</th>
                      <th>REQUIRED RESPONSE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {FINDING_RATINGS_SEED.map((f) => (
                      <tr key={f.rating}>
                        <td>
                          <span className={`priority ${f.rating.toLowerCase()}`}>{f.rating}</span>
                        </td>
                        <td>{f.definition}</td>
                        <td>{f.response}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="panel">
              <div className="eyebrow">SECTION 7.2 &amp; 14 · CAPA FOLLOW-UP &amp; VERIFICATION</div>
              <h3 style={{ margin: "4px 0 8px" }}>Follow-Up Controls &amp; Action Plan Standards</h3>
              <div className="tablewrap" style={{ boxShadow: "none", marginBottom: 10 }}>
                <table>
                  <thead>
                    <tr>
                      <th>CONTROL</th>
                      <th>REQUIREMENT</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CAPA_FOLLOWUP_CONTROLS.map((c) => (
                      <tr key={c.control}>
                        <td>
                          <b>{c.control}</b>
                        </td>
                        <td>{c.requirement}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="ia-ref-list">
                {ACTION_PLAN_PREP_GUIDE.map((g) => (
                  <li key={g.field}>
                    <b>{g.field}:</b> {g.content}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Dashboard KPIs & Evidence / Frameworks */}
          <div className="ia-ref-grid">
            <div className="panel">
              <div className="eyebrow">SECTION 8 · ASSURANCE TELEMETRY</div>
              <h3 style={{ margin: "4px 0 8px" }}>IS Audit Dashboard KPIs (10)</h3>
              <div className="tablewrap" style={{ boxShadow: "none" }}>
                <table>
                  <thead>
                    <tr>
                      <th>KPI</th>
                      <th>DEFINITION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {IS_AUDIT_DASHBOARD_KPIS.map((k) => (
                      <tr key={k.kpi}>
                        <td>
                          <b>{k.kpi}</b>
                        </td>
                        <td>{k.definition}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="panel">
              <div className="eyebrow">SECTION 10 &amp; 12 · EVIDENCE &amp; CRITERIA APPLICABILITY</div>
              <h3 style={{ margin: "4px 0 8px" }}>Evidence Standards &amp; Framework Criteria</h3>
              <ul className="ia-ref-list" style={{ marginBottom: 10 }}>
                {EVIDENCE_WORKPAPER_STANDARDS.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
              <small style={{ fontSize: 9, fontWeight: 800, color: "#64748b", display: "block", marginBottom: 4 }}>
                FRAMEWORK &amp; REGULATORY APPLICABILITY RULES
              </small>
              <ul className="ia-ref-list">
                {FRAMEWORK_APPLICABILITY_RULES.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Appendices A, B, C */}
          <div className="ia-ref-grid">
            <div className="panel">
              <div className="eyebrow">APPENDIX A · PBC REQUEST CHECKLIST</div>
              <h3 style={{ margin: "4px 0 8px" }}>Evidence Request Catalog</h3>
              <ul className="ia-ref-list">
                {EVIDENCE_REQUEST_CATALOG_APPENDIX_A.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
            <div className="panel">
              <div className="eyebrow">APPENDIX B &amp; C · REPORTING &amp; DISCLAIMER</div>
              <h3 style={{ margin: "4px 0 8px" }}>Standard IS Audit Report Format</h3>
              <ol className="ia-ref-list" style={{ marginBottom: 10 }}>
                {AUDIT_REPORT_FORMAT_APPENDIX_B.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ol>
              <div className="cat-notice">
                <ShieldCheck size={16} />
                <div>
                  <b>Appendix C — Template Governance Notice:</b>{" "}
                  <span>
                    This framework is a comprehensive planning template tailored for an Islamic Financial Banking institution, not a completed audit opinion or exhaustive legal interpretation. Confirm entity applicability, sample sizes, and dates against the approved Audit Charter and NBE directives.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
