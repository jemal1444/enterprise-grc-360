import { NextRequest, NextResponse } from "next/server";
import { getStore, nextId, requireRoles } from "@/lib/grc-store";
import {
  IT_GRC_COLLECTION_KEYS,
  appendItGrcAuditEvent,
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
    "Only authorized Technology IT GRC roles can bulk import register rows."
  );
  if (session instanceof NextResponse) return session;

  const body = (await req.json().catch(() => null)) as {
    collection?: string;
    rows?: Array<Record<string, unknown>>;
    mode?: "APPEND" | "UPSERT";
  } | null;

  const collection = String(body?.collection || "");
  if (!isValidCollection(collection) || !Array.isArray(body?.rows)) {
    return NextResponse.json(
      { error: "bad_request", message: "Valid collection and rows array are required." },
      { status: 400 }
    );
  }
  if (body.rows.length === 0) {
    return NextResponse.json(
      { error: "bad_request", message: "No rows supplied to import." },
      { status: 400 }
    );
  }
  if (body.rows.length > 500) {
    return NextResponse.json(
      { error: "bad_request", message: "Maximum 500 rows per CSV import batch." },
      { status: 400 }
    );
  }

  const store = getStore();
  const list = store.itGrc[collection] as unknown as Array<Record<string, unknown>>;
  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const rawRow of body.rows) {
    if (!rawRow || typeof rawRow !== "object") {
      skipped += 1;
      continue;
    }
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rawRow)) {
      if (k === "__proto__" || k === "constructor" || k === "prototype" || k === "id") continue;
      clean[k] = v;
    }
    if (Object.keys(clean).length === 0) {
      skipped += 1;
      continue;
    }
    const code = getItGrcRecordCode(clean, collection, -1);
    const existingIdx =
      code && !code.endsWith("--1")
        ? list.findIndex((r) => getItGrcRecordCode(r, collection, -2).toLowerCase() === code.toLowerCase())
        : -1;

    if (body.mode === "UPSERT" && existingIdx !== -1) {
      list[existingIdx] = { ...list[existingIdx], ...clean, id: list[existingIdx].id };
      updated += 1;
    } else {
      const id = nextId();
      list.unshift({ ...clean, id });
      created += 1;
    }
  }

  appendItGrcAuditEvent(store.itGrc, {
    collection,
    recordId: 0,
    recordCode: `CSV-${collection.toUpperCase()}`,
    action: "IMPORTED",
    actor: session.username,
    actorRole: session.role,
    comment: `Bulk CSV import: ${created} created, ${updated} updated, ${skipped} skipped.`,
    diffs: [
      { field: "created", before: "0", after: String(created) },
      { field: "updated", before: "0", after: String(updated) },
    ],
  });

  return NextResponse.json(
    { collection, created, updated, skipped, totalRows: body.rows.length },
    { status: 201 }
  );
}
