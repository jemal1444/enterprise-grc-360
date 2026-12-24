import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can access workspace configuration."
  );
  if (session instanceof NextResponse) return session;
  return NextResponse.json(getStore().workspaceConfig);
}

export async function PATCH(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can modify workspace configuration."
  );
  if (session instanceof NextResponse) return session;
  const cfg = getStore().workspaceConfig;
  const body = await req.json();
  if (typeof body.organizationName === "string" && body.organizationName.trim()) {
    cfg.organization_name = body.organizationName.trim();
  }
  if (typeof body.ifbOperatingModel === "string" && body.ifbOperatingModel.trim()) {
    cfg.ifb_operating_model = body.ifbOperatingModel.trim().toUpperCase();
  }
  if (typeof body.defaultReviewCadence === "string" && body.defaultReviewCadence.trim()) {
    cfg.default_review_cadence = body.defaultReviewCadence.trim();
  }
  if (body.riskAppetiteThreshold !== undefined && Number.isFinite(Number(body.riskAppetiteThreshold))) {
    cfg.risk_appetite_threshold = Math.max(1, Math.min(25, Number(body.riskAppetiteThreshold)));
  }
  if (body.overdueEscalationDays !== undefined && Number.isFinite(Number(body.overdueEscalationDays))) {
    cfg.overdue_escalation_days = Math.max(1, Math.min(90, Number(body.overdueEscalationDays)));
  }
  if (body.evidenceFreshnessDays !== undefined && Number.isFinite(Number(body.evidenceFreshnessDays))) {
    cfg.evidence_freshness_days = Math.max(7, Math.min(365, Math.round(Number(body.evidenceFreshnessDays))));
  }
  if (typeof body.enforceShariahLaunchGate === "boolean") {
    cfg.enforce_shariah_launch_gate = body.enforceShariahLaunchGate;
  }
  cfg.updated_by = session.username;
  cfg.updated_at = new Date().toISOString();
  return NextResponse.json(cfg);
}
