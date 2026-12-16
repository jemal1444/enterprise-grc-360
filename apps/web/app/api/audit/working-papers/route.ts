import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const engagementId = req.nextUrl.searchParams.get("engagementId");
  const rows = engagementId
    ? getStore().workingPapers.filter((w) => w.engagement_id === Number(engagementId))
    : getStore().workingPapers;
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers cannot create audit working papers."
  );
  if (session instanceof NextResponse) return session;
  const auth = session.username;
  const body = await req.json();
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const testingSummary = typeof body?.testingSummary === "string" ? body.testingSummary.trim() : "";
  if (!title || !testingSummary) {
    return NextResponse.json(
      { error: "bad_request", message: "Title and testing summary are required" },
      { status: 400 }
    );
  }
  const id = nextId();
  const created = {
    id,
    engagement_id: Number(body?.engagementId) || getStore().engagements[0]?.id || 1,
    wp_code: body?.wpCode ? String(body.wpCode).trim() : `WP-2026-${String(id).slice(-2)}`,
    title,
    procedure_type: (["WALKTHROUGH", "SAMPLING", "CONTROL_TEST", "SUBSTANTIVE"].includes(
      String(body?.procedureType || "").toUpperCase()
    )
      ? String(body.procedureType).toUpperCase()
      : "CONTROL_TEST") as "WALKTHROUGH" | "SAMPLING" | "CONTROL_TEST" | "SUBSTANTIVE",
    sample_size: body?.sampleSize ? String(body.sampleSize).trim() : null,
    testing_summary: testingSummary,
    reviewer_notes: body?.reviewerNotes ? String(body.reviewerNotes).trim() : null,
    status: "DRAFT" as const,
    prepared_by: auth,
    reviewed_by: null,
    updated_at: new Date().toISOString(),
  };
  getStore().workingPapers.unshift(created);
  return NextResponse.json(created, { status: 201 });
}
