import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(req, ["GRC_ADMIN", "IS_SECURITY_OFFICER", "IT_RISK_MANAGER"], "Only GRC Administrators, IS Security Officers, and IT Risk Managers can update incidents.");
  if (session instanceof NextResponse) return session;
  const { id } = await context.params;
  const item = getStore().incidents.find((i) => i.id === Number(id));
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = await req.json();
  if (typeof body.title === "string" && body.title.trim()) item.title = body.title.trim();
  if (typeof body.category === "string" && body.category.trim()) item.category = body.category.trim().toUpperCase();
  if (typeof body.severity === "string" && body.severity.trim()) item.severity = body.severity.trim().toUpperCase();
  if (typeof body.owner === "string") item.owner = body.owner.trim() || null;
  if (typeof body.status === "string" && body.status.trim()) item.status = body.status.trim().toUpperCase();
  if (typeof body.rootCause === "string") item.root_cause = body.rootCause.trim() || null;
  if (body.financialImpact !== undefined && Number.isFinite(Number(body.financialImpact))) {
    item.financial_impact = Number(body.financialImpact);
  }
  if (body.nonPermissibleAmount !== undefined && Number.isFinite(Number(body.nonPermissibleAmount))) {
    item.non_permissible_amount = Number(body.nonPermissibleAmount);
  }
  if (typeof body.charityLedgerRef === "string") item.charity_ledger_ref = body.charityLedgerRef.trim() || null;
  if (typeof body.capaAction === "string") item.capa_action = body.capaAction.trim() || null;
  if (typeof body.dueDate === "string") item.due_date = body.dueDate.trim() || null;
  item.updated_at = new Date().toISOString();
  return NextResponse.json(item);
}
