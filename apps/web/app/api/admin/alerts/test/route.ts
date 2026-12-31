import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";
import {
  dispatchKpiAlertEmail,
  ensureAlertConfigShape,
  getAlertProviderStatus,
  type KpiAlertLogEntry,
} from "@/lib/kpi-alerts";

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can send test alert notifications."
  );
  if (session instanceof NextResponse) return session;

  const store = getStore();
  const state = store.kpiAlerts;
  const config = ensureAlertConfigShape(state.config);
  state.config = config;

  const subject = "[Hijra Bank GRC · TEST] KRI Breach Notification Channel Verification";
  const body = [
    "Hijra Bank — Technology GRC Alert Channel Test",
    "",
    "This is a verification message triggered from System Settings to confirm your KRI breach alert routing configuration.",
    `Preferred Channel: ${config.preferredChannel}`,
    `Configured Primary Recipients: ${config.recipients.length > 0 ? config.recipients.join(", ") : "None"}`,
    `Escalation CC Recipients: ${config.automation.ccEscalationRecipients.length > 0 ? config.automation.ccEscalationRecipients.join(", ") : "None"}`,
    `Triggered By: ${session.username}`,
    `Timestamp: ${new Date().toISOString()}`,
    "",
    "No risk threshold was actually breached; this entry is tagged as a test alert.",
  ].join("\n");

  const dispatch = await dispatchKpiAlertEmail({
    recipients: config.recipients,
    ccRecipients: config.automation.ccEscalationRecipients,
    subject,
    body,
    config,
    metadata: {
      test: true,
      triggeredBy: session.username,
      preferredChannel: config.preferredChannel,
    },
  });

  const entry: KpiAlertLogEntry = {
    id: state.nextAlertId++,
    timestamp: new Date().toISOString(),
    triggerMode: "TEST_ALERT",
    indicatorCode: "TEST-ALERT",
    indicatorName: "Notification Channel Verification",
    indicatorType: "KRI",
    previousBreachStatus: "TEST",
    newBreachStatus: "AMBER",
    currentValue: null,
    threshold: null,
    unit: null,
    recipients: Array.from(new Set([...config.recipients, ...config.automation.ccEscalationRecipients])),
    subject,
    body,
    deliveryStatus: dispatch.deliveryStatus,
    providerMode: dispatch.providerMode,
    providerNote: dispatch.providerNote,
    triggeredBy: session.username,
  };

  state.logs.unshift(entry);
  if (state.logs.length > 200) {
    state.logs.length = 200;
  }

  return NextResponse.json(
    {
      alert: entry,
      provider: getAlertProviderStatus(config),
    },
    { status: 201 }
  );
}
