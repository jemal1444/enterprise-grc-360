import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "COMPLIANCE_OFFICER"],
    "Only GRC Administrators and Compliance Officers can update regulatory obligations."
  );
  if (session instanceof NextResponse) return session;

  const { id } = await context.params;
  const item = getStore().obligations.find((o) => o.id === Number(id));
  if (!item) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const body = await req.json();
  if (typeof body.referenceCode === "string") item.reference_code = body.referenceCode.trim() || null;
  if (typeof body.title === "string" && body.title.trim()) item.title = body.title.trim();
  if (typeof body.source === "string") item.source = body.source.trim() || null;
  if (typeof body.frameworkCode === "string") item.framework_code = body.frameworkCode.trim() || null;
  if (typeof body.jurisdiction === "string") item.jurisdiction = body.jurisdiction.trim() || null;
  if (typeof body.effectiveDate === "string") item.effective_date = body.effectiveDate.trim() || null;
  if (typeof body.dueDate === "string") item.due_date = body.dueDate.trim() || null;
  if (typeof body.owner === "string") item.owner = body.owner.trim() || null;
  if (typeof body.linkedControlCode === "string") {
    item.linked_control_code = body.linkedControlCode.trim() || null;
  }
  if (typeof body.assessmentNotes === "string") {
    item.assessment_notes = body.assessmentNotes.trim() || null;
  }
  const nextStatus =
    typeof body.complianceStatus === "string" && body.complianceStatus.trim()
      ? body.complianceStatus.trim().toUpperCase()
      : typeof body.status === "string" && body.status.trim()
        ? body.status.trim().toUpperCase()
        : null;
  if (nextStatus) {
    item.status = nextStatus;
    item.compliance_status = nextStatus;
  }
  item.updated_at = new Date().toISOString();
  return NextResponse.json(item);
}
