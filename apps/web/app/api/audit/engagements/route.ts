import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().engagements);
}

export async function POST(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const body = await req.json();
  if (!body?.auditCode || !body?.title) {
    return NextResponse.json(
      { error: "bad_request", message: "auditCode and title are required" },
      { status: 400 }
    );
  }
  const created = {
    id: nextId(),
    audit_code: String(body.auditCode),
    title: String(body.title),
    audit_type: body.auditType ? String(body.auditType) : null,
    scope: body.scope ? String(body.scope) : null,
    lead_auditor: body.leadAuditor ? String(body.leadAuditor) : null,
    start_date: null,
    end_date: null,
    status: body.status ? String(body.status) : "PLANNED",
  };
  getStore().engagements.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
