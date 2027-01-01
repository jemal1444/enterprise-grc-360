"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Bell,
  ChevronDown,
  ChevronUp,
  Copy,
  Mail,
  RefreshCw,
  Send,
  Settings2,
  X,
} from "lucide-react";

type AlertSeverity = "RED" | "AMBER";
type AlertIndicatorType = "KPI" | "KRI" | "KCI";
type AlertDeliveryStatus = "DISPATCHED" | "LOGGED_NO_PROVIDER" | "FAILED";
type AlertProviderMode = "RESEND" | "WEBHOOK" | "SMTP" | "SLACK" | "TEAMS" | "IN_APP_LOG_ONLY";

interface AlertConfig {
  enabled: boolean;
  recipients: string[];
  triggerSeverities: AlertSeverity[];
  indicatorTypes: AlertIndicatorType[];
  cooldownMinutes: number;
  updatedBy: string;
  updatedAt: string;
}

interface AlertLogEntry {
  id: number;
  timestamp: string;
  triggerMode: "AUTO_BREACH" | "MANUAL_DIGEST" | "TEST_ALERT";
  indicatorCode: string;
  indicatorName: string;
  indicatorType: string;
  previousBreachStatus: string;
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

interface BreachedIndicator {
  id: number;
  code: string;
  name: string;
  indicator_type: string;
  domain: string;
  current_value: number;
  threshold: number;
  target_value: number;
  unit: string | null;
  owner: string | null;
  breach_status: "GREEN" | "AMBER" | "RED";
}

interface AlertsApiPayload {
  config: AlertConfig;
  logs: AlertLogEntry[];
  totalIndicators: number;
  breachedIndicators: BreachedIndicator[];
  allFlaggedCount: number;
  provider: {
    providerConfigured: boolean;
    providerMode: AlertProviderMode;
    providerLabel: string;
  };
  digestPreview: { subject: string; body: string } | null;
  permissions: {
    canConfigure: boolean;
    canDispatch: boolean;
  };
}

interface Props {
  apiBase: string;
  token: string;
  onNotify: (message: string) => void;
}

function formatStatusLabel(status: AlertDeliveryStatus): string {
  if (status === "DISPATCHED") return "Dispatched";
  if (status === "FAILED") return "Failed";
  return "Logged (No Provider)";
}

function formatTimestamp(iso: string): string {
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

interface ConfigModalProps {
  initial: AlertConfig;
  providerLabel: string;
  saving: boolean;
  onClose: () => void;
  onSave: (payload: {
    enabled: boolean;
    recipients: string;
    triggerSeverities: AlertSeverity[];
    indicatorTypes: AlertIndicatorType[];
    cooldownMinutes: number;
  }) => Promise<void>;
}

function AlertConfigModal({
  initial,
  providerLabel,
  saving,
  onClose,
  onSave,
}: ConfigModalProps) {
  const [enabled, setEnabled] = useState<boolean>(initial.enabled);
  const [recipients, setRecipients] = useState<string>(initial.recipients.join(", "));
  const [severities, setSeverities] = useState<AlertSeverity[]>(initial.triggerSeverities);
  const [types, setTypes] = useState<AlertIndicatorType[]>(initial.indicatorTypes);
  const [cooldown, setCooldown] = useState<string>(String(initial.cooldownMinutes));
  const [formError, setFormError] = useState<string>("");

  function toggleSeverity(sev: AlertSeverity) {
    setSeverities((prev) =>
      prev.includes(sev) ? prev.filter((s) => s !== sev) : [...prev, sev]
    );
  }

  function toggleType(t: AlertIndicatorType) {
    setTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    if (severities.length === 0) {
      setFormError("Select at least one threshold severity trigger.");
      return;
    }
    if (types.length === 0) {
      setFormError("Select at least one indicator type (KPI, KRI, or KCI).");
      return;
    }
    const cd = Number(cooldown);
    if (!Number.isFinite(cd) || cd < 0 || cd > 10080) {
      setFormError("Cooldown must be between 0 and 10,080 minutes.");
      return;
    }
    await onSave({
      enabled,
      recipients,
      triggerSeverities: severities,
      indicatorTypes: types,
      cooldownMinutes: Math.round(cd),
    });
  }

  return (
    <div className="rf-modal-backdrop" role="dialog" aria-modal="true" aria-label="Configure KPI threshold email alerts">
      <form className="rf-modal" onSubmit={handleSubmit}>
        <div className="rf-modal-head">
          <div>
            <small style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.4 }}>
              Enterprise Risk Notifications
            </small>
            <h3>KPI Threshold Email Alert Rules</h3>
          </div>
          <button
            type="button"
            className="secondary"
            onClick={onClose}
            aria-label="Close alert configuration modal"
            style={{ padding: "6px 8px" }}
          >
            <X size={15} />
          </button>
        </div>

        <div className="rf-modal-body">
          <div className="ka-note">
            <strong>Delivery Mode:</strong> {providerLabel}. Configure server environment variables{" "}
            <code>RESEND_API_KEY</code> + <code>ALERT_FROM_EMAIL</code> (or{" "}
            <code>ALERT_WEBHOOK_URL</code>) for external email delivery; otherwise alerts are recorded in the in-app dispatch log with a copyable digest.
          </div>

          <label className="ka-check">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            Automatically evaluate and trigger alerts when indicators exceed thresholds
          </label>

          <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
            Recipient Email Addresses (comma or newline separated)
            <textarea
              rows={3}
              value={recipients}
              onChange={(e) => setRecipients(e.target.value)}
              placeholder="risk.committee@bank.com, cro@bank.com"
              style={{
                display: "block",
                width: "100%",
                marginTop: 6,
                padding: "9px 11px",
                border: "1px solid #cbd5e1",
                borderRadius: 7,
                fontSize: 12,
                color: "#0f172a",
                resize: "vertical",
              }}
            />
          </label>

          <div className="rf-form-grid">
            <div>
              <span style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#334155", marginBottom: 6 }}>
                Trigger Severities
              </span>
              <div className="ka-checks">
                <label className="ka-check">
                  <input
                    type="checkbox"
                    checked={severities.includes("RED")}
                    onChange={() => toggleSeverity("RED")}
                  />
                  RED (Breached)
                </label>
                <label className="ka-check">
                  <input
                    type="checkbox"
                    checked={severities.includes("AMBER")}
                    onChange={() => toggleSeverity("AMBER")}
                  />
                  AMBER (Warning)
                </label>
              </div>
            </div>

            <div>
              <span style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#334155", marginBottom: 6 }}>
                Monitored Indicator Types
              </span>
              <div className="ka-checks">
                {(["KPI", "KRI", "KCI"] as AlertIndicatorType[]).map((t) => (
                  <label key={t} className="ka-check">
                    <input
                      type="checkbox"
                      checked={types.includes(t)}
                      onChange={() => toggleType(t)}
                    />
                    {t}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#334155", maxWidth: 240 }}>
            Duplicate Suppression Cooldown (minutes)
            <input
              type="number"
              min={0}
              max={10080}
              value={cooldown}
              onChange={(e) => setCooldown(e.target.value)}
              style={{
                display: "block",
                width: "100%",
                marginTop: 6,
                padding: "8px 10px",
                border: "1px solid #cbd5e1",
                borderRadius: 7,
                fontSize: 12,
                color: "#0f172a",
              }}
            />
          </label>

          {formError && (
            <div className="error" role="alert">
              {formError}
            </div>
          )}
        </div>

        <div className="rf-modal-foot">
          <button type="button" className="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="primary" disabled={saving}>
            {saving ? "Saving..." : "Save Alert Rules"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function KpiEmailAlertsPanel({ apiBase, token, onNotify }: Props) {
  const [data, setData] = useState<AlertsApiPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [expanded, setExpanded] = useState<boolean>(false);
  const [configOpen, setConfigOpen] = useState<boolean>(false);
  const [configKey, setConfigKey] = useState<number>(0);
  const [saving, setSaving] = useState<boolean>(false);
  const [dispatching, setDispatching] = useState<boolean>(false);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${apiBase}/indicators/alerts`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        cache: "no-store",
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(errBody.message || `Failed to load KPI alerts (HTTP ${res.status})`);
      }
      const json = (await res.json()) as AlertsApiPayload;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load KPI alert settings.");
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${apiBase}/indicators/alerts`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          cache: "no-store",
        });
        if (!res.ok) {
          const errBody = (await res.json().catch(() => ({}))) as { message?: string };
          throw new Error(errBody.message || `Failed to load KPI alerts (HTTP ${res.status})`);
        }
        const json = (await res.json()) as AlertsApiPayload;
        if (!cancelled) {
          setData(json);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load KPI alert settings.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiBase, token]);

  async function handleSaveConfig(payload: {
    enabled: boolean;
    recipients: string;
    triggerSeverities: AlertSeverity[];
    indicatorTypes: AlertIndicatorType[];
    cooldownMinutes: number;
  }) {
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/indicators/alerts`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        throw new Error(json.message || `Unable to save alert rules (HTTP ${res.status})`);
      }
      setConfigOpen(false);
      onNotify("KPI threshold email alert rules updated.");
      await loadAlerts();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Unable to save alert rules.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTriggerDigest() {
    setDispatching(true);
    try {
      const res = await fetch(`${apiBase}/indicators/alerts`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = (await res.json().catch(() => ({}))) as {
        message?: string;
        alert?: AlertLogEntry;
      };
      if (!res.ok) {
        throw new Error(json.message || `Unable to trigger digest (HTTP ${res.status})`);
      }
      if (json.alert?.deliveryStatus === "DISPATCHED") {
        onNotify(`Digest email dispatched to ${json.alert.recipients.length} recipient(s).`);
      } else if (json.alert?.deliveryStatus === "FAILED") {
        onNotify(`Alert logged, but provider delivery failed: ${json.alert.providerNote}`);
      } else {
        onNotify("Digest alert recorded in the in-app dispatch log (no email provider configured).");
      }
      setExpanded(true);
      await loadAlerts();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to trigger alert digest.");
    } finally {
      setDispatching(false);
    }
  }

  async function handleCopyDigest() {
    if (!data?.digestPreview) return;
    const text = `Subject: ${data.digestPreview.subject}\n\n${data.digestPreview.body}`;
    try {
      await navigator.clipboard.writeText(text);
      onNotify("KPI breach email digest copied to clipboard.");
    } catch {
      onNotify("Unable to access clipboard; copy directly from the preview below.");
    }
  }

  const breachedCount = data?.breachedIndicators.length ?? 0;
  const redCount = data?.breachedIndicators.filter((i) => i.breach_status === "RED").length ?? 0;
  const hasBreach = breachedCount > 0;

  return (
    <section
      className={`ka-panel${hasBreach ? " has-breach" : ""}`}
      aria-label="Automatic KPI threshold email alerts"
    >
      <div className="ka-head">
        <div className="ka-title">
          <span className={`ka-icon${hasBreach ? " alert" : ""}`}>
            {hasBreach ? <AlertTriangle size={16} /> : <Bell size={16} />}
          </span>
          <div>
            <h3>KPI Threshold Email Alerts</h3>
            <p>
              Automatically evaluates KPI, KRI, and KCI readings against established thresholds and
              triggers email notifications or records alerts in the dispatch log.
            </p>
          </div>
        </div>

        <div className="ka-actions">
          <button
            type="button"
            className="secondary"
            onClick={() => void loadAlerts()}
            disabled={loading}
            title="Refresh alert status and dispatch log"
          >
            <RefreshCw size={13} /> Refresh
          </button>
          {data?.permissions.canConfigure && (
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setConfigKey((k) => k + 1);
                setConfigOpen(true);
              }}
            >
              <Settings2 size={13} /> Configure Rules
            </button>
          )}
          {data?.permissions.canDispatch && (
            <button
              type="button"
              className="primary"
              onClick={() => void handleTriggerDigest()}
              disabled={dispatching || breachedCount === 0}
              title={
                breachedCount === 0
                  ? "No indicators currently exceed configured alert thresholds"
                  : "Dispatch or log a digest email for all breached indicators"
              }
            >
              <Send size={13} /> {dispatching ? "Sending..." : "Send Digest Now"}
            </button>
          )}
          <button
            type="button"
            className="secondary"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
          >
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            {expanded ? "Hide Log" : "View Log & Details"}
          </button>
        </div>
      </div>

      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}

      <div className="ka-stats">
        <div className={`ka-stat${data?.config.enabled ? " ok" : ""}`}>
          <small>Auto-Alert Engine</small>
          <strong className="tabular-nums">
            {loading && !data ? "—" : data?.config.enabled ? "Enabled" : "Paused"}
          </strong>
          <span>
            Triggers on {data ? data.config.triggerSeverities.join(" / ") : "RED"} (
            {data ? data.config.indicatorTypes.join(", ") : "KPI, KRI, KCI"})
          </span>
        </div>

        <div className={`ka-stat${hasBreach ? " bad" : " ok"}`}>
          <small>Breached Indicators</small>
          <strong className="tabular-nums">
            {loading && !data ? "—" : breachedCount}
          </strong>
          <span>
            {redCount} RED · {breachedCount - redCount} AMBER of {data?.totalIndicators ?? 0} tracked
          </span>
        </div>

        <div className="ka-stat">
          <small>Configured Recipients</small>
          <strong className="tabular-nums">
            {loading && !data ? "—" : data?.config.recipients.length ?? 0}
          </strong>
          <span>
            {data?.provider.providerConfigured
              ? `Via ${
                  data.provider.providerMode === "RESEND"
                    ? "Resend API"
                    : data.provider.providerMode === "SMTP"
                      ? "SMTP Relay"
                      : data.provider.providerMode === "SLACK"
                        ? "Slack Webhook"
                        : data.provider.providerMode === "TEAMS"
                          ? "MS Teams Webhook"
                          : "Webhook"
                }`
              : "In-app log only (no provider)"}
          </span>
        </div>

        <div className="ka-stat">
          <small>Alert Dispatch Log</small>
          <strong className="tabular-nums">
            {loading && !data ? "—" : data?.logs.length ?? 0}
          </strong>
          <span>
            Cooldown: {data?.config.cooldownMinutes ?? 60} min
          </span>
        </div>
      </div>

      {expanded && data && (
        <div className="ka-body">
          <div className="ka-note">
            <Mail size={12} style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
            <strong>Email Transport:</strong> {data.provider.providerLabel}
            {data.config.recipients.length > 0 && (
              <>
                {" "}
                · <strong>Recipients:</strong> {data.config.recipients.join(", ")}
              </>
            )}
          </div>

          {data.breachedIndicators.length > 0 && (
            <div className="ka-breach-list">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <strong style={{ fontSize: 12, color: "#182e4b" }}>
                  Currently Exceeding Threshold ({data.breachedIndicators.length})
                </strong>
                {data.digestPreview && (
                  <button type="button" className="secondary" onClick={() => void handleCopyDigest()}>
                    <Copy size={12} /> Copy Email Digest
                  </button>
                )}
              </div>

              {data.breachedIndicators.map((ind) => (
                <div
                  key={ind.id}
                  className={`ka-breach-row${ind.breach_status === "AMBER" ? " amber" : ""}`}
                >
                  <div>
                    <span className={`ka-sev ${ind.breach_status === "RED" ? "red" : "amber"}`}>
                      {ind.breach_status}
                    </span>{" "}
                    <strong>
                      {ind.indicator_type} {ind.code}: {ind.name}
                    </strong>
                  </div>
                  <div className="ka-breach-meta tabular-nums">
                    <span>
                      Current:{" "}
                      <b>
                        {ind.current_value}
                        {ind.unit ? ` ${ind.unit}` : ""}
                      </b>
                    </span>
                    <span>
                      Threshold:{" "}
                      <b>
                        {ind.threshold}
                        {ind.unit ? ` ${ind.unit}` : ""}
                      </b>
                    </span>
                    <span>Owner: {ind.owner || "Unassigned"}</span>
                  </div>
                </div>
              ))}

              {data.digestPreview && (
                <pre className="ka-preview">
                  {`Subject: ${data.digestPreview.subject}\n\n${data.digestPreview.body}`}
                </pre>
              )}
            </div>
          )}

          <div>
            <strong style={{ display: "block", fontSize: 12, color: "#182e4b", marginBottom: 6 }}>
              Recent Notification Dispatch History
            </strong>
            {data.logs.length === 0 ? (
              <div className="rf-empty" style={{ padding: "20px 14px" }}>
                <b>No threshold alerts recorded yet</b>
                <p>
                  Alerts will appear here automatically whenever a KPI, KRI, or KCI crosses your
                  configured risk threshold, or when you trigger a manual digest.
                </p>
              </div>
            ) : (
              <div className="rf-table-wrap">
                <table className="rf-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Indicator / Digest</th>
                      <th>Severity</th>
                      <th>Delivery Status</th>
                      <th>Recipients</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.logs.slice(0, 20).map((log) => (
                      <tr key={log.id}>
                        <td className="tabular-nums" style={{ whiteSpace: "nowrap" }}>
                          {formatTimestamp(log.timestamp)}
                          <small>
                            {log.triggerMode === "AUTO_BREACH"
                              ? "Auto trigger"
                              : log.triggerMode === "TEST_ALERT"
                                ? "Test alert"
                                : "Manual digest"}
                          </small>
                        </td>
                        <td>
                          <strong>
                            {log.indicatorCode} — {log.indicatorName}
                          </strong>
                          <small>{log.subject}</small>
                        </td>
                        <td>
                          <span className={`ka-sev ${log.newBreachStatus === "RED" ? "red" : "amber"}`}>
                            {log.newBreachStatus}
                          </span>
                          {log.currentValue !== null && log.threshold !== null && (
                            <small className="tabular-nums">
                              {log.currentValue}
                              {log.unit ? ` ${log.unit}` : ""} / {log.threshold}
                              {log.unit ? ` ${log.unit}` : ""}
                            </small>
                          )}
                        </td>
                        <td>
                          <span
                            className={`ka-sev ${
                              log.deliveryStatus === "DISPATCHED"
                                ? "dispatched"
                                : log.deliveryStatus === "FAILED"
                                  ? "failed"
                                  : "logged"
                            }`}
                          >
                            {formatStatusLabel(log.deliveryStatus)}
                          </span>
                        </td>
                        <td>
                          {log.recipients.length > 0 ? log.recipients.join(", ") : "None configured"}
                        </td>
                        <td>
                          <small style={{ marginTop: 0 }}>{log.providerNote}</small>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {configOpen && data && (
        <AlertConfigModal
          key={configKey}
          initial={data.config}
          providerLabel={data.provider.providerLabel}
          saving={saving}
          onClose={() => setConfigOpen(false)}
          onSave={handleSaveConfig}
        />
      )}
    </section>
  );
}
