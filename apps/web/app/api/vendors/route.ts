import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().vendors);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "IT_RISK_MANAGER", "COMPLIANCE_OFFICER"],
    "Only GRC Administrators, IT Risk Managers, and Compliance Officers can modify third-party vendor records."
  );
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.vendorCode || !body?.name) {
    return NextResponse.json(
      { error: "bad_request", message: "vendorCode and name are required" },
      { status: 400 }
    );
  }
  const store = getStore();
  const code = String(body.vendorCode).trim().toUpperCase();
  if (store.vendors.some((v) => v.vendor_code.toUpperCase() === code)) {
    return NextResponse.json(
      { error: "conflict", message: `Vendor code ${code} already exists` },
      { status: 409 }
    );
  }
  const now = new Date().toISOString();
  const created = {
    id: nextId(),
    vendor_code: code,
    name: String(body.name).trim(),
    service_category: body.serviceCategory ? String(body.serviceCategory).trim() : null,
    criticality: body.criticality ? String(body.criticality).trim().toUpperCase() : "HIGH",
    owner: body.owner ? String(body.owner).trim() : null,
    status: body.status ? String(body.status).trim().toUpperCase() : "ACTIVE",
    api_integration: body.apiIntegration ? String(body.apiIntegration).trim() : null,
    shariah_compliant: body.shariahCompliant !== undefined ? Boolean(body.shariahCompliant) : true,
    tls_cert_expiry: body.tlsCertExpiry ? String(body.tlsCertExpiry).trim() : null,
    sla_status: body.slaStatus ? String(body.slaStatus).trim().toUpperCase() : "MEETING_SLA",
    last_assessment_date: body.lastAssessmentDate ? String(body.lastAssessmentDate).trim() : null,
    next_review_date: body.nextReviewDate ? String(body.nextReviewDate).trim() : null,
    risk_score: Number.isFinite(Number(body.riskScore)) ? Number(body.riskScore) : 8,
    exit_plan_status: body.exitPlanStatus ? String(body.exitPlanStatus).trim().toUpperCase() : "DOCUMENTED",
    assessment_notes: body.assessmentNotes ? String(body.assessmentNotes).trim() : null,
    updated_at: now,
  };
  store.vendors.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
