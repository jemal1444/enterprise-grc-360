import { NextRequest, NextResponse } from "next/server";
import { getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function PATCH(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can perform bulk risk weight updates."
  );
  if (session instanceof NextResponse) return session;

  const body = await req.json().catch(() => null);
  const rawIds = Array.isArray(body?.controlIds) ? body.controlIds : [];
  const controlIds = Array.from(
    new Set(
      rawIds
        .map((id: unknown) => Number(id))
        .filter((n: number) => Number.isInteger(n) && n > 0)
    )
  ).slice(0, 200) as number[];

  if (controlIds.length === 0) {
    return NextResponse.json(
      { error: "bad_request", message: "Select at least one control to update." },
      { status: 400 }
    );
  }

  const rawWeight = body?.riskWeight ?? body?.risk_weight;
  const parsedWeight = Number(rawWeight);
  if (
    rawWeight === undefined ||
    rawWeight === null ||
    rawWeight === "" ||
    !Number.isInteger(parsedWeight) ||
    parsedWeight < 1 ||
    parsedWeight > 10
  ) {
    return NextResponse.json(
      { error: "bad_request", message: "riskWeight must be an integer between 1 and 10." },
      { status: 400 }
    );
  }

  const reason =
    typeof body?.reason === "string" && body.reason.trim()
      ? body.reason.trim().slice(0, 400)
      : "Bulk risk weight update";
  const now = new Date().toISOString();
  const store = getStore();
  const idSet = new Set(controlIds);
  const updated: Array<{ id: number; control_code: string; risk_weight: number }> = [];
  const auditLogsAdded = [];

  for (const control of store.controls) {
    if (!control.active || !idSet.has(control.id)) continue;
    const prevWeight = control.risk_weight ?? 5;
    if (prevWeight === parsedWeight) continue;
    control.risk_weight = parsedWeight;
    updated.push({
      id: control.id,
      control_code: control.control_code,
      risk_weight: parsedWeight,
    });
    const log = {
      id: nextId(),
      control_id: control.id,
      control_code: control.control_code,
      control_title: control.title,
      event_type: "BULK_WEIGHT_UPDATE" as const,
      field_label: "Risk Weight",
      old_value: `${prevWeight} / 10`,
      new_value: `${parsedWeight} / 10`,
      changed_by: session.username,
      actor_role: session.role,
      reason,
      created_at: now,
    };
    store.controlAuditLogs.unshift(log);
    auditLogsAdded.push(log);
  }

  return NextResponse.json({
    updatedCount: updated.length,
    riskWeight: parsedWeight,
    updated,
    auditLogsAdded,
  });
}
