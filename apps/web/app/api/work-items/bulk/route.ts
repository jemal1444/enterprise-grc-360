import { NextRequest, NextResponse } from "next/server";
import { getStore, isAuditWorkItemModule, requireRoles } from "@/lib/grc-store";
import { appendItGrcAuditEvent } from "@/lib/it-grc-data";

const ALLOWED_STATUSES = new Set(["OPEN", "IN_PROGRESS", "CLOSED"]);
const ALLOWED_PRIORITIES = new Set(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);

export async function PATCH(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Only GRC Administrators or Internal Auditors can perform bulk work-item updates."
  );
  if (session instanceof NextResponse) return session;

  const body = await req.json().catch(() => null);
  const ids = Array.isArray(body?.ids)
    ? body.ids.map((v: unknown) => Number(v)).filter((n: number) => Number.isFinite(n))
    : [];

  if (ids.length === 0) {
    return NextResponse.json(
      { error: "bad_request", message: "At least one work item ID is required." },
      { status: 400 }
    );
  }

  const nextStatus =
    typeof body?.status === "string" && body.status.trim()
      ? body.status.trim().toUpperCase()
      : "";
  const nextPriority =
    typeof body?.priority === "string" && body.priority.trim()
      ? body.priority.trim().toUpperCase()
      : "";
  const nextOwner =
    typeof body?.owner === "string" && body.owner.trim()
      ? body.owner.trim()
      : "";

  if (nextStatus && !ALLOWED_STATUSES.has(nextStatus)) {
    return NextResponse.json(
      { error: "bad_request", message: `Invalid status: ${nextStatus}` },
      { status: 400 }
    );
  }
  if (nextPriority && !ALLOWED_PRIORITIES.has(nextPriority)) {
    return NextResponse.json(
      { error: "bad_request", message: `Invalid priority: ${nextPriority}` },
      { status: 400 }
    );
  }
  if (!nextStatus && !nextPriority && !nextOwner) {
    return NextResponse.json(
      { error: "bad_request", message: "Provide status, priority, or owner to apply." },
      { status: 400 }
    );
  }

  const store = getStore();
  const idSet = new Set(ids);
  let updated = 0;
  let skipped = 0;
  const changesSummary: string[] = [];
  if (nextStatus) changesSummary.push(`status→${nextStatus}`);
  if (nextPriority) changesSummary.push(`priority→${nextPriority}`);
  if (nextOwner) changesSummary.push(`owner→${nextOwner}`);

  for (const item of store.workItems) {
    if (!idSet.has(item.id)) continue;
    if (session.role === "INTERNAL_AUDITOR" && !isAuditWorkItemModule(item.module)) {
      skipped++;
      continue;
    }
    if (nextStatus) item.status = nextStatus;
    if (nextPriority) item.priority = nextPriority;
    if (nextOwner) item.owner = nextOwner;
    updated++;
  }

  if (updated > 0) {
    appendItGrcAuditEvent(store.itGrc, {
      collection: "SYSTEM",
      recordId: updated,
      recordCode: `BULK-WI-${updated}`,
      action: "UPDATED",
      actor: session.username,
      actorRole: session.role,
      comment: `Bulk updated ${updated} work item${updated === 1 ? "" : "s"} (${changesSummary.join(", ")}).`,
      diffs: [],
    });
  }

  return NextResponse.json({
    updated,
    skipped,
    applied: {
      status: nextStatus || undefined,
      priority: nextPriority || undefined,
      owner: nextOwner || undefined,
    },
  });
}
