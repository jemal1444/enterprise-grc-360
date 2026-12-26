import { NextRequest, NextResponse } from "next/server";
import { appendRiskAuditLog, getStore, requireRoles } from "@/lib/grc-store";

const ALLOWED_STATUSES = new Set(["OPEN", "MONITORING", "MITIGATED", "CLOSED"]);

export async function PATCH(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "IT_RISK_MANAGER"],
    "Only GRC Administrators and IT Risk Managers can batch update enterprise risk review statuses."
  );
  if (session instanceof NextResponse) return session;

  const body = await req.json().catch(() => null);
  const rawIds = Array.isArray(body?.ids) ? body.ids : [];
  const ids = Array.from(
    new Set(
      rawIds
        .map((val: unknown) => Number(val))
        .filter((n: number) => Number.isInteger(n) && n > 0)
    )
  ) as number[];

  const status = typeof body?.status === "string" ? body.status.trim().toUpperCase() : "";
  const reason =
    typeof body?.changeReason === "string" && body.changeReason.trim()
      ? body.changeReason.trim()
      : "Batch review status update from Enterprise Risk Matrix";

  if (ids.length === 0) {
    return NextResponse.json(
      { error: "bad_request", message: "Select at least one valid risk ID to update." },
      { status: 400 }
    );
  }
  if (!ALLOWED_STATUSES.has(status)) {
    return NextResponse.json(
      {
        error: "bad_request",
        message: "Status must be one of OPEN, MONITORING, MITIGATED, or CLOSED.",
      },
      { status: 400 }
    );
  }

  const idSet = new Set(ids);
  const store = getStore();
  let updatedCount = 0;
  let unchangedCount = 0;
  const updatedIds: number[] = [];

  for (const risk of store.risks) {
    if (!idSet.has(risk.id)) continue;
    const prevStatus = (risk.status || "OPEN").toUpperCase();
    if (prevStatus === status) {
      unchangedCount++;
      continue;
    }
    risk.status = status;
    updatedCount++;
    updatedIds.push(risk.id);
    appendRiskAuditLog({
      risk_id: risk.id,
      risk_code: risk.risk_code,
      risk_title: risk.title,
      event_type: "STATUS_CHANGE",
      field_label: "Mitigation Status",
      old_value: prevStatus,
      new_value: status,
      changed_by: session.username,
      actor_role: session.role,
      reason,
    });
  }

  if (updatedCount === 0 && unchangedCount === 0) {
    return NextResponse.json(
      { error: "not_found", message: "No matching risk records found for the selected IDs." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    updatedCount,
    unchangedCount,
    status,
    updatedIds,
  });
}
