import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().programInitiatives);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(req, ["GRC_ADMIN"], "Only GRC Administrators can manage roadmap initiatives.");
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.code || !body?.title) {
    return NextResponse.json({ error: "bad_request", message: "code and title are required" }, { status: 400 });
  }
  const store = getStore();
  const code = String(body.code).trim().toUpperCase();
  if (store.programInitiatives.some((p) => p.code.toUpperCase() === code)) {
    return NextResponse.json({ error: "conflict", message: `${code} already exists` }, { status: 409 });
  }
  const progress = Number.isFinite(Number(body.progress))
    ? Math.max(0, Math.min(100, Number(body.progress)))
    : 0;
  const created = {
    id: nextId(),
    code,
    title: String(body.title).trim(),
    release_phase: body.releasePhase ? String(body.releasePhase).trim().toUpperCase() : "R1",
    domain: body.domain ? String(body.domain).trim() : "Platform Core",
    owner: body.owner ? String(body.owner).trim() : null,
    start_date: body.startDate ? String(body.startDate).trim() : null,
    target_date: body.targetDate ? String(body.targetDate).trim() : null,
    status: body.status ? String(body.status).trim().toUpperCase() : progress >= 100 ? "COMPLETED" : "PLANNED",
    progress,
    budget_status: body.budgetStatus ? String(body.budgetStatus).trim().toUpperCase() : "ON_TRACK",
    milestones_notes: body.milestonesNotes ? String(body.milestonesNotes).trim() : null,
    updated_at: new Date().toISOString(),
  };
  store.programInitiatives.push(created);
  return NextResponse.json(created, { status: 201 });
}
