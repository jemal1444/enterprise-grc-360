import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().policies);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(req, ["GRC_ADMIN", "COMPLIANCE_OFFICER", "IS_SECURITY_OFFICER"], "Only GRC Administrators, Compliance Officers, and IS Security Officers can manage policies.");
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.policyCode || !body?.title) {
    return NextResponse.json(
      { error: "bad_request", message: "policyCode and title are required" },
      { status: 400 }
    );
  }
  const store = getStore();
  const code = String(body.policyCode).trim().toUpperCase();
  if (store.policies.some((p) => p.policy_code.toUpperCase() === code)) {
    return NextResponse.json({ error: "conflict", message: `${code} already exists` }, { status: 409 });
  }
  const now = new Date().toISOString();
  const created = {
    id: nextId(),
    policy_code: code,
    title: String(body.title).trim(),
    version: body.version ? String(body.version).trim() : "v1.0",
    owner: body.owner ? String(body.owner).trim() : null,
    status: body.status ? String(body.status).trim().toUpperCase() : "DRAFT",
    effective_date: body.effectiveDate ? String(body.effectiveDate).trim() : null,
    review_date: body.reviewDate ? String(body.reviewDate).trim() : null,
    category: body.category ? String(body.category).trim() : "Governance & Risk",
    shariah_reviewed: Boolean(body.shariahReviewed),
    acknowledgement_pct: Number.isFinite(Number(body.acknowledgementPct))
      ? Math.max(0, Math.min(100, Number(body.acknowledgementPct)))
      : 0,
    summary: body.summary ? String(body.summary).trim() : null,
    updated_at: now,
  };
  store.policies.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
