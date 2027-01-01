"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CalendarDays, ShieldCheck, UserCheck, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import AuditReadinessBadge from "@/components/AuditReadinessBadge";

export interface QuickAssignTarget {
  id: number;
  module: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  owner?: string;
  dueDate?: string;
}

interface QuickAssignModalProps {
  item: QuickAssignTarget | null;
  suggestedOwners: string[];
  apiBase: string;
  token: string;
  onClose: () => void;
  onSaved: (updated: QuickAssignTarget, message: string) => void;
}

const ACCOUNTABILITY_ROLES = [
  "Control Owner",
  "Risk Owner",
  "Remediation Lead",
  "Audit Focal Point",
] as const;

const DEFAULT_ROLE_OWNERS = [
  "IT Risk Manager",
  "IS Security Officer",
  "Compliance Officer",
  "IT Control Owner",
  "Internal Auditor",
  "GRC Administrator",
];

const EASE_OUT_QUART = [0.22, 1, 0.36, 1] as const;

export default function QuickAssignModal({
  item,
  suggestedOwners,
  apiBase,
  token,
  onClose,
  onSaved,
}: QuickAssignModalProps) {
  const [owner, setOwner] = useState("");
  const [accountabilityRole, setAccountabilityRole] = useState<string>("Control Owner");
  const [priority, setPriority] = useState("MEDIUM");
  const [dueDate, setDueDate] = useState("");
  const [handoverNote, setHandoverNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!item) return;
    setOwner(item.owner || "");
    setPriority((item.priority || "MEDIUM").toUpperCase());
    setDueDate(item.dueDate ? item.dueDate.slice(0, 10) : "");
    setAccountabilityRole("Control Owner");
    setHandoverNote("");
    setError("");
  }, [item]);

  useEffect(() => {
    if (!item) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, onClose]);

  const ownerChips = Array.from(
    new Set(
      [...suggestedOwners, ...DEFAULT_ROLE_OWNERS]
        .map((v) => v.trim())
        .filter((v) => v.length > 0 && v.toLowerCase() !== "unassigned")
    )
  ).slice(0, 10);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!item) return;
    const trimmedOwner = owner.trim();
    if (!trimmedOwner) {
      setError("Enter or select an owner to assign accountability.");
      return;
    }
    if (trimmedOwner.length > 100) {
      setError("Owner name must be 100 characters or fewer.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`${apiBase}/work-items/${item.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          owner: trimmedOwner,
          priority,
          dueDate: dueDate || "",
          accountabilityRole,
          handoverNote: handoverNote.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as QuickAssignTarget & {
        message?: string;
      };
      if (!res.ok) {
        throw new Error(json.message || `Unable to reassign item (HTTP ${res.status})`);
      }
      onSaved(
        json,
        `Reallocated "${item.title}" to ${trimmedOwner} (${accountabilityRole}).`
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reassign ownership.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {item && (
          <motion.div
            className="overlay qa-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Quick assign control ownership or risk accountability"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => {
              if (e.target === e.currentTarget && !saving) onClose();
            }}
          >
            <motion.form
              className="modal qa-modal"
              onSubmit={handleSubmit}
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.24, ease: EASE_OUT_QUART }}
            >
              <div className="modal-top qa-top">
                <div className="qa-head-copy">
                  <span className="eyebrow">
                    <ShieldCheck size={12} /> QUICK ACCOUNTABILITY REALLOCATION
                  </span>
                  <h2>Assign Control or Risk Owner</h2>
                  <p className="qa-item-meta">
                    <strong>{item.title}</strong> · {item.module}
                  </p>
                </div>
                <button
                  type="button"
                  className="secondary qa-close-btn"
                  onClick={onClose}
                  disabled={saving}
                  aria-label="Close quick assign modal"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="qa-status-banner">
                <div>
                  <small>Real-Time Audit Readiness</small>
                  <div className="qa-banner-row">
                    <AuditReadinessBadge
                      status={item.status}
                      dueDate={dueDate || item.dueDate}
                      owner={owner || item.owner}
                      priority={priority}
                    />
                    <span className="qa-current-owner">
                      Current: <b>{item.owner || "Unassigned"}</b>
                    </span>
                  </div>
                </div>
              </div>

              <div className="qa-form-body">
                <label className="qa-label">
                  New Owner (Person, Team, or Role)
                  <input
                    type="text"
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    placeholder="e.g., IT Risk Manager or full name"
                    maxLength={100}
                    autoFocus
                  />
                </label>

                <div className="qa-chip-wrap" aria-label="Suggested owners">
                  {ownerChips.map((chip) => {
                    const active = owner.trim().toLowerCase() === chip.toLowerCase();
                    return (
                      <button
                        key={chip}
                        type="button"
                        className={`qa-owner-chip${active ? " active" : ""}`}
                        onClick={() => setOwner(chip)}
                      >
                        <UserCheck size={11} />
                        <span>{chip}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="qa-grid-3">
                  <label className="qa-label">
                    Accountability Role
                    <select
                      value={accountabilityRole}
                      onChange={(e) => setAccountabilityRole(e.target.value)}
                    >
                      {ACCOUNTABILITY_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="qa-label">
                    Priority
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                    >
                      <option value="CRITICAL">Critical</option>
                      <option value="HIGH">High</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="LOW">Low</option>
                    </select>
                  </label>

                  <label className="qa-label">
                    Target Due Date
                    <span className="qa-date-wrap">
                      <CalendarDays size={13} />
                      <input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                      />
                    </span>
                  </label>
                </div>

                <label className="qa-label">
                  Handover Note (optional)
                  <textarea
                    rows={2}
                    value={handoverNote}
                    onChange={(e) => setHandoverNote(e.target.value)}
                    placeholder="Reason for ownership reallocation or expected audit evidence..."
                    maxLength={300}
                  />
                </label>

                {error && (
                  <div className="error qa-error" role="alert">
                    <AlertTriangle size={14} />
                    <span>{error}</span>
                  </div>
                )}
              </div>

              <div className="actions qa-actions">
                <button type="button" className="secondary" onClick={onClose} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="primary" disabled={saving}>
                  <UserCheck size={14} />
                  {saving ? "Reassigning..." : "Confirm Reallocation"}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
