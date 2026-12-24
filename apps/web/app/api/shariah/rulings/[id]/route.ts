import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(req, ["GRC_ADMIN"], "Only GRC Administrators can update Shariah rulings.");
  if (session instanceof NextResponse) return session;
  const { id } = await context.params;
  const item = getStore().shariahRulings.find((r) => r.id === Number(id));
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = await req.json();
  if (typeof body.title === "string" && body.title.trim()) item.title = body.title.trim();
  if (typeof body.productCode === "string") item.product_code = body.productCode.trim() || null;
  if (typeof body.contractType === "string" && body.contractType.trim()) item.contract_type = body.contractType.trim();
  if (typeof body.ssbScholarChair === "string" && body.ssbScholarChair.trim()) item.ssb_scholar_chair = body.ssbScholarChair.trim();
  if (typeof body.aaoifiRef === "string") item.aaoifi_ref = body.aaoifiRef.trim() || null;
  if (typeof body.nbeRef === "string") item.nbe_ref = body.nbeRef.trim() || null;
  if (typeof body.effectiveDate === "string") item.effective_date = body.effectiveDate.trim() || null;
  if (typeof body.status === "string" && body.status.trim()) item.status = body.status.trim().toUpperCase();
  if (typeof body.rulingSummary === "string") item.ruling_summary = body.rulingSummary.trim() || null;
  item.updated_at = new Date().toISOString();
  return NextResponse.json(item);
}
