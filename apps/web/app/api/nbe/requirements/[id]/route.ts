import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers cannot modify NBE audit requirements or submission packs."
  );
  if (session instanceof NextResponse) return session;
  const auth = session.username;
  const { id } = await context.params;
  const store = getStore();
  const body = await req.json();
  const kind = String(body?.kind || "requirement");

  if (kind === "examRequest") {
    const reqItem = store.nbeExamRequests.find((r) => r.id === Number(id));
    if (!reqItem) return NextResponse.json({ error: "not_found" }, { status: 404 });
    if (typeof body?.status === "string") reqItem.status = body.status as typeof reqItem.status;
    if (typeof body?.responseSummary === "string") reqItem.response_summary = body.responseSummary;
    return NextResponse.json(reqItem);
  }

  if (kind === "submission") {
    const sub = store.nbeSubmissions.find((s) => s.id === Number(id));
    if (!sub) return NextResponse.json({ error: "not_found" }, { status: 404 });
    if (typeof body?.status === "string") {
      sub.status = body.status as typeof sub.status;
      if (sub.status === "SUBMITTED" || sub.status === "ATTESTED") {
        sub.submitted_at = new Date().toISOString();
        sub.submitted_by = auth;
      }
    }
    if (typeof body?.notes === "string") sub.notes = body.notes;
    return NextResponse.json(sub);
  }

  const item = store.nbeRequirements.find((r) => r.id === Number(id));
  if (!item) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (typeof body?.mappedPolicy === "string") item.mapped_policy = body.mappedPolicy;
  if (typeof body?.mappedControl === "string") item.mapped_control = body.mappedControl;
  if (typeof body?.applicability === "string") {
    item.applicability = body.applicability as typeof item.applicability;
  }
  if (typeof body?.complianceStatus === "string") {
    item.compliance_status = body.complianceStatus as typeof item.compliance_status;
  }
  if (typeof body?.gapClassification === "string") {
    item.gap_classification = body.gapClassification as typeof item.gap_classification;
  }
  if (typeof body?.managementResponse === "string") {
    item.management_response = body.managementResponse;
  }
  if (typeof body?.evidenceVersion === "string") {
    item.evidence_version = body.evidenceVersion;
  }
  if (typeof body?.examRequestRef === "string") {
    item.exam_request_ref = body.examRequestRef;
  }
  if (typeof body?.attestationStatus === "string") {
    item.attestation_status = body.attestationStatus as typeof item.attestation_status;
  }
  item.updated_at = new Date().toISOString();
  return NextResponse.json(item);
}
