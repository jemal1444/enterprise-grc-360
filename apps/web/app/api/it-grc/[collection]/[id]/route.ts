import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";
import {
  IT_GRC_COLLECTION_KEYS,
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

  const updated: Record<string, unknown> = { ...list[idx], ...patch, id: list[idx].id };
  list[idx] = updated;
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

  list.splice(idx, 1);
  return NextResponse.json({ deleted: true, id: numId });
}
