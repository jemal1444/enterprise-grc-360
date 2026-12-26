import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(req, ["GRC_ADMIN", "COMPLIANCE_OFFICER", "IS_SECURITY_OFFICER"], "Only GRC Administrators, Compliance Officers, and IS Security Officers can update policies.");
  if (session instanceof NextResponse) return session;
  const { id } = await context.params;
  const item = getStore().policies.find((p) => p.id === Number(id));
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = await req.json();
  if (typeof body.title === "string" && body.title.trim()) item.title = body.title.trim();
  if (typeof body.version === "string" && body.version.trim()) item.version = body.version.trim();
  if (typeof body.owner === "string") item.owner = body.owner.trim() || null;
  if (typeof body.status === "string" && body.status.trim()) item.status = body.status.trim().toUpperCase();
  if (typeof body.effectiveDate === "string") item.effective_date = body.effectiveDate.trim() || null;
  if (typeof body.reviewDate === "string") item.review_date = body.reviewDate.trim() || null;
  if (typeof body.category === "string" && body.category.trim()) item.category = body.category.trim();
  if (typeof body.shariahReviewed === "boolean") item.shariah_reviewed = body.shariahReviewed;
  if (body.acknowledgementPct !== undefined && Number.isFinite(Number(body.acknowledgementPct))) {
    item.acknowledgement_pct = Math.max(0, Math.min(100, Number(body.acknowledgementPct)));
  }
  if (typeof body.summary === "string") item.summary = body.summary.trim() || null;
  item.updated_at = new Date().toISOString();
  return NextResponse.json(item);
}
