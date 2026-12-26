import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().obligations);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "COMPLIANCE_OFFICER"],
    "Only GRC Administrators and Compliance Officers can modify regulatory obligations."
  );
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.title || !String(body.title).trim()) {
    return NextResponse.json(
      { error: "bad_request", message: "title is required" },
      { status: 400 }
    );
  }
  const now = new Date().toISOString();
  const statusVal = String(body.complianceStatus || body.status || "NOT_ASSESSED")
    .trim()
    .toUpperCase();
  const created = {
    id: nextId(),
    reference_code: body.referenceCode ? String(body.referenceCode).trim() : null,
    title: String(body.title).trim(),
    source: body.source ? String(body.source).trim() : null,
    framework_code: body.frameworkCode ? String(body.frameworkCode).trim() : null,
    jurisdiction: body.jurisdiction ? String(body.jurisdiction).trim() : "Ethiopia — NBE",
    effective_date: body.effectiveDate ? String(body.effectiveDate).trim() : null,
    due_date: body.dueDate ? String(body.dueDate).trim() : null,
    owner: body.owner ? String(body.owner).trim() : null,
    status: statusVal,
    compliance_status: statusVal,
    linked_control_code: body.linkedControlCode ? String(body.linkedControlCode).trim() : null,
    assessment_notes: body.assessmentNotes ? String(body.assessmentNotes).trim() : null,
    updated_at: now,
  };
  getStore().obligations.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
