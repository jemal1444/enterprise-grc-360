import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers cannot modify audit working papers."
  );
  if (session instanceof NextResponse) return session;
  const auth = session.username;
  const { id } = await context.params;
  const wp = getStore().workingPapers.find((w) => w.id === Number(id));
  if (!wp) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const body = await req.json();
  if (typeof body?.reviewerNotes === "string") wp.reviewer_notes = body.reviewerNotes;
  if (typeof body?.testingSummary === "string") wp.testing_summary = body.testingSummary;
  if (typeof body?.status === "string") {
    wp.status = body.status as typeof wp.status;
    if (body.status === "APPROVED") {
      wp.reviewed_by = auth;
    }
  }
  wp.updated_at = new Date().toISOString();
  return NextResponse.json(wp);
}
