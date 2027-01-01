import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";
import {
  dispatchChatWebhookNotification,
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

  let requestedChannel: "EMAIL" | "SLACK" | "TEAMS" = "EMAIL";
  try {
    const body = (await req.json().catch(() => ({}))) as { channel?: unknown };
    const ch = String(body?.channel || "EMAIL").trim().toUpperCase();
    if (ch === "SLACK" || ch === "TEAMS" || ch === "EMAIL") {
      requestedChannel = ch;
    }
  } catch {
    requestedChannel = "EMAIL";
  }

  const store = getStore();
  const state = store.kpiAlerts;
  const config = ensureAlertConfigShape(state.config);
  state.config = config;

  const subject = `[Hijra Bank GRC · TEST] ${requestedChannel} KRI Breach Notification Verification`;
  const bodyText = [
    "Hijra Bank — Technology GRC Alert Channel Test",
    "",
    `Target Channel: ${requestedChannel}`,
    "This is a verification message triggered from System Settings to confirm your KRI breach alert routing configuration.",
    `Triggered By: ${session.username}`,
    `Timestamp: ${new Date().toISOString()}`,
    "",
    "No risk threshold was actually breached; this entry is tagged as a test alert.",
  ].join("\n");

  if (requestedChannel === "SLACK" || requestedChannel === "TEAMS") {
    const chCfg = requestedChannel === "SLACK" ? config.slack : config.teams;
    const chatResult = await dispatchChatWebhookNotification({
      platform: requestedChannel,
      channel: chCfg,
      details: {
        title: "KRI Breach Notification Channel Test",
        severity: "AMBER",
        summary: `Verification alert sent from System Settings to confirm automated *${requestedChannel === "SLACK" ? "Slack" : "MS Teams"}* breach delivery.`,
        fields: [
          { label: "Channel", value: chCfg.channelLabel || requestedChannel },
          { label: "Trigger Severities", value: chCfg.severities.join(" / ") },
          { label: "Indicator Types", value: chCfg.indicatorTypes.join(", ") },
          { label: "Triggered By", value: session.username },
        ],
      },
    });

    const entry: KpiAlertLogEntry = {
      id: state.nextAlertId++,
      timestamp: new Date().toISOString(),
      triggerMode: "TEST_ALERT",
      indicatorCode: `TEST-${requestedChannel}`,
      indicatorName: `${requestedChannel === "SLACK" ? "Slack" : "MS Teams"} Webhook Verification`,
      indicatorType: "KRI",
      previousBreachStatus: "TEST",
      newBreachStatus: "AMBER",
      currentValue: null,
      threshold: null,
      unit: null,
      recipients: [chCfg.channelLabel || requestedChannel],
      subject,
      body: bodyText,
      deliveryStatus: chatResult.deliveryStatus,
      providerMode: chatResult.providerMode,
      providerNote: chatResult.providerNote,
      triggeredBy: session.username,
    };

    state.logs.unshift(entry);
    if (state.logs.length > 200) state.logs.length = 200;

    return NextResponse.json(
      { alert: entry, provider: getAlertProviderStatus(config) },
      { status: 201 }
    );
  }

  const dispatch = await dispatchKpiAlertEmail({
    recipients: config.recipients,
    ccRecipients: config.automation.ccEscalationRecipients,
    subject,
    body: bodyText,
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
    body: bodyText,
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
