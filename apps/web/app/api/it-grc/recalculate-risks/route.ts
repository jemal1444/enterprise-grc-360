import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";
import {
  DEFAULT_IT_GRC_THRESHOLDS,
  appendItGrcAuditEvent,
} from "@/lib/it-grc-data";

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "IT_RISK_MANAGER", "IS_SECURITY_OFFICER", "INTERNAL_AUDITOR"],
    "Only GRC Admin, IT Risk Manager, IS Security Officer, or Internal Auditor can recalculate risk scores."
  );
  if (session instanceof NextResponse) return session;

  const store = getStore();
  const thresholds = { ...DEFAULT_IT_GRC_THRESHOLDS, ...(store.itGrc.thresholds || {}) };

  const openCritHighCves = store.itGrc.vulnerabilities.filter(
    (v) =>
      (v.severity === "CRITICAL" || v.severity === "HIGH") &&
      v.status !== "PATCHED" &&
      v.status !== "RISK_ACCEPTED"
  );
  const overdueIamSod = store.itGrc.iamAccessReviews.filter(
    (i) => i.status === "OVERDUE" || i.status === "OPEN_EXCEPTION"
  );
  const overdueDr = store.itGrc.bcpDrPlans.filter((p) => p.status !== "CERTIFIED");
  const openFindings = store.findings.filter(
    (f) => !["CLOSED", "VERIFIED"].includes(String(f.status || "").toUpperCase())
  );
  const overdueFindings = openFindings.filter(
    (f) => f.due_date && f.due_date.slice(0, 10) < new Date().toISOString().slice(0, 10)
  );
  const unpatchedApis = store.itGrc.digitalApis.filter((a) => a.vaptStatus !== "PASSED");
  const overdueFw = store.itGrc.networkRules.filter(
    (r) => r.recertStatus === "OVERDUE" || r.recertStatus === "EXCEPTION"
  );

  const adjustments: Array<{
    riskId: number;
    riskCode: string;
    title: string;
    beforeScore: number;
    afterScore: number;
    drivers: string[];
  }> = [];

  for (const risk of store.risks) {
    const text = `${risk.category || ""} ${risk.title || ""} ${risk.description || ""}`.toLowerCase();
    const isCyber = /cyber|vuln|patch|cve|siem|soc|threat|security|firewall|dmz|network|api/.test(text);
    const isIam = /access|iam|pam|sod|identity|privileg|auth|mfa/.test(text);
    const isDr = /dr|bcp|backup|resilien|outage|failover|continuity|rto|rpo/.test(text);
    const isIt = isCyber || isIam || isDr || /it|tech|cloud|cbs|core|digital|data|vendor/.test(text);
    if (!isIt) continue;

    const baseL = Math.max(1, Math.min(5, Number(risk.inherent_likelihood ?? 3)));
    const baseI = Math.max(1, Math.min(5, Number(risk.inherent_impact ?? 3)));
    const prevL = Number(risk.residual_likelihood ?? baseL);
    const prevI = Number(risk.residual_impact ?? baseI);
    const beforeScore = prevL * prevI;

    let pressure = 0;
    const drivers: string[] = [];

    if (isCyber && openCritHighCves.length > 0) {
      const bump = Math.min(2, openCritHighCves.length >= 3 ? 2 : 1);
      pressure += bump;
      drivers.push(`${openCritHighCves.length} open critical/high CVE(s)`);
    }
    if (isCyber && overdueFw.length > 0) {
      pressure += 1;
      drivers.push(`${overdueFw.length} overdue/exception firewall rule(s)`);
    }
    if (isCyber && unpatchedApis.length > 0 && /api|digital|mobile|wallet|switch/.test(text)) {
      pressure += 1;
      drivers.push(`${unpatchedApis.length} digital API(s) pending VAPT`);
    }
    if (isIam && overdueIamSod.length > 0) {
      pressure += 1;
      drivers.push(`${overdueIamSod.length} open IAM/SoD exception(s)`);
    }
    if (isDr && overdueDr.length > 0) {
      pressure += 1;
      drivers.push(`${overdueDr.length} uncertified/overdue DR plan(s)`);
    }
    if (overdueFindings.length > 0) {
      pressure += 1;
      drivers.push(`${overdueFindings.length} overdue audit finding(s)`);
    }

    const nextL = Math.max(1, Math.min(5, Math.max(prevL - 1, 2) + Math.min(2, pressure - 1)));
    const nextI = Math.max(1, Math.min(5, pressure >= 3 ? Math.max(prevI, Math.min(5, baseI)) : prevI));
    const afterScore = nextL * nextI;

    if (afterScore !== beforeScore || nextL !== prevL || nextI !== prevI) {
      risk.residual_likelihood = nextL;
      risk.residual_impact = nextI;
      risk.status =
        afterScore >= thresholds.criticalRiskScoreMin
          ? "OPEN"
          : afterScore >= thresholds.highRiskScoreMin
            ? "IN_PROGRESS"
            : risk.status;
      adjustments.push({
        riskId: risk.id,
        riskCode: risk.risk_code,
        title: risk.title,
        beforeScore,
        afterScore,
        drivers,
      });
    }
  }

  appendItGrcAuditEvent(store.itGrc, {
    collection: "SYSTEM",
    recordId: 0,
    recordCode: "RISK-RECALC",
    action: "UPDATED",
    actor: session.username,
    actorRole: session.role,
    comment: `Dynamic risk score recalculation adjusted ${adjustments.length} IT risk${adjustments.length === 1 ? "" : "s"} from live CVEs, IAM/SoD exceptions, DR gaps, and overdue findings.`,
    diffs: adjustments.slice(0, 8).map((a) => ({
      field: a.riskCode,
      before: `${a.beforeScore}/25`,
      after: `${a.afterScore}/25`,
    })),
  });

  return NextResponse.json({
    recalculatedAt: new Date().toISOString(),
    driversSummary: {
      openCritHighCves: openCritHighCves.length,
      overdueIamSod: overdueIamSod.length,
      overdueDr: overdueDr.length,
      overdueFindings: overdueFindings.length,
      overdueFirewallRules: overdueFw.length,
    },
    adjustedCount: adjustments.length,
    adjustments,
  });
}
