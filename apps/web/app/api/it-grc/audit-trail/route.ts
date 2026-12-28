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
  const action = (req.nextUrl.searchParams.get("action") || "").trim().toUpperCase();
  const actor = (req.nextUrl.searchParams.get("actor") || "").trim().toLowerCase();
  const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
  const limitParam = Number(req.nextUrl.searchParams.get("limit") || 150);
  const limit = Number.isFinite(limitParam) ? Math.min(500, Math.max(10, limitParam)) : 150;
  const recordIdRaw = req.nextUrl.searchParams.get("recordId");
  const hasRecordId = recordIdRaw !== null && recordIdRaw !== "";
  const recordId = hasRecordId ? Number(recordIdRaw) : null;

  const store = getStore();
  const trail = store.itGrc.auditTrail || [];
  const workflowStates = store.itGrc.workflowStates || {};

  const events = trail.filter((evt) => {
    if (collection && collection !== "ALL") {
      if (collection === "SYSTEM" ? evt.collection !== "SYSTEM" : isValidCollection(collection) && evt.collection !== collection) {
        return false;
      }
    }
    if (recordId !== null && Number.isFinite(recordId) && evt.recordId !== recordId) {
      return false;
    }
    if (action && action !== "ALL" && evt.action !== action) {
      return false;
    }
    if (actor && !evt.actor.toLowerCase().includes(actor)) {
      return false;
    }
    if (q) {
      const hay = `${evt.recordCode} ${evt.collection} ${evt.action} ${evt.actor} ${evt.actorRole} ${evt.comment} ${evt.diffs.map((d) => `${d.field} ${d.before} ${d.after}`).join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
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
    events: events.slice(0, limit),
    total: events.length,
    actors: Array.from(new Set(trail.map((e) => e.actor))).sort(),
    actions: Array.from(new Set(trail.map((e) => e.action))).sort(),
  });
}
