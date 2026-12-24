import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(req, ["GRC_ADMIN"], "Only GRC Administrators can update IFB products.");
  if (session instanceof NextResponse) return session;
  const { id } = await context.params;
  const item = getStore().ifbProducts.find((p) => p.id === Number(id));
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = await req.json();
  const nextStatus =
    typeof body.status === "string" && body.status.trim()
      ? body.status.trim().toUpperCase()
      : item.status;
  const nextRuling =
    typeof body.rulingCode === "string" ? body.rulingCode.trim() || null : item.ruling_code;
  if (nextStatus === "ACTIVE" && !nextRuling) {
    return NextResponse.json(
      { error: "bad_request", message: "SNC-01 Gate: Cannot activate IFB product without an issued SSB Fatwa" },
      { status: 400 }
    );
  }
  if (typeof body.name === "string" && body.name.trim()) item.name = body.name.trim();
  if (typeof body.contractType === "string" && body.contractType.trim()) item.contract_type = body.contractType.trim();
  item.ruling_code = nextRuling;
  if (typeof body.cbsLedgerCode === "string") item.cbs_ledger_code = body.cbsLedgerCode.trim() || null;
  if (typeof body.profitSharingRatio === "string") item.profit_sharing_ratio = body.profitSharingRatio.trim() || null;
  if (typeof body.perIrrReservePolicy === "string") item.per_irr_reserve_policy = body.perIrrReservePolicy.trim() || null;
  if (typeof body.securityCleared === "boolean") item.security_cleared = body.securityCleared;
  item.status = nextStatus;
  if (typeof body.owner === "string") item.owner = body.owner.trim() || null;
  item.updated_at = new Date().toISOString();
  return NextResponse.json(item);
}
