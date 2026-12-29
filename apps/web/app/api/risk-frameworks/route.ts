import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";
import {
  IEC_31010_TECHNIQUES,
  RISK_FRAMEWORK_DEFINITIONS,
  computeFrameworkSummary,
  createInitialRiskFrameworksState,
} from "@/lib/risk-frameworks-data";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;

  const store = getStore();
  const state = store.riskFrameworks;
  if (!Array.isArray(state.iso37000Charter)) state.iso37000Charter = [];
  if (!Array.isArray(state.iso37301Obligations)) state.iso37301Obligations = [];
  const seeded = createInitialRiskFrameworksState().requirements;
  for (const reqTpl of seeded) {
    if (!state.requirements.some((r) => r.id === reqTpl.id)) {
      state.requirements.push(reqTpl);
    }
  }

  const summaries = RISK_FRAMEWORK_DEFINITIONS.map((def) =>
    computeFrameworkSummary(state, def.id)
  );

  const totalRequirements = summaries.reduce((s, x) => s + x.applicableCount, 0);
  const totalAssessed = summaries.reduce((s, x) => s + x.assessedCount, 0);
  const totalImplemented = summaries.reduce((s, x) => s + x.implementedCount, 0);
  const totalPartial = summaries.reduce((s, x) => s + x.partialCount, 0);
  const totalGaps = summaries.reduce((s, x) => s + x.gapCount, 0);
  const overallReadinessPct =
    totalRequirements > 0
      ? Math.round(((totalImplemented + totalPartial * 0.5) / totalRequirements) * 100)
      : 0;

  const totalRegisterRecords = summaries.reduce((s, x) => s + x.registerCount, 0);
  const activeBreaches = state.appetiteStatements.filter(
    (a) => a.currentStatus === "BREACHED"
  ).length;
  const criticalIso27005 = state.iso27005Risks.filter(
    (r) => r.residualScore >= 15 && r.acceptanceStatus !== "CLOSED"
  ).length;
  const biaMisaligned = state.biaRecords.filter((b) => b.rtoHours > b.mtpdHours).length;
  const highRiskAi = state.aiRiskRecords.filter(
    (a) => a.riskTier === "HIGH" || a.riskTier === "UNACCEPTABLE"
  ).length;

  return NextResponse.json({
    definitions: RISK_FRAMEWORK_DEFINITIONS,
    techniques: IEC_31010_TECHNIQUES,
    summaries,
    overview: {
      frameworkCount: RISK_FRAMEWORK_DEFINITIONS.length,
      totalRequirements,
      totalAssessed,
      totalImplemented,
      totalGaps,
      overallReadinessPct,
      totalRegisterRecords,
      activeBreaches,
      criticalIso27005,
      biaMisaligned,
      highRiskAi,
      enterpriseRisksCount: store.risks.length,
      itGrcControlTestsCount: store.itGrc.controlTests.length,
      bcpDrPlansCount: store.itGrc.bcpDrPlans.length,
    },
    state,
  });
}
