import { NextRequest, NextResponse } from "next/server";
import { authenticate, computeBreachStatus, getStore, nextId, requireRoles } from "@/lib/grc-store";
import { evaluateAndRecordBreachAlert } from "@/lib/kpi-alerts";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().indicators);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(req, ["GRC_ADMIN"], "Only GRC Administrators can create indicators.");
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.code || !body?.name || !body?.indicatorType) {
    return NextResponse.json(
      { error: "bad_request", message: "code, name, and indicatorType are required" },
      { status: 400 }
    );
  }
  const store = getStore();
  const code = String(body.code).trim().toUpperCase();
  if (store.indicators.some((i) => i.code.toUpperCase() === code)) {
    return NextResponse.json({ error: "conflict", message: `${code} already exists` }, { status: 409 });
  }
  const threshold = Number.isFinite(Number(body.threshold)) ? Number(body.threshold) : 0;
  const currentValue = Number.isFinite(Number(body.currentValue)) ? Number(body.currentValue) : 0;
  const targetValue = Number.isFinite(Number(body.targetValue)) ? Number(body.targetValue) : 0;
  const direction =
    String(body.direction || "LOWER_IS_BETTER").trim().toUpperCase() === "HIGHER_IS_BETTER"
      ? ("HIGHER_IS_BETTER" as const)
      : ("LOWER_IS_BETTER" as const);
  const indicatorType = String(body.indicatorType).trim().toUpperCase();
  if (!["KPI", "KRI", "KCI"].includes(indicatorType)) {
    return NextResponse.json(
      { error: "bad_request", message: "indicatorType must be KPI, KRI, or KCI" },
      { status: 400 }
    );
  }
  const created = {
    id: nextId(),
    code,
    name: String(body.name).trim(),
    indicator_type: indicatorType,
    domain: body.domain ? String(body.domain).trim() : "Enterprise Risk",
    threshold,
    current_value: currentValue,
    target_value: targetValue,
    direction,
    unit: body.unit ? String(body.unit).trim() : null,
    owner: body.owner ? String(body.owner).trim() : null,
    status: body.status ? String(body.status).trim().toUpperCase() : "ACTIVE",
    breach_status: computeBreachStatus(currentValue, threshold, direction),
    escalation_note: body.escalationNote ? String(body.escalationNote).trim() : null,
    last_measured_at: new Date().toISOString(),
  };
  store.indicators.push(created);

  const alertTriggered = await evaluateAndRecordBreachAlert({
    state: store.kpiAlerts,
    indicator: created,
    previousStatus: "NEW",
    triggeredBy: session.username,
  });

  return NextResponse.json(
    { ...created, alert_triggered: alertTriggered ? { id: alertTriggered.id, deliveryStatus: alertTriggered.deliveryStatus } : null },
    { status: 201 }
  );
}
