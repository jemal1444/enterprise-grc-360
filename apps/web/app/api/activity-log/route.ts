import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, resolveAuditActorRole } from "@/lib/grc-store";

export interface UnifiedActivityEntry {
  id: string;
  source: "RISK" | "WORKFLOW" | "APPROVAL" | "SYSTEM";
  action: string;
  entityCode: string;
  summary: string;
  actor: string;
  actorRole: string;
  timestamp: string;
  details?: string;
}

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;

  const store = getStore();
  const entries: UnifiedActivityEntry[] = [];

  for (const r of store.riskAuditLogs.slice(0, 60)) {
    const fieldDiff = r.field_label
      ? `${r.field_label}: ${r.old_value ?? "—"} → ${r.new_value ?? "—"}`
      : undefined;
    entries.push({
      id: `risk-${r.id}`,
      source: "RISK",
      action: String(r.event_type || "UPDATED").replaceAll("_", " "),
      entityCode: r.risk_code || `RSK-${r.risk_id}`,
      summary: r.reason || fieldDiff || r.risk_title || `${r.event_type} on ${r.risk_code}`,
      actor: r.changed_by || "system",
      actorRole: resolveAuditActorRole(r),
      timestamp: r.created_at || new Date().toISOString(),
      details: r.reason ? fieldDiff : undefined,
    });
  }

  for (const e of (store.itGrc?.auditTrail || []).slice(0, 80)) {
    const diffText =
      Array.isArray(e.diffs) && e.diffs.length > 0
        ? e.diffs
            .slice(0, 3)
            .map((d) => `${d.field}: ${String(d.before ?? "—")} → ${String(d.after ?? "—")}`)
            .join(" · ")
        : undefined;
    entries.push({
      id: `itg-${e.id}`,
      source: e.collection === "SYSTEM" ? "SYSTEM" : "WORKFLOW",
      action: String(e.action || "UPDATED").replaceAll("_", " "),
      entityCode: e.recordCode || `${e.collection}-${e.recordId}`,
      summary: e.comment || `${e.action} ${e.recordCode || e.collection}`,
      actor: e.actor || "system",
      actorRole: e.actorRole || "GRC_ADMIN",
      timestamp: e.timestamp || new Date().toISOString(),
      details: diffText,
    });
  }

  for (const a of (store.approvalRequests || []).slice(0, 40)) {
    entries.push({
      id: `apr-${a.id}`,
      source: "APPROVAL",
      action: a.status === "PENDING" ? "ESCALATED" : a.status,
      entityCode: a.entity_code || `APR-${a.id}`,
      summary: a.action_summary || a.entity_title,
      actor: a.checker_username || a.maker_username || "system",
      actorRole: a.checker_role || a.maker_role || "GRC_ADMIN",
      timestamp: a.decided_at || a.created_at || new Date().toISOString(),
      details: a.proposed_change || undefined,
    });
  }

  entries.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

  const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
  const sourceFilter = (req.nextUrl.searchParams.get("source") || "ALL").toUpperCase();

  const filtered = entries.filter((item) => {
    if (sourceFilter !== "ALL" && item.source !== sourceFilter) return false;
    if (!q) return true;
    return `${item.entityCode} ${item.summary} ${item.actor} ${item.action} ${item.details || ""}`
      .toLowerCase()
      .includes(q);
  });

  return NextResponse.json({
    total: filtered.length,
    entries: filtered.slice(0, 100),
  });
}
