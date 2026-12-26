import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";
import {
  IT_GRC_COLLECTION_KEYS,
  appendItGrcAuditEvent,
  getItGrcRecordCode,
  type ItGrcCollectionKey,
} from "@/lib/it-grc-data";

function isValidCollection(val: string): val is ItGrcCollectionKey {
  return (IT_GRC_COLLECTION_KEYS as string[]).includes(val);
}

const IT_RISK_CATEGORY_RE =
  /cyber|it|tech|cloud|infra|network|data|privacy|digital|api|cbs|system|vendor|third|bcm|dr|access|iam|pam/i;

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  const today = new Date().toISOString().slice(0, 10);

  const itRisks = store.risks.filter(
    (r) =>
      IT_RISK_CATEGORY_RE.test(r.category || "") ||
      IT_RISK_CATEGORY_RE.test(r.title || "") ||
      IT_RISK_CATEGORY_RE.test(r.owner || "")
  );
  const openFindings = store.findings.filter(
    (f) => !["CLOSED", "VERIFIED"].includes(String(f.status || "").toUpperCase())
  );
  const overdueCapa =
    store.findings.filter(
      (f) =>
        !["CLOSED", "VERIFIED"].includes(String(f.status || "").toUpperCase()) &&
        f.due_date &&
        f.due_date.slice(0, 10) < today
    ).length +
    store.itGrc.vulnerabilities.filter((v) => v.status === "OVERDUE").length +
    store.itGrc.bcpDrPlans.filter((p) => p.status === "OVERDUE").length;

  const passedTests = store.itGrc.controlTests.filter((t) => t.status === "PASSED").length;
  const totalEvaluatedTests = store.itGrc.controlTests.filter(
    (t) => t.status === "PASSED" || t.status === "FAILED"
  ).length;
  const controlCompliancePct = totalEvaluatedTests
    ? Math.round((passedTests / totalEvaluatedTests) * 100)
    : 0;

  const avgFrameworkCompliancePct = store.itGrc.itFrameworks.length
    ? Math.round(
        store.itGrc.itFrameworks.reduce((s, f) => s + Number(f.compliancePct || 0), 0) /
          store.itGrc.itFrameworks.length
      )
    : 0;

  const successfulChanges = store.changeRequests.filter(
    (c) => c.cab_status === "DEPLOYED" || c.cab_status === "APPROVED"
  ).length;
  const changeSuccessRate = store.changeRequests.length
    ? Math.round((successfulChanges / store.changeRequests.length) * 100)
    : 100;

  const avgUptimePct = store.itGrc.resilienceMetrics.length
    ? Number(
        (
          store.itGrc.resilienceMetrics.reduce((s, m) => s + Number(m.uptimePct || 0), 0) /
          store.itGrc.resilienceMetrics.length
        ).toFixed(2)
      )
    : 99.9;

  return NextResponse.json({
    asOfDate: today,
    summary: {
      itRisksCount: itRisks.length,
      totalEnterpriseRisks: store.risks.length,
      controlCompliancePct,
      openFindingsCount: openFindings.length,
      overdueCapaCount: overdueCapa,
      criticalVulnsOpen: store.itGrc.vulnerabilities.filter(
        (v) =>
          (v.severity === "CRITICAL" || v.severity === "HIGH") &&
          v.status !== "PATCHED" &&
          v.status !== "RISK_ACCEPTED"
      ).length,
      socAlertsActive: store.itGrc.socAlerts.filter((a) => a.status !== "CLOSED").length,
      overdueFirewallRules: store.itGrc.networkRules.filter(
        (r) => r.recertStatus === "OVERDUE" || r.recertStatus === "EXCEPTION"
      ).length,
      eolAssetsCount: store.itGrc.itAssets.filter(
        (a) => a.lifecycleStatus === "END_OF_LIFE" || a.lifecycleStatus === "EXTENDED_SUPPORT"
      ).length,
      spofCount: store.itGrc.resilienceMetrics.filter((m) => m.spofIdentified).length,
      avgFrameworkCompliancePct,
      changeSuccessRate,
      avgUptimePct,
      evidenceCount: store.evidence.length,
      pendingApprovalsCount:
        (store.approvalRequests || []).filter((a) => a.status === "PENDING").length +
        Object.values(store.itGrc.workflowStates || {}).filter(
          (w) => w.stage === "PENDING_REVIEW" || w.stage === "PENDING_APPROVAL"
        ).length,
      pendingWorkflowCount: Object.values(store.itGrc.workflowStates || {}).filter(
        (w) => w.stage === "PENDING_REVIEW" || w.stage === "PENDING_APPROVAL"
      ).length,
      auditTrailCount: (store.itGrc.auditTrail || []).length,
      sharedControlsCount: store.controls.length,
    },
    itGrc: store.itGrc,
    shared: {
      itRisks,
      findings: store.findings,
      changeRequests: store.changeRequests,
      incidents: store.incidents,
      vendors: store.vendors,
      policies: store.policies,
      evidenceCount: store.evidence.length,
      controlsSample: store.controls.slice(0, 20),
    },
  });
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    [
      "GRC_ADMIN",
      "INTERNAL_AUDITOR",
      "IT_RISK_MANAGER",
      "IS_SECURITY_OFFICER",
      "COMPLIANCE_OFFICER",
      "IT_CONTROL_OWNER",
    ],
    "Only authorized Technology IT GRC roles can add Technology IT GRC records."
  );
  if (session instanceof NextResponse) return session;

  const body = (await req.json().catch(() => null)) as {
    collection?: string;
    record?: Record<string, unknown>;
  } | null;

  if (!body || !body.collection || !isValidCollection(body.collection) || !body.record) {
    return NextResponse.json(
      { message: "Valid collection and record payload are required" },
      { status: 400 }
    );
  }

  const store = getStore();
  const list = store.itGrc[body.collection] as unknown as Array<Record<string, unknown>>;
  const newId = nextId();
  const safeRecord = Object.fromEntries(
    Object.entries(body.record).filter(
      ([k]) => k !== "__proto__" && k !== "constructor" && k !== "prototype" && k !== "id"
    )
  );
  const created: Record<string, unknown> = {
    ...safeRecord,
    id: newId,
  };
  list.unshift(created);
  appendItGrcAuditEvent(store.itGrc, {
    collection: body.collection,
    recordId: newId,
    recordCode: getItGrcRecordCode(created, body.collection, newId),
    action: "CREATED",
    actor: session.username,
    actorRole: session.role,
    comment: `Created new ${body.collection} record.`,
    diffs: [],
  });

  return NextResponse.json({ collection: body.collection, item: created }, { status: 201 });
}
