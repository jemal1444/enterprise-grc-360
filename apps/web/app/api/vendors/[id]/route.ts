import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "IT_RISK_MANAGER", "COMPLIANCE_OFFICER"],
    "Only GRC Administrators, IT Risk Managers, and Compliance Officers can update third-party vendor records."
  );
  if (session instanceof NextResponse) return session;

  const { id } = await context.params;
  const item = getStore().vendors.find((v) => v.id === Number(id));
  if (!item) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const body = await req.json();
  if (typeof body.name === "string" && body.name.trim()) item.name = body.name.trim();
  if (typeof body.serviceCategory === "string") item.service_category = body.serviceCategory.trim() || null;
  if (typeof body.criticality === "string" && body.criticality.trim()) {
    item.criticality = body.criticality.trim().toUpperCase();
  }
  if (typeof body.owner === "string") item.owner = body.owner.trim() || null;
  if (typeof body.status === "string" && body.status.trim()) {
    item.status = body.status.trim().toUpperCase();
  }
  if (typeof body.apiIntegration === "string") item.api_integration = body.apiIntegration.trim() || null;
  if (typeof body.shariahCompliant === "boolean") item.shariah_compliant = body.shariahCompliant;
  if (typeof body.tlsCertExpiry === "string") item.tls_cert_expiry = body.tlsCertExpiry.trim() || null;
  if (typeof body.slaStatus === "string" && body.slaStatus.trim()) {
    item.sla_status = body.slaStatus.trim().toUpperCase();
  }
  if (typeof body.lastAssessmentDate === "string") {
    item.last_assessment_date = body.lastAssessmentDate.trim() || null;
  }
  if (typeof body.nextReviewDate === "string") {
    item.next_review_date = body.nextReviewDate.trim() || null;
  }
  if (body.riskScore !== undefined && Number.isFinite(Number(body.riskScore))) {
    item.risk_score = Number(body.riskScore);
  }
  if (typeof body.exitPlanStatus === "string" && body.exitPlanStatus.trim()) {
    item.exit_plan_status = body.exitPlanStatus.trim().toUpperCase();
  }
  if (typeof body.assessmentNotes === "string") {
    item.assessment_notes = body.assessmentNotes.trim() || null;
  }
  item.updated_at = new Date().toISOString();
  return NextResponse.json(item);
}
