import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().nbeFollowUps);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers cannot create NBE observation follow-ups."
  );
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const actionOwner = typeof body?.actionOwner === "string" ? body.actionOwner.trim() : "";
  if (!title || !actionOwner) {
    return NextResponse.json(
      { error: "bad_request", message: "Observation title and action owner are required" },
      { status: 400 }
    );
  }
  const id = nextId();
  const now = new Date().toISOString();
  const created = {
    id,
    observation_ref: String(body?.observationRef || `NBE-OBS-2026-${String(id).slice(-2)}`),
    requirement_ref: String(body?.requirementRef || "NBE Directive"),
    title,
    action_owner: actionOwner,
    due_date: String(body?.dueDate || ""),
    milestones: String(body?.milestones || ""),
    management_response: String(body?.managementResponse || ""),
    reminder_schedule: String(body?.reminderSchedule || "Weekly"),
    reminder_enabled: body?.reminderEnabled === undefined ? true : Boolean(body.reminderEnabled),
    escalated: false,
    escalation_note: "",
    status: "OPEN" as const,
    verification_notes: "",
    verified_by: null,
    reopen_reason: "",
    created_at: now,
    updated_at: now,
  };
  getStore().nbeFollowUps.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
