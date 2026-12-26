import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";
import {
  IT_GRC_COLLECTION_KEYS,
  appendItGrcAuditEvent,
  computeItGrcDiffs,
  getItGrcRecordCode,
  type ItGrcCollectionKey,
} from "@/lib/it-grc-data";

function isValidCollection(val: string): val is ItGrcCollectionKey {
  return (IT_GRC_COLLECTION_KEYS as string[]).includes(val);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ collection: string; id: string }> }
) {
  const session = requireRoles(
    req,
    [
      "GRC_ADMIN",
      "INTERNAL_AUDITOR",
      "IT_RISK_MANAGER",
      "IS_SECURITY_OFFICER",
      "COMPLIANCE_OFFICER",
      "IT_CONTROL_OWNER",
    ],
    "Only authorized Technology IT GRC roles can update Technology IT GRC records."
  );
  if (session instanceof NextResponse) return session;

  const { collection, id } = await context.params;
  const numId = Number(id);
  if (!isValidCollection(collection) || !Number.isFinite(numId)) {
    return NextResponse.json({ message: "Invalid collection or record id" }, { status: 400 });
  }

  const patch = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!patch || typeof patch !== "object") {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  const store = getStore();
  const list = store.itGrc[collection] as unknown as Array<Record<string, unknown>>;
  const idx = list.findIndex((item) => Number(item.id) === numId);
  if (idx === -1) {
    return NextResponse.json({ message: "Record not found" }, { status: 404 });
  }

  const before = list[idx];
  const safePatch = Object.fromEntries(
    Object.entries(patch).filter(
      ([k]) => k !== "__proto__" && k !== "constructor" && k !== "prototype" && k !== "id"
    )
  );
  const updated: Record<string, unknown> = { ...before, ...safePatch, id: before.id };
  list[idx] = updated;
  const diffs = computeItGrcDiffs(before, updated);
  if (diffs.length > 0) {
    appendItGrcAuditEvent(store.itGrc, {
      collection,
      recordId: numId,
      recordCode: getItGrcRecordCode(updated, collection, numId),
      action: "UPDATED",
      actor: session.username,
      actorRole: session.role,
      comment: `Updated ${diffs.length} field${diffs.length === 1 ? "" : "s"}.`,
      diffs,
    });
  }
  return NextResponse.json({ collection, item: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ collection: string; id: string }> }
) {
  const session = requireRoles(
    req,
    [
      "GRC_ADMIN",
      "INTERNAL_AUDITOR",
      "IT_RISK_MANAGER",
      "IS_SECURITY_OFFICER",
      "COMPLIANCE_OFFICER",
      "IT_CONTROL_OWNER",
    ],
    "Only authorized Technology IT GRC roles can delete Technology IT GRC records."
  );
  if (session instanceof NextResponse) return session;

  const { collection, id } = await context.params;
  const numId = Number(id);
  if (!isValidCollection(collection) || !Number.isFinite(numId)) {
    return NextResponse.json({ message: "Invalid collection or record id" }, { status: 400 });
  }

  const store = getStore();
  const list = store.itGrc[collection] as unknown as Array<Record<string, unknown>>;
  const idx = list.findIndex((item) => Number(item.id) === numId);
  if (idx === -1) {
    return NextResponse.json({ message: "Record not found" }, { status: 404 });
  }

  const [removed] = list.splice(idx, 1);
  appendItGrcAuditEvent(store.itGrc, {
    collection,
    recordId: numId,
    recordCode: getItGrcRecordCode(removed || {}, collection, numId),
    action: "DELETED",
    actor: session.username,
    actorRole: session.role,
    comment: `Deleted record from ${collection}.`,
    diffs: [],
  });
  if (store.itGrc.workflowStates) {
    delete store.itGrc.workflowStates[`${collection}:${numId}`];
  }
  return NextResponse.json({ deleted: true, id: numId });
}
