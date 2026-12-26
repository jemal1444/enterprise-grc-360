import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().incidents);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(req, ["GRC_ADMIN", "IS_SECURITY_OFFICER", "IT_RISK_MANAGER"], "Only GRC Administrators, IS Security Officers, and IT Risk Managers can log incidents.");
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.incidentCode || !body?.title || !body?.severity) {
    return NextResponse.json(
      { error: "bad_request", message: "incidentCode, title, and severity are required" },
      { status: 400 }
    );
  }
  const store = getStore();
  const code = String(body.incidentCode).trim().toUpperCase();
  if (store.incidents.some((i) => i.incident_code.toUpperCase() === code)) {
    return NextResponse.json({ error: "conflict", message: `${code} already exists` }, { status: 409 });
  }
  const now = new Date().toISOString();
  const created = {
    id: nextId(),
    incident_code: code,
    title: String(body.title).trim(),
    category: body.category ? String(body.category).trim().toUpperCase() : "OPERATIONAL",
    severity: String(body.severity).trim().toUpperCase(),
    occurred_at: now,
    reported_by: body.reportedBy ? String(body.reportedBy).trim() : session.username,
    owner: body.owner ? String(body.owner).trim() : null,
    status: body.status ? String(body.status).trim().toUpperCase() : "OPEN",
    root_cause: body.rootCause ? String(body.rootCause).trim() : null,
    financial_impact: Number.isFinite(Number(body.financialImpact)) ? Number(body.financialImpact) : 0,
    non_permissible_amount: Number.isFinite(Number(body.nonPermissibleAmount)) ? Number(body.nonPermissibleAmount) : 0,
    charity_ledger_ref: body.charityLedgerRef ? String(body.charityLedgerRef).trim() : null,
    capa_action: body.capaAction ? String(body.capaAction).trim() : null,
    due_date: body.dueDate ? String(body.dueDate).trim() : null,
    updated_at: now,
  };
  store.incidents.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
