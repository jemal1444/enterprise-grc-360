import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;

  const store = getStore();
  const engagementById = new Map(store.engagements.map((e) => [e.id, e]));

  const completedChecklists = store.checklistTemplates
    .filter((t) => t.status === "COMPLETED")
    .map((t) => {
      const items = store.checklistItems
        .filter((i) => i.template_id === t.id)
        .sort((a, b) => a.sort_order - b.sort_order);
      const passCount = items.filter((i) => i.result === "PASS").length;
      const failCount = items.filter((i) => i.result === "FAIL").length;
      const naCount = items.filter((i) => i.result === "N/A").length;
      const testedCount = items.filter((i) => i.result !== "PENDING").length;
      const engagement = t.engagement_id ? engagementById.get(t.engagement_id) : undefined;
      return {
        id: t.id,
        name: t.name,
        sourceFilename: t.source_filename,
        engagementCode: engagement?.audit_code || "GENERAL",
        engagementTitle: engagement?.title || "General Assurance",
        reviewedBy: t.reviewed_by || t.created_by,
        completedAt: t.completed_at || t.created_at,
        itemCount: items.length,
        testedCount,
        passCount,
        failCount,
        naCount,
        passRate: testedCount > 0 ? Math.round((passCount / testedCount) * 100) : 0,
        items: items.map((item) => ({
          id: item.id,
          itemRef: item.item_ref || `CHK-${item.id}`,
          question: item.question,
          expectedEvidence: item.expected_evidence || "",
          result: item.result,
          auditorComment: item.auditor_comment || "",
          testedBy: item.tested_by || t.reviewed_by || t.created_by,
          testedAt: item.tested_at || t.completed_at || t.created_at,
        })),
      };
    });

  const findings = store.findings.map((f) => {
    const engagement = f.engagement_id ? engagementById.get(f.engagement_id) : undefined;
    return {
      id: f.id,
      findingCode: f.finding_code,
      title: f.title,
      description: f.description || "",
      severity: f.severity,
      rootCause: f.root_cause || "",
      recommendation: f.recommendation || "",
      criteria: f.criteria || "",
      threat: f.threat || "",
      vulnerability: f.vulnerability || "",
      impact: f.impact || "",
      engagementCode: engagement?.audit_code || "GENERAL",
      status: f.status,
      owner: f.owner || "Unassigned",
      createdAt: f.created_at,
    };
  });

  const totalTested = completedChecklists.reduce((acc, c) => acc + c.testedCount, 0);
  const totalPassed = completedChecklists.reduce((acc, c) => acc + c.passCount, 0);
  const totalFailed = completedChecklists.reduce((acc, c) => acc + c.failCount, 0);
  const openFindings = findings.filter(
    (f) => !["CLOSED", "VERIFIED"].includes(f.status.toUpperCase())
  ).length;
  const highOrCriticalFindings = findings.filter((f) =>
    ["CRITICAL", "HIGH"].includes(f.severity.toUpperCase())
  ).length;

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    generatedBy: auth,
    organization: "Hijra Bank · GRC Workspace",
    metrics: {
      completedChecklists: completedChecklists.length,
      itemsTested: totalTested,
      itemsPassed: totalPassed,
      itemsFailed: totalFailed,
      passRate: totalTested > 0 ? Math.round((totalPassed / totalTested) * 100) : 0,
      totalFindings: findings.length,
      openFindings,
      highOrCriticalFindings,
    },
    completedChecklists,
    findings,
    followUps: store.followUps,
  });
}
