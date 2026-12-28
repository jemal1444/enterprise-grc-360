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

export async function POST(req: NextRequest) {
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
    "Only authorized Technology IT GRC roles can perform bulk record updates."
  );
  if (session instanceof NextResponse) return session;

  const body = (await req.json().catch(() => null)) as {
    collection?: string;
    ids?: number[];
    statusKey?: string;
    statusValue?: string;
    owner?: string;
  } | null;

  const collection = String(body?.collection || "");
  if (!isValidCollection(collection) || !Array.isArray(body?.ids) || body.ids.length === 0) {
    return NextResponse.json(
      { error: "bad_request", message: "Valid collection and non-empty ids array are required." },
      { status: 400 }
    );
  }
  if (body.ids.length > 200) {
    return NextResponse.json(
      { error: "bad_request", message: "Maximum 200 records per bulk update." },
      { status: 400 }
    );
  }

  const forbidden = new Set(["__proto__", "constructor", "prototype", "id"]);
  const statusKey = typeof body.statusKey === "string" ? body.statusKey.trim() : "";
  const statusValue = typeof body.statusValue === "string" ? body.statusValue.trim() : "";
  const owner = typeof body.owner === "string" ? body.owner.trim() : "";

  if ((!statusKey || !statusValue) && !owner) {
    return NextResponse.json(
      { error: "bad_request", message: "Provide a new status or owner value to apply." },
      { status: 400 }
    );
  }
  if (statusKey && forbidden.has(statusKey)) {
    return NextResponse.json({ error: "bad_request", message: "Invalid field name." }, { status: 400 });
  }

  const store = getStore();
  const list = store.itGrc[collection] as unknown as Array<Record<string, unknown>>;
  const idSet = new Set(body.ids.map((x) => Number(x)).filter((n) => Number.isFinite(n)));

  let updatedCount = 0;
  for (let i = 0; i < list.length; i++) {
    const row = list[i];
    const rid = Number(row.id);
    if (!idSet.has(rid)) continue;
    const nextPatch: Record<string, unknown> = {};
    if (statusKey && statusValue) nextPatch[statusKey] = statusValue;
    if (owner) nextPatch.owner = owner;
    const updated = { ...row, ...nextPatch, id: row.id };
    const diffs = computeItGrcDiffs(row, updated);
    if (diffs.length > 0) {
      list[i] = updated;
      updatedCount += 1;
      appendItGrcAuditEvent(store.itGrc, {
        collection,
        recordId: rid,
        recordCode: getItGrcRecordCode(updated, collection, rid),
        action: "UPDATED",
        actor: session.username,
        actorRole: session.role,
        comment: `Bulk update applied across ${idSet.size} selected record${idSet.size === 1 ? "" : "s"}.`,
        diffs,
      });
    }
  }

  return NextResponse.json({
    collection,
    requestedCount: idSet.size,
    updatedCount,
  });
}
