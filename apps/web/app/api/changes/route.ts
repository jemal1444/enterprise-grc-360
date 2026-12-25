import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().changeRequests);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    [
      "GRC_ADMIN",
      "IT_RISK_MANAGER",
      "IS_SECURITY_OFFICER",
      "COMPLIANCE_OFFICER",
      "IT_CONTROL_OWNER",
    ],
    "Only authorized GRC or IT Governance roles can manage CAB change requests."
  );
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.rfcCode || !body?.title) {
    return NextResponse.json(
      { error: "bad_request", message: "rfcCode and title are required" },
      { status: 400 }
    );
  }
  const store = getStore();
  const code = String(body.rfcCode).trim().toUpperCase();
  if (store.changeRequests.some((c) => c.rfc_code.toUpperCase() === code)) {
    return NextResponse.json({ error: "conflict", message: `${code} already exists` }, { status: 409 });
  }
  const shariahReq = Boolean(body.shariahImpactRequired);
  const created = {
    id: nextId(),
    rfc_code: code,
    title: String(body.title).trim(),
    change_type: body.changeType ? String(body.changeType).trim().toUpperCase() : "NORMAL",
    system_tier: body.systemTier ? String(body.systemTier).trim() : "IFB Core Banking",
    risk_score: Number.isFinite(Number(body.riskScore)) ? Number(body.riskScore) : 10,
    security_clearance: body.securityClearance ? String(body.securityClearance).trim().toUpperCase() : "PENDING",
    shariah_impact_required: shariahReq,
    shariah_clearance: body.shariahClearance
      ? String(body.shariahClearance).trim().toUpperCase()
      : shariahReq
        ? "PENDING"
        : "NOT_REQUIRED",
    shariah_referral_ref:
      typeof body.shariahReferralRef === "string" && body.shariahReferralRef.trim()
        ? body.shariahReferralRef.trim()
        : null,
    shariah_referred_to:
      typeof body.shariahReferredTo === "string" && body.shariahReferredTo.trim()
        ? body.shariahReferredTo.trim()
        : null,
    shariah_referral_date:
      typeof body.shariahReferralDate === "string" && body.shariahReferralDate.trim()
        ? body.shariahReferralDate.trim()
        : null,
    shariah_decision_date:
      typeof body.shariahDecisionDate === "string" && body.shariahDecisionDate.trim()
        ? body.shariahDecisionDate.trim()
        : null,
    shariah_referral_notes:
      typeof body.shariahReferralNotes === "string" && body.shariahReferralNotes.trim()
        ? body.shariahReferralNotes.trim()
        : null,
    cab_status: body.cabStatus ? String(body.cabStatus).trim().toUpperCase() : "CAB_REVIEW",
    owner: body.owner ? String(body.owner).trim() : null,
    target_date: body.targetDate ? String(body.targetDate).trim() : null,
    rollback_plan: body.rollbackPlan ? String(body.rollbackPlan).trim() : null,
    pir_notes: body.pirNotes ? String(body.pirNotes).trim() : null,
    updated_at: new Date().toISOString(),
  };
  store.changeRequests.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
