import { NextRequest, NextResponse } from "next/server";
import { authenticateSession, getStore, type GrcRole } from "@/lib/grc-store";
import { countAccountableRoles, hasAssuranceGap } from "@/lib/integrated-grc-data";

const SPEAK_UP_CONFIDENTIAL_ROLES = new Set<GrcRole>([
  "GRC_ADMIN",
  "COMPLIANCE_OFFICER",
  "INTERNAL_AUDITOR",
]);

export async function GET(req: NextRequest) {
  const auth = authenticateSession(req);
  if (auth instanceof NextResponse) return auth;

  const store = getStore();
  const state = store.integratedGrc;
  const canViewConfidential = SPEAK_UP_CONFIDENTIAL_ROLES.has(auth.role);

  const safeSpeakUpCases = canViewConfidential
    ? state.speakUpCases
    : state.speakUpCases.map((c) => ({
        ...c,
        reporterRef: "Restricted",
        summary: "Restricted confidential record (Compliance, Audit, or Admin only).",
        resolutionSummary: "",
      }));

  const kpiCount = store.indicators.filter((i) => i.indicator_type === "KPI").length;
  const kriCount = store.indicators.filter((i) => i.indicator_type === "KRI").length;
  const kciCount = store.indicators.filter((i) => i.indicator_type === "KCI").length;
  const breachedIndicators = store.indicators.filter((i) => i.breach_status === "RED").length;

  const openRegChanges = state.regulatoryChanges.filter(
    (r) => r.status !== "COMPLIANT" && r.status !== "NOT_APPLICABLE"
  ).length;
  const overdueRegChanges = state.regulatoryChanges.filter((r) => r.status === "OVERDUE").length;
  const openSpeakUp = state.speakUpCases.filter((c) => c.stage !== "CLOSED").length;
  const assuranceGaps = state.assuranceMaps.filter(hasAssuranceGap).length;
  const raciConflicts = state.raciDecisions.filter((r) => countAccountableRoles(r) !== 1).length;
  const totalNetLossEtb = state.lossEvents.reduce((sum, e) => sum + (Number(e.netLossEtb) || 0), 0);

  return NextResponse.json({
    canViewConfidential,
    metrics: {
      openRegChanges,
      overdueRegChanges,
      totalRegChanges: state.regulatoryChanges.length,
      openSpeakUp,
      totalSpeakUp: state.speakUpCases.length,
      assuranceCount: state.assuranceMaps.length,
      assuranceGaps,
      raciCount: state.raciDecisions.length,
      raciConflicts,
      lossEventCount: state.lossEvents.length,
      totalNetLossEtb,
      kpiCount,
      kriCount,
      kciCount,
      breachedIndicators,
    },
    lifecycle: {
      learn: {
        obligationsCount:
          store.obligations.length + (store.riskFrameworks.iso37301Obligations?.length ?? 0),
        regulatoryChangesCount: state.regulatoryChanges.length,
        policiesCount: store.policies.length,
      },
      align: {
        charterCount:
          store.governanceResolutions.length +
          (store.riskFrameworks.iso37000Charter?.length ?? 0),
        raciCount: state.raciDecisions.length,
        appetiteCount: store.riskFrameworks.appetiteStatements.length,
        kpiCount,
      },
      perform: {
        risksCount: store.risks.length + store.riskFrameworks.iso27005Risks.length,
        controlsCount: store.controls.length,
        kriKciCount: kriCount + kciCount,
        evidenceCount: store.evidence.length,
      },
      review: {
        assuranceMapsCount: state.assuranceMaps.length,
        speakUpCount: state.speakUpCases.length,
        lossEventsCount: state.lossEvents.length,
        findingsCount: store.findings.length,
      },
    },
    state: {
      ...state,
      speakUpCases: safeSpeakUpCases,
    },
  });
}
