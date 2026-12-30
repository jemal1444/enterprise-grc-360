import { NextRequest, NextResponse } from "next/server";
import { authenticateSession, getStore, requireRoles } from "@/lib/grc-store";
import {
  dispatchKpiAlertEmail,
  getAlertProviderStatus,
  parseAndValidateEmails,
} from "@/lib/kpi-alerts";
import {
  buildUnifiedEscalationDigest,
  collectUnifiedAlerts,
} from "@/lib/unified-alerts";

const ACK_ROLES = [
  "GRC_ADMIN",
  "INTERNAL_AUDITOR",
  "IT_RISK_MANAGER",
  "IS_SECURITY_OFFICER",
  "COMPLIANCE_OFFICER",
  "IT_CONTROL_OWNER",
] as const;

const DISPATCH_ROLES = [
  "GRC_ADMIN",
  "INTERNAL_AUDITOR",
  "IT_RISK_MANAGER",
  "COMPLIANCE_OFFICER",
] as const;

export async function GET(req: NextRequest) {
  const session = authenticateSession(req);
  if (session instanceof NextResponse) return session;

  const store = getStore();
  const { alerts, summary } = collectUnifiedAlerts(store);
  return NextResponse.json({
    alerts,
    summary,
    providerStatus: getAlertProviderStatus(),
    configuredRecipients: store.kpiAlerts.config.recipients,
    canAcknowledge: ACK_ROLES.includes(session.role as (typeof ACK_ROLES)[number]),
    canDispatchEmail: DISPATCH_ROLES.includes(session.role as (typeof DISPATCH_ROLES)[number]),
  });
}

export async function POST(req: NextRequest) {
  // Authenticate strictly before parsing request body
  const session = authenticateSession(req);
  if (session instanceof NextResponse) return session;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
  }

  const action = String(body.action || "").trim().toUpperCase();
  const store = getStore();
  if (!Array.isArray(store.acknowledgedAlertIds)) {
    store.acknowledgedAlertIds = [];
  }

  if (action === "ACKNOWLEDGE" || action === "UNACKNOWLEDGE" || action === "ACKNOWLEDGE_ALL") {
    const authCheck = requireRoles(
      req,
      [...ACK_ROLES],
      "Executive Viewer accounts cannot acknowledge or modify alerts."
    );
    if (authCheck instanceof NextResponse) return authCheck;

    const current = new Set(store.acknowledgedAlertIds);

    if (action === "ACKNOWLEDGE") {
      const alertId = String(body.alertId || "").trim();
      if (!alertId || alertId.length > 120) {
        return NextResponse.json({ message: "Valid alertId is required." }, { status: 400 });
      }
      current.add(alertId);
    } else if (action === "UNACKNOWLEDGE") {
      const alertId = String(body.alertId || "").trim();
      if (!alertId) {
        return NextResponse.json({ message: "alertId is required." }, { status: 400 });
      }
      current.delete(alertId);
    } else {
      const { alerts } = collectUnifiedAlerts(store);
      for (const a of alerts) {
        current.add(a.id);
      }
    }

    store.acknowledgedAlertIds = Array.from(current).slice(-500);
    const updated = collectUnifiedAlerts(store);
    return NextResponse.json({
      ok: true,
      alerts: updated.alerts,
      summary: updated.summary,
    });
  }

  if (action === "DISPATCH_EMAIL") {
    const authCheck = requireRoles(
      req,
      [...DISPATCH_ROLES],
      "Only GRC Admin, Internal Auditor, IT Risk Manager, or Compliance Officer can dispatch escalation digests."
    );
    if (authCheck instanceof NextResponse) return authCheck;

    const rawRecipients =
      body.recipients !== undefined ? body.recipients : store.kpiAlerts.config.recipients;
    const { valid, invalid } = parseAndValidateEmails(rawRecipients);
    if (invalid.length > 0) {
      return NextResponse.json(
        { message: `Invalid email address(es): ${invalid.join(", ")}` },
        { status: 400 }
      );
    }

    const { alerts, summary } = collectUnifiedAlerts(store);
    const { subject, body: textBody } = buildUnifiedEscalationDigest(alerts, summary);
    const dispatch = await dispatchKpiAlertEmail({
      recipients: valid,
      subject,
      body: textBody,
    });

    store.kpiAlerts.logs.unshift({
      id: store.kpiAlerts.nextAlertId++,
      timestamp: new Date().toISOString(),
      triggerMode: "MANUAL_DIGEST",
      indicatorCode: "SLA-DIGEST",
      indicatorName: "Unified Cross-Module Escalation Digest",
      indicatorType: "SLA",
      previousBreachStatus: "DIGEST",
      newBreachStatus: summary.critical > 0 ? "RED" : "AMBER",
      currentValue: summary.active,
      threshold: 0,
      unit: "alerts",
      recipients: valid,
      subject,
      body: textBody,
      deliveryStatus: dispatch.deliveryStatus,
      providerMode: dispatch.providerMode,
      providerNote: dispatch.providerNote,
      triggeredBy: authCheck.username,
    });
    if (store.kpiAlerts.logs.length > 200) {
      store.kpiAlerts.logs.length = 200;
    }

    return NextResponse.json({
      ok: true,
      deliveryStatus: dispatch.deliveryStatus,
      providerMode: dispatch.providerMode,
      providerNote: dispatch.providerNote,
      recipients: valid,
      summary,
    });
  }

  return NextResponse.json(
    { message: "Unsupported action. Use ACKNOWLEDGE, UNACKNOWLEDGE, ACKNOWLEDGE_ALL, or DISPATCH_EMAIL." },
    { status: 400 }
  );
}
