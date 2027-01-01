"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Hash,
  Mail,
  MessageSquare,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Users,
  Webhook,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";

type AlertSeverity = "RED" | "AMBER";
type AlertIndicatorType = "KPI" | "KRI" | "KCI";
type AlertTransportChannel = "AUTO" | "SMTP" | "WEBHOOK" | "RESEND" | "LOG_ONLY";
type AlertProviderMode =
  | "RESEND"
  | "WEBHOOK"
  | "SMTP"
  | "SLACK"
  | "TEAMS"
  | "IN_APP_LOG_ONLY";
type AlertDeliveryStatus = "DISPATCHED" | "LOGGED_NO_PROVIDER" | "FAILED";
type WebhookAuthHeaderName =
  | "Authorization"
  | "X-Webhook-Secret"
  | "X-API-Key"
  | "X-Alert-Token";

interface AlertSmtpSettings {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  fromEmail: string;
  fromName: string;
}

interface AlertWebhookSettings {
  enabled: boolean;
  url: string;
  authHeaderName: WebhookAuthHeaderName;
  includeBreachDetails: boolean;
}

interface ChatWebhookChannelConfig {
  enabled: boolean;
  webhookUrl: string;
  channelLabel: string;
  severities: AlertSeverity[];
  indicatorTypes: AlertIndicatorType[];
}

interface KpiAlertAutomation {
  autoSendOnRedBreach: boolean;
  autoSendOnAmberWarning: boolean;
  dailyDigestEnabled: boolean;
  dailyDigestTimeUtc: string;
  escalateAfterMinutes: number;
  ccEscalationRecipients: string[];
}

interface AlertConfigPayload {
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

interface ProviderStatus {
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

interface AlertLogPreview {
  id: number;
  timestamp: string;
  triggerMode: "AUTO_BREACH" | "MANUAL_DIGEST" | "TEST_ALERT";
  indicatorCode: string;
  subject: string;
  deliveryStatus: AlertDeliveryStatus;
  providerMode: AlertProviderMode;
  providerNote: string;
}

interface AlertsResponse {
  config: AlertConfigPayload;
  provider: ProviderStatus;
  logs: AlertLogPreview[];
  permissions: {
    canConfigure: boolean;
    canConfigureTransport: boolean;
    canDispatch: boolean;
  };
}

interface Props {
  apiBase: string;
  token: string;
  onNotify: (message: string) => void;
}

const EASE_OUT_QUART = [0.22, 1, 0.36, 1] as const;

function countEmails(raw: string): number {
  return raw
    .split(/[,\n;]+/)
    .map((s) => s.trim())
    .filter(Boolean).length;
}

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function SmtpWebhookAlertsCard({ apiBase, token, onNotify }: Props) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingChannel, setTestingChannel] = useState<"EMAIL" | "SLACK" | "TEAMS" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [provider, setProvider] = useState<ProviderStatus | null>(null);
  const [logs, setLogs] = useState<AlertLogPreview[]>([]);
  const [canEditTransport, setCanEditTransport] = useState(false);
  const [updatedMeta, setUpdatedMeta] = useState<{ by: string; at: string } | null>(null);

  // Email / trigger rules state
  const [enabled, setEnabled] = useState(true);
  const [recipientsText, setRecipientsText] = useState("");
  const [ccText, setCcText] = useState("");
  const [severities, setSeverities] = useState<AlertSeverity[]>(["RED"]);
  const [indicatorTypes, setIndicatorTypes] = useState<AlertIndicatorType[]>(["KPI", "KRI", "KCI"]);
  const [cooldownMinutes, setCooldownMinutes] = useState("60");
  const [preferredChannel, setPreferredChannel] = useState<AlertTransportChannel>("AUTO");

  const [autoRed, setAutoRed] = useState(true);
  const [autoAmber, setAutoAmber] = useState(false);
  const [dailyDigestEnabled, setDailyDigestEnabled] = useState(false);
  const [dailyDigestTimeUtc, setDailyDigestTimeUtc] = useState("07:00");
  const [escalateAfterMinutes, setEscalateAfterMinutes] = useState("240");

  // SMTP metadata (password stays strictly in server SMTP_PASS env)
  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState("587");
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [smtpUsername, setSmtpUsername] = useState("");
  const [smtpFromEmail, setSmtpFromEmail] = useState("");
  const [smtpFromName, setSmtpFromName] = useState("Hijra Bank GRC Alerts");

  // Generic HTTPS webhook
  const [webhookEnabled, setWebhookEnabled] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookHeader, setWebhookHeader] = useState<WebhookAuthHeaderName>("Authorization");
  const [webhookDetails, setWebhookDetails] = useState(true);

  // Slack automated KRI breach webhook
  const [slackEnabled, setSlackEnabled] = useState(false);
  const [slackUrl, setSlackUrl] = useState("");
  const [slackLabel, setSlackLabel] = useState("#grc-risk-alerts");
  const [slackSeverities, setSlackSeverities] = useState<AlertSeverity[]>(["AMBER", "RED"]);
  const [slackTypes, setSlackTypes] = useState<AlertIndicatorType[]>(["KRI"]);

  // MS Teams automated KRI breach webhook
  const [teamsEnabled, setTeamsEnabled] = useState(false);
  const [teamsUrl, setTeamsUrl] = useState("");
  const [teamsLabel, setTeamsLabel] = useState("Risk Operations Channel");
  const [teamsSeverities, setTeamsSeverities] = useState<AlertSeverity[]>(["AMBER", "RED"]);
  const [teamsTypes, setTeamsTypes] = useState<AlertIndicatorType[]>(["KRI"]);

  const hydrateFromPayload = useCallback((json: AlertsResponse) => {
    const cfg = json.config;
    setEnabled(cfg.enabled);
    setRecipientsText(cfg.recipients.join(", "));
    setCcText((cfg.automation?.ccEscalationRecipients ?? []).join(", "));
    setSeverities(cfg.triggerSeverities);
    setIndicatorTypes(cfg.indicatorTypes);
    setCooldownMinutes(String(cfg.cooldownMinutes));
    setPreferredChannel(cfg.preferredChannel ?? "AUTO");

    setAutoRed(cfg.automation?.autoSendOnRedBreach ?? true);
    setAutoAmber(cfg.automation?.autoSendOnAmberWarning ?? false);
    setDailyDigestEnabled(cfg.automation?.dailyDigestEnabled ?? false);
    setDailyDigestTimeUtc(cfg.automation?.dailyDigestTimeUtc ?? "07:00");
    setEscalateAfterMinutes(String(cfg.automation?.escalateAfterMinutes ?? 240));

    setSmtpHost(cfg.smtp?.host ?? "");
    setSmtpPort(String(cfg.smtp?.port ?? 587));
    setSmtpSecure(Boolean(cfg.smtp?.secure));
    setSmtpUsername(cfg.smtp?.username ?? "");
    setSmtpFromEmail(cfg.smtp?.fromEmail ?? "");
    setSmtpFromName(cfg.smtp?.fromName ?? "Hijra Bank GRC Alerts");

    setWebhookEnabled(Boolean(cfg.webhook?.enabled));
    setWebhookUrl(cfg.webhook?.url ?? "");
    setWebhookHeader(cfg.webhook?.authHeaderName ?? "Authorization");
    setWebhookDetails(cfg.webhook?.includeBreachDetails !== false);

    setSlackEnabled(Boolean(cfg.slack?.enabled));
    setSlackUrl(cfg.slack?.webhookUrl ?? "");
    setSlackLabel(cfg.slack?.channelLabel ?? "#grc-risk-alerts");
    setSlackSeverities(cfg.slack?.severities ?? ["AMBER", "RED"]);
    setSlackTypes(cfg.slack?.indicatorTypes ?? ["KRI"]);

    setTeamsEnabled(Boolean(cfg.teams?.enabled));
    setTeamsUrl(cfg.teams?.webhookUrl ?? "");
    setTeamsLabel(cfg.teams?.channelLabel ?? "Risk Operations Channel");
    setTeamsSeverities(cfg.teams?.severities ?? ["AMBER", "RED"]);
    setTeamsTypes(cfg.teams?.indicatorTypes ?? ["KRI"]);

    setProvider(json.provider);
    setLogs((json.logs || []).slice(0, 6));
    setCanEditTransport(Boolean(json.permissions?.canConfigureTransport));
    setUpdatedMeta({ by: cfg.updatedBy, at: cfg.updatedAt });
  }, []);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${apiBase}/indicators/alerts`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        cache: "no-store",
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(body.message || `Failed to load alert configuration (HTTP ${res.status})`);
      }
      const json = (await res.json()) as AlertsResponse;
      hydrateFromPayload(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load alert configuration.");
    } finally {
      setLoading(false);
    }
  }, [apiBase, token, hydrateFromPayload]);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  function toggleInList<T extends string>(
    list: T[],
    value: T,
    setter: (next: T[]) => void
  ) {
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");

    if (severities.length === 0) {
      setError("Select at least one email trigger severity (RED or AMBER).");
      return;
    }
    if (indicatorTypes.length === 0) {
      setError("Select at least one email indicator type (KPI, KRI, or KCI).");
      return;
    }
    const cd = Number(cooldownMinutes);
    if (!Number.isFinite(cd) || cd < 0 || cd > 10080) {
      setError("Cooldown must be between 0 and 10,080 minutes.");
      return;
    }
    const esc = Number(escalateAfterMinutes);
    if (!Number.isFinite(esc) || esc < 15 || esc > 10080) {
      setError("Escalation interval must be between 15 and 10,080 minutes.");
      return;
    }
    const portNum = Number(smtpPort);
    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
      setError("SMTP port must be an integer between 1 and 65535.");
      return;
    }
    if (webhookEnabled && !webhookUrl.trim().startsWith("https://")) {
      setError("Generic webhook endpoint must begin with https:// before enabling.");
      return;
    }
    if (slackEnabled && !slackUrl.trim().startsWith("https://") && !provider?.envSlackConfigured) {
      setError("Enter a valid https:// Slack incoming webhook URL before enabling.");
      return;
    }
    if (slackSeverities.length === 0 || slackTypes.length === 0) {
      setError("Slack requires at least one severity and one indicator type.");
      return;
    }
    if (teamsEnabled && !teamsUrl.trim().startsWith("https://") && !provider?.envTeamsConfigured) {
      setError("Enter a valid https:// MS Teams incoming webhook URL before enabling.");
      return;
    }
    if (teamsSeverities.length === 0 || teamsTypes.length === 0) {
      setError("MS Teams requires at least one severity and one indicator type.");
      return;
    }

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        enabled,
        recipients: recipientsText,
        triggerSeverities: severities,
        indicatorTypes,
        cooldownMinutes: Math.round(cd),
        automation: {
          autoSendOnRedBreach: autoRed,
          autoSendOnAmberWarning: autoAmber,
          dailyDigestEnabled,
          dailyDigestTimeUtc: dailyDigestTimeUtc.trim() || "07:00",
          escalateAfterMinutes: Math.round(esc),
          ccEscalationRecipients: ccText,
        },
      };

      if (canEditTransport) {
        payload.preferredChannel = preferredChannel;
        payload.smtp = {
          host: smtpHost.trim(),
          port: portNum,
          secure: smtpSecure,
          username: smtpUsername.trim(),
          fromEmail: smtpFromEmail.trim(),
          fromName: smtpFromName.trim() || "Hijra Bank GRC Alerts",
        };
        payload.webhook = {
          enabled: webhookEnabled,
          url: webhookUrl.trim(),
          authHeaderName: webhookHeader,
          includeBreachDetails: webhookDetails,
        };
        payload.slack = {
          enabled: slackEnabled,
          webhookUrl: slackUrl.trim(),
          channelLabel: slackLabel.trim() || "#grc-risk-alerts",
          severities: slackSeverities,
          indicatorTypes: slackTypes,
        };
        payload.teams = {
          enabled: teamsEnabled,
          webhookUrl: teamsUrl.trim(),
          channelLabel: teamsLabel.trim() || "Risk Operations Channel",
          severities: teamsSeverities,
          indicatorTypes: teamsTypes,
        };
      }

      const res = await fetch(`${apiBase}/indicators/alerts`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as {
        message?: string;
        config?: AlertConfigPayload;
        provider?: ProviderStatus;
      };
      if (!res.ok) {
        throw new Error(json.message || `Unable to save alert settings (HTTP ${res.status})`);
      }
      if (json.provider) setProvider(json.provider);
      if (json.config) setUpdatedMeta({ by: json.config.updatedBy, at: json.config.updatedAt });
      const msg = "Alert routing, SMTP, Slack, MS Teams, and webhook settings saved.";
      setNotice(msg);
      onNotify(msg);
      await loadConfig();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save alert settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTestChannel(channel: "EMAIL" | "SLACK" | "TEAMS") {
    setError("");
    setNotice("");
    setTestingChannel(channel);
    try {
      const res = await fetch(`${apiBase}/admin/alerts/test`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ channel }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        message?: string;
        alert?: AlertLogPreview;
      };
      if (!res.ok) {
        throw new Error(json.message || `Test dispatch failed (HTTP ${res.status})`);
      }
      const note = json.alert?.providerNote || "Test notification processed.";
      setNotice(note);
      onNotify(
        json.alert?.deliveryStatus === "DISPATCHED"
          ? `Test ${channel} notification dispatched successfully.`
          : note
      );
      await loadConfig();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send test alert.");
    } finally {
      setTestingChannel(null);
    }
  }

  const recipientCount = countEmails(recipientsText);
  const ccCount = countEmails(ccText);
  const isBusy = loading || saving || testingChannel !== null;

  return (
    <MotionConfig reducedMotion="user">
      <motion.form
        className="panel ia-form-card swa-card"
        onSubmit={handleSave}
        aria-label="SMTP, Slack, MS Teams, and webhook KRI alert configuration"
        initial={{ opacity: 0, y: 12, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.36, ease: EASE_OUT_QUART }}
      >
        <div className="panel-head swa-head">
          <div className="swa-title-wrap">
            <span className="swa-icon-badge">
              <Mail size={16} />
            </span>
            <div>
              <h3>SMTP, Slack, MS Teams &amp; Webhook KRI Breach Alerts</h3>
              <p>
                Configure breach recipients, automated AMBER/RED triggers, Slack &amp; Microsoft
                Teams channels, outbound SMTP metadata, and HTTPS webhook delivery.
              </p>
            </div>
          </div>

          <div className="swa-head-actions">
            <button
              type="button"
              className="secondary"
              onClick={() => void loadConfig()}
              disabled={isBusy}
            >
              <RefreshCw size={13} /> Refresh
            </button>
            {canEditTransport && (
              <button
                type="button"
                className="secondary"
                onClick={() => void handleTestChannel("EMAIL")}
                disabled={isBusy}
                title="Send a labeled verification event through the active email/webhook channel"
              >
                <Send size={13} /> {testingChannel === "EMAIL" ? "Sending..." : "Test Email/Hook"}
              </button>
            )}
            <button type="submit" className="primary" disabled={isBusy}>
              <Save size={13} /> {saving ? "Saving..." : "Save Alert Settings"}
            </button>
          </div>
        </div>

        {/* Status & readiness bar */}
        <div className="swa-status-strip swa-status-strip-6">
          <div className={`swa-status-item${provider?.providerConfigured ? " ready" : ""}`}>
            <ShieldCheck size={14} />
            <div>
              <small>Email / Hook</small>
              <strong>
                {provider ? provider.providerMode.replaceAll("_", " ") : "Loading..."}
              </strong>
            </div>
          </div>
          <div className={`swa-status-item${slackEnabled && (slackUrl || provider?.envSlackConfigured) ? " ready" : ""}`}>
            <Hash size={14} />
            <div>
              <small>Slack Alerts</small>
              <strong>
                {slackEnabled
                  ? slackSeverities.join("/")
                  : provider?.envSlackConfigured
                    ? "Env Ready"
                    : "Off"}
              </strong>
            </div>
          </div>
          <div className={`swa-status-item${teamsEnabled && (teamsUrl || provider?.envTeamsConfigured) ? " ready" : ""}`}>
            <Users size={14} />
            <div>
              <small>MS Teams Alerts</small>
              <strong>
                {teamsEnabled
                  ? teamsSeverities.join("/")
                  : provider?.envTeamsConfigured
                    ? "Env Ready"
                    : "Off"}
              </strong>
            </div>
          </div>
          <div className={`swa-status-item${provider?.smtpPassConfigured ? " ready" : ""}`}>
            <Mail size={14} />
            <div>
              <small>SMTP_PASS Env</small>
              <strong>{provider?.smtpPassConfigured ? "Configured" : "Not Set"}</strong>
            </div>
          </div>
          <div className={`swa-status-item${provider?.webhookTokenConfigured ? " ready" : ""}`}>
            <Webhook size={14} />
            <div>
              <small>Webhook Token</small>
              <strong>{provider?.webhookTokenConfigured ? "Configured" : "Optional"}</strong>
            </div>
          </div>
          <div className={`swa-status-item${provider?.resendConfigured ? " ready" : ""}`}>
            <CheckCircle2 size={14} />
            <div>
              <small>RESEND_API_KEY</small>
              <strong>{provider?.resendConfigured ? "Configured" : "Not Set"}</strong>
            </div>
          </div>
        </div>

        {provider && (
          <div className="swa-callout">
            <strong>Delivery status:</strong> {provider.providerLabel}. Passwords and API tokens
            stay exclusively in server environment variables (<code>SMTP_PASS</code>,{" "}
            <code>ALERT_WEBHOOK_TOKEN</code>, <code>RESEND_API_KEY</code>,{" "}
            <code>SLACK_WEBHOOK_URL</code>, <code>TEAMS_WEBHOOK_URL</code>) and outbound webhook
            URLs are strictly restricted to public HTTPS endpoints.
          </div>
        )}

        {error && (
          <div className="error" role="alert" style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <AlertTriangle size={14} />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="swa-notice" role="status">
            <CheckCircle2 size={14} />
            <span>{notice}</span>
          </div>
        )}

        {/* Section 1: Slack & MS Teams Automated KRI Breach Notifications */}
        <div className="swa-section">
          <div className="swa-section-head">
            <h4>Slack &amp; Microsoft Teams Automated KRI Breach Notifications</h4>
            <small className="swa-meta">
              Fires automatically whenever a matching KRI, KPI, or KCI crosses an AMBER or RED
              threshold
            </small>
          </div>

          <div className="swa-two-col">
            {/* Slack card */}
            <div className="swa-subcard swa-chat-slack">
              <div className="swa-subcard-head swa-chat-head">
                <div className="swa-chat-title">
                  <Hash size={14} />
                  <strong>Slack Incoming Webhook</strong>
                </div>
                {canEditTransport && (
                  <button
                    type="button"
                    className="secondary swa-mini-btn"
                    onClick={() => void handleTestChannel("SLACK")}
                    disabled={isBusy || (!slackUrl.trim() && !provider?.envSlackConfigured)}
                  >
                    <Send size={12} /> {testingChannel === "SLACK" ? "Testing..." : "Test Slack"}
                  </button>
                )}
              </div>

              <label className="report-check">
                <input
                  type="checkbox"
                  checked={slackEnabled}
                  disabled={!canEditTransport}
                  onChange={(e) => setSlackEnabled(e.target.checked)}
                />
                Enable automated Slack notifications on threshold breach
              </label>

              <div className="ia-form-grid swa-subgrid">
                <label className="swa-span-2">
                  Slack Incoming Webhook URL (HTTPS)
                  <input
                    type="url"
                    value={slackUrl}
                    disabled={!canEditTransport}
                    onChange={(e) => setSlackUrl(e.target.value)}
                    placeholder={
                      provider?.envSlackConfigured
                        ? "Using SLACK_WEBHOOK_URL from server env (optional override)"
                        : "https://hooks.slack.com/services/T000/B000/XXXXXX"
                    }
                  />
                </label>
                <label className="swa-span-2">
                  Channel Label
                  <input
                    value={slackLabel}
                    disabled={!canEditTransport}
                    onChange={(e) => setSlackLabel(e.target.value)}
                    placeholder="#grc-risk-alerts"
                  />
                </label>
              </div>

              <div className="swa-chat-filters">
                <div>
                  <span className="ia-field-lbl">Severities</span>
                  <div className="swa-inline-checks">
                    {(["AMBER", "RED"] as AlertSeverity[]).map((sev) => (
                      <label key={sev} className="report-check">
                        <input
                          type="checkbox"
                          checked={slackSeverities.includes(sev)}
                          disabled={!canEditTransport}
                          onChange={() => toggleInList(slackSeverities, sev, setSlackSeverities)}
                        />
                        {sev === "AMBER" ? "AMBER (Warning)" : "RED (Breach)"}
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="ia-field-lbl">Types</span>
                  <div className="swa-inline-checks">
                    {(["KRI", "KPI", "KCI"] as AlertIndicatorType[]).map((t) => (
                      <label key={t} className="report-check">
                        <input
                          type="checkbox"
                          checked={slackTypes.includes(t)}
                          disabled={!canEditTransport}
                          onChange={() => toggleInList(slackTypes, t, setSlackTypes)}
                        />
                        {t}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* MS Teams card */}
            <div className="swa-subcard swa-chat-teams">
              <div className="swa-subcard-head swa-chat-head">
                <div className="swa-chat-title">
                  <MessageSquare size={14} />
                  <strong>Microsoft Teams Incoming Webhook</strong>
                </div>
                {canEditTransport && (
                  <button
                    type="button"
                    className="secondary swa-mini-btn"
                    onClick={() => void handleTestChannel("TEAMS")}
                    disabled={isBusy || (!teamsUrl.trim() && !provider?.envTeamsConfigured)}
                  >
                    <Send size={12} /> {testingChannel === "TEAMS" ? "Testing..." : "Test Teams"}
                  </button>
                )}
              </div>

              <label className="report-check">
                <input
                  type="checkbox"
                  checked={teamsEnabled}
                  disabled={!canEditTransport}
                  onChange={(e) => setTeamsEnabled(e.target.checked)}
                />
                Enable automated MS Teams notifications on threshold breach
              </label>

              <div className="ia-form-grid swa-subgrid">
                <label className="swa-span-2">
                  MS Teams Webhook / Workflow URL (HTTPS)
                  <input
                    type="url"
                    value={teamsUrl}
                    disabled={!canEditTransport}
                    onChange={(e) => setTeamsUrl(e.target.value)}
                    placeholder={
                      provider?.envTeamsConfigured
                        ? "Using TEAMS_WEBHOOK_URL from server env (optional override)"
                        : "https://hijrabank.webhook.office.com/webhookb2/..."
                    }
                  />
                </label>
                <label className="swa-span-2">
                  Team / Channel Label
                  <input
                    value={teamsLabel}
                    disabled={!canEditTransport}
                    onChange={(e) => setTeamsLabel(e.target.value)}
                    placeholder="Risk Operations Channel"
                  />
                </label>
              </div>

              <div className="swa-chat-filters">
                <div>
                  <span className="ia-field-lbl">Severities</span>
                  <div className="swa-inline-checks">
                    {(["AMBER", "RED"] as AlertSeverity[]).map((sev) => (
                      <label key={sev} className="report-check">
                        <input
                          type="checkbox"
                          checked={teamsSeverities.includes(sev)}
                          disabled={!canEditTransport}
                          onChange={() => toggleInList(teamsSeverities, sev, setTeamsSeverities)}
                        />
                        {sev === "AMBER" ? "AMBER (Warning)" : "RED (Breach)"}
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="ia-field-lbl">Types</span>
                  <div className="swa-inline-checks">
                    {(["KRI", "KPI", "KCI"] as AlertIndicatorType[]).map((t) => (
                      <label key={t} className="report-check">
                        <input
                          type="checkbox"
                          checked={teamsTypes.includes(t)}
                          disabled={!canEditTransport}
                          onChange={() => toggleInList(teamsTypes, t, setTeamsTypes)}
                        />
                        {t}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Email Recipients & Automated Triggers */}
        <div className="swa-section">
          <div className="swa-section-head">
            <h4>Email Breach Recipients &amp; Automated Triggers</h4>
            <label className="report-check">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
              />
              Enable Automatic Email KRI Breach Alerting
            </label>
          </div>

          <div className="swa-two-col">
            <label>
              Primary Alert Recipients ({recipientCount} configured)
              <textarea
                rows={3}
                value={recipientsText}
                onChange={(e) => setRecipientsText(e.target.value)}
                placeholder="cro@hijrabank.com, risk.committee@hijrabank.com, ciso@hijrabank.com"
              />
            </label>

            <label>
              Escalation CC Recipients ({ccCount} configured — copied on RED breaches)
              <textarea
                rows={3}
                value={ccText}
                onChange={(e) => setCcText(e.target.value)}
                placeholder="internal.audit@hijrabank.com, it.director@hijrabank.com"
              />
            </label>
          </div>

          <div className="ia-form-grid swa-compact-grid">
            <div className="swa-check-group">
              <span className="ia-field-lbl">Trigger Severities</span>
              <div className="swa-inline-checks">
                <label className="report-check">
                  <input
                    type="checkbox"
                    checked={severities.includes("RED")}
                    onChange={() => toggleInList(severities, "RED", setSeverities)}
                  />
                  RED (Breached)
                </label>
                <label className="report-check">
                  <input
                    type="checkbox"
                    checked={severities.includes("AMBER")}
                    onChange={() => toggleInList(severities, "AMBER", setSeverities)}
                  />
                  AMBER (Warning)
                </label>
              </div>
            </div>

            <div className="swa-check-group">
              <span className="ia-field-lbl">Monitored Indicators</span>
              <div className="swa-inline-checks">
                {(["KPI", "KRI", "KCI"] as AlertIndicatorType[]).map((t) => (
                  <label key={t} className="report-check">
                    <input
                      type="checkbox"
                      checked={indicatorTypes.includes(t)}
                      onChange={() => toggleInList(indicatorTypes, t, setIndicatorTypes)}
                    />
                    {t}
                  </label>
                ))}
              </div>
            </div>

            <label>
              Duplicate Cooldown (Minutes)
              <input
                type="number"
                min={0}
                max={10080}
                value={cooldownMinutes}
                onChange={(e) => setCooldownMinutes(e.target.value)}
              />
            </label>

            <label>
              Escalation Repeat Interval (Minutes)
              <input
                type="number"
                min={15}
                max={10080}
                value={escalateAfterMinutes}
                onChange={(e) => setEscalateAfterMinutes(e.target.value)}
              />
            </label>

            <label>
              Daily Digest Time (UTC)
              <input
                type="time"
                value={dailyDigestTimeUtc}
                onChange={(e) => setDailyDigestTimeUtc(e.target.value)}
                disabled={!dailyDigestEnabled}
              />
            </label>

            <div className="swa-check-group">
              <span className="ia-field-lbl">Automated Trigger Rules</span>
              <div className="swa-stack-checks">
                <label className="report-check">
                  <input
                    type="checkbox"
                    checked={autoRed}
                    onChange={(e) => setAutoRed(e.target.checked)}
                  />
                  Send immediately on RED breach
                </label>
                <label className="report-check">
                  <input
                    type="checkbox"
                    checked={autoAmber}
                    onChange={(e) => setAutoAmber(e.target.checked)}
                  />
                  Send automatically on AMBER warning
                </label>
                <label className="report-check">
                  <input
                    type="checkbox"
                    checked={dailyDigestEnabled}
                    onChange={(e) => setDailyDigestEnabled(e.target.checked)}
                  />
                  Schedule daily summary digest email
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: SMTP & Generic Webhook */}
        <div className="swa-section">
          <div className="swa-section-head">
            <h4>Email Transport: SMTP Relay &amp; Custom Webhook</h4>
            <label className="swa-channel-select">
              <span>Preferred Channel</span>
              <select
                value={preferredChannel}
                disabled={!canEditTransport}
                onChange={(e) => setPreferredChannel(e.target.value as AlertTransportChannel)}
              >
                <option value="AUTO">Auto-select active provider</option>
                <option value="WEBHOOK">HTTPS Webhook Relay</option>
                <option value="SMTP">SMTP Relay Metadata</option>
                <option value="RESEND">Resend Email API (env)</option>
                <option value="LOG_ONLY">In-App Dispatch Log Only</option>
              </select>
            </label>
          </div>

          <div className="swa-two-col">
            <div className="swa-subcard">
              <div className="swa-subcard-head">
                <Mail size={14} />
                <strong>SMTP Relay Settings</strong>
              </div>
              <div className="ia-form-grid swa-subgrid">
                <label>
                  SMTP Host
                  <input
                    value={smtpHost}
                    disabled={!canEditTransport}
                    onChange={(e) => setSmtpHost(e.target.value)}
                    placeholder="smtp.hijrabank.com"
                  />
                </label>
                <label>
                  Port
                  <input
                    type="number"
                    min={1}
                    max={65535}
                    value={smtpPort}
                    disabled={!canEditTransport}
                    onChange={(e) => setSmtpPort(e.target.value)}
                  />
                </label>
                <label>
                  SMTP Username
                  <input
                    value={smtpUsername}
                    disabled={!canEditTransport}
                    onChange={(e) => setSmtpUsername(e.target.value)}
                    placeholder="grc-alerts@hijrabank.com"
                    autoComplete="off"
                  />
                </label>
                <label>
                  Sender (From) Email
                  <input
                    type="email"
                    value={smtpFromEmail}
                    disabled={!canEditTransport}
                    onChange={(e) => setSmtpFromEmail(e.target.value)}
                    placeholder="noreply-grc@hijrabank.com"
                  />
                </label>
                <label className="swa-span-2">
                  Sender Display Name
                  <input
                    value={smtpFromName}
                    disabled={!canEditTransport}
                    onChange={(e) => setSmtpFromName(e.target.value)}
                    placeholder="Hijra Bank GRC Alerts"
                  />
                </label>
              </div>
              <label className="report-check" style={{ marginTop: 8 }}>
                <input
                  type="checkbox"
                  checked={smtpSecure}
                  disabled={!canEditTransport}
                  onChange={(e) => setSmtpSecure(e.target.checked)}
                />
                Require implicit TLS/SSL (recommended for port 465)
              </label>
              <small className="swa-hint">
                Set <code>SMTP_PASS</code> in server environment variables to authenticate relay
                delivery without storing passwords in application state.
              </small>
            </div>

            <div className="swa-subcard">
              <div className="swa-subcard-head">
                <Webhook size={14} />
                <strong>Custom HTTPS Webhook Endpoint</strong>
              </div>
              <label className="report-check" style={{ marginBottom: 8 }}>
                <input
                  type="checkbox"
                  checked={webhookEnabled}
                  disabled={!canEditTransport}
                  onChange={(e) => setWebhookEnabled(e.target.checked)}
                />
                Enable outbound HTTPS webhook dispatch for breach events
              </label>
              <label>
                Webhook Endpoint URL (HTTPS only)
                <input
                  type="url"
                  value={webhookUrl}
                  disabled={!canEditTransport}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://alerts.example.org/hooks/grc-breach"
                />
              </label>
              <div className="ia-form-grid swa-subgrid" style={{ marginTop: 8 }}>
                <label>
                  Secret Header Name
                  <select
                    value={webhookHeader}
                    disabled={!canEditTransport}
                    onChange={(e) => setWebhookHeader(e.target.value as WebhookAuthHeaderName)}
                  >
                    <option value="Authorization">Authorization (Bearer)</option>
                    <option value="X-Webhook-Secret">X-Webhook-Secret</option>
                    <option value="X-API-Key">X-API-Key</option>
                    <option value="X-Alert-Token">X-Alert-Token</option>
                  </select>
                </label>
                <label className="report-check" style={{ alignSelf: "end", paddingBottom: 8 }}>
                  <input
                    type="checkbox"
                    checked={webhookDetails}
                    disabled={!canEditTransport}
                    onChange={(e) => setWebhookDetails(e.target.checked)}
                  />
                  Include full KRI payload
                </label>
              </div>
              <small className="swa-hint">
                Only public HTTPS endpoints are permitted (private and local network addresses are
                blocked). Set <code>ALERT_WEBHOOK_TOKEN</code> on the server to attach auth headers.
              </small>
            </div>
          </div>
        </div>

        {/* Recent dispatch activity */}
        {logs.length > 0 && (
          <div className="swa-section">
            <div className="swa-section-head">
              <h4>Recent Dispatch &amp; Test Activity</h4>
              {updatedMeta && (
                <small className="swa-meta">
                  Last saved by {updatedMeta.by} · {formatTime(updatedMeta.at)}
                </small>
              )}
            </div>
            <div className="rf-table-wrap">
              <table className="rf-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Event</th>
                    <th>Channel</th>
                    <th>Status</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((entry) => (
                    <tr key={entry.id}>
                      <td className="tabular-nums" style={{ whiteSpace: "nowrap" }}>
                        {formatTime(entry.timestamp)}
                      </td>
                      <td>
                        <strong>{entry.indicatorCode}</strong>
                        <small>
                          {entry.triggerMode === "TEST_ALERT"
                            ? "Test verification"
                            : entry.triggerMode === "MANUAL_DIGEST"
                              ? "Manual digest"
                              : "Auto breach"}
                        </small>
                      </td>
                      <td>{entry.providerMode.replaceAll("_", " ")}</td>
                      <td>
                        <span
                          className={`ka-sev ${
                            entry.deliveryStatus === "DISPATCHED"
                              ? "dispatched"
                              : entry.deliveryStatus === "FAILED"
                                ? "failed"
                                : "logged"
                          }`}
                        >
                          {entry.deliveryStatus === "DISPATCHED"
                            ? "Dispatched"
                            : entry.deliveryStatus === "FAILED"
                              ? "Failed"
                              : "Logged"}
                        </span>
                      </td>
                      <td>
                        <small style={{ marginTop: 0 }}>{entry.providerNote}</small>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </motion.form>
    </MotionConfig>
  );
}
