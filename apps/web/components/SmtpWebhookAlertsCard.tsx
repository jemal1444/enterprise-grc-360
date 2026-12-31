"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Mail,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Webhook,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";

type AlertSeverity = "RED" | "AMBER";
type AlertIndicatorType = "KPI" | "KRI" | "KCI";
type AlertTransportChannel = "AUTO" | "SMTP" | "WEBHOOK" | "RESEND" | "LOG_ONLY";
type AlertProviderMode = "RESEND" | "WEBHOOK" | "SMTP" | "IN_APP_LOG_ONLY";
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
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [provider, setProvider] = useState<ProviderStatus | null>(null);
  const [logs, setLogs] = useState<AlertLogPreview[]>([]);
  const [canEditTransport, setCanEditTransport] = useState(false);
  const [updatedMeta, setUpdatedMeta] = useState<{ by: string; at: string } | null>(null);

  // Form state (never stores plaintext SMTP password or webhook secret token)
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

  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState("587");
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [smtpUsername, setSmtpUsername] = useState("");
  const [smtpFromEmail, setSmtpFromEmail] = useState("");
  const [smtpFromName, setSmtpFromName] = useState("Hijra Bank GRC Alerts");

  const [webhookEnabled, setWebhookEnabled] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookHeader, setWebhookHeader] = useState<WebhookAuthHeaderName>("Authorization");
  const [webhookDetails, setWebhookDetails] = useState(true);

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

    setProvider(json.provider);
    setLogs((json.logs || []).slice(0, 5));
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

  function toggleSeverity(sev: AlertSeverity) {
    setSeverities((prev) =>
      prev.includes(sev) ? prev.filter((item) => item !== sev) : [...prev, sev]
    );
  }

  function toggleType(type: AlertIndicatorType) {
    setIndicatorTypes((prev) =>
      prev.includes(type) ? prev.filter((item) => item !== type) : [...prev, type]
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");

    if (severities.length === 0) {
      setError("Select at least one trigger severity (RED or AMBER).");
      return;
    }
    if (indicatorTypes.length === 0) {
      setError("Select at least one indicator type (KPI, KRI, or KCI).");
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
      setError("Webhook endpoint must begin with https:// before enabling.");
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
      const msg = "KRI breach alert, SMTP, and webhook settings saved.";
      setNotice(msg);
      onNotify(msg);
      await loadConfig();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save alert settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTestAlert() {
    setError("");
    setNotice("");
    setTesting(true);
    try {
      const res = await fetch(`${apiBase}/admin/alerts/test`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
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
          ? "Test KRI breach alert dispatched successfully."
          : note
      );
      await loadConfig();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send test alert.");
    } finally {
      setTesting(false);
    }
  }

  const recipientCount = countEmails(recipientsText);
  const ccCount = countEmails(ccText);

  return (
    <MotionConfig reducedMotion="user">
      <motion.form
        className="panel ia-form-card swa-card"
        onSubmit={handleSave}
        aria-label="SMTP and webhook KRI alert configuration"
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
              <h3>SMTP &amp; Webhook KRI Breach Alert Configuration</h3>
              <p>
                Customize breach recipients, automated escalation triggers, outbound SMTP relay
                metadata, and HTTPS webhook delivery for Technology GRC alerts.
              </p>
            </div>
          </div>

          <div className="swa-head-actions">
            <button
              type="button"
              className="secondary"
              onClick={() => void loadConfig()}
              disabled={loading || saving || testing}
            >
              <RefreshCw size={13} /> Refresh
            </button>
            {canEditTransport && (
              <button
                type="button"
                className="secondary"
                onClick={() => void handleTestAlert()}
                disabled={loading || saving || testing}
                title="Send a labeled verification event through the active alert channel"
              >
                <Send size={13} /> {testing ? "Sending..." : "Send Test Alert"}
              </button>
            )}
            <button type="submit" className="primary" disabled={loading || saving || testing}>
              <Save size={13} /> {saving ? "Saving..." : "Save Alert Settings"}
            </button>
          </div>
        </div>

        {/* Status & secret readiness bar */}
        <div className="swa-status-strip">
          <div className={`swa-status-item${provider?.providerConfigured ? " ready" : ""}`}>
            <ShieldCheck size={14} />
            <div>
              <small>Active Channel</small>
              <strong>
                {provider ? provider.providerMode.replaceAll("_", " ") : "Loading..."}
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
              <small>ALERT_WEBHOOK_TOKEN</small>
              <strong>{provider?.webhookTokenConfigured ? "Configured" : "Optional / Not Set"}</strong>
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
            <code>ALERT_WEBHOOK_TOKEN</code>, <code>RESEND_API_KEY</code>) and are never stored in
            browser forms.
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

        {/* Section 1: Recipients & Automated Triggers */}
        <div className="swa-section">
          <div className="swa-section-head">
            <h4>Breach Recipients &amp; Automated Email Triggers</h4>
            <label className="report-check">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
              />
              Enable Automatic KRI Breach Alerting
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
                    onChange={() => toggleSeverity("RED")}
                  />
                  RED (Breached)
                </label>
                <label className="report-check">
                  <input
                    type="checkbox"
                    checked={severities.includes("AMBER")}
                    onChange={() => toggleSeverity("AMBER")}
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
                      onChange={() => toggleType(t)}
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

        {/* Section 2: Delivery Channel Selection */}
        <div className="swa-section">
          <div className="swa-section-head">
            <h4>Outbound Transport Selection</h4>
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

          {/* SMTP & Webhook side-by-side */}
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
                <strong>HTTPS Webhook Endpoint</strong>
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
