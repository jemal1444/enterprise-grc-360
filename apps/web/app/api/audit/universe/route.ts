import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().auditUniverse);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers cannot add audit universe entities."
  );
  if (session instanceof NextResponse) return session;
  const auth = session.username;
  const body = await req.json();
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const businessUnit = typeof body?.businessUnit === "string" ? body.businessUnit.trim() : "";
  if (!name || !businessUnit) {
    return NextResponse.json(
      { error: "bad_request", message: "Entity name and business unit are required" },
      { status: 400 }
    );
  }
  const id = nextId();
  const created = {
    id,
    entity_code: body?.entityCode ? String(body.entityCode).trim() : `UNI-${String(id).slice(-3)}`,
    name,
    business_unit: businessUnit,
    risk_rating: (["CRITICAL", "HIGH", "MEDIUM", "LOW"].includes(String(body?.riskRating || "").toUpperCase())
      ? String(body.riskRating).toUpperCase()
      : "MEDIUM") as "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",
    inherent_score: Number(body?.inherentScore) || 12,
    last_audit_date: body?.lastAuditDate ? String(body.lastAuditDate) : null,
    audit_frequency: body?.auditFrequency ? String(body.auditFrequency) : "Annual",
    coverage_status: (["COVERED", "IN_PROGRESS", "DUE", "UNAUDITED"].includes(
      String(body?.coverageStatus || "").toUpperCase()
    )
      ? String(body.coverageStatus).toUpperCase()
      : "UNAUDITED") as "COVERED" | "IN_PROGRESS" | "DUE" | "UNAUDITED",
    owner: body?.owner ? String(body.owner).trim() : auth,
  };
  getStore().auditUniverse.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
