import { NextRequest, NextResponse } from "next/server";
import { getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can remove cross-module traceability links."
  );
  if (session instanceof NextResponse) return session;

  const { id } = await context.params;
  const linkId = Number(id);
  if (!Number.isInteger(linkId) || linkId <= 0) {
    return NextResponse.json({ error: "bad_request", message: "Invalid link id" }, { status: 400 });
  }

  const store = getStore();
  const idx = store.controlLinks.findIndex((l) => l.id === linkId);
  if (idx === -1) {
    return NextResponse.json({ error: "not_found", message: "Traceability link not found" }, { status: 404 });
  }

  const [removed] = store.controlLinks.splice(idx, 1);
  const control = store.controls.find((c) => c.id === removed.control_id);
  const now = new Date().toISOString();

  const auditLog = {
    id: nextId(),
    control_id: removed.control_id,
    control_code: removed.control_code,
    control_title: control?.title || removed.control_code,
    event_type: "LINK_REMOVED" as const,
    field_label: `Traceability (${removed.target_type})`,
    old_value: `${removed.target_ref} — ${removed.target_title}`,
    new_value: "Unlinked",
    changed_by: session.username,
    actor_role: session.role,
    reason: null,
    created_at: now,
  };
  store.controlAuditLogs.unshift(auditLog);

  return NextResponse.json({ removed, auditLog });
}
