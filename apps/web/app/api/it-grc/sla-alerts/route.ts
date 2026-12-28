import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";
import { DEFAULT_IT_GRC_THRESHOLDS, type ItGrcViewKey } from "@/lib/it-grc-data";

export interface ItGrcSlaAlert {
  id: string;
  severity: "OVERDUE" | "DUE_SOON";
  category: "CVE" | "IAM_SOD" | "FIREWALL" | "TLS_API" | "BCP_DR" | "AUDIT_FINDING" | "WORKFLOW";
  code: string;
  title: string;
  owner: string;
  dueDate: string;
  daysDelta: number;
  targetView: ItGrcViewKey;
  status: string;
}

function diffDays(targetIso: string, todayIso: string): number {
  const t = Date.parse(targetIso.slice(0, 10));
  const now = Date.parse(todayIso);
  if (!Number.isFinite(t) || !Number.isFinite(now)) return 999;
  return Math.round((t - now) / 86_400_000);
}

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;

  const store = getStore();
  const warningDays = store.itGrc.thresholds?.slaWarningDays ?? DEFAULT_IT_GRC_THRESHOLDS.slaWarningDays;
  const today = new Date().toISOString().slice(0, 10);
  const alerts: ItGrcSlaAlert[] = [];

  const pushIfDue = (item: Omit<ItGrcSlaAlert, "severity" | "daysDelta">) => {
    if (!item.dueDate) return;
    const days = diffDays(item.dueDate, today);
    if (days < 0) {
      alerts.push({ ...item, severity: "OVERDUE", daysDelta: days });
    } else if (days <= warningDays) {
      alerts.push({ ...item, severity: "DUE_SOON", daysDelta: days });
    }
  };

  for (const v of store.itGrc.vulnerabilities) {
    if (v.status === "PATCHED" || v.status === "RISK_ACCEPTED") continue;
    pushIfDue({
      id: `cve-${v.id}`,
      category: "CVE",
      code: v.cveId,
      title: `${v.severity} CVE on ${v.assetName}`,
      owner: v.owner,
      dueDate: v.slaDueDate,
      targetView: "Vulnerability & Patch",
      status: v.status,
    });
  }

  for (const iam of store.itGrc.iamAccessReviews) {
    if (iam.status === "CERTIFIED" || iam.status === "REMEDIATED") continue;
    pushIfDue({
      id: `iam-${iam.id}`,
      category: "IAM_SOD",
      code: iam.reviewCode,
      title: `${iam.accessType} review: ${iam.systemName} (${iam.riskLevel})`,
      owner: iam.owner,
      dueDate: iam.dueDate,
      targetView: "IAM & Access Governance",
      status: iam.status,
    });
  }

  for (const fw of store.itGrc.networkRules) {
    if (fw.recertStatus === "CERTIFIED") continue;
    pushIfDue({
      id: `fw-${fw.id}`,
      category: "FIREWALL",
      code: fw.ruleId,
      title: `Firewall recertification: ${fw.zone} (${fw.device})`,
      owner: fw.owner,
      dueDate: fw.expiryDate,
      targetView: "Network, DMZ & Firewall",
      status: fw.recertStatus,
    });
  }

  for (const api of store.itGrc.digitalApis) {
    pushIfDue({
      id: `tls-${api.id}`,
      category: "TLS_API",
      code: api.code,
      title: `TLS expiry / renewal: ${api.name}`,
      owner: api.owner,
      dueDate: api.tlsExpiry,
      targetView: "Digital Banking & API",
      status: api.vaptStatus,
    });
  }

  for (const dr of store.itGrc.bcpDrPlans) {
    if (dr.status === "CERTIFIED") continue;
    pushIfDue({
      id: `dr-${dr.id}`,
      category: "BCP_DR",
      code: dr.planCode,
      title: `DR plan ${dr.status.replaceAll("_", " ")}: ${dr.serviceName}`,
      owner: dr.owner,
      dueDate: dr.status === "OVERDUE" ? "2026-12-01" : dr.lastTestDate,
      targetView: "BCP & Disaster Recovery",
      status: dr.status,
    });
  }

  for (const f of store.findings) {
    if (["CLOSED", "VERIFIED"].includes(String(f.status || "").toUpperCase())) continue;
    if (!f.due_date) continue;
    pushIfDue({
      id: `fnd-${f.id}`,
      category: "AUDIT_FINDING",
      code: f.finding_code,
      title: f.title,
      owner: f.owner || "Unassigned",
      dueDate: f.due_date,
      targetView: "IT Audit & Remediation",
      status: f.status,
    });
  }

  for (const wf of Object.values(store.itGrc.workflowStates || {})) {
    if (wf.stage === "PENDING_REVIEW" || wf.stage === "PENDING_APPROVAL") {
      alerts.push({
        id: `wf-${wf.key}`,
        severity: "DUE_SOON",
        category: "WORKFLOW",
        code: wf.recordCode,
        title: `Awaiting ${wf.stage === "PENDING_REVIEW" ? "Reviewer" : "Approver"} sign-off (${wf.collection})`,
        owner: wf.makerUsername || "Maker",
        dueDate: wf.updatedAt.slice(0, 10),
        daysDelta: 0,
        targetView: "IT GRC Dashboard",
        status: wf.stage,
      });
    }
  }

  alerts.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === "OVERDUE" ? -1 : 1;
    return a.daysDelta - b.daysDelta;
  });

  const overdue = alerts.filter((a) => a.severity === "OVERDUE");
  const dueSoon = alerts.filter((a) => a.severity === "DUE_SOON");

  const digestLines = [
    `Subject: [Hijra Bank IT GRC] Daily SLA Escalation Digest — ${today} (${overdue.length} Overdue, ${dueSoon.length} Due Soon)`,
    "",
    "Dear Technology Governance, Risk & Security Leads,",
    "",
    `Below is the automated SLA & Assurance Escalation Digest generated from Hijra Bank Technology & IT GRC 360 as of ${today}:`,
    "",
    `1. OVERDUE ITEMS REQUIRING IMMEDIATE ESCALATION (${overdue.length}):`,
    ...(overdue.length === 0
      ? ["   - None. All tracked items are within SLA."]
      : overdue.map(
          (a) =>
            `   - [${a.code}] ${a.title} | Owner: ${a.owner} | Due: ${a.dueDate} (${Math.abs(a.daysDelta)}d overdue)`
        )),
    "",
    `2. DUE WITHIN 14 DAYS / PENDING SIGN-OFF (${dueSoon.length}):`,
    ...(dueSoon.length === 0
      ? ["   - None."]
      : dueSoon.map(
          (a) =>
            `   - [${a.code}] ${a.title} | Owner: ${a.owner} | Target: ${a.dueDate} | Status: ${a.status}`
        )),
    "",
    "Please update remediation evidence and complete pending Maker / Reviewer / Approver sign-offs in Technology & IT GRC 360.",
    "",
    "Best regards,",
    "Hijra Bank — Technology & IT GRC Assurance",
  ];

  return NextResponse.json({
    asOfDate: today,
    counts: {
      total: alerts.length,
      overdue: overdue.length,
      dueSoon: dueSoon.length,
    },
    alerts,
    digestEmailText: digestLines.join("\n"),
  });
}
