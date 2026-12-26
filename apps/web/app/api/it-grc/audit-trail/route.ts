import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";
import { IT_GRC_COLLECTION_KEYS, type ItGrcCollectionKey } from "@/lib/it-grc-data";

function isValidCollection(val: string): val is ItGrcCollectionKey {
  return (IT_GRC_COLLECTION_KEYS as string[]).includes(val);
}

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;

  const collection = (req.nextUrl.searchParams.get("collection") || "").trim();
  const recordIdRaw = req.nextUrl.searchParams.get("recordId");
  const hasRecordId = recordIdRaw !== null && recordIdRaw !== "";
  const recordId = hasRecordId ? Number(recordIdRaw) : null;

  const store = getStore();
  const trail = store.itGrc.auditTrail || [];
  const workflowStates = store.itGrc.workflowStates || {};

  const events = trail.filter((evt) => {
    if (collection && isValidCollection(collection) && evt.collection !== collection) {
      return false;
    }
    if (recordId !== null && Number.isFinite(recordId) && evt.recordId !== recordId) {
      return false;
    }
    return true;
  });

  const workflow =
    collection && isValidCollection(collection) && recordId !== null && Number.isFinite(recordId)
      ? workflowStates[`${collection}:${recordId}`] || null
      : null;

  return NextResponse.json({
    collection: collection || null,
    recordId,
    workflow,
    events: events.slice(0, 100),
    total: events.length,
  });
}
