"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  ChevronRight,
  Clock,
  Mail,
  RefreshCw,
  Send,
  ShieldAlert,
  X,
} from "lucide-react";
import type {
  UnifiedAlertItem,
  UnifiedAlertModule,
  UnifiedAlertsSummary,
} from "@/lib/unified-alerts";

interface UnifiedAlertsBellProps {
  apiBase: string;
  token: string;
  pendingApprovalsCount: number;
  onNavigateModule: (targetView: string) => void;
  onNotify: (msg: string) => void;
}

type FilterKey = "ALL" | UnifiedAlertModule;

const FILTER_TABS: Array<{ key: FilterKey; label: string }> = [
  { key: "ALL", label: "All" },
  { key: "KPI_KRI", label: "KPI/KRI" },
  { key: "NBE", label: "NBE" },
  { key: "CIRCULAR", label: "Circulars" },
  { key: "AUDIT", label: "Audit" },
  { key: "SPEAKUP", label: "Speak-Up" },
  { key: "VULNERABILITY", label: "Vulns" },
  { key: "WORK_ITEM", label: "Work" },
];

export default function UnifiedAlertsBell({
  apiBase,
  token,
  pendingApprovalsCount,
  onNavigateModule,
  onNotify,
}: UnifiedAlertsBellProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alerts, setAlerts] = useState<UnifiedAlertItem[]>([]);
  const [summary, setSummary] = useState<UnifiedAlertsSummary>({
    total: 0,
    active: 0,
    critical: 0,
    overdue: 0,
    dueSoon: 0,
    acknowledged: 0,
    byModule: {
      KPI_KRI: 0,
      NBE: 0,
      CIRCULAR: 0,
      AUDIT: 0,
      SPEAKUP: 0,
      VULNERABILITY: 0,
      WORK_ITEM: 0,
    },
  });
  const [filter, setFilter] = useState<FilterKey>("ALL");
  const [showAcked, setShowAcked] = useState(false);
  const [canAcknowledge, setCanAcknowledge] = useState(false);
  const [canDispatchEmail, setCanDispatchEmail] = useState(false);
  const [providerLabel, setProviderLabel] = useState("");
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [recipientsInput, setRecipientsInput] = useState("");
  const [dispatching, setDispatching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadAlerts = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/alerts/unified`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const data = await res.json();
      setAlerts(Array.isArray(data.alerts) ? data.alerts : []);
      if (data.summary) setSummary(data.summary);
      setCanAcknowledge(Boolean(data.canAcknowledge));
      setCanDispatchEmail(Boolean(data.canDispatchEmail));
      setProviderLabel(data.providerStatus?.providerLabel || "");
      if (Array.isArray(data.configuredRecipients) && data.configuredRecipients.length > 0) {
        setRecipientsInput((prev) => prev || data.configuredRecipients.join(", "));
      }
    } catch {
      // Silent retry on next open/refresh
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadAlerts();
    }, 0);
    return () => clearTimeout(id);
  }, [loadAlerts]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (ev: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const visibleAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (!showAcked && a.acknowledged) return false;
      if (filter !== "ALL" && a.module !== filter) return false;
      return true;
    });
  }, [alerts, filter, showAcked]);

  async function handleAck(alertId: string, acknowledged: boolean) {
    setBusyId(alertId);
    try {
      const res = await fetch(`${apiBase}/alerts/unified`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        credentials: "same-origin",
        body: JSON.stringify({
          action: acknowledged ? "UNACKNOWLEDGE" : "ACKNOWLEDGE",
          alertId,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        onNotify(data?.message || "Unable to update alert status.");
        return;
      }
      setAlerts(Array.isArray(data.alerts) ? data.alerts : []);
      if (data.summary) setSummary(data.summary);
    } finally {
      setBusyId(null);
    }
  }

  async function handleAckAll() {
    setBusyId("__ALL__");
    try {
      const res = await fetch(`${apiBase}/alerts/unified`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        credentials: "same-origin",
        body: JSON.stringify({ action: "ACKNOWLEDGE_ALL" }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        onNotify(data?.message || "Unable to acknowledge alerts.");
        return;
      }
      setAlerts(Array.isArray(data.alerts) ? data.alerts : []);
      if (data.summary) setSummary(data.summary);
      onNotify("All current alerts marked as acknowledged.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDispatchDigest(e: React.FormEvent) {
    e.preventDefault();
    setDispatching(true);
    try {
      const res = await fetch(`${apiBase}/alerts/unified`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        credentials: "same-origin",
        body: JSON.stringify({
          action: "DISPATCH_EMAIL",
          recipients: recipientsInput,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        onNotify(data?.message || "Failed to dispatch escalation digest.");
        return;
      }
      onNotify(data.providerNote || "Escalation digest processed.");
      setShowEmailForm(false);
    } finally {
      setDispatching(false);
    }
  }

  return (
    <div ref={containerRef} className="ua-root">
      <button
        type="button"
        className="iconbtn ua-trigger"
        title="Unified Alerts & SLA Escalations"
        aria-label={`Unified Alerts (${summary.active} active)`}
        aria-expanded={open}
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void loadAlerts();
        }}
      >
        <Bell size={18} />
        {summary.active > 0 && (
          <span className={`ua-count-badge ${summary.critical > 0 ? "crit" : ""}`}>
            {summary.active > 99 ? "99+" : summary.active}
          </span>
        )}
      </button>

      {open && (
        <div className="ua-panel" role="dialog" aria-label="Unified Alerts and SLA Escalations Inbox">
          <div className="ua-head">
            <div>
              <h3>Alerts &amp; SLA Escalations</h3>
              <p className="tabular-nums">
                {summary.active} active · {pendingApprovalsCount} pending approvals
              </p>
            </div>
            <div className="ua-head-actions">
              <button
                type="button"
                className="iconbtn"
                title="Refresh alerts"
                onClick={() => void loadAlerts()}
                disabled={loading}
              >
                <RefreshCw size={14} className={loading ? "spin" : ""} />
              </button>
              <button
                type="button"
                className="iconbtn"
                title="Close inbox"
                onClick={() => setOpen(false)}
              >
                <X size={14} />
              </button>
            </div>
          </div>

          <div className="ua-summary-strip tabular-nums">
            <div className="ua-stat crit">
              <ShieldAlert size={13} />
              <span>{summary.critical}</span>
              <small>Critical</small>
            </div>
            <div className="ua-stat over">
              <AlertTriangle size={13} />
              <span>{summary.overdue}</span>
              <small>Overdue</small>
            </div>
            <div className="ua-stat soon">
              <Clock size={13} />
              <span>{summary.dueSoon}</span>
              <small>Due Soon</small>
            </div>
            <div className="ua-stat ack">
              <CheckCheck size={13} />
              <span>{summary.acknowledged}</span>
              <small>Ack&apos;d</small>
            </div>
          </div>

          <div className="ua-filters" role="tablist" aria-label="Filter alerts by module">
            {FILTER_TABS.map((tab) => {
              const count = tab.key === "ALL" ? summary.total : summary.byModule[tab.key] || 0;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.key}
                  className={`ua-tab ${filter === tab.key ? "active" : ""}`}
                  onClick={() => setFilter(tab.key)}
                >
                  {tab.label}
                  {count > 0 && <span className="tabular-nums">{count}</span>}
                </button>
              );
            })}
          </div>

          <div className="ua-list">
            {visibleAlerts.length === 0 ? (
              <div className="ua-empty">
                <CheckCheck size={20} />
                <b>No active escalations in this filter</b>
                <span>
                  {summary.acknowledged > 0 && !showAcked
                    ? `${summary.acknowledged} acknowledged alert(s) hidden.`
                    : "All monitored SLAs, NBE deadlines, circulars, and indicators are clear."}
                </span>
              </div>
            ) : (
              visibleAlerts.slice(0, 40).map((alert) => (
                <div
                  key={alert.id}
                  className={`ua-item ${alert.severity.toLowerCase()} ${
                    alert.acknowledged ? "acked" : ""
                  }`}
                >
                  <div className="ua-item-top">
                    <span className={`ua-sev ${alert.severity.toLowerCase()}`}>
                      {alert.severity}
                    </span>
                    <span className="ua-mod">{alert.moduleLabel}</span>
                    <span className="ua-ref tabular-nums">{alert.refCode}</span>
                  </div>
                  <div className="ua-item-title">{alert.title}</div>
                  <div className="ua-item-meta">
                    <span>{alert.detail}</span>
                    <span>
                      Owner: {alert.owner}
                      {alert.dueDate ? ` · Due ${alert.dueDate}` : ""}
                    </span>
                  </div>
                  <div className="ua-item-actions">
                    <button
                      type="button"
                      className="ua-link-btn"
                      onClick={() => {
                        setOpen(false);
                        onNavigateModule(alert.targetView);
                      }}
                    >
                      Open module <ChevronRight size={12} />
                    </button>
                    {canAcknowledge && (
                      <button
                        type="button"
                        className="ua-ack-btn"
                        disabled={busyId === alert.id}
                        onClick={() => void handleAck(alert.id, alert.acknowledged)}
                      >
                        <Check size={12} />
                        {alert.acknowledged ? "Restore" : "Acknowledge"}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {showEmailForm && canDispatchEmail && (
            <form className="ua-email-form" onSubmit={handleDispatchDigest}>
              <label htmlFor="ua-recipients">Digest recipients (comma-separated)</label>
              <input
                id="ua-recipients"
                type="text"
                value={recipientsInput}
                onChange={(e) => setRecipientsInput(e.target.value)}
                placeholder="risk@hijrabank.com, audit@hijrabank.com"
              />
              {providerLabel && <small className="ua-provider-note">{providerLabel}</small>}
              <div className="ua-email-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setShowEmailForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="primary" disabled={dispatching}>
                  <Send size={12} />
                  {dispatching ? "Sending..." : "Send digest"}
                </button>
              </div>
            </form>
          )}

          <div className="ua-footer">
            <label className="ua-toggle-acked">
              <input
                type="checkbox"
                checked={showAcked}
                onChange={(e) => setShowAcked(e.target.checked)}
              />
              Show acknowledged ({summary.acknowledged})
            </label>
            <div className="ua-footer-btns">
              {canAcknowledge && summary.active > 0 && (
                <button
                  type="button"
                  className="ua-foot-btn"
                  disabled={busyId === "__ALL__"}
                  onClick={() => void handleAckAll()}
                >
                  <CheckCheck size={13} /> Ack all
                </button>
              )}
              {canDispatchEmail && (
                <button
                  type="button"
                  className="ua-foot-btn primary"
                  onClick={() => setShowEmailForm((v) => !v)}
                >
                  <Mail size={13} /> Email digest
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
