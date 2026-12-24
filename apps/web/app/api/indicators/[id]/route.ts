import { NextRequest, NextResponse } from "next/server";
import { computeBreachStatus, getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(req, ["GRC_ADMIN"], "Only GRC Administrators can update indicators.");
  if (session instanceof NextResponse) return session;
  const { id } = await context.params;
  const item = getStore().indicators.find((i) => i.id === Number(id));
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = await req.json();
  if (typeof body.name === "string" && body.name.trim()) item.name = body.name.trim();
  if (typeof body.domain === "string" && body.domain.trim()) item.domain = body.domain.trim();
  if (body.threshold !== undefined && Number.isFinite(Number(body.threshold))) item.threshold = Number(body.threshold);
  if (body.currentValue !== undefined && Number.isFinite(Number(body.currentValue))) {
    item.current_value = Number(body.currentValue);
  }
  if (body.targetValue !== undefined && Number.isFinite(Number(body.targetValue))) {
    item.target_value = Number(body.targetValue);
  }
  if (typeof body.direction === "string" && body.direction.trim()) {
    item.direction =
      body.direction.trim().toUpperCase() === "HIGHER_IS_BETTER" ? "HIGHER_IS_BETTER" : "LOWER_IS_BETTER";
  }
  if (typeof body.unit === "string") item.unit = body.unit.trim() || null;
  if (typeof body.owner === "string") item.owner = body.owner.trim() || null;
  if (typeof body.status === "string" && body.status.trim()) item.status = body.status.trim().toUpperCase();
  if (typeof body.escalationNote === "string") item.escalation_note = body.escalationNote.trim() || null;
  item.breach_status = computeBreachStatus(item.current_value, item.threshold, item.direction);
  item.last_measured_at = new Date().toISOString();
  return NextResponse.json(item);
}
