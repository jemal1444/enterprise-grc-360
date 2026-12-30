"use client";

import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpCircle, CheckCircle2, Layers, X } from "lucide-react";
import SlaBadge from "@/components/SlaBadge";

export interface DrilldownItem {
  id: string;
  numericId: number;
  title: string;
  subtitle?: string;
  owner?: string;
  department?: string;
  dueDate?: string;
  priority?: string;
  status?: string;
  source?: string;
}

export interface DrilldownPayload {
  kind: "kpi" | "kri" | "status" | "category" | "department" | "issue";
  title: string;
  subtitle: string;
  accentColor: string;
  targetModule: string;
  metrics: Array<{ label: string; value: string }>;
  items: DrilldownItem[];
}

interface DashboardDrilldownDrawerProps {
  payload: DrilldownPayload | null;
  apiBase: string;
  token: string;
  canEscalate: boolean;
  onClose: () => void;
  onNavigateModule: (moduleKey: string) => void;
  onNotify?: (msg: string) => void;
  onEscalated?: () => void;
}

export default function DashboardDrilldownDrawer({
  payload,
  apiBase,
  token,
  canEscalate,
  onClose,
  onNavigateModule,
  onNotify,
  onEscalated,
}: DashboardDrilldownDrawerProps) {
  const [escalatingId, setEscalatingId] = useState<string | null>(null);
  const [escalatedIds, setEscalatedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!payload) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [payload, onClose]);

  if (!payload) return null;

  const handleEscalate = async (item: DrilldownItem) => {
    if (!canEscalate) {
      onNotify?.("Your role has read-only access and cannot escalate remediation items.");
      return;
    }
    setEscalatingId(item.id);
    try {
      const res = await fetch(`${apiBase}/remediation/escalate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          sourceType: "IT_GRC_RECORD",
          sourceId: item.numericId || 9001,
          refCode: item.id,
          collectionLabel: item.source || "Executive Dashboard",
          title: item.title,
          description: item.subtitle || `Escalated from executive dashboard drill-down (${item.id}).`,
          severity: (item.priority || "HIGH").toUpperCase(),
          owner: item.owner || "IT Control Owner",
          dueDate: item.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(item.dueDate) ? item.dueDate : undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify?.(json?.message || "Could not escalate this item.");
        return;
      }
      setEscalatedIds((prev) => ({ ...prev, [item.id]: true }));
      onNotify?.(
        json?.alreadyExists
          ? `Already escalated: ${json?.finding?.finding_code || item.id}.`
          : `Escalated ${item.id} to Audit Findings & Approvals Inbox.`
      );
      onEscalated?.();
    } catch {
      onNotify?.("Network error while escalating remediation item.");
    } finally {
      setEscalatingId(null);
    }
  };

  return (
    <div
      className="dd-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`${payload.title} drill-down`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="dd-drawer" style={{ borderTopColor: payload.accentColor }}>
        <div className="dd-head">
          <div className="dd-title-wrap">
            <span className="dd-eyebrow" style={{ color: payload.accentColor }}>
              <Layers size={12} /> EXECUTIVE DRILL-DOWN
            </span>
            <h2>{payload.title}</h2>
            <p>{payload.subtitle}</p>
          </div>
          <button type="button" className="dd-close" onClick={onClose} aria-label="Close drill-down drawer">
            <X size={18} />
          </button>
        </div>

        <div className="dd-metrics tabular-nums">
          {payload.metrics.map((m) => (
            <div key={m.label} className="dd-metric-box">
              <small>{m.label}</small>
              <b>{m.value}</b>
            </div>
          ))}
        </div>

        <div className="dd-body">
          <div className="dd-section-label">
            <span>Linked Records &amp; Exceptions ({payload.items.length})</span>
          </div>

          {payload.items.length === 0 ? (
            <div className="dd-empty">
              <b>No open records matched this selection</b>
              <small>Open the full module to inspect closed items or register details.</small>
            </div>
          ) : (
            <div className="dd-item-list">
              {payload.items.map((item) => {
                const prio = String(item.priority || "MEDIUM").toUpperCase();
                const prioClass =
                  prio === "CRITICAL"
                    ? "critical"
                    : prio === "HIGH"
                    ? "high"
                    : prio === "LOW"
                    ? "low"
                    : "medium";
                const done = Boolean(escalatedIds[item.id]);
                const busy = escalatingId === item.id;
                return (
                  <article key={item.id} className="dd-item-card">
                    <div className="dd-item-top">
                      <span className="dd-item-code tabular-nums">{item.id}</span>
                      <div className="dd-item-badges">
                        <span className={`priority ${prioClass}`}>{prio}</span>
                        <SlaBadge dueDate={item.dueDate} status={item.status} />
                      </div>
                    </div>
                    <h4>{item.title}</h4>
                    {item.subtitle && <p className="dd-item-sub">{item.subtitle}</p>}
                    <div className="dd-item-meta">
                      <span>Owner: {item.owner || "Unassigned"}</span>
                      {item.department && <span>Dept: {item.department}</span>}
                      {item.dueDate && <span className="tabular-nums">Due: {item.dueDate}</span>}
                    </div>
                    <div className="dd-item-actions">
                      <button
                        type="button"
                        className="dd-escalate-btn"
                        disabled={busy || done || !canEscalate}
                        onClick={() => void handleEscalate(item)}
                        title={
                          canEscalate
                            ? "Escalate into Audit Findings & Maker/Checker Approvals"
                            : "Read-only role cannot escalate"
                        }
                      >
                        {done ? (
                          <>
                            <CheckCircle2 size={12} /> Escalated
                          </>
                        ) : (
                          <>
                            <ArrowUpCircle size={12} /> {busy ? "Escalating..." : "Escalate"}
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        className="ia-link-btn"
                        onClick={() => {
                          onClose();
                          onNavigateModule(
                            item.source === "Audit Finding" ? "Findings Register" : payload.targetModule
                          );
                        }}
                      >
                        Inspect <ArrowRight size={12} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="dd-foot">
          <button type="button" className="secondary" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => {
              onClose();
              onNavigateModule(payload.targetModule);
            }}
          >
            Open {payload.targetModule} <ArrowRight size={14} />
          </button>
        </div>
      </aside>
    </div>
  );
}
