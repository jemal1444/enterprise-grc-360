import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers have read-only access and cannot modify audit engagements."
  );
  if (session instanceof NextResponse) return session;
  const { id } = await context.params;
  const engagement = getStore().engagements.find((e) => e.id === Number(id));
  if (!engagement) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const body = await req.json();
  if (typeof body?.status === "string") engagement.status = body.status.toUpperCase();
  if (typeof body?.overallRating === "string") {
    engagement.overall_rating = body.overallRating as typeof engagement.overall_rating;
  }
  if (typeof body?.scope === "string") engagement.scope = body.scope;
  if (typeof body?.objectives === "string") engagement.objectives = body.objectives;
  if (typeof body?.auditProgram === "string") engagement.audit_program = body.auditProgram;
  if (typeof body?.leadAuditor === "string") engagement.lead_auditor = body.leadAuditor;
  if (typeof body?.startDate === "string") engagement.start_date = body.startDate || null;
  if (typeof body?.endDate === "string") engagement.end_date = body.endDate || null;
  engagement.updated_at = new Date().toISOString();
  return NextResponse.json(engagement);
}
