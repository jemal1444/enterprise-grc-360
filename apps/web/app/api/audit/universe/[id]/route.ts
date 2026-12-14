import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  const entity = getStore().auditUniverse.find((u) => u.id === Number(id));
  if (!entity) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const body = await req.json();
  if (typeof body?.riskRating === "string") {
    entity.risk_rating = body.riskRating as typeof entity.risk_rating;
  }
  if (typeof body?.coverageStatus === "string") {
    entity.coverage_status = body.coverageStatus as typeof entity.coverage_status;
  }
  if (typeof body?.lastAuditDate === "string") {
    entity.last_audit_date = body.lastAuditDate || null;
  }
  if (typeof body?.owner === "string") entity.owner = body.owner;
  return NextResponse.json(entity);
}
