import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers cannot complete or sign off audit checklists."
  );
  if (session instanceof NextResponse) return session;
  const auth = session.username;

  const { id } = await context.params;
  const templateId = Number(id);
  const store = getStore();
  const template = store.checklistTemplates.find((t) => t.id === templateId);
  if (!template) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const body = await req.json().catch(() => ({}));
  const reviewer = typeof body?.reviewedBy === "string" && body.reviewedBy.trim() ? body.reviewedBy.trim() : auth;

  template.status = "COMPLETED";
  template.completed_at = now;
  template.reviewed_by = reviewer;

  for (const item of store.checklistItems) {
    if (item.template_id === templateId && item.result === "PENDING") {
      item.result = "PASS";
      item.tested_by = reviewer;
      item.tested_at = now;
      item.auditor_comment = item.auditor_comment || "Reviewed and verified during checklist sign-off.";
    }
  }

  return NextResponse.json(template);
}
