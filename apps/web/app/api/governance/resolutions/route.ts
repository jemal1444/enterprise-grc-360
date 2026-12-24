import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().governanceResolutions);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(req, ["GRC_ADMIN"], "Only GRC Administrators can manage committee resolutions.");
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.resolutionCode || !body?.committeeName || !body?.title || !body?.owner) {
    return NextResponse.json(
      { error: "bad_request", message: "resolutionCode, committeeName, title, and owner are required" },
      { status: 400 }
    );
  }
  const store = getStore();
  const code = String(body.resolutionCode).trim().toUpperCase();
  if (store.governanceResolutions.some((r) => r.resolution_code.toUpperCase() === code)) {
    return NextResponse.json({ error: "conflict", message: `${code} already exists` }, { status: 409 });
  }
  const now = new Date().toISOString();
  const created = {
    id: nextId(),
    resolution_code: code,
    committee_name: String(body.committeeName).trim(),
    meeting_date: body.meetingDate ? String(body.meetingDate).trim() : null,
    title: String(body.title).trim(),
    owner: String(body.owner).trim(),
    due_date: body.dueDate ? String(body.dueDate).trim() : null,
    status: body.status ? String(body.status).trim().toUpperCase() : "OPEN",
    decision_summary: body.decisionSummary ? String(body.decisionSummary).trim() : null,
    updated_at: now,
  };
  store.governanceResolutions.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
