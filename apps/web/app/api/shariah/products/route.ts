import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().ifbProducts);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(req, ["GRC_ADMIN"], "Only GRC Administrators can manage IFB products.");
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.productCode || !body?.name || !body?.contractType) {
    return NextResponse.json(
      { error: "bad_request", message: "productCode, name, and contractType are required" },
      { status: 400 }
    );
  }
  const store = getStore();
  const code = String(body.productCode).trim().toUpperCase();
  if (store.ifbProducts.some((p) => p.product_code.toUpperCase() === code)) {
    return NextResponse.json({ error: "conflict", message: `${code} already exists` }, { status: 409 });
  }
  const status = body.status ? String(body.status).trim().toUpperCase() : "PENDING_APPROVAL";
  const rulingCode = body.rulingCode ? String(body.rulingCode).trim() : null;
  if (status === "ACTIVE" && !rulingCode) {
    return NextResponse.json(
      { error: "bad_request", message: "SNC-01 Gate: Active IFB products require a linked SSB Fatwa rulingCode" },
      { status: 400 }
    );
  }
  const created = {
    id: nextId(),
    product_code: code,
    name: String(body.name).trim(),
    contract_type: String(body.contractType).trim(),
    ruling_code: rulingCode,
    cbs_ledger_code: body.cbsLedgerCode ? String(body.cbsLedgerCode).trim() : null,
    profit_sharing_ratio: body.profitSharingRatio ? String(body.profitSharingRatio).trim() : null,
    per_irr_reserve_policy: body.perIrrReservePolicy ? String(body.perIrrReservePolicy).trim() : null,
    security_cleared: Boolean(body.securityCleared),
    status,
    owner: body.owner ? String(body.owner).trim() : null,
    updated_at: new Date().toISOString(),
  };
  store.ifbProducts.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
