"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import type { ItGrcSnapshotData } from "@/components/ItGrcModalsAndAnalytics";
import { DEFAULT_IT_GRC_THRESHOLDS } from "@/lib/it-grc-data";

// =============================================================================
// 1. WHAT-IF GAP CLOSURE SIMULATOR MODAL
// =============================================================================
export function ItGrcWhatIfSimulatorModal({
  open,
  data,
  onClose,
}: {
  open: boolean;
  data: ItGrcSnapshotData | null;
  onClose: () => void;
}) {
  const [closeCvesPct, setCloseCvesPct] = useState(50);
  const [resolveIamPct, setResolveIamPct] = useState(50);
  const [certifyDrPct, setCertifyDrPct] = useState(100);
  const [fixFwPct, setFixFwPct] = useState(50);
  const [passApiVaptPct, setPassApiVaptPct] = useState(100);
  const [closeFindingsPct, setCloseFindingsPct] = useState(50);

  const sim = useMemo(() => {
    if (!data) return null;
    const th = { ...DEFAULT_IT_GRC_THRESHOLDS, ...(data.itGrc.thresholds || {}) };
    const openCves = data.summary.criticalVulnsOpen;
    const openIam = data.itGrc.iamAccessReviews.filter((i) => i.status === "OVERDUE" || i.status === "OPEN_EXCEPTION").length;
    const uncertDr = data.itGrc.bcpDrPlans.filter((p) => p.status !== "CERTIFIED").length;
    const overdueFw = data.summary.overdueFirewallRules;
    const pendingApis = data.itGrc.digitalApis.filter((a) => a.vaptStatus !== "PASSED").length;
    const openFindings = data.summary.openFindingsCount;

    const closedCves = Math.round((openCves * closeCvesPct) / 100);
    const closedIam = Math.round((openIam * resolveIamPct) / 100);
    const certifiedDr = Math.round((uncertDr * certifyDrPct) / 100);
    const fixedFw = Math.round((overdueFw * fixFwPct) / 100);
    const passedApis = Math.round((pendingApis * passApiVaptPct) / 100);
    const closedFindings = Math.round((openFindings * closeFindingsPct) / 100);

    const totalClosed = closedCves + closedIam + certifiedDr + fixedFw + passedApis + closedFindings;
    const projectedControl = Math.min(100, Math.round(data.summary.controlCompliancePct + totalClosed * 1.4));
    const projectedFramework = Math.min(100, Math.round(data.summary.avgFrameworkCompliancePct + totalClosed * 1.1));
    const projectedCapa = Math.max(0, data.summary.overdueCapaCount - Math.min(data.summary.overdueCapaCount, closedCves + certifiedDr + Math.round(closedFindings * 0.5)));
    const projectedCves = Math.max(0, openCves - closedCves);
    const avgRiskReduction = Math.min(8, Number((totalClosed * 0.35).toFixed(1)));

    const currentBreaches =
      (openCves > th.maxOpenCriticalCves ? 1 : 0) +
      (data.summary.controlCompliancePct < th.minControlEffectivenessPct ? 1 : 0) +
      (data.summary.avgFrameworkCompliancePct < th.minFrameworkReadinessPct ? 1 : 0) +
      (data.summary.overdueCapaCount > th.maxOverdueCapa ? 1 : 0);

    const projectedBreaches =
      (projectedCves > th.maxOpenCriticalCves ? 1 : 0) +
      (projectedControl < th.minControlEffectivenessPct ? 1 : 0) +
      (projectedFramework < th.minFrameworkReadinessPct ? 1 : 0) +
      (projectedCapa > th.maxOverdueCapa ? 1 : 0);

    return {
      th,
      openCves,
      openIam,
      uncertDr,
      overdueFw,
      pendingApis,
      openFindings,
      closedCves,
      closedIam,
      certifiedDr,
      fixedFw,
      passedApis,
      closedFindings,
      projectedControl,
      projectedFramework,
      projectedCapa,
      projectedCves,
      avgRiskReduction,
      currentBreaches,
      projectedBreaches,
    };
  }, [data, closeCvesPct, resolveIamPct, certifyDrPct, fixFwPct, passApiVaptPct, closeFindingsPct]);

  if (!open || !data || !sim) return null;

  const sliders = [
    { label: `Patch Critical/High CVEs (${sim.closedCves}/${sim.openCves})`, val: closeCvesPct, set: setCloseCvesPct },
    { label: `Resolve IAM / SoD Exceptions (${sim.closedIam}/${sim.openIam})`, val: resolveIamPct, set: setResolveIamPct },
    { label: `Certify Overdue DR Plans (${sim.certifiedDr}/${sim.uncertDr})`, val: certifyDrPct, set: setCertifyDrPct },
    { label: `Remediate Firewall Rules (${sim.fixedFw}/${sim.overdueFw})`, val: fixFwPct, set: setFixFwPct },
    { label: `Pass Digital API VAPT (${sim.passedApis}/${sim.pendingApis})`, val: passApiVaptPct, set: setPassApiVaptPct },
    { label: `Close Audit Findings (${sim.closedFindings}/${sim.openFindings})`, val: closeFindingsPct, set: setCloseFindingsPct },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="What-If Gap Closure Simulator"
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.52)", zIndex: 118, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 820, maxHeight: "90vh", overflowY: "auto", background: "#fff", borderRadius: 14, padding: 20, display: "grid", gap: 16, boxShadow: "0 24px 64px rgba(15,23,42,0.3)" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <SlidersHorizontal size={20} color="#0f766e" />
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#0f766e", letterSpacing: "0.08em" }}>SCENARIO MODELING (READ-ONLY)</div>
              <h3 style={{ margin: 0, fontSize: 16 }}>What-If Gap Closure Simulator</h3>
            </div>
          </div>
          <button type="button" className="iconbtn" onClick={onClose}><X size={18} /></button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
          {[
            { label: "Control Effectiveness", now: `${data.summary.controlCompliancePct}%`, next: `${sim.projectedControl}%`, ok: sim.projectedControl >= sim.th.minControlEffectivenessPct },
            { label: "Framework Readiness", now: `${data.summary.avgFrameworkCompliancePct}%`, next: `${sim.projectedFramework}%`, ok: sim.projectedFramework >= sim.th.minFrameworkReadinessPct },
            { label: "Overdue CAPA", now: `${data.summary.overdueCapaCount}`, next: `${sim.projectedCapa}`, ok: sim.projectedCapa <= sim.th.maxOverdueCapa },
            { label: "KRI Breaches", now: `${sim.currentBreaches}`, next: `${sim.projectedBreaches}`, ok: sim.projectedBreaches === 0 },
          ].map((k) => (
            <div key={k.label} style={{ padding: 12, borderRadius: 10, border: `1px solid ${k.ok ? "#bbf7d0" : "#fde68a"}`, background: k.ok ? "#f0fdf4" : "#fffbeb" }}>
              <small style={{ fontSize: 10, fontWeight: 700, color: "#475569" }}>{k.label}</small>
              <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 4 }}>
                <span style={{ fontSize: 13, color: "#64748b", textDecoration: "line-through" }}>{k.now}</span>
                <TrendingUp size={13} color={k.ok ? "#166534" : "#b45309"} />
                <span className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: k.ok ? "#166534" : "#92400e" }}>{k.next}</span>
              </div>
            </div>
          ))}
        </div>

        <div style={{ padding: "10px 14px", borderRadius: 9, background: "#eff6ff", border: "1px solid #bfdbfe", fontSize: 12, color: "#1e3a8a" }}>
          Projected average residual risk score drop: <b>−{sim.avgRiskReduction} pts</b> (on the 25-point matrix). Live data is not modified.
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
          {sliders.map((s) => (
            <label key={s.label} style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155", padding: 10, borderRadius: 8, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{s.label}</span>
                <b className="tabular-nums" style={{ color: "#0f766e" }}>{s.val}%</b>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={25}
                value={s.val}
                onChange={(e) => s.set(Number(e.target.value))}
              />
            </label>
          ))}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <div style={{ display: "flex", gap: 6 }}>
            <button type="button" className="mini-btn" onClick={() => { setCloseCvesPct(0); setResolveIamPct(0); setCertifyDrPct(0); setFixFwPct(0); setPassApiVaptPct(0); setCloseFindingsPct(0); }}>Reset 0%</button>
            <button type="button" className="mini-btn" onClick={() => { setCloseCvesPct(100); setResolveIamPct(100); setCertifyDrPct(100); setFixFwPct(100); setPassApiVaptPct(100); setCloseFindingsPct(100); }}>Simulate Full Closure (100%)</button>
          </div>
          <button type="button" className="primary" onClick={onClose}>Close Simulator</button>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 2. INTERACTIVE 7-ROLE RBAC & SOD CONFLICT MATRIX MODAL
// =============================================================================
const ROLES = [
  { id: "GRC_ADMIN", label: "GRC Admin" },
  { id: "INTERNAL_AUDITOR", label: "Internal Auditor" },
  { id: "IT_RISK_MANAGER", label: "IT Risk Mgr" },
  { id: "IS_SECURITY_OFFICER", label: "IS Security / CISO" },
  { id: "COMPLIANCE_OFFICER", label: "Compliance Officer" },
  { id: "IT_CONTROL_OWNER", label: "IT Control Owner" },
  { id: "EXECUTIVE_VIEWER", label: "Exec Viewer" },
];

const CAPABILITIES: Array<{ label: string; allowed: string[] }> = [
  { label: "View Dashboards, Reports & Audit Trail", allowed: ROLES.map((r) => r.id) },
  { label: "Create / Edit IT GRC Register Records", allowed: ["GRC_ADMIN", "INTERNAL_AUDITOR", "IT_RISK_MANAGER", "IS_SECURITY_OFFICER", "COMPLIANCE_OFFICER", "IT_CONTROL_OWNER"] },
  { label: "Bulk Row Update & CSV Import", allowed: ["GRC_ADMIN", "INTERNAL_AUDITOR", "IT_RISK_MANAGER", "IS_SECURITY_OFFICER", "COMPLIANCE_OFFICER", "IT_CONTROL_OWNER"] },
  { label: "Create Enterprise IT Risks", allowed: ["GRC_ADMIN", "IT_RISK_MANAGER"] },
  { label: "Create Internal Audit Findings", allowed: ["GRC_ADMIN", "INTERNAL_AUDITOR"] },
  { label: "Recalculate Dynamic Risk Scores", allowed: ["GRC_ADMIN", "IT_RISK_MANAGER", "IS_SECURITY_OFFICER", "INTERNAL_AUDITOR"] },
  { label: "Update SLA Days & KRI Thresholds", allowed: ["GRC_ADMIN", "IT_RISK_MANAGER", "COMPLIANCE_OFFICER"] },
  { label: "Workflow Maker (Submit for Review)", allowed: ["GRC_ADMIN", "INTERNAL_AUDITOR", "IT_RISK_MANAGER", "IS_SECURITY_OFFICER", "COMPLIANCE_OFFICER", "IT_CONTROL_OWNER"] },
  { label: "Workflow Checker (Review / Return)", allowed: ["GRC_ADMIN", "INTERNAL_AUDITOR", "IT_RISK_MANAGER", "IS_SECURITY_OFFICER", "COMPLIANCE_OFFICER"] },
  { label: "Workflow Approver (Final Sign-off)", allowed: ["GRC_ADMIN", "IT_RISK_MANAGER", "COMPLIANCE_OFFICER", "INTERNAL_AUDITOR"] },
];

const SOD_RULES = [
  { pair: "Maker vs. Reviewer (Same User)", enforcement: "HARD BLOCK (409)", desc: "The user who submits a record cannot act as its Reviewer." },
  { pair: "Maker vs. Approver (Same User)", enforcement: "HARD BLOCK (409)", desc: "The Maker cannot provide final Approval on their own record." },
  { pair: "Reviewer vs. Approver (Same User)", enforcement: "HARD BLOCK (409)", desc: "Independent Reviewer and Final Approver must be distinct users." },
  { pair: "IFB Shariah Rulings vs. IT CAB", enforcement: "GOVERNANCE WALL", desc: "IT GRC tracks Shariah referral status only; SSB retains ruling authority." },
];

export function ItGrcRbacSodMatrixModal({
  open,
  currentRole,
  onClose,
}: {
  open: boolean;
  currentRole: string;
  onClose: () => void;
}) {
  const [roleA, setRoleA] = useState("IT_CONTROL_OWNER");
  const [roleB, setRoleB] = useState("INTERNAL_AUDITOR");

  if (!open) return null;

  const conflict = roleA === roleB;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="7-Role RBAC and SoD Conflict Matrix"
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.52)", zIndex: 118, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 1080, maxHeight: "90vh", overflowY: "auto", background: "#fff", borderRadius: 14, padding: 20, display: "grid", gap: 16, boxShadow: "0 24px 64px rgba(15,23,42,0.3)" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Users size={20} color="#182e4b" />
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#0f766e", letterSpacing: "0.08em" }}>ACCESS GOVERNANCE</div>
              <h3 style={{ margin: 0, fontSize: 16 }}>7-Role RBAC Permission &amp; SoD Conflict Matrix</h3>
            </div>
          </div>
          <button type="button" className="iconbtn" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>CAPABILITY</th>
                {ROLES.map((r) => (
                  <th key={r.id} style={{ textAlign: "center", background: r.id === currentRole ? "#eff6ff" : undefined }}>
                    {r.label}
                    {r.id === currentRole && <div style={{ fontSize: 9, color: "#1d4ed8" }}>YOU</div>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CAPABILITIES.map((cap) => (
                <tr key={cap.label}>
                  <td style={{ fontWeight: 600, fontSize: 11.5 }}>{cap.label}</td>
                  {ROLES.map((r) => {
                    const ok = cap.allowed.includes(r.id);
                    return (
                      <td key={r.id} style={{ textAlign: "center", background: r.id === currentRole ? "#f8fafc" : undefined }}>
                        {ok ? (
                          <CheckCircle2 size={15} color="#166534" style={{ display: "inline" }} />
                        ) : (
                          <span style={{ color: "#cbd5e1", fontWeight: 700 }}>—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ padding: 14, borderRadius: 10, background: "#f8fafc", border: "1px solid #cbd5e1", display: "grid", gap: 10 }}>
          <b style={{ fontSize: 13 }}>Interactive Segregation of Duties (SoD) Conflict Tester</b>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <select value={roleA} onChange={(e) => setRoleA(e.target.value)}>
              {ROLES.map((r) => <option key={r.id} value={r.id}>Duty 1: {r.label}</option>)}
            </select>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>vs.</span>
            <select value={roleB} onChange={(e) => setRoleB(e.target.value)}>
              {ROLES.map((r) => <option key={r.id} value={r.id}>Duty 2: {r.label}</option>)}
            </select>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "5px 11px",
                borderRadius: 999,
                fontSize: 11.5,
                fontWeight: 700,
                background: conflict ? "#fef2f2" : "#f0fdf4",
                color: conflict ? "#991b1b" : "#166534",
                border: `1px solid ${conflict ? "#fecaca" : "#bbf7d0"}`,
              }}
            >
              {conflict ? <ShieldAlert size={14} /> : <ShieldCheck size={14} />}
              {conflict ? "SoD CONFLICT — Same role cannot self-review/approve" : "VALID SEPARATION — Distinct duties"}
            </span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 8 }}>
            {SOD_RULES.map((rule) => (
              <div key={rule.pair} style={{ padding: 10, borderRadius: 8, background: "#fff", border: "1px solid #e2e8f0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, fontWeight: 700, color: "#0f172a" }}>
                  <span>{rule.pair}</span>
                </div>
                <div style={{ fontSize: 9.5, fontWeight: 800, color: "#b91c1c", marginTop: 2 }}>{rule.enforcement}</div>
                <div style={{ fontSize: 10.5, color: "#64748b", marginTop: 3 }}>{rule.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
