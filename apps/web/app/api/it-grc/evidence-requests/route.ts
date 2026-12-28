import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";
import { appendItGrcAuditEvent, type EvidenceRequestRecord } from "@/lib/it-grc-data";

const ALLOWED_ROLES = [
  "GRC_ADMIN",
  "INTERNAL_AUDITOR",
  "IT_RISK_MANAGER",
  "IS_SECURITY_OFFICER",
  "COMPLIANCE_OFFICER",
  "IT_CONTROL_OWNER",
] as const;

const VALID_STATUSES = new Set<EvidenceRequestRecord["status"]>([
  "REQUESTED",
  "SUBMITTED",
  "ACCEPTED",
  "OVERDUE",
  "REJECTED",
]);

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  return NextResponse.json({ items: store.itGrc.evidenceRequests || [] });
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    [...ALLOWED_ROLES],
    "Only authorized Technology IT GRC roles can create quarterly evidence requests."
  );
  if (session instanceof NextResponse) return session;

  const body = (await req.json().catch(() => null)) as Partial<EvidenceRequestRecord> | null;
  if (!body || !body.title?.trim() || !body.controlCode?.trim() || !body.owner?.trim()) {
    return NextResponse.json(
      { error: "bad_request", message: "controlCode, title, and owner are required." },
      { status: 400 }
    );
  }

  const store = getStore();
  if (!Array.isArray(store.itGrc.evidenceRequests)) store.itGrc.evidenceRequests = [];
  const id = nextId();
  const quarter = String(body.quarter || "2026-Q4").trim();
  const reqCode =
    body.reqCode?.trim() ||
    `EVR-${quarter.replace(/[^A-Z0-9]/gi, "")}-${String(store.itGrc.evidenceRequests.length + 1).padStart(2, "0")}`;

  const created: EvidenceRequestRecord = {
    id,
    reqCode,
    quarter,
    controlCode: body.controlCode.trim(),
    title: body.title.trim(),
    framework: String(body.framework || "NBE-IT / ISO 27001").trim(),
    owner: body.owner.trim(),
    department: String(body.department || "IT Operations").trim(),
    dueDate: /^\d{4}-\d{2}-\d{2}$/.test(String(body.dueDate || ""))
      ? String(body.dueDate)
      : new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    submittedAt: null,
    evidenceRef: String(body.evidenceRef || "").trim(),
    status: VALID_STATUSES.has(body.status as EvidenceRequestRecord["status"])
      ? (body.status as EvidenceRequestRecord["status"])
      : "REQUESTED",
    notes: String(body.notes || "").trim(),
  };

  store.itGrc.evidenceRequests.unshift(created);
  appendItGrcAuditEvent(store.itGrc, {
    collection: "SYSTEM",
    recordId: id,
    recordCode: reqCode,
    action: "CREATED",
    actor: session.username,
    actorRole: session.role,
    comment: `Created quarterly evidence request for ${created.controlCode} assigned to ${created.owner}.`,
    diffs: [],
  });

  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = requireRoles(
    req,
    [...ALLOWED_ROLES],
    "Only authorized Technology IT GRC roles can update evidence requests."
  );
  if (session instanceof NextResponse) return session;

  const body = (await req.json().catch(() => null)) as {
    id?: number;
    status?: string;
    evidenceRef?: string;
    notes?: string;
  } | null;

  const id = Number(body?.id);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "bad_request", message: "Valid id is required." }, { status: 400 });
  }

  const store = getStore();
  const list = store.itGrc.evidenceRequests || [];
  const item = list.find((r) => r.id === id);
  if (!item) {
    return NextResponse.json({ error: "not_found", message: "Evidence request not found." }, { status: 404 });
  }

  const prevStatus = item.status;
  if (body?.status && VALID_STATUSES.has(body.status as EvidenceRequestRecord["status"])) {
    item.status = body.status as EvidenceRequestRecord["status"];
    if (item.status === "SUBMITTED" && !item.submittedAt) {
      item.submittedAt = new Date().toISOString();
    }
  }
  if (typeof body?.evidenceRef === "string") item.evidenceRef = body.evidenceRef.trim();
  if (typeof body?.notes === "string") item.notes = body.notes.trim();

  appendItGrcAuditEvent(store.itGrc, {
    collection: "SYSTEM",
    recordId: item.id,
    recordCode: item.reqCode,
    action: "UPDATED",
    actor: session.username,
    actorRole: session.role,
    comment: `Updated evidence request ${item.reqCode} status to ${item.status}.`,
    diffs:
      prevStatus !== item.status
        ? [{ field: "status", before: prevStatus, after: item.status }]
        : [],
  });

  return NextResponse.json({ item });
}

export async function DELETE(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR", "IT_RISK_MANAGER"],
    "Only GRC Admin, Internal Auditor, or IT Risk Manager can remove evidence requests."
  );
  if (session instanceof NextResponse) return session;

  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "bad_request", message: "Valid id query param is required." }, { status: 400 });
  }
  const store = getStore();
  const list = store.itGrc.evidenceRequests || [];
  const idx = list.findIndex((r) => r.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "not_found", message: "Evidence request not found." }, { status: 404 });
  }
  const [removed] = list.splice(idx, 1);
  appendItGrcAuditEvent(store.itGrc, {
    collection: "SYSTEM",
    recordId: removed.id,
    recordCode: removed.reqCode,
    action: "DELETED",
    actor: session.username,
    actorRole: session.role,
    comment: `Removed evidence request ${removed.reqCode}.`,
    diffs: [],
  });
  return NextResponse.json({ deleted: true, id });
}
