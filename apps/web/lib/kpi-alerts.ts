import type { IndicatorRecord } from "./grc-store";

export type AlertSeverity = "RED" | "AMBER";
export type AlertIndicatorType = "KPI" | "KRI" | "KCI";
export type AlertDeliveryStatus = "DISPATCHED" | "LOGGED_NO_PROVIDER" | "FAILED";
export type AlertProviderMode =
  | "RESEND"
  | "WEBHOOK"
  | "SMTP"
  | "SLACK"
  | "TEAMS"
  | "IN_APP_LOG_ONLY";
export type AlertTransportChannel = "AUTO" | "SMTP" | "WEBHOOK" | "RESEND" | "LOG_ONLY";

export interface ChatWebhookChannelConfig {
  enabled: boolean;
  webhookUrl: string;
  channelLabel: string;
  severities: AlertSeverity[];
  indicatorTypes: AlertIndicatorType[];
}

export const ALLOWED_WEBHOOK_AUTH_HEADERS = [
  "Authorization",
  "X-Webhook-Secret",
  "X-API-Key",
  "X-Alert-Token",
] as const;

export type WebhookAuthHeaderName = (typeof ALLOWED_WEBHOOK_AUTH_HEADERS)[number];

export interface AlertSmtpSettings {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  fromEmail: string;
  fromName: string;
}

export interface AlertWebhookSettings {
  enabled: boolean;
  url: string;
  authHeaderName: WebhookAuthHeaderName;
  includeBreachDetails: boolean;
}

export interface KpiAlertAutomation {
  autoSendOnRedBreach: boolean;
  autoSendOnAmberWarning: boolean;
  dailyDigestEnabled: boolean;
  dailyDigestTimeUtc: string;
  escalateAfterMinutes: number;
  ccEscalationRecipients: string[];
}

export interface KpiAlertConfig {
  enabled: boolean;
  recipients: string[];
  triggerSeverities: AlertSeverity[];
  indicatorTypes: AlertIndicatorType[];
  cooldownMinutes: number;
  preferredChannel: AlertTransportChannel;
  smtp: AlertSmtpSettings;
  webhook: AlertWebhookSettings;
  slack: ChatWebhookChannelConfig;
  teams: ChatWebhookChannelConfig;
  automation: KpiAlertAutomation;
  updatedBy: string;
  updatedAt: string;
}

export interface AlertProviderStatus {
  providerConfigured: boolean;
  providerMode: AlertProviderMode;
  providerLabel: string;
  resendConfigured: boolean;
  webhookTokenConfigured: boolean;
  smtpPassConfigured: boolean;
  envWebhookConfigured: boolean;
  envSmtpHostConfigured: boolean;
  envSlackConfigured: boolean;
  envTeamsConfigured: boolean;
}

export interface KpiAlertLogEntry {
  id: number;
  timestamp: string;
  triggerMode: "AUTO_BREACH" | "MANUAL_DIGEST" | "TEST_ALERT";
  indicatorCode: string;
  indicatorName: string;
  indicatorType: string;
  previousBreachStatus: "GREEN" | "AMBER" | "RED" | "NEW" | "DIGEST" | "TEST";
  newBreachStatus: "AMBER" | "RED";
  currentValue: number | null;
  threshold: number | null;
  unit: string | null;
  recipients: string[];
  subject: string;
  body: string;
  deliveryStatus: AlertDeliveryStatus;
  providerMode: AlertProviderMode;
  providerNote: string;
  triggeredBy: string;
}

export interface KpiAlertsStoreState {
  config: KpiAlertConfig;
  logs: KpiAlertLogEntry[];
  nextAlertId: number;
}

export function createInitialKpiAlertState(): KpiAlertsStoreState {
  return {
    config: {
      enabled: true,
      recipients: [],
      triggerSeverities: ["RED"],
      indicatorTypes: ["KPI", "KRI", "KCI"],
      cooldownMinutes: 60,
      preferredChannel: "AUTO",
      smtp: {
        host: process.env.SMTP_HOST?.trim() || "",
        port: Number(process.env.SMTP_PORT) || 587,
        secure: Number(process.env.SMTP_PORT) === 465,
        username: process.env.SMTP_USER?.trim() || "",
        fromEmail: process.env.SMTP_FROM?.trim() || process.env.ALERT_FROM_EMAIL?.trim() || "",
        fromName: "Hijra Bank GRC Alerts",
      },
      webhook: {
        enabled: false,
        url: "",
        authHeaderName: "Authorization",
        includeBreachDetails: true,
      },
      slack: {
        enabled: false,
        webhookUrl: "",
        channelLabel: "#grc-risk-alerts",
        severities: ["AMBER", "RED"],
        indicatorTypes: ["KRI"],
      },
      teams: {
        enabled: false,
        webhookUrl: "",
        channelLabel: "Risk Operations Channel",
        severities: ["AMBER", "RED"],
        indicatorTypes: ["KRI"],
      },
      automation: {
        autoSendOnRedBreach: true,
        autoSendOnAmberWarning: false,
        dailyDigestEnabled: false,
        dailyDigestTimeUtc: "07:00",
        escalateAfterMinutes: 240,
        ccEscalationRecipients: [],
      },
      updatedBy: "system",
      updatedAt: new Date().toISOString(),
    },
    logs: [],
    nextAlertId: 1,
  };
}

/** Backfill nested config sections when an existing in-memory store predates SMTP/webhook settings. */
export function ensureAlertConfigShape(config: Partial<KpiAlertConfig>): KpiAlertConfig {
  const defaults = createInitialKpiAlertState().config;
  return {
    ...defaults,
    ...config,
    recipients: Array.isArray(config.recipients) ? config.recipients : defaults.recipients,
    triggerSeverities:
      Array.isArray(config.triggerSeverities) && config.triggerSeverities.length > 0
        ? config.triggerSeverities
        : defaults.triggerSeverities,
    indicatorTypes:
      Array.isArray(config.indicatorTypes) && config.indicatorTypes.length > 0
        ? config.indicatorTypes
        : defaults.indicatorTypes,
    smtp: {
      ...defaults.smtp,
      ...(config.smtp || {}),
    },
    webhook: {
      ...defaults.webhook,
      ...(config.webhook || {}),
    },
    slack: {
      ...defaults.slack,
      ...(config.slack || {}),
      severities:
        Array.isArray(config.slack?.severities) && config.slack.severities.length > 0
          ? config.slack.severities
          : defaults.slack.severities,
      indicatorTypes:
        Array.isArray(config.slack?.indicatorTypes) && config.slack.indicatorTypes.length > 0
          ? config.slack.indicatorTypes
          : defaults.slack.indicatorTypes,
    },
    teams: {
      ...defaults.teams,
      ...(config.teams || {}),
      severities:
        Array.isArray(config.teams?.severities) && config.teams.severities.length > 0
          ? config.teams.severities
          : defaults.teams.severities,
      indicatorTypes:
        Array.isArray(config.teams?.indicatorTypes) && config.teams.indicatorTypes.length > 0
          ? config.teams.indicatorTypes
          : defaults.teams.indicatorTypes,
    },
    automation: {
      ...defaults.automation,
      ...(config.automation || {}),
      ccEscalationRecipients: Array.isArray(config.automation?.ccEscalationRecipients)
        ? config.automation.ccEscalationRecipients
        : defaults.automation.ccEscalationRecipients,
    },
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SMTP_HOST_RE = /^(?=.{1,253}$)(?!-)[a-z0-9-]+(\.[a-z0-9-]+)*$/i;
const TIME_HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function parseAndValidateEmails(input: unknown): {
  valid: string[];
  invalid: string[];
} {
  const rawList = Array.isArray(input)
    ? input.map((v) => String(v || "").trim())
    : typeof input === "string"
      ? input
          .split(/[,\n;]+/)
          .map((v) => v.trim())
          .filter(Boolean)
      : [];

  const seen = new Set<string>();
  const valid: string[] = [];
  const invalid: string[] = [];

  for (const item of rawList) {
    if (!item) continue;
    const lowered = item.toLowerCase();
    if (lowered.length > 254 || !EMAIL_RE.test(lowered)) {
      invalid.push(item);
      continue;
    }
    if (!seen.has(lowered)) {
      seen.add(lowered);
      valid.push(lowered);
    }
    if (valid.length >= 25) break;
  }

  return { valid, invalid };
}

export function validateSmtpHost(raw: string): { ok: boolean; value: string; reason?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: "" };
  if (/[\r\n\s/:\\]/.test(trimmed)) {
    return {
      ok: false,
      value: trimmed,
      reason: "Enter a hostname only (for example, smtp.hijrabank.com) without protocol or spaces.",
    };
  }
  const lowered = trimmed.toLowerCase();
  if (lowered === "localhost" || lowered.endsWith(".local") || lowered.endsWith(".internal")) {
    return {
      ok: false,
      value: trimmed,
      reason: "SMTP host cannot point to a local or internal loopback address.",
    };
  }
  if (!SMTP_HOST_RE.test(trimmed)) {
    return {
      ok: false,
      value: trimmed,
      reason: "Enter a valid SMTP server hostname or domain name.",
    };
  }
  return { ok: true, value: trimmed };
}

function isBlockedIpOrHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    h === "localhost" ||
    h === "0.0.0.0" ||
    h === "::1" ||
    h === "::" ||
    h.endsWith(".localhost") ||
    h.endsWith(".local") ||
    h.endsWith(".internal")
  ) {
    return true;
  }
  // IPv6 loopback / link-local / unique-local
  if (h.includes(":")) {
    if (h.startsWith("fe80:") || h.startsWith("fc") || h.startsWith("fd") || h.startsWith("::ffff:")) {
      return true;
    }
  }
  // IPv4 private / loopback / link-local / metadata ranges
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

export function validateSafeWebhookUrl(raw: string): {
  ok: boolean;
  value: string;
  reason?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: "" };
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, value: trimmed, reason: "Enter a valid HTTPS webhook endpoint URL." };
  }
  if (parsed.protocol !== "https:") {
    return { ok: false, value: trimmed, reason: "Webhook endpoints must use HTTPS." };
  }
  if (parsed.username || parsed.password) {
    return {
      ok: false,
      value: trimmed,
      reason: "Do not embed credentials in the webhook URL; set ALERT_WEBHOOK_TOKEN in server environment variables.",
    };
  }
  if (isBlockedIpOrHostname(parsed.hostname)) {
    return {
      ok: false,
      value: trimmed,
      reason: "Webhook URLs cannot target localhost, private networks, or link-local metadata addresses.",
    };
  }
  return { ok: true, value: parsed.toString() };
}

export function validateDailyDigestTime(raw: string): boolean {
  return TIME_HHMM_RE.test(raw.trim());
}

export function getAlertProviderStatus(configInput?: Partial<KpiAlertConfig>): AlertProviderStatus {
  const cfg = configInput ? ensureAlertConfigShape(configInput) : null;
  const resendConfigured =
    Boolean(process.env.RESEND_API_KEY?.trim()) &&
    Boolean(process.env.ALERT_FROM_EMAIL?.trim());
  const webhookTokenConfigured = Boolean(process.env.ALERT_WEBHOOK_TOKEN?.trim());
  const smtpPassConfigured = Boolean(process.env.SMTP_PASS?.trim());
  const envSmtpHostConfigured = Boolean(process.env.SMTP_HOST?.trim());
  const envWebhookRaw = process.env.ALERT_WEBHOOK_URL?.trim() || "";
  const envWebhookCheck = envWebhookRaw ? validateSafeWebhookUrl(envWebhookRaw) : { ok: false, value: "" };
  const envWebhookConfigured = Boolean(envWebhookRaw && envWebhookCheck.ok);

  const envSlackRaw = process.env.SLACK_WEBHOOK_URL?.trim() || "";
  const envSlackConfigured = Boolean(envSlackRaw && validateSafeWebhookUrl(envSlackRaw).ok);
  const envTeamsRaw = process.env.TEAMS_WEBHOOK_URL?.trim() || "";
  const envTeamsConfigured = Boolean(envTeamsRaw && validateSafeWebhookUrl(envTeamsRaw).ok);

  const customWebhookCheck =
    cfg?.webhook.enabled && cfg.webhook.url ? validateSafeWebhookUrl(cfg.webhook.url) : { ok: false, value: "" };
  const customWebhookReady = Boolean(cfg?.webhook.enabled && cfg.webhook.url && customWebhookCheck.ok);
  const smtpReady = Boolean((cfg?.smtp.host || envSmtpHostConfigured) && smtpPassConfigured && (cfg?.smtp.fromEmail || process.env.SMTP_FROM?.trim()));

  const baseFlags = {
    resendConfigured,
    webhookTokenConfigured,
    smtpPassConfigured,
    envWebhookConfigured,
    envSmtpHostConfigured,
    envSlackConfigured,
    envTeamsConfigured,
  };

  const preferred = cfg?.preferredChannel ?? "AUTO";

  if (preferred === "LOG_ONLY") {
    return {
      ...baseFlags,
      providerConfigured: false,
      providerMode: "IN_APP_LOG_ONLY",
      providerLabel: "In-app dispatch log only (selected in Alert Settings)",
    };
  }

  if (preferred === "RESEND" || (preferred === "AUTO" && resendConfigured)) {
    if (resendConfigured) {
      return {
        ...baseFlags,
        providerConfigured: true,
        providerMode: "RESEND",
        providerLabel: "Resend Email API configured",
      };
    }
    return {
      ...baseFlags,
      providerConfigured: false,
      providerMode: "IN_APP_LOG_ONLY",
      providerLabel: "Resend selected, but RESEND_API_KEY and ALERT_FROM_EMAIL are not set on the server",
    };
  }

  if (preferred === "WEBHOOK" || (preferred === "AUTO" && (customWebhookReady || envWebhookConfigured))) {
    if (customWebhookReady || envWebhookConfigured) {
      return {
        ...baseFlags,
        providerConfigured: true,
        providerMode: "WEBHOOK",
        providerLabel: customWebhookReady
          ? "Custom HTTPS webhook configured"
          : "Server environment webhook configured",
      };
    }
    return {
      ...baseFlags,
      providerConfigured: false,
      providerMode: "IN_APP_LOG_ONLY",
      providerLabel: "Webhook selected, but no valid HTTPS webhook URL is enabled yet",
    };
  }

  if (preferred === "SMTP" || (preferred === "AUTO" && smtpReady)) {
    if (smtpReady) {
      return {
        ...baseFlags,
        providerConfigured: true,
        providerMode: "SMTP",
        providerLabel: "SMTP relay metadata and server password configured (direct socket relay requires server SMTP worker)",
      };
    }
    return {
      ...baseFlags,
      providerConfigured: false,
      providerMode: "IN_APP_LOG_ONLY",
      providerLabel: "SMTP selected; configure host/from address and set SMTP_PASS in server environment variables",
    };
  }

  return {
    ...baseFlags,
    providerConfigured: false,
    providerMode: "IN_APP_LOG_ONLY",
    providerLabel:
      "In-app alert log only (enable an HTTPS webhook, set RESEND_API_KEY + ALERT_FROM_EMAIL, or configure SMTP environment variables)",
  };
}

function fmtMetric(value: number | null, unit: string | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return unit ? `${value} ${unit}` : String(value);
}

export function buildSingleBreachEmail(
  indicator: IndicatorRecord,
  previousStatus: "GREEN" | "AMBER" | "RED" | "NEW"
): { subject: string; body: string } {
  const severityLabel = indicator.breach_status === "RED" ? "CRITICAL BREACH" : "WARNING THRESHOLD";
  const directionText =
    indicator.direction === "HIGHER_IS_BETTER"
      ? "Higher is better (value fell below threshold)"
      : "Lower is better (value exceeded threshold)";
  const subject = `[Hijra Bank GRC · ${severityLabel}] ${indicator.indicator_type} ${indicator.code}: ${indicator.name}`;
  const body = [
    `Hijra Bank — Enterprise Risk & Technology GRC Notification`,
    ``,
    `Severity: ${severityLabel} (${indicator.breach_status})`,
    `Indicator: ${indicator.code} — ${indicator.name}`,
    `Type / Domain: ${indicator.indicator_type} / ${indicator.domain}`,
    `Owner: ${indicator.owner || "Unassigned"}`,
    `Previous Status: ${previousStatus}`,
    `Current Value: ${fmtMetric(indicator.current_value, indicator.unit)}`,
    `Established Threshold: ${fmtMetric(indicator.threshold, indicator.unit)}`,
    `Target Value: ${fmtMetric(indicator.target_value, indicator.unit)}`,
    `Evaluation Rule: ${directionText}`,
    `Measured At: ${indicator.last_measured_at}`,
    indicator.escalation_note ? `Escalation Note: ${indicator.escalation_note}` : null,
    ``,
    `Action Required: Review this threshold breach in the Enterprise Risk workspace, confirm root cause, and assign a remediation plan.`,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  return { subject, body };
}

export function buildDigestBreachEmail(indicators: IndicatorRecord[]): {
  subject: string;
  body: string;
} {
  const redCount = indicators.filter((i) => i.breach_status === "RED").length;
  const amberCount = indicators.filter((i) => i.breach_status === "AMBER").length;
  const subject = `[Hijra Bank GRC · Risk Alert Digest] ${redCount} Breached (RED), ${amberCount} Warning (AMBER) Indicators`;

  const lines = [
    `Hijra Bank — Enterprise Risk Indicator Threshold Digest`,
    `Generated: ${new Date().toISOString()}`,
    `Summary: ${redCount} RED (breached) · ${amberCount} AMBER (warning) · ${indicators.length} total flagged`,
    ``,
    ...indicators.map((ind, idx) =>
      [
        `${idx + 1}. [${ind.breach_status}] ${ind.indicator_type} ${ind.code} — ${ind.name}`,
        `   Domain: ${ind.domain} | Owner: ${ind.owner || "Unassigned"}`,
        `   Current: ${fmtMetric(ind.current_value, ind.unit)} | Threshold: ${fmtMetric(ind.threshold, ind.unit)} | Target: ${fmtMetric(ind.target_value, ind.unit)}`,
        ind.escalation_note ? `   Note: ${ind.escalation_note}` : null,
      ]
        .filter((l): l is string => l !== null)
        .join("\n")
    ),
    ``,
    `Action Required: Open the Enterprise Risk workspace in Hijra Bank GRC 360 to review breached indicators and log mitigation actions.`,
  ];

  return { subject, body: lines.join("\n") };
}

export async function dispatchKpiAlertEmail(params: {
  recipients: string[];
  ccRecipients?: string[];
  subject: string;
  body: string;
  config?: KpiAlertConfig;
  metadata?: Record<string, unknown>;
}): Promise<{
  deliveryStatus: AlertDeliveryStatus;
  providerMode: AlertProviderMode;
  providerNote: string;
}> {
  const cfg = params.config ? ensureAlertConfigShape(params.config) : undefined;
  const provider = getAlertProviderStatus(cfg);
  const allRecipients = Array.from(
    new Set([...(params.recipients || []), ...(params.ccRecipients || [])])
  );

  if (!provider.providerConfigured) {
    return {
      deliveryStatus: "LOGGED_NO_PROVIDER",
      providerMode: "IN_APP_LOG_ONLY",
      providerNote:
        "No outbound alert provider active on the server; alert recorded in the in-app dispatch log.",
    };
  }
  if (allRecipients.length === 0 && provider.providerMode !== "WEBHOOK") {
    return {
      deliveryStatus: "LOGGED_NO_PROVIDER",
      providerMode: provider.providerMode,
      providerNote:
        "No recipient email addresses are configured yet; alert recorded in the in-app dispatch log.",
    };
  }

  try {
    if (provider.providerMode === "RESEND") {
      const apiKey = process.env.RESEND_API_KEY?.trim() || "";
      const fromEmail =
        cfg?.smtp.fromEmail || process.env.ALERT_FROM_EMAIL?.trim() || "";
      const fromHeader = cfg?.smtp.fromName
        ? `${cfg.smtp.fromName.replace(/[\r\n<>"]/g, "")} <${fromEmail}>`
        : fromEmail;
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromHeader,
          to: params.recipients.length > 0 ? params.recipients : allRecipients,
          ...(params.ccRecipients && params.ccRecipients.length > 0
            ? { cc: params.ccRecipients }
            : {}),
          subject: params.subject,
          text: params.body,
        }),
        redirect: "error",
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        return {
          deliveryStatus: "FAILED",
          providerMode: "RESEND",
          providerNote: `Email provider returned HTTP ${res.status}.`,
        };
      }
      return {
        deliveryStatus: "DISPATCHED",
        providerMode: "RESEND",
        providerNote: `Dispatched to ${allRecipients.length} recipient(s) via Resend.`,
      };
    }

    if (provider.providerMode === "SMTP") {
      return {
        deliveryStatus: "LOGGED_NO_PROVIDER",
        providerMode: "SMTP",
        providerNote: `SMTP relay (${cfg?.smtp.host || process.env.SMTP_HOST}:${cfg?.smtp.port || process.env.SMTP_PORT || 587}) profile validated and alert queued in dispatch log. Connect an HTTPS webhook or Resend API for direct delivery from this runtime.`,
      };
    }

    const rawUrl =
      cfg?.webhook.enabled && cfg.webhook.url
        ? cfg.webhook.url
        : process.env.ALERT_WEBHOOK_URL?.trim() || "";
    const urlCheck = validateSafeWebhookUrl(rawUrl);
    if (!urlCheck.ok || !urlCheck.value) {
      return {
        deliveryStatus: "FAILED",
        providerMode: "WEBHOOK",
        providerNote: urlCheck.reason || "Configured webhook URL failed security validation.",
      };
    }

    const webhookToken = process.env.ALERT_WEBHOOK_TOKEN?.trim();
    const headerName: WebhookAuthHeaderName = ALLOWED_WEBHOOK_AUTH_HEADERS.includes(
      cfg?.webhook.authHeaderName as WebhookAuthHeaderName
    )
      ? (cfg!.webhook.authHeaderName as WebhookAuthHeaderName)
      : "Authorization";

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (webhookToken) {
      headers[headerName] = headerName === "Authorization" ? `Bearer ${webhookToken}` : webhookToken;
    }

    const includeDetails = cfg?.webhook.includeBreachDetails !== false;
    const payload: Record<string, unknown> = {
      source: "hijra-bank-grc-kpi-alerts",
      to: params.recipients,
      cc: params.ccRecipients || [],
      subject: params.subject,
      sentAt: new Date().toISOString(),
      ...(includeDetails ? { text: params.body, ...(params.metadata ? { details: params.metadata } : {}) } : {}),
    };

    const res = await fetch(urlCheck.value, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return {
        deliveryStatus: "FAILED",
        providerMode: "WEBHOOK",
        providerNote: `Alert webhook returned HTTP ${res.status}.`,
      };
    }
    return {
      deliveryStatus: "DISPATCHED",
      providerMode: "WEBHOOK",
      providerNote: `Dispatched to configured HTTPS webhook${allRecipients.length > 0 ? ` for ${allRecipients.length} recipient(s)` : ""}.`,
    };
  } catch (err) {
    return {
      deliveryStatus: "FAILED",
      providerMode: provider.providerMode,
      providerNote: err instanceof Error ? `Delivery error: ${err.message}` : "Delivery failed.",
    };
  }
}

export interface ChatNotificationDetails {
  title: string;
  severity: AlertSeverity;
  summary: string;
  fields: Array<{ label: string; value: string }>;
  channelLabel?: string;
}

export function buildSlackBreachPayload(details: ChatNotificationDetails): Record<string, unknown> {
  const color = details.severity === "RED" ? "#dc2626" : "#d97706";
  const badge = details.severity === "RED" ? "RED BREACH" : "AMBER WARNING";
  return {
    text: `[Hijra Bank GRC · ${badge}] ${details.title}`,
    attachments: [
      {
        color,
        blocks: [
          {
            type: "header",
            text: {
              type: "plain_text",
              text: `${badge}: ${details.title}`.slice(0, 150),
              emoji: false,
            },
          },
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: details.summary,
            },
          },
          {
            type: "section",
            fields: details.fields.slice(0, 10).map((f) => ({
              type: "mrkdwn",
              text: `*${f.label}*\n${f.value}`,
            })),
          },
          {
            type: "context",
            elements: [
              {
                type: "mrkdwn",
                text: `Hijra Bank Technology GRC · ${details.channelLabel || "Automated Alert"} · ${new Date().toISOString()}`,
              },
            ],
          },
        ],
      },
    ],
  };
}

export function buildTeamsBreachPayload(details: ChatNotificationDetails): Record<string, unknown> {
  const themeColor = details.severity === "RED" ? "DC2626" : "D97706";
  const badge = details.severity === "RED" ? "RED BREACH" : "AMBER WARNING";
  return {
    "@type": "MessageCard",
    "@context": "http://schema.org/extensions",
    themeColor,
    summary: `[Hijra Bank GRC · ${badge}] ${details.title}`,
    title: `${badge}: ${details.title}`,
    sections: [
      {
        activityTitle: "Hijra Bank Technology GRC Notification",
        activitySubtitle: `${details.channelLabel || "Automated KRI Alert"} · ${new Date().toISOString()}`,
        text: details.summary,
        facts: details.fields.slice(0, 10).map((f) => ({
          name: f.label,
          value: f.value,
        })),
        markdown: true,
      },
    ],
  };
}

export async function dispatchChatWebhookNotification(params: {
  platform: "SLACK" | "TEAMS";
  channel: ChatWebhookChannelConfig;
  details: ChatNotificationDetails;
}): Promise<{
  deliveryStatus: AlertDeliveryStatus;
  providerMode: "SLACK" | "TEAMS";
  providerNote: string;
}> {
  const envUrl =
    params.platform === "SLACK"
      ? process.env.SLACK_WEBHOOK_URL?.trim() || ""
      : process.env.TEAMS_WEBHOOK_URL?.trim() || "";
  const rawUrl = params.channel.webhookUrl.trim() || envUrl;
  const label = params.platform === "SLACK" ? "Slack" : "MS Teams";

  if (!rawUrl) {
    return {
      deliveryStatus: "LOGGED_NO_PROVIDER",
      providerMode: params.platform,
      providerNote: `${label} webhook URL is not configured (set it in Alert Settings or ${params.platform}_WEBHOOK_URL env).`,
    };
  }

  const check = validateSafeWebhookUrl(rawUrl);
  if (!check.ok || !check.value) {
    return {
      deliveryStatus: "FAILED",
      providerMode: params.platform,
      providerNote: `${label} webhook rejected: ${check.reason || "Invalid HTTPS URL."}`,
    };
  }

  const body =
    params.platform === "SLACK"
      ? buildSlackBreachPayload({ ...params.details, channelLabel: params.channel.channelLabel })
      : buildTeamsBreachPayload({ ...params.details, channelLabel: params.channel.channelLabel });

  try {
    const res = await fetch(check.value, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return {
        deliveryStatus: "FAILED",
        providerMode: params.platform,
        providerNote: `${label} webhook returned HTTP ${res.status}.`,
      };
    }
    return {
      deliveryStatus: "DISPATCHED",
      providerMode: params.platform,
      providerNote: `Delivered ${params.details.severity} alert to ${label}${params.channel.channelLabel ? ` (${params.channel.channelLabel})` : ""}.`,
    };
  } catch (err) {
    return {
      deliveryStatus: "FAILED",
      providerMode: params.platform,
      providerNote:
        err instanceof Error ? `${label} delivery error: ${err.message}` : `${label} delivery failed.`,
    };
  }
}

export async function dispatchChatWebhooksForBreach(params: {
  state: KpiAlertsStoreState;
  severity: AlertSeverity;
  indicatorType: string;
  indicatorCode: string;
  indicatorName: string;
  previousStatus: "GREEN" | "AMBER" | "RED" | "NEW" | "DIGEST";
  subject: string;
  body: string;
  fields: Array<{ label: string; value: string }>;
  triggeredBy: string;
  triggerMode: "AUTO_BREACH" | "MANUAL_DIGEST";
}): Promise<KpiAlertLogEntry[]> {
  const { state, severity, indicatorType } = params;
  const config = ensureAlertConfigShape(state.config);
  const created: KpiAlertLogEntry[] = [];

  for (const platform of ["SLACK", "TEAMS"] as const) {
    const ch = platform === "SLACK" ? config.slack : config.teams;
    if (!ch.enabled) continue;
    if (!ch.severities.includes(severity)) continue;
    if (
      params.triggerMode === "AUTO_BREACH" &&
      !ch.indicatorTypes.includes(indicatorType as AlertIndicatorType)
    ) {
      continue;
    }

    const res = await dispatchChatWebhookNotification({
      platform,
      channel: ch,
      details: {
        title: `${indicatorType} ${params.indicatorCode}: ${params.indicatorName}`,
        severity,
        summary: `Threshold status transitioned from *${params.previousStatus}* to *${severity}*.`,
        fields: params.fields,
      },
    });

    const logEntry: KpiAlertLogEntry = {
      id: state.nextAlertId++,
      timestamp: new Date().toISOString(),
      triggerMode: params.triggerMode,
      indicatorCode: params.indicatorCode,
      indicatorName: params.indicatorName,
      indicatorType,
      previousBreachStatus: params.previousStatus,
      newBreachStatus: severity,
      currentValue: null,
      threshold: null,
      unit: null,
      recipients: [ch.channelLabel || platform],
      subject: params.subject,
      body: params.body,
      deliveryStatus: res.deliveryStatus,
      providerMode: res.providerMode,
      providerNote: res.providerNote,
      triggeredBy: params.triggeredBy,
    };

    state.logs.unshift(logEntry);
    if (state.logs.length > 200) {
      state.logs.length = 200;
    }
    created.push(logEntry);
  }

  return created;
}

export async function evaluateAndRecordBreachAlert(params: {
  state: KpiAlertsStoreState;
  indicator: IndicatorRecord;
  previousStatus: "GREEN" | "AMBER" | "RED" | "NEW";
  triggeredBy: string;
}): Promise<KpiAlertLogEntry | null> {
  const { state, indicator, previousStatus, triggeredBy } = params;
  const config = ensureAlertConfigShape(state.config);
  state.config = config;

  if (indicator.breach_status === "GREEN") return null;

  const severity = indicator.breach_status as AlertSeverity;
  const isEscalation =
    previousStatus === "NEW" ||
    previousStatus === "GREEN" ||
    (previousStatus === "AMBER" && severity === "RED");

  const { subject, body } = buildSingleBreachEmail(indicator, previousStatus);

  // Trigger automated Slack / MS Teams webhooks independently when enabled and matched
  const chatMatches =
    (config.slack.enabled &&
      config.slack.severities.includes(severity) &&
      config.slack.indicatorTypes.includes(indicator.indicator_type as AlertIndicatorType)) ||
    (config.teams.enabled &&
      config.teams.severities.includes(severity) &&
      config.teams.indicatorTypes.includes(indicator.indicator_type as AlertIndicatorType));

  let firstChatEntry: KpiAlertLogEntry | null = null;
  if (chatMatches) {
    const withinCooldown =
      !isEscalation &&
      config.cooldownMinutes > 0 &&
      state.logs.some(
        (log) =>
          log.triggerMode === "AUTO_BREACH" &&
          (log.providerMode === "SLACK" || log.providerMode === "TEAMS") &&
          log.indicatorCode === indicator.code &&
          log.newBreachStatus === severity &&
          new Date(log.timestamp).getTime() >= Date.now() - config.cooldownMinutes * 60_000
      );

    if (!withinCooldown) {
      const chatLogs = await dispatchChatWebhooksForBreach({
        state,
        severity,
        indicatorType: indicator.indicator_type,
        indicatorCode: indicator.code,
        indicatorName: indicator.name,
        previousStatus,
        subject,
        body,
        fields: [
          { label: "Severity", value: severity },
          { label: "Domain", value: indicator.domain },
          { label: "Current Value", value: fmtMetric(indicator.current_value, indicator.unit) },
          { label: "Threshold", value: fmtMetric(indicator.threshold, indicator.unit) },
          { label: "Target", value: fmtMetric(indicator.target_value, indicator.unit) },
          { label: "Owner", value: indicator.owner || "Unassigned" },
        ],
        triggeredBy,
        triggerMode: "AUTO_BREACH",
      });
      firstChatEntry = chatLogs[0] || null;
    }
  }

  if (!config.enabled) return firstChatEntry;
  if (!config.triggerSeverities.includes(severity)) return firstChatEntry;
  if (!config.indicatorTypes.includes(indicator.indicator_type as AlertIndicatorType)) return firstChatEntry;

  if (severity === "RED" && !config.automation.autoSendOnRedBreach) return firstChatEntry;
  if (severity === "AMBER" && !config.automation.autoSendOnAmberWarning) return firstChatEntry;

  if (!isEscalation && config.cooldownMinutes > 0) {
    const cutoff = Date.now() - config.cooldownMinutes * 60_000;
    const recentSame = state.logs.find(
      (log) =>
        log.triggerMode === "AUTO_BREACH" &&
        log.providerMode !== "SLACK" &&
        log.providerMode !== "TEAMS" &&
        log.indicatorCode === indicator.code &&
        log.newBreachStatus === severity &&
        new Date(log.timestamp).getTime() >= cutoff
    );
    if (recentSame) return firstChatEntry;
  }

  const ccRecipients =
    severity === "RED" ? config.automation.ccEscalationRecipients : [];
  const dispatch = await dispatchKpiAlertEmail({
    recipients: config.recipients,
    ccRecipients,
    subject,
    body,
    config,
    metadata: {
      indicatorCode: indicator.code,
      indicatorName: indicator.name,
      indicatorType: indicator.indicator_type,
      severity,
      currentValue: indicator.current_value,
      threshold: indicator.threshold,
      unit: indicator.unit,
      owner: indicator.owner,
    },
  });

  const entry: KpiAlertLogEntry = {
    id: state.nextAlertId++,
    timestamp: new Date().toISOString(),
    triggerMode: "AUTO_BREACH",
    indicatorCode: indicator.code,
    indicatorName: indicator.name,
    indicatorType: indicator.indicator_type,
    previousBreachStatus: previousStatus,
    newBreachStatus: severity,
    currentValue: indicator.current_value,
    threshold: indicator.threshold,
    unit: indicator.unit,
    recipients: Array.from(new Set([...config.recipients, ...ccRecipients])),
    subject,
    body,
    deliveryStatus: dispatch.deliveryStatus,
    providerMode: dispatch.providerMode,
    providerNote: dispatch.providerNote,
    triggeredBy,
  };

  state.logs.unshift(entry);
  if (state.logs.length > 200) {
    state.logs.length = 200;
  }
  return entry;
}
