import { NextRequest, NextResponse } from "next/server";
import {
  authenticateSession,
  getStore,
  requireRoles,
  type GrcRole,
} from "@/lib/grc-store";
import {
  ALLOWED_WEBHOOK_AUTH_HEADERS,
  buildDigestBreachEmail,
  dispatchChatWebhooksForBreach,
  dispatchKpiAlertEmail,
  ensureAlertConfigShape,
  getAlertProviderStatus,
  parseAndValidateEmails,
  validateDailyDigestTime,
  validateSafeWebhookUrl,
  validateSmtpHost,
  type AlertIndicatorType,
  type AlertSeverity,
  type AlertTransportChannel,
  type KpiAlertLogEntry,
  type WebhookAuthHeaderName,
} from "@/lib/kpi-alerts";

const CONFIG_ROLES: GrcRole[] = ["GRC_ADMIN", "IT_RISK_MANAGER"];
const DISPATCH_ROLES: GrcRole[] = ["GRC_ADMIN", "IT_RISK_MANAGER", "COMPLIANCE_OFFICER"];

const ALLOWED_SEVERITIES: AlertSeverity[] = ["RED", "AMBER"];
const ALLOWED_TYPES: AlertIndicatorType[] = ["KPI", "KRI", "KCI"];
const ALLOWED_CHANNELS: AlertTransportChannel[] = ["AUTO", "SMTP", "WEBHOOK", "RESEND", "LOG_ONLY"];

export async function GET(req: NextRequest) {
  const session = authenticateSession(req);
  if (session instanceof NextResponse) return session;

  const store = getStore();
  store.kpiAlerts.config = ensureAlertConfigShape(store.kpiAlerts.config);
  const { config, logs } = store.kpiAlerts;
  const breachedIndicators = store.indicators.filter(
    (i) =>
      config.triggerSeverities.includes(i.breach_status as AlertSeverity) &&
      config.indicatorTypes.includes(i.indicator_type as AlertIndicatorType)
  );
  const allFlagged = store.indicators.filter((i) => i.breach_status !== "GREEN");
  const provider = getAlertProviderStatus(config);

  return NextResponse.json({
    config,
    logs,
    totalIndicators: store.indicators.length,
    breachedIndicators,
    allFlaggedCount: allFlagged.length,
    provider,
    digestPreview:
      breachedIndicators.length > 0 ? buildDigestBreachEmail(breachedIndicators) : null,
    permissions: {
      canConfigure: CONFIG_ROLES.includes(session.role),
      canConfigureTransport: session.role === "GRC_ADMIN",
      canDispatch: DISPATCH_ROLES.includes(session.role),
    },
  });
}

export async function PATCH(req: NextRequest) {
  const session = requireRoles(
    req,
    CONFIG_ROLES,
    "Only GRC Administrators or IT Risk Managers can configure KPI alert rules."
  );
  if (session instanceof NextResponse) return session;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad_request", message: "Invalid JSON body." }, { status: 400 });
  }

  const wantsTransportChange =
    body.preferredChannel !== undefined ||
    body.smtp !== undefined ||
    body.webhook !== undefined ||
    body.slack !== undefined ||
    body.teams !== undefined;
  if (wantsTransportChange && session.role !== "GRC_ADMIN") {
    return NextResponse.json(
      {
        error: "forbidden",
        message: "Only GRC Administrators can modify SMTP, Slack, MS Teams, or webhook transport settings.",
      },
      { status: 403 }
    );
  }

  const state = getStore().kpiAlerts;
  const current = ensureAlertConfigShape(state.config);
  const next = {
    ...current,
    smtp: { ...current.smtp },
    webhook: { ...current.webhook },
    slack: {
      ...current.slack,
      severities: [...current.slack.severities],
      indicatorTypes: [...current.slack.indicatorTypes],
    },
    teams: {
      ...current.teams,
      severities: [...current.teams.severities],
      indicatorTypes: [...current.teams.indicatorTypes],
    },
    automation: {
      ...current.automation,
      ccEscalationRecipients: [...current.automation.ccEscalationRecipients],
    },
  };

  if (typeof body.enabled === "boolean") {
    next.enabled = body.enabled;
  }

  if (body.recipients !== undefined) {
    const parsed = parseAndValidateEmails(body.recipients);
    if (parsed.invalid.length > 0) {
      return NextResponse.json(
        {
          error: "bad_request",
          message: `Invalid email address(es): ${parsed.invalid.slice(0, 5).join(", ")}`,
        },
        { status: 400 }
      );
    }
    next.recipients = parsed.valid;
  }

  if (Array.isArray(body.triggerSeverities)) {
    const filtered = body.triggerSeverities
      .map((s) => String(s || "").trim().toUpperCase())
      .filter((s): s is AlertSeverity => ALLOWED_SEVERITIES.includes(s as AlertSeverity));
    if (filtered.length === 0) {
      return NextResponse.json(
        { error: "bad_request", message: "Select at least one severity trigger (RED or AMBER)." },
        { status: 400 }
      );
    }
    next.triggerSeverities = Array.from(new Set(filtered));
  }

  if (Array.isArray(body.indicatorTypes)) {
    const filtered = body.indicatorTypes
      .map((t) => String(t || "").trim().toUpperCase())
      .filter((t): t is AlertIndicatorType => ALLOWED_TYPES.includes(t as AlertIndicatorType));
    if (filtered.length === 0) {
      return NextResponse.json(
        { error: "bad_request", message: "Select at least one indicator type (KPI, KRI, or KCI)." },
        { status: 400 }
      );
    }
    next.indicatorTypes = Array.from(new Set(filtered));
  }

  if (body.cooldownMinutes !== undefined) {
    const n = Number(body.cooldownMinutes);
    if (!Number.isFinite(n) || n < 0 || n > 10080) {
      return NextResponse.json(
        { error: "bad_request", message: "Cooldown must be between 0 and 10080 minutes." },
        { status: 400 }
      );
    }
    next.cooldownMinutes = Math.round(n);
  }

  if (body.preferredChannel !== undefined) {
    const ch = String(body.preferredChannel || "").trim().toUpperCase() as AlertTransportChannel;
    if (!ALLOWED_CHANNELS.includes(ch)) {
      return NextResponse.json(
        { error: "bad_request", message: "Invalid delivery channel selection." },
        { status: 400 }
      );
    }
    next.preferredChannel = ch;
  }

  if (body.smtp && typeof body.smtp === "object" && !Array.isArray(body.smtp)) {
    const smtp = body.smtp as Record<string, unknown>;
    if (smtp.host !== undefined) {
      const check = validateSmtpHost(String(smtp.host || ""));
      if (!check.ok) {
        return NextResponse.json(
          { error: "bad_request", message: check.reason || "Invalid SMTP host." },
          { status: 400 }
        );
      }
      next.smtp.host = check.value;
    }
    if (smtp.port !== undefined) {
      const p = Number(smtp.port);
      if (!Number.isInteger(p) || p < 1 || p > 65535) {
        return NextResponse.json(
          { error: "bad_request", message: "SMTP port must be an integer between 1 and 65535." },
          { status: 400 }
        );
      }
      next.smtp.port = p;
    }
    if (typeof smtp.secure === "boolean") {
      next.smtp.secure = smtp.secure;
    }
    if (smtp.username !== undefined) {
      const uname = String(smtp.username || "").trim();
      if (/[\r\n]/.test(uname) || uname.length > 254) {
        return NextResponse.json(
          { error: "bad_request", message: "Invalid SMTP username." },
          { status: 400 }
        );
      }
      next.smtp.username = uname;
    }
    if (smtp.fromEmail !== undefined) {
      const rawFrom = String(smtp.fromEmail || "").trim();
      if (rawFrom) {
        const parsed = parseAndValidateEmails(rawFrom);
        if (parsed.invalid.length > 0 || parsed.valid.length !== 1) {
          return NextResponse.json(
            { error: "bad_request", message: "Enter a single valid sender (From) email address." },
            { status: 400 }
          );
        }
        next.smtp.fromEmail = parsed.valid[0];
      } else {
        next.smtp.fromEmail = "";
      }
    }
    if (smtp.fromName !== undefined) {
      const fname = String(smtp.fromName || "").replace(/[\r\n<>"]/g, "").trim().slice(0, 80);
      next.smtp.fromName = fname || "Hijra Bank GRC Alerts";
    }
  }

  if (body.webhook && typeof body.webhook === "object" && !Array.isArray(body.webhook)) {
    const wh = body.webhook as Record<string, unknown>;
    if (typeof wh.enabled === "boolean") {
      next.webhook.enabled = wh.enabled;
    }
    if (wh.url !== undefined) {
      const check = validateSafeWebhookUrl(String(wh.url || ""));
      if (!check.ok) {
        return NextResponse.json(
          { error: "bad_request", message: check.reason || "Invalid webhook URL." },
          { status: 400 }
        );
      }
      next.webhook.url = check.value;
    }
    if (next.webhook.enabled && !next.webhook.url) {
      return NextResponse.json(
        { error: "bad_request", message: "Provide a valid HTTPS webhook endpoint URL before enabling webhooks." },
        { status: 400 }
      );
    }
    if (wh.authHeaderName !== undefined) {
      const hdr = String(wh.authHeaderName || "").trim() as WebhookAuthHeaderName;
      if (!ALLOWED_WEBHOOK_AUTH_HEADERS.includes(hdr)) {
        return NextResponse.json(
          { error: "bad_request", message: "Unsupported webhook authentication header name." },
          { status: 400 }
        );
      }
      next.webhook.authHeaderName = hdr;
    }
    if (typeof wh.includeBreachDetails === "boolean") {
      next.webhook.includeBreachDetails = wh.includeBreachDetails;
    }
  }

  for (const key of ["slack", "teams"] as const) {
    const raw = body[key];
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const ch = raw as Record<string, unknown>;
    const target = next[key];
    const label = key === "slack" ? "Slack" : "MS Teams";

    if (typeof ch.enabled === "boolean") {
      target.enabled = ch.enabled;
    }
    if (ch.webhookUrl !== undefined) {
      const check = validateSafeWebhookUrl(String(ch.webhookUrl || ""));
      if (!check.ok) {
        return NextResponse.json(
          { error: "bad_request", message: `${label}: ${check.reason || "Invalid webhook URL."}` },
          { status: 400 }
        );
      }
      target.webhookUrl = check.value;
    }
    if (ch.channelLabel !== undefined) {
      target.channelLabel = String(ch.channelLabel || "")
        .replace(/[\r\n]/g, "")
        .trim()
        .slice(0, 80);
    }
    if (Array.isArray(ch.severities)) {
      const filtered = ch.severities
        .map((s) => String(s || "").trim().toUpperCase())
        .filter((s): s is AlertSeverity => ALLOWED_SEVERITIES.includes(s as AlertSeverity));
      if (filtered.length === 0) {
        return NextResponse.json(
          { error: "bad_request", message: `${label}: Select at least one severity (AMBER or RED).` },
          { status: 400 }
        );
      }
      target.severities = Array.from(new Set(filtered));
    }
    if (Array.isArray(ch.indicatorTypes)) {
      const filtered = ch.indicatorTypes
        .map((t) => String(t || "").trim().toUpperCase())
        .filter((t): t is AlertIndicatorType => ALLOWED_TYPES.includes(t as AlertIndicatorType));
      if (filtered.length === 0) {
        return NextResponse.json(
          { error: "bad_request", message: `${label}: Select at least one indicator type (KPI, KRI, or KCI).` },
          { status: 400 }
        );
      }
      target.indicatorTypes = Array.from(new Set(filtered));
    }
    const envConfigured =
      key === "slack"
        ? Boolean(process.env.SLACK_WEBHOOK_URL?.trim())
        : Boolean(process.env.TEAMS_WEBHOOK_URL?.trim());
    if (target.enabled && !target.webhookUrl && !envConfigured) {
      return NextResponse.json(
        {
          error: "bad_request",
          message: `Provide a valid HTTPS ${label} webhook URL before enabling ${label} notifications.`,
        },
        { status: 400 }
      );
    }
  }

  if (body.automation && typeof body.automation === "object" && !Array.isArray(body.automation)) {
    const auto = body.automation as Record<string, unknown>;
    if (typeof auto.autoSendOnRedBreach === "boolean") {
      next.automation.autoSendOnRedBreach = auto.autoSendOnRedBreach;
    }
    if (typeof auto.autoSendOnAmberWarning === "boolean") {
      next.automation.autoSendOnAmberWarning = auto.autoSendOnAmberWarning;
    }
    if (typeof auto.dailyDigestEnabled === "boolean") {
      next.automation.dailyDigestEnabled = auto.dailyDigestEnabled;
    }
    if (auto.dailyDigestTimeUtc !== undefined) {
      const t = String(auto.dailyDigestTimeUtc || "").trim();
      if (!validateDailyDigestTime(t)) {
        return NextResponse.json(
          { error: "bad_request", message: "Daily digest time must use 24-hour HH:MM UTC format." },
          { status: 400 }
        );
      }
      next.automation.dailyDigestTimeUtc = t;
    }
    if (auto.escalateAfterMinutes !== undefined) {
      const m = Number(auto.escalateAfterMinutes);
      if (!Number.isFinite(m) || m < 15 || m > 10080) {
        return NextResponse.json(
          { error: "bad_request", message: "Escalation interval must be between 15 and 10080 minutes." },
          { status: 400 }
        );
      }
      next.automation.escalateAfterMinutes = Math.round(m);
    }
    if (auto.ccEscalationRecipients !== undefined) {
      const parsed = parseAndValidateEmails(auto.ccEscalationRecipients);
      if (parsed.invalid.length > 0) {
        return NextResponse.json(
          {
            error: "bad_request",
            message: `Invalid escalation CC email(s): ${parsed.invalid.slice(0, 5).join(", ")}`,
          },
          { status: 400 }
        );
      }
      next.automation.ccEscalationRecipients = parsed.valid;
    }
  }

  next.updatedBy = session.username;
  next.updatedAt = new Date().toISOString();
  state.config = next;

  return NextResponse.json({
    config: state.config,
    provider: getAlertProviderStatus(state.config),
  });
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    DISPATCH_ROLES,
    "Only GRC Administrators, IT Risk Managers, or Compliance Officers can trigger alert digests."
  );
  if (session instanceof NextResponse) return session;

  const store = getStore();
  const state = store.kpiAlerts;
  const config = ensureAlertConfigShape(state.config);
  state.config = config;

  const matched = store.indicators.filter(
    (i) =>
      config.triggerSeverities.includes(i.breach_status as AlertSeverity) &&
      config.indicatorTypes.includes(i.indicator_type as AlertIndicatorType)
  );

  if (matched.length === 0) {
    return NextResponse.json(
      {
        error: "no_breached_indicators",
        message: "No KPI, KRI, or KCI indicators currently exceed the configured alert thresholds.",
      },
      { status: 400 }
    );
  }

  const email = buildDigestBreachEmail(matched);
  const dispatch = await dispatchKpiAlertEmail({
    recipients: config.recipients,
    ccRecipients: config.automation.ccEscalationRecipients,
    subject: email.subject,
    body: email.body,
    config,
    metadata: {
      totalMatched: matched.length,
      redCount: matched.filter((i) => i.breach_status === "RED").length,
      amberCount: matched.filter((i) => i.breach_status === "AMBER").length,
    },
  });

  const highestSeverity: AlertSeverity = matched.some((i) => i.breach_status === "RED") ? "RED" : "AMBER";
  const entry: KpiAlertLogEntry = {
    id: state.nextAlertId++,
    timestamp: new Date().toISOString(),
    triggerMode: "MANUAL_DIGEST",
    indicatorCode: `${matched.length} ITEM${matched.length === 1 ? "" : "S"}`,
    indicatorName: `Breach Digest (${matched.map((i) => i.code).slice(0, 4).join(", ")}${matched.length > 4 ? ", ..." : ""})`,
    indicatorType: Array.from(new Set(matched.map((i) => i.indicator_type))).join("/"),
    previousBreachStatus: "DIGEST",
    newBreachStatus: highestSeverity,
    currentValue: null,
    threshold: null,
    unit: null,
    recipients: Array.from(new Set([...config.recipients, ...config.automation.ccEscalationRecipients])),
    subject: email.subject,
    body: email.body,
    deliveryStatus: dispatch.deliveryStatus,
    providerMode: dispatch.providerMode,
    providerNote: dispatch.providerNote,
    triggeredBy: session.username,
  };

  state.logs.unshift(entry);
  if (state.logs.length > 200) {
    state.logs.length = 200;
  }

  const chatAlerts = await dispatchChatWebhooksForBreach({
    state,
    severity: highestSeverity,
    indicatorType: entry.indicatorType,
    indicatorCode: entry.indicatorCode,
    indicatorName: entry.indicatorName,
    previousStatus: "DIGEST",
    subject: email.subject,
    body: email.body,
    fields: [
      { label: "Flagged Indicators", value: String(matched.length) },
      { label: "RED Breached", value: String(matched.filter((i) => i.breach_status === "RED").length) },
      { label: "AMBER Warning", value: String(matched.filter((i) => i.breach_status === "AMBER").length) },
      { label: "Triggered By", value: session.username },
    ],
    triggeredBy: session.username,
    triggerMode: "MANUAL_DIGEST",
  });

  return NextResponse.json(
    {
      alert: entry,
      chatAlerts,
      provider: getAlertProviderStatus(config),
    },
    { status: 201 }
  );
}
