import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers cannot update audit checklist test results."
  );
  if (session instanceof NextResponse) return session;
  const auth = session.username;
  const { id } = await context.params;
  const item = getStore().checklistItems.find((i) => i.id === Number(id));
  if (!item) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const body = await req.json();
  if (typeof body?.result === "string") {
    const res = body.result.toUpperCase();
    if (["PASS", "FAIL", "N/A", "PENDING"].includes(res)) {
      item.result = res as typeof item.result;
      item.tested_by = res === "PENDING" ? null : auth;
      item.tested_at = res === "PENDING" ? null : new Date().toISOString();
    }
  }
  if (typeof body?.auditorComment === "string") {
    item.auditor_comment = body.auditorComment;
  }
  return NextResponse.json(item);
}
