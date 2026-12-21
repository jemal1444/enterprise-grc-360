import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers cannot modify audit findings."
  );
  if (session instanceof NextResponse) return session;
  const auth = session.username;
  const { id } = await context.params;
  const finding = getStore().findings.find((f) => f.id === Number(id));
  if (!finding) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const body = await req.json();
  if (typeof body?.severity === "string") finding.severity = body.severity.toUpperCase();
  if (typeof body?.rootCause === "string") finding.root_cause = body.rootCause;
  if (typeof body?.recommendation === "string") finding.recommendation = body.recommendation;
  if (typeof body?.owner === "string") finding.owner = body.owner;
  if (typeof body?.dueDate === "string") finding.due_date = body.dueDate || null;
  if (typeof body?.managementResponse === "string") finding.management_response = body.managementResponse;
  if (typeof body?.actionPlan === "string") finding.action_plan = body.actionPlan;
  if (typeof body?.escalated === "boolean") finding.escalated = body.escalated;
  if (typeof body?.reopenReason === "string") finding.reopen_reason = body.reopenReason;
  if (typeof body?.criteria === "string") finding.criteria = body.criteria.trim() || null;
  if (Array.isArray(body?.iso42001Clauses)) {
    finding.iso_42001_clauses = body.iso42001Clauses
      .map((x: unknown) => String(x).trim())
      .filter(Boolean);
  }
  if (Array.isArray(body?.nbeRequirements)) {
    finding.nbe_requirements = body.nbeRequirements
      .map((x: unknown) => String(x).trim())
      .filter(Boolean);
  }
  if (Array.isArray(body?.iso27001Refs)) {
    finding.iso_27001_refs = body.iso27001Refs
      .map((x: unknown) => String(x).trim())
      .filter(Boolean);
  }
  if (Array.isArray(body?.linkedControlRefs)) {
    finding.linked_control_refs = body.linkedControlRefs
      .map((x: unknown) => String(x).trim())
      .filter(Boolean);
  }
  if (typeof body?.status === "string") {
    const st = body.status.toUpperCase();
    finding.status = st;
    if (st === "SUBMITTED_FOR_VERIFICATION") {
      finding.verification_status = "SUBMITTED";
    } else if (st === "VERIFIED" || st === "CLOSED") {
      finding.verification_status = "VERIFIED";
      finding.verified_by = auth;
      finding.escalated = false;
    } else if (st === "REOPENED") {
      finding.verification_status = "REOPENED";
      finding.verified_by = null;
    }
  }
  return NextResponse.json(finding);
}
