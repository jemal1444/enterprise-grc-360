import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";
import type { IndependentReviewStatus } from "@/lib/ifb-catalog-seed";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can approve or modify framework mappings."
  );
  if (session instanceof NextResponse) return session;
  const auth = session.username;

  const { id } = await context.params;
  const mappingId = Number(id);
  const store = getStore();
  const mapping = store.frameworkMappings.find((m) => m.id === mappingId);

  if (!mapping) {
    return NextResponse.json({ error: "not_found", message: "Mapping not found" }, { status: 404 });
  }

  const body = await req.json();
  const action = String(body?.action || "").toUpperCase();
  const now = new Date().toISOString();

  if (action === "SUBMIT") {
    if (body?.mappingRationale) mapping.mapping_rationale = String(body.mappingRationale).trim();
    if (body?.clauseReference) mapping.clause_reference = String(body.clauseReference).trim();
    mapping.mapping_status = "PENDING_APPROVAL";
    mapping.maker_username = auth;
    mapping.checker_username = null;
    mapping.checker_notes = null;
    mapping.checked_at = null;
    mapping.updated_at = now;
    return NextResponse.json(mapping);
  }

  if (action === "APPROVE" || action === "REJECT") {
    const checkerIdentity = String(body?.checkerName || auth).trim();
    if (checkerIdentity.toLowerCase() === mapping.maker_username.toLowerCase()) {
      return NextResponse.json(
        {
          error: "segregation_of_duties",
          message: `Maker/Checker Segregation of Duties requires a checker distinct from maker (${mapping.maker_username}). Specify an independent checker signer.`,
        },
        { status: 400 }
      );
    }
    mapping.mapping_status = action === "APPROVE" ? "APPROVED" : "REJECTED";
    mapping.checker_username = checkerIdentity;
    mapping.checker_notes = body?.notes
      ? String(body.notes).trim()
      : action === "APPROVE"
        ? "Checker approved mapping rationale and framework clause alignment."
        : "Returned to maker for rationale refinement.";
    mapping.checked_at = now;
    if (action === "REJECT") {
      mapping.independent_review_status = "NOT_STARTED";
      mapping.independent_reviewer = null;
      mapping.independent_review_notes = null;
      mapping.independent_reviewed_at = null;
    }
    mapping.updated_at = now;
    return NextResponse.json(mapping);
  }

  if (action === "INDEPENDENT_REVIEW") {
    if (mapping.mapping_status !== "APPROVED") {
      return NextResponse.json(
        {
          error: "bad_request",
          message: "Mapping must be Checker-Approved before completing independent mapping review.",
        },
        { status: 400 }
      );
    }
    const reviewStatus = String(body?.reviewStatus || "VERIFIED").toUpperCase() as IndependentReviewStatus;
    if (!["IN_REVIEW", "VERIFIED", "CHALLENGED"].includes(reviewStatus)) {
      return NextResponse.json(
        { error: "bad_request", message: "Invalid independent review status" },
        { status: 400 }
      );
    }
    const reviewer = String(body?.reviewerName || auth).trim();
    mapping.independent_review_status = reviewStatus;
    mapping.independent_reviewer = reviewer;
    mapping.independent_review_notes = body?.notes
      ? String(body.notes).trim()
      : reviewStatus === "VERIFIED"
        ? "Independent review verified alignment; compliance still requires evidence testing."
        : "Independent challenge logged for follow-up.";
    mapping.independent_reviewed_at = now;
    mapping.updated_at = now;
    return NextResponse.json(mapping);
  }

  return NextResponse.json(
    { error: "bad_request", message: "Unsupported mapping workflow action" },
    { status: 400 }
  );
}
