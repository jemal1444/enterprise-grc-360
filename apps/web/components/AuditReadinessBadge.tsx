"use client";

import { CheckCircle2, Clock3, ShieldAlert, ShieldCheck } from "lucide-react";
import { computeSlaCountdown } from "@/components/SlaBadge";

export type AuditReadinessState =
  | "AUDIT_READY"
  | "ON_TRACK"
  | "NEEDS_REVIEW"
  | "AT_RISK";

export interface AuditReadinessInfo {
  state: AuditReadinessState;
  label: string;
  reason: string;
  className: string;
}

export function computeAuditReadiness(params: {
  status?: string | null;
  dueDate?: string | null;
  owner?: string | null;
  priority?: string | null;
}): AuditReadinessInfo {
  const status = String(params.status || "OPEN").toUpperCase();
  const priority = String(params.priority || "MEDIUM").toUpperCase();
  const hasOwner = Boolean(params.owner && params.owner.trim() && params.owner.trim().toLowerCase() !== "unassigned");
  const sla = computeSlaCountdown(params.dueDate, status);

  if (["CLOSED", "VERIFIED", "MITIGATED", "COMPLETED"].includes(status)) {
    return {
      state: "AUDIT_READY",
      label: "Audit Ready",
      reason: "Remediation closed and ready for audit verification.",
      className: "arb-ready",
    };
  }

  if (sla.tone === "overdue") {
    return {
      state: "AT_RISK",
      label: "Audit Gap",
      reason: `SLA ${sla.label.toLowerCase()} — requires immediate remediation or reassignment.`,
      className: "arb-risk",
    };
  }

  if (!hasOwner && (priority === "CRITICAL" || priority === "HIGH")) {
    return {
      state: "AT_RISK",
      label: "Unassigned Risk",
      reason: `${priority} priority item has no assigned owner for audit accountability.`,
      className: "arb-risk",
    };
  }

  if (!hasOwner) {
    return {
      state: "NEEDS_REVIEW",
      label: "Owner Needed",
      reason: "Assign a control or risk owner to achieve full audit readiness.",
      className: "arb-review",
    };
  }

  if (sla.tone === "due-soon") {
    return {
      state: "NEEDS_REVIEW",
      label: "Due Soon",
      reason: `Assigned to ${params.owner}, ${sla.label.toLowerCase()}. Confirm closure evidence.`,
      className: "arb-review",
    };
  }

  if (status === "OPEN" && (priority === "CRITICAL" || priority === "HIGH")) {
    return {
      state: "NEEDS_REVIEW",
      label: "In Review",
      reason: `Assigned to ${params.owner}, high-priority item still open awaiting progress.`,
      className: "arb-review",
    };
  }

  return {
    state: "ON_TRACK",
    label: "On Track",
    reason: `Assigned to ${params.owner}${params.dueDate ? ` · Due ${params.dueDate}` : ""}.`,
    className: "arb-track",
  };
}

interface AuditReadinessBadgeProps {
  status?: string | null;
  dueDate?: string | null;
  owner?: string | null;
  priority?: string | null;
  compact?: boolean;
  highlighted?: boolean;
}

export default function AuditReadinessBadge({
  status,
  dueDate,
  owner,
  priority,
  compact = false,
  highlighted = false,
}: AuditReadinessBadgeProps) {
  const info = computeAuditReadiness({ status, dueDate, owner, priority });
  const Icon =
    info.state === "AUDIT_READY"
      ? ShieldCheck
      : info.state === "AT_RISK"
        ? ShieldAlert
        : info.state === "NEEDS_REVIEW"
          ? Clock3
          : CheckCircle2;

  return (
    <span
      className={`arb-badge ${info.className}${compact ? " arb-compact" : ""}${highlighted ? " arb-highlighted" : ""}`}
      title={info.reason}
      aria-label={`Compliance status: ${info.label}. ${info.reason}`}
    >
      <span className="arb-dot" aria-hidden="true" />
      <Icon size={compact ? 11 : 12} />
      <span>{info.label}</span>
    </span>
  );
}
