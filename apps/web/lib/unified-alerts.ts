import type { GrcStore } from "./grc-store";

export type UnifiedAlertModule =
  | "KPI_KRI"
  | "NBE"
  | "CIRCULAR"
  | "AUDIT"
  | "SPEAKUP"
  | "VULNERABILITY"
  | "WORK_ITEM";

export type UnifiedAlertSeverity = "CRITICAL" | "HIGH" | "MEDIUM";

export interface UnifiedAlertItem {
  id: string;
  module: UnifiedAlertModule;
  moduleLabel: string;
  severity: UnifiedAlertSeverity;
  refCode: string;
  title: string;
  detail: string;
  owner: string;
  dueDate: string | null;
  daysOverdue: number; // >0 overdue, 0 due today, <0 days until due
  status: string;
  targetView: string;
  acknowledged: boolean;
}

export interface UnifiedAlertsSummary {
  total: number;
  active: number;
  critical: number;
  overdue: number;
  dueSoon: number;
  acknowledged: number;
  byModule: Record<UnifiedAlertModule, number>;
}

const MS_PER_DAY = 86_400_000;

function parseDateDiffDays(dateStr: string | null | undefined, todayMidnightMs: number): number | null {
  if (!dateStr || typeof dateStr !== "string") return null;
  const trimmed = dateStr.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const parsed = new Date(`${trimmed}T00:00:00Z`).getTime();
  if (!Number.isFinite(parsed)) return null;
  return Math.round((todayMidnightMs - parsed) / MS_PER_DAY);
}

const SEVERITY_RANK: Record<UnifiedAlertSeverity, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
};

export function collectUnifiedAlerts(store: GrcStore): {
  alerts: UnifiedAlertItem[];
  summary: UnifiedAlertsSummary;
} {
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayMs = new Date(`${todayStr}T00:00:00Z`).getTime();
  const soonWindowDays = Math.max(3, Math.min(30, store.workspaceConfig?.overdue_escalation_days || 7));
  const ackSet = new Set(Array.isArray(store.acknowledgedAlertIds) ? store.acknowledgedAlertIds : []);

  const alerts: UnifiedAlertItem[] = [];

  // 1. KPI / KRI / KCI threshold breaches
  for (const ind of store.indicators || []) {
    if (ind.breach_status !== "RED" && ind.breach_status !== "AMBER") continue;
    const isRed = ind.breach_status === "RED";
    const id = `KPI:${ind.code}`;
    const valueLabel = ind.current_value !== null ? `${ind.current_value}${ind.unit ? ` ${ind.unit}` : ""}` : "—";
    const threshLabel = ind.threshold !== null ? `${ind.threshold}${ind.unit ? ` ${ind.unit}` : ""}` : "—";
    alerts.push({
      id,
      module: "KPI_KRI",
      moduleLabel: ind.indicator_type || "KPI/KRI",
      severity: isRed ? "CRITICAL" : "HIGH",
      refCode: ind.code,
      title: ind.name,
      detail: `Current ${valueLabel} vs threshold ${threshLabel} (${ind.breach_status})`,
      owner: ind.owner || "Unassigned",
      dueDate: ind.last_measured_at ? ind.last_measured_at.slice(0, 10) : null,
      daysOverdue: isRed ? 1 : 0,
      status: ind.breach_status,
      targetView: "Enterprise Risk",
      acknowledged: ackSet.has(id),
    });
  }

  // 2. NBE Audit Follow-Ups (overdue or due soon)
  for (const fu of store.nbeFollowUps || []) {
    const st = String(fu.status || "").toUpperCase();
    if (st === "VERIFIED" || st === "CLOSED") continue;
    const diff = parseDateDiffDays(fu.due_date, todayMs);
    if (diff === null && !fu.escalated) continue;
    const daysOverdue = diff ?? 0;
    if (!fu.escalated && daysOverdue < -soonWindowDays) continue;

    const id = `NBE_FU:${fu.id}`;
    const severity: UnifiedAlertSeverity =
      fu.escalated || daysOverdue > 0 ? "CRITICAL" : daysOverdue >= -3 ? "HIGH" : "MEDIUM";
    alerts.push({
      id,
      module: "NBE",
      moduleLabel: "NBE Follow-Up",
      severity,
      refCode: fu.observation_ref || `NBE-FU-${fu.id}`,
      title: fu.title,
      detail:
        daysOverdue > 0
          ? `Overdue by ${daysOverdue} day(s) · Status: ${st}`
          : daysOverdue === 0
            ? `Due today · Status: ${st}`
            : `Due in ${Math.abs(daysOverdue)} day(s) · Status: ${st}`,
      owner: fu.action_owner || "Unassigned",
      dueDate: fu.due_date || null,
      daysOverdue,
      status: fu.escalated ? "ESCALATED" : st,
      targetView: "NBE Follow-up Tracker",
      acknowledged: ackSet.has(id),
    });
  }

  // 3. NBE Examination Requests (overdue or due soon)
  for (const reqItem of store.nbeExamRequests || []) {
    const st = String(reqItem.status || "").toUpperCase();
    if (st === "CLOSED" || st === "SUBMITTED") continue;
    const diff = parseDateDiffDays(reqItem.due_date, todayMs);
    if (diff === null || diff < -soonWindowDays) continue;
    const id = `NBE_REQ:${reqItem.id}`;
    alerts.push({
      id,
      module: "NBE",
      moduleLabel: "NBE Exam Request",
      severity: diff > 0 ? "CRITICAL" : "HIGH",
      refCode: reqItem.request_code || `NBE-REQ-${reqItem.id}`,
      title: reqItem.subject,
      detail: diff > 0 ? `Examiner request overdue by ${diff} day(s)` : `Examiner request due in ${Math.abs(diff)} day(s)`,
      owner: reqItem.owner || "Unassigned",
      dueDate: reqItem.due_date || null,
      daysOverdue: diff,
      status: st,
      targetView: "NBE Audit Checklist",
      acknowledged: ackSet.has(id),
    });
  }

  // 4. Regulatory Change / Circular Deadlines
  for (const rc of store.integratedGrc?.regulatoryChanges || []) {
    const st = String(rc.status || "").toUpperCase();
    if (st === "COMPLIANT" || st === "NOT_APPLICABLE") continue;
    const diff = parseDateDiffDays(rc.effectiveDeadline, todayMs);
    const isMarkedOverdue = st === "OVERDUE";
    if (!isMarkedOverdue && (diff === null || diff < -soonWindowDays)) continue;
    const daysOverdue = diff ?? (isMarkedOverdue ? 1 : 0);
    const id = `CIRCULAR:${rc.id}`;
    const severity: UnifiedAlertSeverity =
      isMarkedOverdue || daysOverdue > 0
        ? "CRITICAL"
        : rc.impactLevel === "CRITICAL" || rc.impactLevel === "HIGH"
          ? "HIGH"
          : "MEDIUM";
    alerts.push({
      id,
      module: "CIRCULAR",
      moduleLabel: `${rc.regulator} Circular`,
      severity,
      refCode: rc.circularNumber || rc.refCode,
      title: rc.title,
      detail:
        daysOverdue > 0
          ? `Deadline passed ${daysOverdue} day(s) ago · Impact: ${rc.impactLevel}`
          : daysOverdue === 0
            ? `Effective deadline today · Impact: ${rc.impactLevel}`
            : `Effective in ${Math.abs(daysOverdue)} day(s) · Impact: ${rc.impactLevel}`,
      owner: rc.owner || "Compliance",
      dueDate: rc.effectiveDeadline || null,
      daysOverdue,
      status: st,
      targetView: "Integrated GRC Suite",
      acknowledged: ackSet.has(id),
    });
  }

  // 5. Whistleblowing / Speak-Up SLA Alerts
  for (const sc of store.integratedGrc?.speakUpCases || []) {
    const st = String(sc.stage || "").toUpperCase();
    if (st === "CLOSED") continue;
    const diff = parseDateDiffDays(sc.targetCloseDate, todayMs);
    const isUrgent = sc.severity === "CRITICAL" || sc.severity === "HIGH";
    if (!isUrgent && (diff === null || diff < -soonWindowDays)) continue;
    const daysOverdue = diff ?? 0;
    const id = `SPEAKUP:${sc.id}`;
    alerts.push({
      id,
      module: "SPEAKUP",
      moduleLabel: "Speak-Up Case",
      severity: daysOverdue > 0 || sc.severity === "CRITICAL" ? "CRITICAL" : "HIGH",
      refCode: sc.caseCode,
      title: sc.summary.length > 90 ? `${sc.summary.slice(0, 87)}...` : sc.summary,
      detail:
        daysOverdue > 0
          ? `Target close overdue by ${daysOverdue} day(s) · Stage: ${st}`
          : `Severity: ${sc.severity} · Stage: ${st}`,
      owner: sc.investigator || "Compliance / Audit",
      dueDate: sc.targetCloseDate || null,
      daysOverdue,
      status: st,
      targetView: "Integrated GRC Suite",
      acknowledged: ackSet.has(id),
    });
  }

  // 6. Internal Audit Findings (overdue or escalated)
  for (const f of store.findings || []) {
    const st = String(f.status || "").toUpperCase();
    if (st === "CLOSED" || f.verification_status === "VERIFIED") continue;
    const diff = parseDateDiffDays(f.due_date, todayMs);
    const sevRaw = String(f.severity || "").toUpperCase();
    if (!f.escalated && (diff === null || diff < -soonWindowDays) && sevRaw !== "CRITICAL") continue;
    const daysOverdue = diff ?? 0;
    const id = `FINDING:${f.id}`;
    alerts.push({
      id,
      module: "AUDIT",
      moduleLabel: "Audit Finding",
      severity: f.escalated || daysOverdue > 0 || sevRaw === "CRITICAL" ? "CRITICAL" : sevRaw === "HIGH" ? "HIGH" : "MEDIUM",
      refCode: f.finding_code || `FND-${f.id}`,
      title: f.title,
      detail:
        daysOverdue > 0
          ? `Remediation overdue by ${daysOverdue} day(s) · Severity: ${sevRaw}`
          : `Severity: ${sevRaw} · Status: ${st}`,
      owner: f.owner || "Unassigned",
      dueDate: f.due_date || null,
      daysOverdue,
      status: f.escalated ? "ESCALATED" : st,
      targetView: "Findings Register",
      acknowledged: ackSet.has(id),
    });
  }

  // 7. Critical / High open IT GRC vulnerabilities past due
  for (const v of store.itGrc?.vulnerabilities || []) {
    const st = String(v.status || "").toUpperCase();
    if (st === "PATCHED" || st === "RISK_ACCEPTED" || st === "CLOSED") continue;
    const sevRaw = String(v.severity || "").toUpperCase();
    if (sevRaw !== "CRITICAL" && sevRaw !== "HIGH") continue;
    const diff = parseDateDiffDays(v.slaDueDate, todayMs);
    if (diff === null && sevRaw !== "CRITICAL") continue;
    const daysOverdue = diff ?? 0;
    if (sevRaw !== "CRITICAL" && st !== "OVERDUE" && daysOverdue < -soonWindowDays) continue;
    const id = `VULN:${v.id}`;
    alerts.push({
      id,
      module: "VULNERABILITY",
      moduleLabel: "IT Vulnerability",
      severity: sevRaw === "CRITICAL" || st === "OVERDUE" || daysOverdue > 0 ? "CRITICAL" : "HIGH",
      refCode: v.cveId || `VULN-${v.id}`,
      title: v.title || v.assetName || "Open Vulnerability",
      detail:
        daysOverdue > 0
          ? `Patch SLA overdue by ${daysOverdue} day(s) · ${sevRaw}`
          : `Asset: ${v.assetName || "IT Asset"} · ${sevRaw}`,
      owner: v.owner || "SecOps",
      dueDate: v.slaDueDate || null,
      daysOverdue,
      status: st,
      targetView: "Vulnerabilities & Patching",
      acknowledged: ackSet.has(id),
    });
  }

  // 8. Urgent / Overdue Work Items
  for (const wi of store.workItems || []) {
    if (String(wi.status || "").toUpperCase() === "CLOSED") continue;
    const prio = String(wi.priority || "MEDIUM").toUpperCase();
    const diff = parseDateDiffDays(wi.dueDate, todayMs);
    if (prio !== "CRITICAL" && prio !== "HIGH" && (diff === null || diff < -soonWindowDays)) continue;
    const daysOverdue = diff ?? 0;
    const id = `WI:${wi.id}`;
    alerts.push({
      id,
      module: "WORK_ITEM",
      moduleLabel: "Work Queue",
      severity: prio === "CRITICAL" || daysOverdue > 0 ? "CRITICAL" : prio === "HIGH" ? "HIGH" : "MEDIUM",
      refCode: `WI-${wi.id}`,
      title: wi.title,
      detail:
        daysOverdue > 0
          ? `${wi.module} · Overdue by ${daysOverdue} day(s)`
          : `${wi.module} · Priority: ${prio}`,
      owner: wi.owner || "Unassigned",
      dueDate: wi.dueDate || null,
      daysOverdue,
      status: wi.status,
      targetView: wi.module === "Internal Audit" ? "Audit Dashboard" : wi.module || "Overview",
      acknowledged: ackSet.has(id),
    });
  }

  // Sort: unacknowledged first, severity rank, overdue days descending
  alerts.sort((a, b) => {
    if (a.acknowledged !== b.acknowledged) return a.acknowledged ? 1 : -1;
    if (SEVERITY_RANK[a.severity] !== SEVERITY_RANK[b.severity]) {
      return SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    }
    if (b.daysOverdue !== a.daysOverdue) return b.daysOverdue - a.daysOverdue;
    return a.moduleLabel.localeCompare(b.moduleLabel);
  });

  const byModule: Record<UnifiedAlertModule, number> = {
    KPI_KRI: 0,
    NBE: 0,
    CIRCULAR: 0,
    AUDIT: 0,
    SPEAKUP: 0,
    VULNERABILITY: 0,
    WORK_ITEM: 0,
  };
  let active = 0;
  let critical = 0;
  let overdue = 0;
  let dueSoon = 0;
  let acknowledged = 0;

  for (const alert of alerts) {
    byModule[alert.module] += 1;
    if (alert.acknowledged) {
      acknowledged += 1;
    } else {
      active += 1;
      if (alert.severity === "CRITICAL") critical += 1;
      if (alert.daysOverdue > 0) overdue += 1;
      else if (alert.dueDate && alert.daysOverdue <= 0) dueSoon += 1;
    }
  }

  return {
    alerts,
    summary: {
      total: alerts.length,
      active,
      critical,
      overdue,
      dueSoon,
      acknowledged,
      byModule,
    },
  };
}

export function buildUnifiedEscalationDigest(
  alerts: UnifiedAlertItem[],
  summary: UnifiedAlertsSummary
): { subject: string; body: string } {
  const activeAlerts = alerts.filter((a) => !a.acknowledged).slice(0, 40);
  const subject = `[Hijra Bank Technology GRC] SLA & Escalation Digest — ${summary.critical} Critical, ${summary.overdue} Overdue`;
  const lines = [
    "Hijra Bank Technology GRC — Unified Alerts & SLA Escalation Digest",
    `Generated: ${new Date().toISOString()}`,
    `Active Alerts: ${summary.active} | Critical: ${summary.critical} | Overdue: ${summary.overdue} | Due Soon: ${summary.dueSoon}`,
    "",
    ...activeAlerts.map(
      (a, idx) =>
        `${idx + 1}. [${a.severity}] [${a.moduleLabel}] ${a.refCode} — ${a.title}\n   ${a.detail} | Owner: ${a.owner}${a.dueDate ? ` | Due: ${a.dueDate}` : ""}`
    ),
    "",
    activeAlerts.length === 0 ? "No active unacknowledged escalations." : "",
    "Review and acknowledge alerts inside Hijra Bank Technology GRC.",
  ].filter((l) => l !== "");

  return { subject, body: lines.join("\n") };
}
