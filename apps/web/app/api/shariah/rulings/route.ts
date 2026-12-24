import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().shariahRulings);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(req, ["GRC_ADMIN"], "Only GRC Administrators can issue or update Shariah rulings.");
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.rulingCode || !body?.title || !body?.contractType || !body?.ssbScholarChair) {
    return NextResponse.json(
      { error: "bad_request", message: "rulingCode, title, contractType, and ssbScholarChair are required" },
      { status: 400 }
    );
  }
  const store = getStore();
  const code = String(body.rulingCode).trim().toUpperCase();
  if (store.shariahRulings.some((r) => r.ruling_code.toUpperCase() === code)) {
    return NextResponse.json({ error: "conflict", message: `${code} already exists` }, { status: 409 });
  }
  const created = {
    id: nextId(),
    ruling_code: code,
    title: String(body.title).trim(),
    product_code: body.productCode ? String(body.productCode).trim() : null,
    contract_type: String(body.contractType).trim(),
    ssb_scholar_chair: String(body.ssbScholarChair).trim(),
    aaoifi_ref: body.aaoifiRef ? String(body.aaoifiRef).trim() : null,
    nbe_ref: body.nbeRef ? String(body.nbeRef).trim() : null,
    effective_date: body.effectiveDate ? String(body.effectiveDate).trim() : null,
    status: body.status ? String(body.status).trim().toUpperCase() : "PENDING_SSB",
    ruling_summary: body.rulingSummary ? String(body.rulingSummary).trim() : null,
    updated_at: new Date().toISOString(),
  };
  store.shariahRulings.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
