import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(req, ["GRC_ADMIN"], "Only GRC Administrators can update purification entries.");
  if (session instanceof NextResponse) return session;
  const { id } = await context.params;
  const item = getStore().purificationLedger.find((p) => p.id === Number(id));
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = await req.json();
  if (typeof body.sourceType === "string" && body.sourceType.trim()) item.source_type = body.sourceType.trim();
  if (typeof body.productCode === "string") item.product_code = body.productCode.trim() || null;
  if (body.amountEtb !== undefined && Number.isFinite(Number(body.amountEtb))) {
    item.amount_etb = Number(body.amountEtb);
  }
  if (typeof body.charityAccount === "string" && body.charityAccount.trim()) {
    item.charity_account = body.charityAccount.trim();
  }
  if (typeof body.disbursementStatus === "string" && body.disbursementStatus.trim()) {
    item.disbursement_status = body.disbursementStatus.trim().toUpperCase();
  }
  if (typeof body.ssbApprovalRef === "string") item.ssb_approval_ref = body.ssbApprovalRef.trim() || null;
  if (typeof body.notes === "string") item.notes = body.notes.trim() || null;
  item.updated_at = new Date().toISOString();
  return NextResponse.json(item);
}
