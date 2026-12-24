import { NextRequest, NextResponse } from "next/server";
import {
  getStore,
  nextId,
  requireRoles,
  type ControlLinkTargetType,
} from "@/lib/grc-store";

const VALID_TARGETS: ControlLinkTargetType[] = ["RISK", "FINDING", "EVIDENCE"];

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can manage cross-module traceability links."
  );
  if (session instanceof NextResponse) return session;

  const body = await req.json().catch(() => null);
  const controlId = Number(body?.controlId);
  const targetType = String(body?.targetType || "").trim().toUpperCase() as ControlLinkTargetType;
  const targetId = Number(body?.targetId);
  const linkNote =
    typeof body?.linkNote === "string" && body.linkNote.trim()
      ? body.linkNote.trim().slice(0, 400)
      : null;

  if (!Number.isInteger(controlId) || controlId <= 0 || !VALID_TARGETS.includes(targetType) || !Number.isInteger(targetId) || targetId <= 0) {
    return NextResponse.json(
      {
        error: "bad_request",
        message: "controlId, targetType (RISK | FINDING | EVIDENCE), and targetId are required.",
      },
      { status: 400 }
    );
  }

  const store = getStore();
  const control = store.controls.find((c) => c.id === controlId && c.active);
  if (!control) {
    return NextResponse.json({ error: "not_found", message: "Control not found" }, { status: 404 });
  }

  let targetRef = "";
  let targetTitle = "";
  if (targetType === "RISK") {
    const risk = store.risks.find((r) => r.id === targetId);
    if (!risk) return NextResponse.json({ error: "not_found", message: "Risk not found" }, { status: 404 });
    targetRef = risk.risk_code;
    targetTitle = risk.title;
  } else if (targetType === "FINDING") {
    const finding = store.findings.find((f) => f.id === targetId);
    if (!finding) return NextResponse.json({ error: "not_found", message: "Finding not found" }, { status: 404 });
    targetRef = finding.finding_code;
    targetTitle = finding.title;
  } else {
    const evidence = store.evidence.find((e) => e.id === targetId);
    if (!evidence) return NextResponse.json({ error: "not_found", message: "Evidence not found" }, { status: 404 });
    targetRef = `EV-${evidence.id}`;
    targetTitle = evidence.original_filename;
  }

  const duplicate = store.controlLinks.find(
    (l) => l.control_id === controlId && l.target_type === targetType && l.target_id === targetId
  );
  if (duplicate) {
    return NextResponse.json(
      { error: "conflict", message: `Control ${control.control_code} is already linked to ${targetRef}.` },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  const created = {
    id: nextId(),
    control_id: control.id,
    control_code: control.control_code,
    target_type: targetType,
    target_id: targetId,
    target_ref: targetRef,
    target_title: targetTitle,
    link_note: linkNote,
    created_by: session.username,
    created_at: now,
  };
  store.controlLinks.unshift(created);

  const auditLog = {
    id: nextId(),
    control_id: control.id,
    control_code: control.control_code,
    control_title: control.title,
    event_type: "LINK_ADDED" as const,
    field_label: `Traceability (${targetType})`,
    old_value: null,
    new_value: `${targetRef} — ${targetTitle}`,
    changed_by: session.username,
    actor_role: session.role,
    reason: linkNote,
    created_at: now,
  };
  store.controlAuditLogs.unshift(auditLog);

  return NextResponse.json({ link: created, auditLog }, { status: 201 });
}
