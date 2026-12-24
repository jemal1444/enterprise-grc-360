import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

function controlWeight(criticality: string | null | undefined, riskWeight: number | undefined): number {
  if (typeof riskWeight === "number" && Number.isInteger(riskWeight) && riskWeight >= 1 && riskWeight <= 10) {
    return riskWeight;
  }
  const c = String(criticality || "MEDIUM").toUpperCase();
  return c === "CRITICAL" ? 9 : c === "HIGH" ? 7 : c === "LOW" ? 3 : 5;
}

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  const today = new Date().toISOString().slice(0, 10);

  const activeControls = store.controls.filter((c) => c.active !== false);
  const approvedControlIds = new Set(
    store.frameworkMappings
      .filter((m) => m.mapping_status === "APPROVED")
      .map((m) => m.control_id)
  );
  const controlsById = new Map(activeControls.map((c) => [c.id, c]));

  const totalRiskWeight = activeControls.reduce((sum, c) => sum + controlWeight(c.criticality, c.risk_weight), 0);
  const approvedRiskWeight = activeControls
    .filter((c) => approvedControlIds.has(c.id))
    .reduce((sum, c) => sum + controlWeight(c.criticality, c.risk_weight), 0);
  const weightedCoveragePct = totalRiskWeight ? Math.round((approvedRiskWeight / totalRiskWeight) * 100) : 0;

  const domainScores = store.controlDomains.map((d) => {
    const ctrls = activeControls.filter((c) => c.domain_code === d.code || c.domain === d.name);
    const totalW = ctrls.reduce((sum, c) => sum + controlWeight(c.criticality, c.risk_weight), 0);
    const approvedW = ctrls
      .filter((c) => approvedControlIds.has(c.id))
      .reduce((sum, c) => sum + controlWeight(c.criticality, c.risk_weight), 0);
    return {
      code: d.code,
      name: d.name,
      controlCount: ctrls.length,
      totalRiskWeight: totalW,
      approvedRiskWeight: approvedW,
      avgRiskWeight: ctrls.length ? Math.round((totalW / ctrls.length) * 10) / 10 : 0,
      weightedCoveragePct: totalW ? Math.round((approvedW / totalW) * 100) : 0,
    };
  });

  const risks = store.risks
    .map((r) => {
      const inhL = r.inherent_likelihood ?? 3;
      const inhI = r.inherent_impact ?? 3;
      const resL = r.residual_likelihood ?? inhL;
      const resI = r.residual_impact ?? inhI;
      const linked = (store.controlLinks || [])
        .filter((l) => l.target_type === "RISK" && l.target_id === r.id)
        .map((l) => controlsById.get(l.control_id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c));
      return {
        risk_code: r.risk_code,
        title: r.title,
        category: r.category || "Enterprise",
        owner: r.owner || "Unassigned",
        status: r.status || "OPEN",
        treatment: r.treatment || "MITIGATE",
        inherentScore: inhL * inhI,
        residualScore: resL * resI,
        linkedControlsCount: linked.length,
        linkedControlWeightTotal: linked.reduce((sum, c) => sum + controlWeight(c.criticality, c.risk_weight), 0),
        remediationTarget: r.remediation_target_date || "—",
      };
    })
    .sort((a, b) => b.residualScore - a.residualScore);

  const openFindings = store.findings
    .filter((f) => !["VERIFIED", "CLOSED"].includes(String(f.status || "").toUpperCase()))
    .map((f) => ({
      finding_code: f.finding_code,
      title: f.title,
      severity: f.severity || "MEDIUM",
      status: f.status || "OPEN",
      owner: f.owner || "Unassigned",
      dueDate: f.due_date || "—",
    }));

  const nbeTotal = store.nbeRequirements.length;
  const nbeCompliant = store.nbeRequirements.filter((r) => r.compliance_status === "COMPLIANT").length;
  const nbeGaps = store.nbeRequirements.filter((r) =>
    ["PARTIALLY_COMPLIANT", "NON_COMPLIANT"].includes(r.compliance_status)
  );

  const shariahRulings = store.shariahRulings || [];
  const purification = store.purificationLedger || [];
  const purificationPendingEtb = purification
    .filter((p) => String(p.disbursement_status || "").toUpperCase() !== "DISBURSED")
    .reduce((sum, p) => sum + (Number(p.amount_etb) || 0), 0);
  const purificationTotalEtb = purification.reduce((sum, p) => sum + (Number(p.amount_etb) || 0), 0);

  const pendingApprovals = (store.approvalRequests || []).filter((a) => a.status === "PENDING");
  const overdueFollowUps = store.followUps.filter(
    (f) => f.status !== "VERIFIED" && f.status !== "CLOSED" && f.dueDate && f.dueDate < today
  ).length;
  const overdueWorkItems = store.workItems.filter(
    (w) => w.status !== "CLOSED" && w.dueDate && w.dueDate < today
  ).length;

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    asOfDate: today,
    summary: {
      totalRisks: risks.length,
      criticalHighRisks: risks.filter((r) => r.residualScore >= 12).length,
      baselineControls: activeControls.length,
      totalRiskWeight,
      weightedCoveragePct,
      traceabilityLinks: (store.controlLinks || []).length,
      openFindings: openFindings.length,
      nbeReadinessPct: nbeTotal ? Math.round((nbeCompliant / nbeTotal) * 100) : 0,
      nbeGapsCount: nbeGaps.length,
      shariahRulingsCount: shariahRulings.length,
      purificationPendingEtb,
      purificationTotalEtb,
      pendingApprovals: pendingApprovals.length,
      overdueSlaCount: overdueFollowUps + overdueWorkItems + pendingApprovals.filter((a) => a.due_date && a.due_date < today).length,
    },
    domainScores,
    topRisks: risks.slice(0, 15),
    openFindings,
    nbeGaps: nbeGaps.map((r) => ({
      clause_ref: r.clause_ref,
      directive_name: r.directive_name,
      category: r.category,
      compliance_status: r.compliance_status,
      gap_classification: r.gap_classification,
      attestation_status: r.attestation_status,
    })),
    shariahSummary: shariahRulings.map((s) => ({
      ruling_code: s.ruling_code,
      title: s.title,
      contract_type: s.contract_type,
      aaoifi_ref: s.aaoifi_ref || "—",
      status: s.status,
      effective_date: s.effective_date || "—",
    })),
    pendingApprovals: pendingApprovals.map((a) => ({
      entity_type: a.entity_type,
      entity_code: a.entity_code,
      entity_title: a.entity_title,
      action_summary: a.action_summary,
      maker_username: a.maker_username,
      due_date: a.due_date || "—",
    })),
    cyberLandscapeSummary: (() => {
      const caps = store.cyberLandscape?.capabilities || [];
      const total = caps.length;
      const overallCoveragePct = total
        ? Math.round(caps.reduce((s, c) => s + c.coveragePct, 0) / total)
        : 0;
      const overallMaturity = total
        ? Number((caps.reduce((s, c) => s + c.maturityLevel, 0) / total).toFixed(2))
        : 0;
      const pillarOrder = [
        ["GRC", "Governance, Risk & Compliance"],
        ["DEFENSE", "Defensive Security"],
        ["OFFENSE", "Offensive Security"],
        ["ARCHITECTURE", "Secure Architecture"],
        ["RESILIENCE", "Cyber Resilience"],
      ] as const;
      return {
        totalCapabilities: total,
        overallCoveragePct,
        overallMaturity,
        implementedCount: caps.filter((c) => c.status === "IMPLEMENTED").length,
        atRiskCount: caps.filter((c) => c.status === "AT_RISK").length,
        pillars: pillarOrder.map(([id, name]) => {
          const items = caps.filter((c) => c.pillarId === id);
          return {
            id,
            name,
            count: items.length,
            avgCoveragePct: items.length
              ? Math.round(items.reduce((s, c) => s + c.coveragePct, 0) / items.length)
              : 0,
            avgMaturity: items.length
              ? Number((items.reduce((s, c) => s + c.maturityLevel, 0) / items.length).toFixed(1))
              : 0,
            atRiskCount: items.filter((c) => c.status === "AT_RISK").length,
          };
        }),
        priorityGaps: caps
          .filter((c) => c.status === "AT_RISK" || c.coveragePct < 55)
          .sort((a, b) => a.coveragePct - b.coveragePct)
          .slice(0, 6)
          .map((c) => ({
            code: c.code,
            name: c.name,
            subdomain: c.subdomain,
            status: c.status,
            coveragePct: c.coveragePct,
            owner: c.owner,
            targetDate: c.targetDate,
          })),
      };
    })(),
    itGrcSummary: (() => {
      const vulns = store.itGrc?.vulnerabilities || [];
      const soc = store.itGrc?.socAlerts || [];
      const rules = store.itGrc?.networkRules || [];
      const fws = store.itGrc?.itFrameworks || [];
      const metrics = store.itGrc?.resilienceMetrics || [];
      const bcp = store.itGrc?.bcpDrPlans || [];
      return {
        criticalVulnsOpen: vulns.filter(
          (v) =>
            (v.severity === "CRITICAL" || v.severity === "HIGH") &&
            v.status !== "PATCHED" &&
            v.status !== "RISK_ACCEPTED"
        ).length,
        socAlertsActive: soc.filter((a) => a.status !== "CLOSED").length,
        overdueFirewallRules: rules.filter(
          (r) => r.recertStatus === "OVERDUE" || r.recertStatus === "EXCEPTION"
        ).length,
        bcpOverdueCount: bcp.filter((p) => p.status === "OVERDUE").length,
        avgFrameworkCompliancePct: fws.length
          ? Math.round(fws.reduce((s, f) => s + Number(f.compliancePct || 0), 0) / fws.length)
          : 0,
        avgUptimePct: metrics.length
          ? Number(
              (metrics.reduce((s, m) => s + Number(m.uptimePct || 0), 0) / metrics.length).toFixed(2)
            )
          : 99.9,
      };
    })(),
  });
}
