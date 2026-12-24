import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(req, ["GRC_ADMIN"], "Only GRC Administrators can update committee resolutions.");
  if (session instanceof NextResponse) return session;
  const { id } = await context.params;
  const item = getStore().governanceResolutions.find((r) => r.id === Number(id));
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = await req.json();
  if (typeof body.committeeName === "string" && body.committeeName.trim()) item.committee_name = body.committeeName.trim();
  if (typeof body.meetingDate === "string") item.meeting_date = body.meetingDate.trim() || null;
  if (typeof body.title === "string" && body.title.trim()) item.title = body.title.trim();
  if (typeof body.owner === "string" && body.owner.trim()) item.owner = body.owner.trim();
  if (typeof body.dueDate === "string") item.due_date = body.dueDate.trim() || null;
  if (typeof body.status === "string" && body.status.trim()) item.status = body.status.trim().toUpperCase();
  if (typeof body.decisionSummary === "string") item.decision_summary = body.decisionSummary.trim() || null;
  item.updated_at = new Date().toISOString();
  return NextResponse.json(item);
}
