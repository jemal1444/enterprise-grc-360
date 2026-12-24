import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(req, ["GRC_ADMIN"], "Only GRC Administrators can update roadmap initiatives.");
  if (session instanceof NextResponse) return session;
  const { id } = await context.params;
  const item = getStore().programInitiatives.find((p) => p.id === Number(id));
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = await req.json();
  if (typeof body.title === "string" && body.title.trim()) item.title = body.title.trim();
  if (typeof body.releasePhase === "string" && body.releasePhase.trim()) {
    item.release_phase = body.releasePhase.trim().toUpperCase();
  }
  if (typeof body.domain === "string" && body.domain.trim()) item.domain = body.domain.trim();
  if (typeof body.owner === "string") item.owner = body.owner.trim() || null;
  if (typeof body.startDate === "string") item.start_date = body.startDate.trim() || null;
  if (typeof body.targetDate === "string") item.target_date = body.targetDate.trim() || null;
  if (typeof body.status === "string" && body.status.trim()) item.status = body.status.trim().toUpperCase();
  if (body.progress !== undefined && Number.isFinite(Number(body.progress))) {
    item.progress = Math.max(0, Math.min(100, Number(body.progress)));
  }
  if (typeof body.budgetStatus === "string" && body.budgetStatus.trim()) {
    item.budget_status = body.budgetStatus.trim().toUpperCase();
  }
  if (typeof body.milestonesNotes === "string") item.milestones_notes = body.milestonesNotes.trim() || null;
  item.updated_at = new Date().toISOString();
  return NextResponse.json(item);
}
