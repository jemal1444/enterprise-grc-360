import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";
import type { FrameworkApplicabilityStatus } from "@/lib/ifb-catalog-seed";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can update regulatory framework applicability."
  );
  if (session instanceof NextResponse) return session;

  const { id } = await context.params;
  const fwId = Number(id);
  const framework = getStore().grcFrameworks.find((f) => f.id === fwId);
  if (!framework) {
    return NextResponse.json({ error: "not_found", message: "Framework not found" }, { status: 404 });
  }

  const body = await req.json();
  if (body?.applicabilityStatus) {
    const allowed: FrameworkApplicabilityStatus[] = [
      "APPLICABLE",
      "ASSESSMENT_REQUIRED",
      "SELECTED_EDITIONS",
      "NOT_APPLICABLE",
    ];
    if (!allowed.includes(body.applicabilityStatus)) {
      return NextResponse.json(
        { error: "bad_request", message: "Invalid applicabilityStatus" },
        { status: 400 }
      );
    }
    framework.applicability_status = body.applicabilityStatus;
  }
  if (typeof body?.selectedEdition === "string" && body.selectedEdition.trim()) {
    framework.selected_edition = body.selectedEdition.trim();
  }
  if (typeof body?.applicabilityNote === "string" && body.applicabilityNote.trim()) {
    framework.applicability_note = body.applicabilityNote.trim();
  }

  return NextResponse.json(framework);
}
