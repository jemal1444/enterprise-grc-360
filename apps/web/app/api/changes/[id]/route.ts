import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(req, ["GRC_ADMIN"], "Only GRC Administrators can update CAB change requests.");
  if (session instanceof NextResponse) return session;
  const { id } = await context.params;
  const item = getStore().changeRequests.find((c) => c.id === Number(id));
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = await req.json();
  if (typeof body.title === "string" && body.title.trim()) item.title = body.title.trim();
  if (typeof body.changeType === "string" && body.changeType.trim()) item.change_type = body.changeType.trim().toUpperCase();
  if (typeof body.systemTier === "string" && body.systemTier.trim()) item.system_tier = body.systemTier.trim();
  if (body.riskScore !== undefined && Number.isFinite(Number(body.riskScore))) item.risk_score = Number(body.riskScore);
  if (typeof body.securityClearance === "string" && body.securityClearance.trim()) {
    item.security_clearance = body.securityClearance.trim().toUpperCase();
  }
  if (typeof body.shariahImpactRequired === "boolean") item.shariah_impact_required = body.shariahImpactRequired;
  if (typeof body.shariahClearance === "string" && body.shariahClearance.trim()) {
    item.shariah_clearance = body.shariahClearance.trim().toUpperCase();
  }
  if (typeof body.cabStatus === "string" && body.cabStatus.trim()) item.cab_status = body.cabStatus.trim().toUpperCase();
  if (typeof body.owner === "string") item.owner = body.owner.trim() || null;
  if (typeof body.targetDate === "string") item.target_date = body.targetDate.trim() || null;
  if (typeof body.rollbackPlan === "string") item.rollback_plan = body.rollbackPlan.trim() || null;
  if (typeof body.pirNotes === "string") item.pir_notes = body.pirNotes.trim() || null;
  item.updated_at = new Date().toISOString();
  return NextResponse.json(item);
}
