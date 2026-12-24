import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can record infrastructure control responses."
  );
  if (session instanceof NextResponse) return session;
  const { id } = await context.params;
  const store = getStore();
  const item = store.infraResponses.find((r) => r.id === Number(id));
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = await req.json();
  if (typeof body.answer === "string" && body.answer.trim()) {
    item.answer = body.answer.trim().toUpperCase() as typeof item.answer;
  }
  if (typeof body.evidenceNote === "string") item.evidence_note = body.evidenceNote.trim() || null;
  if (typeof body.gap === "string") item.gap = body.gap.trim() || null;
  if (typeof body.recommendation === "string") item.recommendation = body.recommendation.trim() || null;
  if (typeof body.owner === "string") item.owner = body.owner.trim() || null;
  if (typeof body.targetDate === "string") item.target_date = body.targetDate.trim() || null;
  if (typeof body.status === "string" && body.status.trim()) item.status = body.status.trim().toUpperCase();
  const ctrl = store.infraControls.find((c) => c.id === item.control_id);
  const dom = ctrl ? store.infraDomains.find((d) => d.id === ctrl.domain_id) : undefined;
  return NextResponse.json({
    ...item,
    control_ref: ctrl?.control_ref || "",
    control_title: ctrl?.title || "",
    pillar: ctrl?.pillar || "RELIABILITY",
    criticality: ctrl?.criticality || "HIGH",
    guidance: ctrl?.guidance || "",
    domain_code: dom?.code || ctrl?.domain_code || "",
    domain_name: dom?.name || "",
  });
}
