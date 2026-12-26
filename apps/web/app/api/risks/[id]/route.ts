import { NextRequest, NextResponse } from "next/server";
import {
  appendRiskAuditLog,
  formatRiskScoreLabel,
  getStore,
  nextId,
  requireRoles,
  type RiskMilestone,
} from "@/lib/grc-store";

function clampScore(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.min(5, Math.max(1, Math.round(n)));
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "IT_RISK_MANAGER"],
    "Only GRC Administrators and IT Risk Managers can modify enterprise risk scores, owners, or remediation plans."
  );
  if (session instanceof NextResponse) return session;
  const auth = session.username;
  const { id } = await context.params;
  const risk = getStore().risks.find((r) => r.id === Number(id));
  if (!risk) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const body = await req.json();
  const reason =
    typeof body?.changeReason === "string" && body.changeReason.trim()
      ? body.changeReason.trim()
      : null;

  const prevInhL = risk.inherent_likelihood;
  const prevInhI = risk.inherent_impact;
  const prevResL = risk.residual_likelihood;
  const prevResI = risk.residual_impact;
  const prevOwner = risk.owner?.trim() || "Unassigned";
  const prevStatus = risk.status;
  const prevTreatment = risk.treatment;
  const prevTitle = risk.title;
  const prevCategory = risk.category;
  const prevRemOwner = risk.remediation_owner?.trim() || "Unassigned";
  const prevRemTarget = risk.remediation_target_date || "Unset";
  const prevMilestones = Array.isArray(risk.remediation_milestones)
    ? risk.remediation_milestones.map((m) => ({ ...m }))
    : [];

  if (typeof body?.title === "string" && body.title.trim()) {
    risk.title = body.title.trim();
  }
  if (typeof body?.category === "string") {
    risk.category = body.category.trim() || null;
  }
  if (typeof body?.description === "string") {
    risk.description = body.description;
  }
  if (typeof body?.owner === "string") {
    risk.owner = body.owner.trim() || null;
  }

  const nextInhL = clampScore(body?.inherentLikelihood);
  const nextInhI = clampScore(body?.inherentImpact);
  const nextResL = clampScore(body?.residualLikelihood);
  const nextResI = clampScore(body?.residualImpact);

  if (nextInhL != null) risk.inherent_likelihood = nextInhL;
  if (nextInhI != null) risk.inherent_impact = nextInhI;
  if (nextResL != null) risk.residual_likelihood = nextResL;
  if (nextResI != null) risk.residual_impact = nextResI;

  if (typeof body?.treatment === "string" && body.treatment.trim()) {
    risk.treatment = body.treatment.trim();
  }
  if (typeof body?.status === "string" && body.status.trim()) {
    risk.status = body.status.trim();
  }
  if (typeof body?.remediationOwner === "string") {
    risk.remediation_owner = body.remediationOwner.trim() || null;
  }
  if (typeof body?.remediationTargetDate === "string") {
    risk.remediation_target_date = body.remediationTargetDate.trim() || null;
  }
  if (Array.isArray(body?.remediationMilestones)) {
    const normalized: RiskMilestone[] = [];
    for (const raw of body.remediationMilestones) {
      if (!raw || typeof raw !== "object") continue;
      const m = raw as Record<string, unknown>;
      const title = String(m.title || "").trim();
      if (!title) continue;
      const status: RiskMilestone["status"] =
        m.status === "COMPLETED" || m.status === "IN_PROGRESS" ? m.status : "PENDING";
      normalized.push({
        id: typeof m.id === "number" && m.id > 0 ? m.id : nextId(),
        title,
        task_owner:
          String(m.task_owner || risk.remediation_owner || risk.owner || "Unassigned").trim() ||
          "Unassigned",
        target_date: String(m.target_date || risk.remediation_target_date || "").trim(),
        status,
        completed_at:
          status === "COMPLETED"
            ? typeof m.completed_at === "string" && m.completed_at
              ? m.completed_at
              : new Date().toISOString()
            : null,
      });
    }
    risk.remediation_milestones = normalized;
  }

  if (
    risk.inherent_likelihood !== prevInhL ||
    risk.inherent_impact !== prevInhI
  ) {
    appendRiskAuditLog({
      risk_id: risk.id,
      risk_code: risk.risk_code,
      risk_title: risk.title,
      event_type: "SCORE_CHANGE",
      field_label: "Inherent Risk Score",
      old_value: formatRiskScoreLabel(prevInhL, prevInhI),
      new_value: formatRiskScoreLabel(risk.inherent_likelihood, risk.inherent_impact),
      changed_by: auth,
      actor_role: session.role,
      reason: reason || "Inherent probability/impact rating recalibrated",
    });
  }

  if (
    risk.residual_likelihood !== prevResL ||
    risk.residual_impact !== prevResI
  ) {
    appendRiskAuditLog({
      risk_id: risk.id,
      risk_code: risk.risk_code,
      risk_title: risk.title,
      event_type: "SCORE_CHANGE",
      field_label: "Residual Risk Score",
      old_value: formatRiskScoreLabel(prevResL, prevResI),
      new_value: formatRiskScoreLabel(risk.residual_likelihood, risk.residual_impact),
      changed_by: auth,
      actor_role: session.role,
      reason: reason || "Residual probability/impact rating updated",
    });
  }

  const nextOwner = risk.owner?.trim() || "Unassigned";
  if (nextOwner !== prevOwner) {
    appendRiskAuditLog({
      risk_id: risk.id,
      risk_code: risk.risk_code,
      risk_title: risk.title,
      event_type: "OWNER_CHANGE",
      field_label: "Risk Owner",
      old_value: prevOwner,
      new_value: nextOwner,
      changed_by: auth,
      actor_role: session.role,
      reason: reason || "Risk accountability reassigned",
    });
  }

  if (risk.status !== prevStatus) {
    appendRiskAuditLog({
      risk_id: risk.id,
      risk_code: risk.risk_code,
      risk_title: risk.title,
      event_type: "STATUS_CHANGE",
      field_label: "Mitigation Status",
      old_value: prevStatus,
      new_value: risk.status,
      changed_by: auth,
      actor_role: session.role,
      reason: reason || "Mitigation workflow status updated",
    });
  }

  if (risk.treatment !== prevTreatment) {
    appendRiskAuditLog({
      risk_id: risk.id,
      risk_code: risk.risk_code,
      risk_title: risk.title,
      event_type: "TREATMENT_CHANGE",
      field_label: "Treatment Strategy",
      old_value: prevTreatment,
      new_value: risk.treatment,
      changed_by: auth,
      actor_role: session.role,
      reason: reason || "Risk treatment strategy updated",
    });
  }

  if (risk.title !== prevTitle || risk.category !== prevCategory) {
    appendRiskAuditLog({
      risk_id: risk.id,
      risk_code: risk.risk_code,
      risk_title: risk.title,
      event_type: "DETAILS_UPDATE",
      field_label: "Risk Metadata",
      old_value: `${prevTitle} (${prevCategory || "Enterprise"})`,
      new_value: `${risk.title} (${risk.category || "Enterprise"})`,
      changed_by: auth,
      actor_role: session.role,
      reason: reason || "Risk record metadata updated",
    });
  }

  const nextRemOwner = risk.remediation_owner?.trim() || "Unassigned";
  if (nextRemOwner !== prevRemOwner) {
    appendRiskAuditLog({
      risk_id: risk.id,
      risk_code: risk.risk_code,
      risk_title: risk.title,
      event_type: "REMEDIATION_UPDATE",
      field_label: "Remediation Task Owner",
      old_value: prevRemOwner,
      new_value: nextRemOwner,
      changed_by: auth,
      actor_role: session.role,
      reason: reason || "Dedicated remediation task owner assigned",
    });
  }

  const nextRemTarget = risk.remediation_target_date || "Unset";
  if (nextRemTarget !== prevRemTarget) {
    appendRiskAuditLog({
      risk_id: risk.id,
      risk_code: risk.risk_code,
      risk_title: risk.title,
      event_type: "REMEDIATION_UPDATE",
      field_label: "Target Completion Date",
      old_value: prevRemTarget,
      new_value: nextRemTarget,
      changed_by: auth,
      actor_role: session.role,
      reason: reason || "Remediation target completion date updated",
    });
  }

  if (Array.isArray(body?.remediationMilestones)) {
    const nextMilestones = risk.remediation_milestones || [];
    const prevDone = prevMilestones.filter((m) => m.status === "COMPLETED").length;
    const nextDone = nextMilestones.filter((m) => m.status === "COMPLETED").length;
    const prevSig = prevMilestones
      .map((m) => `${m.title}|${m.task_owner}|${m.target_date}|${m.status}`)
      .join(";");
    const nextSig = nextMilestones
      .map((m) => `${m.title}|${m.task_owner}|${m.target_date}|${m.status}`)
      .join(";");
    if (nextSig !== prevSig) {
      appendRiskAuditLog({
        risk_id: risk.id,
        risk_code: risk.risk_code,
        risk_title: risk.title,
        event_type: "REMEDIATION_UPDATE",
        field_label: "Remediation Milestones",
        old_value: `${prevDone}/${prevMilestones.length} completed`,
        new_value: `${nextDone}/${nextMilestones.length} completed`,
        changed_by: auth,
      actor_role: session.role,
        reason: reason || "Target completion milestones or task owners updated",
      });
    }
  }

  return NextResponse.json(risk);
}
