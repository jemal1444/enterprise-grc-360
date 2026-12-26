import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(req, ["GRC_ADMIN", "COMPLIANCE_OFFICER"], "Only GRC Administrators and Compliance Officers can update privacy RoPA records.");
  if (session instanceof NextResponse) return session;
  const { id } = await context.params;
  const item = getStore().privacyProcessing.find((p) => p.id === Number(id));
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = await req.json();
  if (typeof body.activityName === "string" && body.activityName.trim()) item.activity_name = body.activityName.trim();
  if (typeof body.purpose === "string") item.purpose = body.purpose.trim() || null;
  if (typeof body.dataCategories === "string") item.data_categories = body.dataCategories.trim() || null;
  if (typeof body.lawfulBasis === "string") item.lawful_basis = body.lawfulBasis.trim() || null;
  if (typeof body.owner === "string") item.owner = body.owner.trim() || null;
  if (typeof body.retentionPeriod === "string") item.retention_period = body.retentionPeriod.trim() || null;
  if (typeof body.riskLevel === "string" && body.riskLevel.trim()) item.risk_level = body.riskLevel.trim().toUpperCase();
  if (typeof body.classification === "string" && body.classification.trim()) {
    item.classification = body.classification.trim().toUpperCase();
  }
  if (typeof body.crossBorderTransfer === "boolean") item.cross_border_transfer = body.crossBorderTransfer;
  if (typeof body.dpiaStatus === "string" && body.dpiaStatus.trim()) item.dpia_status = body.dpiaStatus.trim().toUpperCase();
  if (typeof body.status === "string" && body.status.trim()) item.status = body.status.trim().toUpperCase();
  item.last_reviewed_at = new Date().toISOString().slice(0, 10);
  return NextResponse.json(item);
}
