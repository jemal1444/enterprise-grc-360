import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers cannot modify NBE observation follow-ups."
  );
  if (session instanceof NextResponse) return session;
  const auth = session.username;
  const { id } = await context.params;
  const item = getStore().nbeFollowUps.find((f) => f.id === Number(id));
  if (!item) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const body = await req.json();
  if (typeof body?.actionOwner === "string") item.action_owner = body.actionOwner;
  if (typeof body?.dueDate === "string") item.due_date = body.dueDate;
  if (typeof body?.milestones === "string") item.milestones = body.milestones;
  if (typeof body?.managementResponse === "string") item.management_response = body.managementResponse;
  if (typeof body?.reminderSchedule === "string") item.reminder_schedule = body.reminderSchedule;
  if (typeof body?.reminderEnabled === "boolean") item.reminder_enabled = body.reminderEnabled;
  if (typeof body?.escalated === "boolean") item.escalated = body.escalated;
  if (typeof body?.escalationNote === "string") item.escalation_note = body.escalationNote;
  if (typeof body?.verificationNotes === "string") item.verification_notes = body.verificationNotes;
  if (typeof body?.reopenReason === "string") item.reopen_reason = body.reopenReason;
  if (typeof body?.status === "string") {
    const st = body.status.toUpperCase();
    if (
      ["OPEN", "IN_PROGRESS", "SUBMITTED_FOR_VERIFICATION", "VERIFIED", "REOPENED"].includes(st)
    ) {
      item.status = st as typeof item.status;
      if (st === "VERIFIED") {
        item.verified_by = auth;
        item.escalated = false;
        item.reminder_enabled = false;
      } else if (st === "REOPENED") {
        item.verified_by = null;
        item.reminder_enabled = true;
      }
    }
  }
  item.updated_at = new Date().toISOString();
  return NextResponse.json(item);
}
