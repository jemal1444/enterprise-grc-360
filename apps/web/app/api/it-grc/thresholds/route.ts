import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, requireRoles } from "@/lib/grc-store";
import {
  DEFAULT_IT_GRC_THRESHOLDS,
  appendItGrcAuditEvent,
  computeItGrcDiffs,
  type ItGrcThresholds,
} from "@/lib/it-grc-data";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  const thresholds: ItGrcThresholds = {
    ...DEFAULT_IT_GRC_THRESHOLDS,
    ...(store.itGrc.thresholds || {}),
  };
  return NextResponse.json({ thresholds });
}

function clampNum(raw: unknown, fallback: number, min: number, max: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export async function PATCH(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "IT_RISK_MANAGER", "COMPLIANCE_OFFICER"],
    "Only GRC Admin, IT Risk Manager, or Compliance Officer can update SLA and risk appetite thresholds."
  );
  if (session instanceof NextResponse) return session;

  const body = (await req.json().catch(() => null)) as Partial<ItGrcThresholds> | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "bad_request", message: "Invalid JSON payload." }, { status: 400 });
  }

  const store = getStore();
  const before: ItGrcThresholds = {
    ...DEFAULT_IT_GRC_THRESHOLDS,
    ...(store.itGrc.thresholds || {}),
  };

  const next: ItGrcThresholds = {
    slaWarningDays: Math.round(clampNum(body.slaWarningDays, before.slaWarningDays, 1, 90)),
    highRiskScoreMin: Math.round(clampNum(body.highRiskScoreMin, before.highRiskScoreMin, 6, 20)),
    criticalRiskScoreMin: Math.round(clampNum(body.criticalRiskScoreMin, before.criticalRiskScoreMin, 12, 25)),
    maxOpenCriticalCves: Math.round(clampNum(body.maxOpenCriticalCves, before.maxOpenCriticalCves, 0, 50)),
    minControlEffectivenessPct: Math.round(clampNum(body.minControlEffectivenessPct, before.minControlEffectivenessPct, 10, 100)),
    minFrameworkReadinessPct: Math.round(clampNum(body.minFrameworkReadinessPct, before.minFrameworkReadinessPct, 10, 100)),
    maxOverdueCapa: Math.round(clampNum(body.maxOverdueCapa, before.maxOverdueCapa, 0, 50)),
    minUptimePct: Number(clampNum(body.minUptimePct, before.minUptimePct, 90, 99.99).toFixed(2)),
  };

  if (next.criticalRiskScoreMin < next.highRiskScoreMin) {
    next.criticalRiskScoreMin = Math.min(25, next.highRiskScoreMin + 1);
  }

  store.itGrc.thresholds = next;
  const diffs = computeItGrcDiffs(
    before as unknown as Record<string, unknown>,
    next as unknown as Record<string, unknown>
  );
  if (diffs.length > 0) {
    appendItGrcAuditEvent(store.itGrc, {
      collection: "SYSTEM",
      recordId: 0,
      recordCode: "THRESHOLDS",
      action: "UPDATED",
      actor: session.username,
      actorRole: session.role,
      comment: `Updated SLA warning & risk appetite thresholds (${diffs.length} setting${diffs.length === 1 ? "" : "s"}).`,
      diffs,
    });
  }

  return NextResponse.json({ thresholds: next });
}
