import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().engagements);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers have read-only access and cannot create audit engagements."
  );
  if (session instanceof NextResponse) return session;
  const auth = session.username;
  const body = await req.json();
  if (!body?.auditCode || !body?.title) {
    return NextResponse.json(
      { error: "bad_request", message: "auditCode and title are required" },
      { status: 400 }
    );
  }
  const created = {
    id: nextId(),
    audit_code: String(body.auditCode).trim(),
    title: String(body.title).trim(),
    audit_type: body.auditType ? String(body.auditType) : "Internal Audit",
    entity_name: body.entityName ? String(body.entityName) : null,
    risk_rating: (["CRITICAL", "HIGH", "MEDIUM", "LOW"].includes(String(body.riskRating || "").toUpperCase())
      ? String(body.riskRating).toUpperCase()
      : "HIGH") as "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",
    scope: body.scope ? String(body.scope) : null,
    objectives: body.objectives ? String(body.objectives) : null,
    audit_program: body.auditProgram ? String(body.auditProgram) : null,
    lead_auditor: body.leadAuditor ? String(body.leadAuditor) : auth,
    start_date: body.startDate ? String(body.startDate) : null,
    end_date: body.endDate ? String(body.endDate) : null,
    status: body.status ? String(body.status).toUpperCase() : "PLANNED",
    overall_rating: (["SATISFACTORY", "NEEDS_IMPROVEMENT", "UNSATISFACTORY", "UNRATED"].includes(
      String(body.overallRating || "").toUpperCase()
    )
      ? String(body.overallRating).toUpperCase()
      : "UNRATED") as "SATISFACTORY" | "NEEDS_IMPROVEMENT" | "UNSATISFACTORY" | "UNRATED",
    updated_at: new Date().toISOString(),
  };
  getStore().engagements.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
