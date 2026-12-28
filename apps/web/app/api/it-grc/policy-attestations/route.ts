import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";
import { appendItGrcAuditEvent, type PolicyAttestationRecord } from "@/lib/it-grc-data";

const EDIT_ROLES = [
  "GRC_ADMIN",
  "COMPLIANCE_OFFICER",
  "IT_RISK_MANAGER",
  "IS_SECURITY_OFFICER",
  "IT_CONTROL_OWNER",
] as const;

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  return NextResponse.json({ items: store.itGrc.policyAttestations || [] });
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "COMPLIANCE_OFFICER", "IT_RISK_MANAGER"],
    "Only GRC Admin, Compliance Officer, or IT Risk Manager can launch policy attestation campaigns."
  );
  if (session instanceof NextResponse) return session;

  const body = (await req.json().catch(() => null)) as Partial<PolicyAttestationRecord> | null;
  if (!body || !body.policyTitle?.trim() || !body.department?.trim()) {
    return NextResponse.json(
      { error: "bad_request", message: "policyTitle and department are required." },
      { status: 400 }
    );
  }
  const target = Math.max(1, Math.min(10000, Math.round(Number(body.targetHeadcount || 25))));
  const store = getStore();
  if (!Array.isArray(store.itGrc.policyAttestations)) store.itGrc.policyAttestations = [];
  const id = nextId();
  const attCode =
    body.attCode?.trim() ||
    `ATT-2026-${String(store.itGrc.policyAttestations.length + 1).padStart(2, "0")}`;

  const created: PolicyAttestationRecord = {
    id,
    attCode,
    policyCode: String(body.policyCode || "POL-IT-NEW").trim(),
    policyTitle: body.policyTitle.trim(),
    version: String(body.version || "v1.0").trim(),
    department: body.department.trim(),
    targetHeadcount: target,
    attestedCount: 0,
    dueDate: /^\d{4}-\d{2}-\d{2}$/.test(String(body.dueDate || ""))
      ? String(body.dueDate)
      : new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10),
    owner: String(body.owner || session.username).trim(),
    status: "ACTIVE",
    lastReminderAt: null,
  };
  store.itGrc.policyAttestations.unshift(created);
  appendItGrcAuditEvent(store.itGrc, {
    collection: "SYSTEM",
    recordId: id,
    recordCode: attCode,
    action: "CREATED",
    actor: session.username,
    actorRole: session.role,
    comment: `Launched policy attestation campaign for ${created.policyTitle} (${created.department}).`,
    diffs: [],
  });
  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = requireRoles(
    req,
    [...EDIT_ROLES],
    "Only authorized roles can update or send reminders for policy attestations."
  );
  if (session instanceof NextResponse) return session;

  const body = (await req.json().catch(() => null)) as {
    id?: number;
    action?: "INCREMENT" | "REMIND" | "COMPLETE";
    delta?: number;
  } | null;

  const id = Number(body?.id);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "bad_request", message: "Valid id is required." }, { status: 400 });
  }
  const store = getStore();
  const item = (store.itGrc.policyAttestations || []).find((p) => p.id === id);
  if (!item) {
    return NextResponse.json({ error: "not_found", message: "Attestation campaign not found." }, { status: 404 });
  }

  const before = item.attestedCount;
  if (body?.action === "REMIND") {
    item.lastReminderAt = new Date().toISOString();
    appendItGrcAuditEvent(store.itGrc, {
      collection: "SYSTEM",
      recordId: item.id,
      recordCode: item.attCode,
      action: "UPDATED",
      actor: session.username,
      actorRole: session.role,
      comment: `Sent sign-off reminder to ${Math.max(0, item.targetHeadcount - item.attestedCount)} pending staff in ${item.department}.`,
      diffs: [],
    });
  } else if (body?.action === "COMPLETE") {
    item.attestedCount = item.targetHeadcount;
    item.status = "COMPLETED";
    appendItGrcAuditEvent(store.itGrc, {
      collection: "SYSTEM",
      recordId: item.id,
      recordCode: item.attCode,
      action: "APPROVED",
      actor: session.username,
      actorRole: session.role,
      comment: `Marked policy attestation ${item.attCode} 100% completed.`,
      diffs: [{ field: "attestedCount", before: String(before), after: String(item.attestedCount) }],
    });
  } else {
    const step = Math.max(1, Math.min(20, Math.round(Number(body?.delta || 1))));
    item.attestedCount = Math.min(item.targetHeadcount, item.attestedCount + step);
    if (item.attestedCount >= item.targetHeadcount) item.status = "COMPLETED";
    appendItGrcAuditEvent(store.itGrc, {
      collection: "SYSTEM",
      recordId: item.id,
      recordCode: item.attCode,
      action: "UPDATED",
      actor: session.username,
      actorRole: session.role,
      comment: `Recorded +${item.attestedCount - before} employee sign-off(s) for ${item.policyCode}.`,
      diffs: [{ field: "attestedCount", before: String(before), after: String(item.attestedCount) }],
    });
  }

  return NextResponse.json({ item });
}
