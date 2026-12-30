"use client";

import { useCallback, useEffect, useState } from "react";
import { Clock3, History, RefreshCw, Search, X } from "lucide-react";

interface ActivityEntry {
  id: string;
  source: "RISK" | "WORKFLOW" | "APPROVAL" | "SYSTEM";
  action: string;
  entityCode: string;
  summary: string;
  actor: string;
  actorRole: string;
  timestamp: string;
  details?: string;
}

interface ActivityLogDrawerProps {
  open: boolean;
  apiBase: string;
  token: string;
  onClose: () => void;
}

const SOURCE_CHIPS: Array<{ key: string; label: string }> = [
  { key: "ALL", label: "All" },
  { key: "WORKFLOW", label: "Workflow" },
  { key: "SYSTEM", label: "System & Bulk" },
  { key: "RISK", label: "Risks" },
  { key: "APPROVAL", label: "Escalations" },
];

function formatRelativeTime(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return iso;
  const diffMin = Math.round((Date.now() - ts) / 60_000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.round(diffHr / 24);
  if (diffDays <= 14) return `${diffDays}d ago`;
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function ActivityLogDrawer({
  open,
  apiBase,
  token,
  onClose,
}: ActivityLogDrawerProps) {
  const [entries, setEntries] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("ALL");

  const loadLog = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (source !== "ALL") params.set("source", source);
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`${apiBase}/activity-log?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const json = await res.json().catch(() => null);
      if (Array.isArray(json?.entries)) setEntries(json.entries);
    } finally {
      setLoading(false);
    }
  }, [apiBase, token, source, query]);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => {
      void loadLog();
    }, 0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, loadLog, onClose]);

  if (!open) return null;

  return (
    <div
      className="dd-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Workspace Activity & Audit Log"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="dd-drawer act-drawer">
        <div className="dd-head">
          <div className="dd-title-wrap">
            <span className="dd-eyebrow" style={{ color: "#0a46c6" }}>
              <History size={12} /> AUDIT &amp; CHANGE LOG
            </span>
            <h2>Workspace Activity Trail</h2>
            <p>Live log of bulk edits, threshold updates, risk changes, and escalations.</p>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              className="dd-close"
              onClick={() => void loadLog()}
              title="Refresh activity log"
              aria-label="Refresh activity log"
            >
              <RefreshCw size={15} className={loading ? "spin" : ""} />
            </button>
            <button type="button" className="dd-close" onClick={onClose} aria-label="Close activity log">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="act-filters">
          <div className="act-search">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search actor, code, or summary..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="act-chips">
            {SOURCE_CHIPS.map((c) => (
              <button
                key={c.key}
                type="button"
                className={source === c.key ? "act-chip active" : "act-chip"}
                onClick={() => setSource(c.key)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="dd-body">
          {loading && entries.length === 0 ? (
            <div className="dd-empty">
              <b>Loading workspace activity...</b>
            </div>
          ) : entries.length === 0 ? (
            <div className="dd-empty">
              <b>No matching activity entries</b>
              <small>Changes made via bulk updates, thresholds, or escalations appear here.</small>
            </div>
          ) : (
            <div className="act-timeline">
              {entries.map((entry) => (
                <article key={entry.id} className="act-entry">
                  <div className="act-entry-top">
                    <span className={`act-source src-${entry.source.toLowerCase()}`}>
                      {entry.source}
                    </span>
                    <span className="dd-item-code tabular-nums">{entry.entityCode}</span>
                    <span className="act-time">
                      <Clock3 size={10} /> {formatRelativeTime(entry.timestamp)}
                    </span>
                  </div>
                  <p className="act-summary">
                    <b>{entry.action}:</b> {entry.summary}
                  </p>
                  {entry.details && <div className="act-diff">{entry.details}</div>}
                  <div className="act-meta">
                    <span>{entry.actor}</span>
                    <span>{entry.actorRole.replaceAll("_", " ")}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
