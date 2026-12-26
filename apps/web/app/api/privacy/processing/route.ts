import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().privacyProcessing);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(req, ["GRC_ADMIN", "COMPLIANCE_OFFICER"], "Only GRC Administrators and Compliance Officers can manage privacy RoPA records.");
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.activityName || !String(body.activityName).trim()) {
    return NextResponse.json({ error: "bad_request", message: "activityName is required" }, { status: 400 });
  }
  const created = {
    id: nextId(),
    activity_name: String(body.activityName).trim(),
    purpose: body.purpose ? String(body.purpose).trim() : null,
    data_categories: body.dataCategories ? String(body.dataCategories).trim() : null,
    lawful_basis: body.lawfulBasis ? String(body.lawfulBasis).trim() : null,
    owner: body.owner ? String(body.owner).trim() : null,
    retention_period: body.retentionPeriod ? String(body.retentionPeriod).trim() : null,
    risk_level: body.riskLevel ? String(body.riskLevel).trim().toUpperCase() : "MEDIUM",
    classification: body.classification ? String(body.classification).trim().toUpperCase() : "CONFIDENTIAL",
    cross_border_transfer: Boolean(body.crossBorderTransfer),
    dpia_status: body.dpiaStatus ? String(body.dpiaStatus).trim().toUpperCase() : "COMPLETED",
    status: body.status ? String(body.status).trim().toUpperCase() : "ACTIVE",
    last_reviewed_at: new Date().toISOString().slice(0, 10),
  };
  getStore().privacyProcessing.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
