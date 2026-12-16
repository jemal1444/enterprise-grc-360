import { NextRequest, NextResponse } from "next/server";
import {
  appendRiskAuditLog,
  authenticate,
  formatRiskScoreLabel,
  getStore,
  nextId,
  requireRoles,
} from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getStore().risks);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can create enterprise risk records."
  );
  if (session instanceof NextResponse) return session;
  const body = await req.json();
  if (!body?.riskCode || !body?.title) {
    return NextResponse.json(
      { error: "bad_request", message: "riskCode and title are required" },
      { status: 400 }
    );
  }
  const created = {
    id: nextId(),
    risk_code: String(body.riskCode),
    title: String(body.title),
    category: body.category ? String(body.category) : null,
    description: body.description ? String(body.description) : null,
    owner: body.owner ? String(body.owner) : null,
    inherent_likelihood: body.inherentLikelihood != null ? Number(body.inherentLikelihood) : null,
    inherent_impact: body.inherentImpact != null ? Number(body.inherentImpact) : null,
    residual_likelihood: body.residualLikelihood != null ? Number(body.residualLikelihood) : null,
    residual_impact: body.residualImpact != null ? Number(body.residualImpact) : null,
    treatment: body.treatment ? String(body.treatment) : "MITIGATE",
    status: body.status ? String(body.status) : "OPEN",
    remediation_owner: body.remediationOwner ? String(body.remediationOwner).trim() : null,
    remediation_target_date: body.remediationTargetDate ? String(body.remediationTargetDate) : null,
    remediation_milestones: Array.isArray(body.remediationMilestones)
      ? body.remediationMilestones.map((m: Record<string, unknown>) => ({
          id: typeof m.id === "number" ? m.id : nextId(),
          title: String(m.title || "").trim(),
          task_owner: String(m.task_owner || body.remediationOwner || body.owner || "Unassigned").trim(),
          target_date: String(m.target_date || body.remediationTargetDate || "").trim(),
          status: (m.status === "COMPLETED" || m.status === "IN_PROGRESS" ? m.status : "PENDING") as
            | "PENDING"
            | "IN_PROGRESS"
            | "COMPLETED",
          completed_at: m.status === "COMPLETED" ? new Date().toISOString() : null,
        }))
      : [],
    created_at: new Date().toISOString(),
  };
  getStore().risks.unshift(created);
  appendRiskAuditLog({
    risk_id: created.id,
    risk_code: created.risk_code,
    risk_title: created.title,
    event_type: "CREATED",
    field_label: "Risk Registered",
    old_value: null,
    new_value: `Inherent ${formatRiskScoreLabel(created.inherent_likelihood, created.inherent_impact)} · Residual ${formatRiskScoreLabel(created.residual_likelihood, created.residual_impact)} · Owner: ${created.owner || "Unassigned"}`,
    changed_by: session.username,
    actor_role: session.role,
    reason: "New enterprise risk logged in register",
  });
  return NextResponse.json(created, { status: 201 });
}
