import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().purificationLedger);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(req, ["GRC_ADMIN"], "Only GRC Administrators can log purification entries.");
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.entryCode || !body?.sourceType || !body?.charityAccount) {
    return NextResponse.json(
      { error: "bad_request", message: "entryCode, sourceType, and charityAccount are required" },
      { status: 400 }
    );
  }
  const store = getStore();
  const code = String(body.entryCode).trim().toUpperCase();
  if (store.purificationLedger.some((p) => p.entry_code.toUpperCase() === code)) {
    return NextResponse.json({ error: "conflict", message: `${code} already exists` }, { status: 409 });
  }
  const created = {
    id: nextId(),
    entry_code: code,
    source_type: String(body.sourceType).trim(),
    product_code: body.productCode ? String(body.productCode).trim() : null,
    amount_etb: Number.isFinite(Number(body.amountEtb)) ? Number(body.amountEtb) : 0,
    currency: body.currency ? String(body.currency).trim().toUpperCase() : "ETB",
    charity_account: String(body.charityAccount).trim(),
    disbursement_status: body.disbursementStatus ? String(body.disbursementStatus).trim().toUpperCase() : "ISOLATED",
    ssb_approval_ref: body.ssbApprovalRef ? String(body.ssbApprovalRef).trim() : null,
    recorded_date: body.recordedDate ? String(body.recordedDate).trim() : new Date().toISOString().slice(0, 10),
    notes: body.notes ? String(body.notes).trim() : null,
    updated_at: new Date().toISOString(),
  };
  store.purificationLedger.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
