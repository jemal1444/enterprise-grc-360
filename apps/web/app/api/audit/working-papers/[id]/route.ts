import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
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
