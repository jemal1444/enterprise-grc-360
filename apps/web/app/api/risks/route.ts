import { NextRequest, NextResponse } from "next/server";
import {
  appendRiskAuditLog,
  authenticate,
  formatRiskScoreLabel,
  getStore,
  nextId,
  requireRoles,
} from "@/lib/grc-store";

function defaultControlWeight(criticality: string | null | undefined, riskWeight: number | undefined): number {
  if (typeof riskWeight === "number" && Number.isInteger(riskWeight) && riskWeight >= 1 && riskWeight <= 10) {
    return riskWeight;
  }
  const c = String(criticality || "MEDIUM").toUpperCase();
  return c === "CRITICAL" ? 9 : c === "HIGH" ? 7 : c === "LOW" ? 3 : 5;
}

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  const controlsById = new Map(store.controls.map((c) => [c.id, c]));
  const enriched = store.risks.map((risk) => {
    const linked = (store.controlLinks || [])
      .filter((l) => l.target_type === "RISK" && l.target_id === risk.id)
      .map((l) => {
        const ctrl = controlsById.get(l.control_id);
        if (!ctrl) return null;
        return {
          control_id: ctrl.id,
          control_code: ctrl.control_code,
          title: ctrl.title,
          criticality: ctrl.criticality || "MEDIUM",
          risk_weight: defaultControlWeight(ctrl.criticality, ctrl.risk_weight),
          note: l.link_note,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    const weightTotal = linked.reduce((sum, c) => sum + c.risk_weight, 0);
    return {
      ...risk,
      linkedControls: linked,
      linkedControlsCount: linked.length,
      linkedControlWeightTotal: weightTotal,
    };
  });
  return NextResponse.json(enriched);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "IT_RISK_MANAGER"],
    "Only GRC Administrators and IT Risk Managers can create enterprise risk records."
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
