import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export interface DeadlineItem {
  id: string;
  source:
    | "RISK"
    | "MILESTONE"
    | "FINDING"
    | "FOLLOW_UP"
    | "WORK_ITEM"
    | "POLICY"
    | "APPROVAL"
    | "NBE_EXAM"
    | "CYBER"
    | "IT_GRC";
  code: string;
  title: string;
  owner: string;
  dueDate: string;
  status: string;
  severity: "OVERDUE" | "DUE_SOON" | "UPCOMING";
  daysDelta: number;
  targetModule: string;
}

function computeDaysDelta(dueIso: string, todayIso: string): number {
  const due = new Date(`${dueIso.slice(0, 10)}T00:00:00Z`).getTime();
  const today = new Date(`${todayIso}T00:00:00Z`).getTime();
  return Math.round((due - today) / 86_400_000);
}

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  const today = new Date().toISOString().slice(0, 10);

  const items: DeadlineItem[] = [];
  const push = (
    id: string,
    source: DeadlineItem["source"],
    code: string,
    title: string,
    owner: string | null | undefined,
    dueDate: string | null | undefined,
    status: string,
    targetModule: string
  ) => {
    const clean = String(dueDate || "").trim().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return;
    const st = String(status || "OPEN").toUpperCase();
    if (["CLOSED", "VERIFIED", "APPROVED", "REJECTED", "SUBMITTED", "COMPLETED"].includes(st)) return;
    const delta = computeDaysDelta(clean, today);
    const severity: DeadlineItem["severity"] =
      delta < 0 ? "OVERDUE" : delta <= 7 ? "DUE_SOON" : "UPCOMING";
    items.push({
      id,
      source,
      code,
      title,
      owner: String(owner || "Unassigned").trim() || "Unassigned",
      dueDate: clean,
      status: st,
      severity,
      daysDelta: delta,
      targetModule,
    });
  };

  for (const r of store.risks) {
    push(
      `risk-${r.id}`,
      "RISK",
      r.risk_code,
      `Remediation: ${r.title}`,
      r.remediation_owner || r.owner,
      r.remediation_target_date,
      r.status,
      "Enterprise Risk"
    );
    for (const m of r.remediation_milestones || []) {
      push(
        `ms-${r.id}-${m.id}`,
        "MILESTONE",
        r.risk_code,
        `Milestone: ${m.title}`,
        m.task_owner || r.remediation_owner || r.owner,
        m.target_date,
        m.status,
        "Enterprise Risk"
      );
    }
  }
  for (const f of store.findings) {
    push(
      `finding-${f.id}`,
      "FINDING",
      f.finding_code,
      f.title,
      f.owner,
      f.due_date,
      f.status,
      "Audit Findings"
    );
  }
  for (const fu of store.followUps) {
    push(
      `fup-${fu.id}`,
      "FOLLOW_UP",
      fu.actionCode || `ACT-${fu.id}`,
      fu.actionTitle,
      fu.actionOwner,
      fu.dueDate,
      fu.status,
      "Follow-ups"
    );
  }
  for (const w of store.workItems) {
    push(
      `wi-${w.id}`,
      "WORK_ITEM",
      `GRC-${String(w.id).padStart(3, "0")}`,
      w.title,
      w.owner,
      w.dueDate,
      w.status,
      w.module === "Internal Audit" ? "Audit Dashboard" : w.module
    );
  }
  for (const p of store.policies || []) {
    push(
      `pol-${p.id}`,
      "POLICY",
      p.policy_code || `POL-${p.id}`,
      `Annual review: ${p.title}`,
      p.owner,
      p.review_date,
      p.status === "RETIRED" ? "CLOSED" : "ACTIVE",
      "Policy Management"
    );
  }
  for (const a of store.approvalRequests || []) {
    push(
      `app-${a.id}`,
      "APPROVAL",
      a.entity_code,
      `Maker/Checker SLA: ${a.action_summary}`,
      a.maker_username,
      a.due_date,
      a.status,
      "__APPROVALS__"
    );
  }
  for (const reqItem of store.nbeExamRequests || []) {
    push(
      `nbe-${reqItem.id}`,
      "NBE_EXAM",
      reqItem.request_code,
      reqItem.subject,
      reqItem.owner,
      reqItem.due_date,
      reqItem.status,
      "NBE Audit Checklist"
    );
  }
  for (const cap of store.cyberLandscape?.capabilities || []) {
    if (cap.status === "IMPLEMENTED") continue;
    push(
      `cyber-${cap.id}`,
      "CYBER",
      cap.code,
      `Cyber 2027: ${cap.name} (${cap.coveragePct}%)`,
      cap.owner,
      cap.targetDate,
      cap.status,
      "Cybersecurity Landscape 2027"
    );
  }
  for (const v of store.itGrc?.vulnerabilities || []) {
    if (v.status === "PATCHED" || v.status === "RISK_ACCEPTED") continue;
    push(
      `itg-v-${v.id}`,
      "IT_GRC",
      v.cveId,
      `Vuln SLA: ${v.assetName} (${v.severity})`,
      v.owner,
      v.slaDueDate,
      v.status,
      "IT GRC Dashboard"
    );
  }

  items.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return NextResponse.json({
    asOfDate: today,
    counts: {
      total: items.length,
      overdue: items.filter((i) => i.severity === "OVERDUE").length,
      dueSoon: items.filter((i) => i.severity === "DUE_SOON").length,
      due30: items.filter((i) => i.daysDelta >= 0 && i.daysDelta <= 30).length,
      upcoming: items.filter((i) => i.severity === "UPCOMING").length,
    },
    items,
  });
}
