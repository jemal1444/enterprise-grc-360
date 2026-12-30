"use client";

import { AlertTriangle, CheckCircle2, Clock3 } from "lucide-react";

export type SlaTone = "overdue" | "due-soon" | "watch" | "ok" | "closed" | "none";

export interface SlaInfo {
  label: string;
  tone: SlaTone;
  daysDiff: number | null;
}

export function computeSlaCountdown(
  dueDate?: string | null,
  status?: string | null
): SlaInfo {
  const st = String(status || "").toUpperCase();
  if (st === "CLOSED" || st === "VERIFIED" || st === "MITIGATED" || st === "COMPLETED") {
    return { label: "Closed", tone: "closed", daysDiff: null };
  }
  if (!dueDate || dueDate === "—" || !/^\d{4}-\d{2}-\d{2}/.test(dueDate)) {
    return { label: "No SLA", tone: "none", daysDiff: null };
  }
  const parsed = Date.parse(dueDate.slice(0, 10) + "T00:00:00Z");
  if (Number.isNaN(parsed)) {
    return { label: "No SLA", tone: "none", daysDiff: null };
  }
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const daysDiff = Math.round((parsed - todayUtc) / 86_400_000);

  if (daysDiff < 0) {
    return { label: `Overdue ${Math.abs(daysDiff)}d`, tone: "overdue", daysDiff };
  }
  if (daysDiff === 0) {
    return { label: "Due today", tone: "due-soon", daysDiff: 0 };
  }
  if (daysDiff <= 7) {
    return { label: `${daysDiff}d left`, tone: "due-soon", daysDiff };
  }
  if (daysDiff <= 21) {
    return { label: `${daysDiff}d left`, tone: "watch", daysDiff };
  }
  return { label: `${daysDiff}d left`, tone: "ok", daysDiff };
}

export default function SlaBadge({
  dueDate,
  status,
}: {
  dueDate?: string | null;
  status?: string | null;
}) {
  const info = computeSlaCountdown(dueDate, status);
  const Icon =
    info.tone === "overdue"
      ? AlertTriangle
      : info.tone === "closed" || info.tone === "ok"
      ? CheckCircle2
      : Clock3;

  return (
    <span className={`sla-badge sla-${info.tone}`} title={dueDate ? `Due ${dueDate}` : "No due date set"}>
      <Icon size={11} />
      <span>{info.label}</span>
    </span>
  );
}
