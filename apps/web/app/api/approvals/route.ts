import { NextRequest, NextResponse } from "next/server";
import {
  authenticate,
  authenticateSession,
  getStore,
  nextId,
  type ApprovalEntityType,
} from "@/lib/grc-store";

const VALID_ENTITY_TYPES = new Set<ApprovalEntityType>([
  "CONTROL",
  "RISK",
  "POLICY",
  "MAPPING",
  "FINDING",
  "NBE_REQUIREMENT",
]);

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  const statusFilter = (req.nextUrl.searchParams.get("status") || "ALL").toUpperCase();
  const items = (store.approvalRequests || []).filter((item) =>
    statusFilter === "ALL" ? true : item.status === statusFilter
  );
  return NextResponse.json({
    items,
    pendingCount: (store.approvalRequests || []).filter((i) => i.status === "PENDING").length,
  });
}

export async function POST(req: NextRequest) {
  const session = authenticateSession(req);
  if (session instanceof NextResponse) return session;
  const body = await req.json().catch(() => ({}));
  const entityType = String(body?.entityType || "").toUpperCase() as ApprovalEntityType;
  const entityId = Number(body?.entityId);
  const entityCode = String(body?.entityCode || "").trim();
  const entityTitle = String(body?.entityTitle || "").trim();
  const actionSummary = String(body?.actionSummary || "").trim();
  const proposedChange = String(body?.proposedChange || "").trim();
  const proposedPayload =
    body?.proposedPayload && typeof body.proposedPayload === "object" && !Array.isArray(body.proposedPayload)
      ? (body.proposedPayload as Record<string, unknown>)
      : null;
  const dueDate = body?.dueDate ? String(body.dueDate).trim() : null;

  if (!VALID_ENTITY_TYPES.has(entityType) || !Number.isFinite(entityId) || !entityTitle || !actionSummary) {
    return NextResponse.json(
      { error: "bad_request", message: "entityType, entityId, entityTitle, and actionSummary are required." },
      { status: 400 }
    );
  }

  const store = getStore();
  const record = {
    id: nextId(),
    entity_type: entityType,
    entity_id: entityId,
    entity_code: entityCode || `${entityType}-${entityId}`,
    entity_title: entityTitle,
    action_summary: actionSummary,
    proposed_change: proposedChange || actionSummary,
    proposed_payload: proposedPayload,
    synced_to_source: false,
    maker_username: session.username,
    maker_role: session.role,
    checker_username: null,
    checker_role: null,
    checker_comment: null,
    status: "PENDING" as const,
    due_date: dueDate,
    created_at: new Date().toISOString(),
    decided_at: null,
  };
  store.approvalRequests.unshift(record);
  return NextResponse.json(record, { status: 201 });
}
