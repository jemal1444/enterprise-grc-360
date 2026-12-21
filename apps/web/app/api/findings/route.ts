import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const status = req.nextUrl.searchParams.get("status");
  const rows = status
    ? getStore().findings.filter((f) => f.status === status)
    : getStore().findings;
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers cannot create audit findings."
  );
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.findingCode || !body?.title || !body?.severity) {
    return NextResponse.json(
      { error: "bad_request", message: "findingCode, title, and severity are required" },
      { status: 400 }
    );
  }
  const created = {
    id: nextId(),
    finding_code: String(body.findingCode).trim(),
    title: String(body.title).trim(),
    description: body.description ? String(body.description) : null,
    severity: String(body.severity).toUpperCase(),
    root_cause: body.rootCause ? String(body.rootCause) : null,
    recommendation: body.recommendation ? String(body.recommendation) : null,
    engagement_id: body.engagementId != null ? Number(body.engagementId) : null,
    status: body.status ? String(body.status).toUpperCase() : "OPEN",
    owner: body.owner ? String(body.owner) : null,
    created_at: new Date().toISOString(),
    due_date: body.dueDate ? String(body.dueDate) : null,
    criteria: body.criteria ? String(body.criteria) : null,
    iso_42001_clauses: Array.isArray(body.iso42001Clauses)
      ? body.iso42001Clauses.map((x: unknown) => String(x))
      : undefined,
    nbe_requirements: Array.isArray(body.nbeRequirements)
      ? body.nbeRequirements.map((x: unknown) => String(x))
      : undefined,
    threat: body.threat ? String(body.threat) : null,
    vulnerability: body.vulnerability ? String(body.vulnerability) : null,
    impact: body.impact ? String(body.impact) : null,
    management_response: body.managementResponse ? String(body.managementResponse) : null,
    action_plan: body.actionPlan ? String(body.actionPlan) : null,
    escalated: Boolean(body.escalated),
    verification_status: "PENDING" as const,
    verified_by: null,
    reopen_reason: null,
  };
  getStore().findings.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
