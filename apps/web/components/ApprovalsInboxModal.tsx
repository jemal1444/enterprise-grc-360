"use client";

import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  AlertTriangle,
  Check,
  CheckSquare,
  Clock3,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import { refreshClientSession } from "@/lib/client-session";

export type ApprovalEntityType =
  | "CONTROL"
  | "RISK"
  | "POLICY"
  | "MAPPING"
  | "FINDING"
  | "NBE_REQUIREMENT";

const ENTITY_TYPE_OPTIONS: ApprovalEntityType[] = [
  "RISK",
  "CONTROL",
  "POLICY",
  "MAPPING",
  "FINDING",
  "NBE_REQUIREMENT",
];

const ENTITY_TYPE_LABELS: Record<ApprovalEntityType, string> = {
  RISK: "Risk",
  CONTROL: "Control",
  POLICY: "Policy",
  MAPPING: "Mapping",
  FINDING: "Finding",
  NBE_REQUIREMENT: "NBE Requirement",
};

const TYPE_BADGE_STYLES: Record<ApprovalEntityType, { background: string; color: string; border: string }> = {
  RISK: { background: "#fef2f2", color: "#991b1b", border: "#fecaca" },
  CONTROL: { background: "#eff6ff", color: "#1d4ed8", border: "#bfdbfe" },
  POLICY: { background: "#f0fdf4", color: "#166534", border: "#bbf7d0" },
  MAPPING: { background: "#f5f3ff", color: "#6d28d9", border: "#ddd6fe" },
  FINDING: { background: "#fff7ed", color: "#9a3412", border: "#fed7aa" },
  NBE_REQUIREMENT: { background: "#f0fdfa", color: "#0f766e", border: "#99f6e4" },
};

export interface ApprovalRequestItem {
  id: number;
  entity_type: ApprovalEntityType;
  entity_id: number;
  entity_code: string;
  entity_title: string;
  action_summary: string;
  proposed_change: string;
  synced_to_source?: boolean;
  maker_username: string;
  maker_role: string;
  checker_username: string | null;
  checker_role: string | null;
  checker_comment: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  due_date: string | null;
  created_at: string;
  decided_at: string | null;
}

interface ApprovalsInboxModalProps {
  open: boolean;
  onClose: () => void;
  apiBase: string;
  accessToken: string;
  currentUsername: string;
  currentRole: string;
  onPendingCountChange?: (count: number) => void;
}

export default function ApprovalsInboxModal({
  open,
  onClose,
  apiBase,
  accessToken,
  currentUsername,
  currentRole,
  onPendingCountChange,
}: ApprovalsInboxModalProps) {
  const [tab, setTab] = useState<"PENDING" | "APPROVED" | "REJECTED" | "ALL">("PENDING");
  const [entityTypeFilter, setEntityTypeFilter] = useState<"ALL" | ApprovalEntityType>("ALL");
  const [items, setItems] = useState<ApprovalRequestItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [comments, setComments] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [showSubmit, setShowSubmit] = useState(false);

  // Maker submission form
  const [subType, setSubType] = useState<ApprovalEntityType>("RISK");
  const [subCode, setSubCode] = useState("");
  const [subTitle, setSubTitle] = useState("");
  const [subSummary, setSubSummary] = useState("");
  const [subChange, setSubChange] = useState("");
  const [subDue, setSubDue] = useState("2026-12-31");
  const [submitting, setSubmitting] = useState(false);

  const canDecide = [
    "GRC_ADMIN",
    "INTERNAL_AUDITOR",
    "IT_RISK_MANAGER",
    "IS_SECURITY_OFFICER",
    "COMPLIANCE_OFFICER",
  ].includes(currentRole);
  const todayIso = new Date().toISOString().slice(0, 10);

  const loadApprovals = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      let res = await fetch(`${apiBase}/approvals?status=ALL`, {
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      });
      if (res.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          res = await fetch(`${apiBase}/approvals?status=ALL`, {
            headers: { Authorization: `Bearer ${refreshed.accessToken}` },
          });
        }
      }
      if (!res.ok) {
        setError("Could not load Maker/Checker approvals queue.");
        return;
      }
      const data = (await res.json()) as {
        items?: ApprovalRequestItem[];
        pendingCount?: number;
      };
      const list = Array.isArray(data.items) ? data.items : [];
      setItems(list);
      const pending =
        typeof data.pendingCount === "number"
          ? data.pendingCount
          : list.filter((i) => i.status === "PENDING").length;
      onPendingCountChange?.(pending);
    } catch {
      setError("Network error while loading approvals.");
    } finally {
      setLoading(false);
    }
  }, [apiBase, accessToken, onPendingCountChange]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      void loadApprovals();
    }, 0);
    return () => clearTimeout(t);
  }, [open, loadApprovals]);

  const handleDecision = async (item: ApprovalRequestItem, decision: "APPROVED" | "REJECTED") => {
    const comment = (comments[item.id] || "").trim();
    if (decision === "REJECTED" && !comment) {
      setError("Please enter a reviewer comment explaining why this request is rejected.");
      return;
    }
    setBusyId(item.id);
    setError("");
    try {
      let token = accessToken;
      let res = await fetch(`${apiBase}/approvals/${item.id}/decision`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ decision, comment }),
      });
      if (res.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          token = refreshed.accessToken;
          res = await fetch(`${apiBase}/approvals/${item.id}/decision`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ decision, comment }),
          });
        }
      }
      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as { message?: string };
        setError(payload.message || `Failed to ${decision.toLowerCase()} request.`);
        return;
      }
      await loadApprovals();
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subTitle.trim() || !subSummary.trim()) {
      setError("Title and action summary are required.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      let res = await fetch(`${apiBase}/approvals`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          entityType: subType,
          entityId: Date.now() % 100000,
          entityCode: subCode.trim() || `${subType}-NEW`,
          entityTitle: subTitle.trim(),
          actionSummary: subSummary.trim(),
          proposedChange: subChange.trim() || subSummary.trim(),
          dueDate: subDue || null,
        }),
      });
      if (res.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          res = await fetch(`${apiBase}/approvals`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${refreshed.accessToken}`,
            },
            body: JSON.stringify({
              entityType: subType,
              entityId: Date.now() % 100000,
              entityCode: subCode.trim() || `${subType}-NEW`,
              entityTitle: subTitle.trim(),
              actionSummary: subSummary.trim(),
              proposedChange: subChange.trim() || subSummary.trim(),
              dueDate: subDue || null,
            }),
          });
        }
      }
      if (!res.ok) {
        setError("Could not submit approval request.");
        return;
      }
      setSubCode("");
      setSubTitle("");
      setSubSummary("");
      setSubChange("");
      setShowSubmit(false);
      setTab("PENDING");
      await loadApprovals();
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = items.filter((i) => {
    if (tab !== "ALL" && i.status !== tab) return false;
    if (entityTypeFilter !== "ALL" && i.entity_type !== entityTypeFilter) return false;
    return true;
  });
  const pendingCount = items.filter((i) => i.status === "PENDING").length;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="approvals-inbox-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.45)",
            backdropFilter: "blur(3px)",
            zIndex: 85,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Maker Checker Approvals Inbox"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 820,
              maxHeight: "88vh",
              background: "#fff",
              borderRadius: 14,
              border: "1px solid #cbd5e1",
              boxShadow: "0 24px 64px rgba(15, 23, 42, 0.24)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {/* Header */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                padding: "14px 18px",
                borderBottom: "1px solid #e2e8f0",
                background: "#f8fafc",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 9,
                    background: "#182e4b",
                    color: "#fff",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <CheckSquare size={17} />
                </span>
                <div>
                  <h2 style={{ margin: 0, fontSize: 15, color: "#0f172a" }}>
                    Maker/Checker Approvals Inbox
                  </h2>
                  <small className="muted">
                    Segregation of duties enforced across risks, controls, policies, mappings, findings &amp; NBE requirements
                  </small>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button
                  type="button"
                  className="secondary"
                  style={{ fontSize: 11, padding: "5px 10px", display: "inline-flex", alignItems: "center", gap: 5 }}
                  onClick={() => setShowSubmit((prev) => !prev)}
                >
                  <Plus size={13} /> {showSubmit ? "Cancel" : "Submit Request"}
                </button>
                <button type="button" className="iconbtn" onClick={onClose} aria-label="Close approvals inbox">
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Maker form */}
            {showSubmit && (
              <form
                onSubmit={handleSubmitRequest}
                style={{
                  padding: "12px 18px",
                  borderBottom: "1px solid #e2e8f0",
                  background: "#f0f9ff",
                  display: "grid",
                  gap: 8,
                }}
              >
                <b style={{ fontSize: 11.5, color: "#0c4a6e" }}>New Maker Approval Request</b>
                <div style={{ display: "grid", gridTemplateColumns: "130px 140px 1fr 140px", gap: 8 }}>
                  <select value={subType} onChange={(e) => setSubType(e.target.value as ApprovalEntityType)}>
                    {ENTITY_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {ENTITY_TYPE_LABELS[opt]}
                      </option>
                    ))}
                  </select>
                  <input
                    placeholder="Ref code (e.g. RSK-101)"
                    value={subCode}
                    onChange={(e) => setSubCode(e.target.value)}
                  />
                  <input
                    placeholder="Record title *"
                    required
                    value={subTitle}
                    onChange={(e) => setSubTitle(e.target.value)}
                  />
                  <input type="date" value={subDue} onChange={(e) => setSubDue(e.target.value)} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 8 }}>
                  <input
                    placeholder="Action summary (e.g. Elevate risk weight to 9/10) *"
                    required
                    value={subSummary}
                    onChange={(e) => setSubSummary(e.target.value)}
                  />
                  <input
                    placeholder="Proposed change rationale"
                    value={subChange}
                    onChange={(e) => setSubChange(e.target.value)}
                  />
                  <button type="submit" className="primary" disabled={submitting} style={{ fontSize: 11 }}>
                    {submitting ? "Sending..." : "Queue for Review"}
                  </button>
                </div>
              </form>
            )}

            {/* Tabs */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "9px 18px",
                borderBottom: "1px solid #eef2f6",
              }}
            >
              {(["PENDING", "APPROVED", "REJECTED", "ALL"] as const).map((t) => {
                const count = t === "ALL" ? items.length : items.filter((i) => i.status === t).length;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "4px 11px",
                      borderRadius: 6,
                      border: tab === t ? "1px solid #182e4b" : "1px solid #e2e8f0",
                      background: tab === t ? "#182e4b" : "#fff",
                      color: tab === t ? "#fff" : "#475569",
                      cursor: "pointer",
                    }}
                  >
                    {t} ({count})
                  </button>
                );
              })}
              <select
                aria-label="Filter approvals by entity type"
                value={entityTypeFilter}
                onChange={(e) => setEntityTypeFilter(e.target.value as "ALL" | ApprovalEntityType)}
                style={{
                  fontSize: 11,
                  padding: "4px 8px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  background: "#fff",
                  color: "#334155",
                  marginLeft: 6,
                }}
              >
                <option value="ALL">All Types ({items.length})</option>
                {ENTITY_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {ENTITY_TYPE_LABELS[opt]} ({items.filter((i) => i.entity_type === opt).length})
                  </option>
                ))}
              </select>
              <span className="muted tabular-nums" style={{ marginLeft: "auto", fontSize: 11 }}>
                {pendingCount} awaiting Checker sign-off
              </span>
            </div>

            {error && (
              <div
                style={{
                  margin: "10px 18px 0",
                  padding: "8px 12px",
                  borderRadius: 8,
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#991b1b",
                  fontSize: 11.5,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <AlertTriangle size={14} /> {error}
              </div>
            )}

            {/* List */}
            <div style={{ flex: 1, overflowY: "auto", padding: "12px 18px", display: "grid", gap: 10 }}>
              {loading ? (
                <div className="muted" style={{ textAlign: "center", padding: 24 }}>
                  Loading approval queue...
                </div>
              ) : filtered.length === 0 ? (
                <div className="muted" style={{ textAlign: "center", padding: 24 }}>
                  No {tab === "ALL" ? "" : tab.toLowerCase()} approval requests found.
                </div>
              ) : (
                filtered.map((item) => {
                  const isOwnRequest =
                    item.maker_username.toLowerCase() === currentUsername.toLowerCase();
                  const isOverdue =
                    item.status === "PENDING" && item.due_date && item.due_date < todayIso;
                  return (
                    <div
                      key={item.id}
                      style={{
                        border: isOverdue ? "1px solid #fca5a5" : "1px solid #e2e8f0",
                        borderRadius: 10,
                        padding: 12,
                        background: isOverdue ? "#fffafa" : "#fff",
                        display: "grid",
                        gap: 7,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                            <span
                              style={{
                                fontSize: 9.5,
                                fontWeight: 800,
                                padding: "2px 6px",
                                borderRadius: 4,
                                background: (TYPE_BADGE_STYLES[item.entity_type] || { background: "#e2e8f0" }).background,
                                color: (TYPE_BADGE_STYLES[item.entity_type] || { color: "#1e293b" }).color,
                                border: `1px solid ${(TYPE_BADGE_STYLES[item.entity_type] || { border: "#cbd5e1" }).border}`,
                              }}
                            >
                              {ENTITY_TYPE_LABELS[item.entity_type] || item.entity_type}
                            </span>
                            <span style={{ fontFamily: "monospace", fontSize: 11, fontWeight: 700, color: "#182e4b" }}>
                              {item.entity_code}
                            </span>
                            <b style={{ fontSize: 12.5, color: "#0f172a" }}>{item.entity_title}</b>
                          </div>
                          <div style={{ fontSize: 12, color: "#1e293b", marginTop: 3 }}>
                            {item.action_summary}
                          </div>
                          <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                            {item.proposed_change}
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                          {isOverdue && (
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                color: "#b91c1c",
                                background: "#fee2e2",
                                borderRadius: 5,
                                padding: "2px 7px",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 3,
                              }}
                            >
                              <Clock3 size={10} /> SLA Overdue
                            </span>
                          )}
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: 5,
                              background:
                                item.status === "APPROVED"
                                  ? "#dcfce7"
                                  : item.status === "REJECTED"
                                  ? "#fee2e2"
                                  : "#fef3c7",
                              color:
                                item.status === "APPROVED"
                                  ? "#166534"
                                  : item.status === "REJECTED"
                                  ? "#991b1b"
                                  : "#92400e",
                            }}
                          >
                            {item.status}
                          </span>
                          {item.synced_to_source && (
                            <span
                              style={{
                                fontSize: 9.5,
                                fontWeight: 700,
                                padding: "2px 6px",
                                borderRadius: 5,
                                background: "#f0fdfa",
                                border: "1px solid #99f6e4",
                                color: "#0f766e",
                              }}
                            >
                              Synced
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="muted tabular-nums" style={{ fontSize: 10.5, display: "flex", gap: 12, flexWrap: "wrap" }}>
                        <span>
                          Maker: <b>{item.maker_username}</b> ({item.maker_role})
                        </span>
                        {item.due_date && <span>SLA Due: <b>{item.due_date}</b></span>}
                        {item.checker_username && (
                          <span>
                            Checker: <b>{item.checker_username}</b> · &ldquo;{item.checker_comment}&rdquo;
                          </span>
                        )}
                      </div>

                      {item.status === "PENDING" && canDecide && (
                        <div style={{ display: "flex", alignItems: "center", gap: 8, paddingTop: 6, borderTop: "1px solid #f1f5f9", flexWrap: "wrap" }}>
                          {isOwnRequest ? (
                            <span style={{ fontSize: 11, color: "#92400e", display: "inline-flex", alignItems: "center", gap: 5 }}>
                              <ShieldCheck size={13} /> You submitted this request — another Checker must approve or reject it.
                            </span>
                          ) : (
                            <>
                              <input
                                type="text"
                                placeholder="Reviewer comment (required for Reject)..."
                                value={comments[item.id] || ""}
                                onChange={(e) =>
                                  setComments((prev) => ({ ...prev, [item.id]: e.target.value }))
                                }
                                style={{ flex: 1, minWidth: 200, fontSize: 11.5 }}
                              />
                              <button
                                type="button"
                                className="primary"
                                disabled={busyId === item.id}
                                onClick={() => void handleDecision(item, "APPROVED")}
                                style={{ fontSize: 11, padding: "5px 11px", display: "inline-flex", alignItems: "center", gap: 4 }}
                              >
                                <Check size={12} /> Approve
                              </button>
                              <button
                                type="button"
                                className="secondary"
                                disabled={busyId === item.id}
                                onClick={() => void handleDecision(item, "REJECTED")}
                                style={{ fontSize: 11, padding: "5px 11px", color: "#b91c1c", borderColor: "#fca5a5" }}
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
