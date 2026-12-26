import { NextRequest, NextResponse } from "next/server";
import {
  appendRiskAuditLog,
  getStore,
  nextId,
  requireRoles,
} from "@/lib/grc-store";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    [
      "GRC_ADMIN",
      "INTERNAL_AUDITOR",
      "IT_RISK_MANAGER",
      "IS_SECURITY_OFFICER",
      "COMPLIANCE_OFFICER",
    ],
    "Only authorized reviewer roles can approve or reject workflow requests."
  );
  if (session instanceof NextResponse) return session;

  const { id } = await context.params;
  const reqId = Number(id);
  const store = getStore();
  const item = (store.approvalRequests || []).find((r) => r.id === reqId);
  if (!item) {
    return NextResponse.json({ error: "not_found", message: "Approval request not found." }, { status: 404 });
  }
  if (item.status !== "PENDING") {
    return NextResponse.json(
      { error: "conflict", message: `Request already decided (${item.status}).` },
      { status: 409 }
    );
  }
  if (item.maker_username.toLowerCase() === session.username.toLowerCase()) {
    return NextResponse.json(
      {
        error: "segregation_of_duties",
        message: "Maker cannot approve or reject their own request (segregation of duties).",
      },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const decision = String(body?.decision || "").toUpperCase();
  const comment = String(body?.comment || "").trim();

  if (decision !== "APPROVED" && decision !== "REJECTED") {
    return NextResponse.json(
      { error: "bad_request", message: "decision must be APPROVED or REJECTED." },
      { status: 400 }
    );
  }
  if (decision === "REJECTED" && !comment) {
    return NextResponse.json(
      { error: "bad_request", message: "A reviewer comment is required when rejecting a request." },
      { status: 400 }
    );
  }

  item.status = decision;
  item.checker_username = session.username;
  item.checker_role = session.role;
  item.checker_comment = comment || (decision === "APPROVED" ? "Approved under Maker/Checker review." : null);
  item.decided_at = new Date().toISOString();

  let synced = false;
  const payload = item.proposed_payload || null;

  // Automatically sync approved changes back to source records
  if (decision === "APPROVED" && payload) {
    if (item.entity_type === "RISK") {
      const risk = store.risks.find((r) => r.id === item.entity_id);
      if (risk) {
        if (typeof payload.status === "string" && payload.status.trim()) {
          risk.status = payload.status.trim().toUpperCase();
          synced = true;
        }
        if (typeof payload.residualLikelihood === "number" && payload.residualLikelihood >= 1 && payload.residualLikelihood <= 5) {
          risk.residual_likelihood = Math.round(payload.residualLikelihood);
          synced = true;
        }
        if (typeof payload.residualImpact === "number" && payload.residualImpact >= 1 && payload.residualImpact <= 5) {
          risk.residual_impact = Math.round(payload.residualImpact);
          synced = true;
        }
        if (typeof payload.treatment === "string" && payload.treatment.trim()) {
          risk.treatment = payload.treatment.trim().toUpperCase();
          synced = true;
        }
      }
    } else if (item.entity_type === "CONTROL") {
      const ctrl = store.controls.find((c) => c.id === item.entity_id);
      if (ctrl) {
        if (typeof payload.riskWeight === "number" && payload.riskWeight >= 1 && payload.riskWeight <= 10) {
          ctrl.risk_weight = Math.round(payload.riskWeight);
          synced = true;
        }
        if (typeof payload.criticality === "string" && payload.criticality.trim()) {
          ctrl.criticality = payload.criticality.trim().toUpperCase();
          synced = true;
        }
        if (typeof payload.owner === "string" && payload.owner.trim()) {
          ctrl.owner = payload.owner.trim();
          synced = true;
        }
      }
    } else if (item.entity_type === "POLICY") {
      const pol = (store.policies || []).find((p) => p.id === item.entity_id);
      if (pol) {
        if (typeof payload.status === "string" && payload.status.trim()) {
          pol.status = payload.status.trim().toUpperCase();
          synced = true;
        }
        if (typeof payload.version === "string" && payload.version.trim()) {
          pol.version = payload.version.trim();
          synced = true;
        }
        if (typeof payload.reviewDate === "string" && payload.reviewDate.trim()) {
          pol.review_date = payload.reviewDate.trim();
          synced = true;
        }
      }
    } else if (item.entity_type === "MAPPING") {
      const mapping = store.frameworkMappings.find((m) => m.id === item.entity_id);
      if (mapping) {
        mapping.mapping_status = "APPROVED";
        mapping.checker_username = session.username;
        mapping.checker_notes = item.checker_comment;
        mapping.checked_at = item.decided_at;
        synced = true;
      }
    } else if (item.entity_type === "FINDING") {
      const finding = (store.findings || []).find((f) => f.id === item.entity_id);
      if (finding) {
        if (typeof payload.status === "string" && payload.status.trim()) {
          finding.status = payload.status.trim().toUpperCase();
          synced = true;
        }
        if (typeof payload.verificationStatus === "string" && payload.verificationStatus.trim()) {
          const vs = payload.verificationStatus.trim().toUpperCase();
          if (vs === "PENDING" || vs === "SUBMITTED" || vs === "VERIFIED" || vs === "REOPENED") {
            finding.verification_status = vs;
            finding.verified_by = session.username;
            synced = true;
          }
        }
      }
    } else if (item.entity_type === "NBE_REQUIREMENT") {
      const nbeReq = (store.nbeRequirements || []).find((r) => r.id === item.entity_id);
      if (nbeReq) {
        if (typeof payload.complianceStatus === "string" && payload.complianceStatus.trim()) {
          nbeReq.compliance_status = payload.complianceStatus.trim().toUpperCase() as typeof nbeReq.compliance_status;
          synced = true;
        }
        if (typeof payload.attestationStatus === "string" && payload.attestationStatus.trim()) {
          nbeReq.attestation_status = payload.attestationStatus.trim().toUpperCase() as typeof nbeReq.attestation_status;
          synced = true;
        }
      }
    }
  } else if (decision === "APPROVED" && item.entity_type === "MAPPING") {
    const mapping = store.frameworkMappings.find((m) => m.id === item.entity_id);
    if (mapping && mapping.mapping_status === "PENDING_APPROVAL") {
      mapping.mapping_status = "APPROVED";
      mapping.checker_username = session.username;
      mapping.checker_notes = item.checker_comment;
      mapping.checked_at = item.decided_at;
      synced = true;
    }
  } else if (decision === "REJECTED" && item.entity_type === "MAPPING") {
    const mapping = store.frameworkMappings.find((m) => m.id === item.entity_id);
    if (mapping && mapping.mapping_status === "PENDING_APPROVAL") {
      mapping.mapping_status = "REJECTED";
      mapping.checker_username = session.username;
      mapping.checker_notes = item.checker_comment;
      mapping.checked_at = item.decided_at;
      synced = true;
    }
  }

  item.synced_to_source = synced;

  // Record audit trail for traceability across modules
  if (item.entity_type === "RISK") {
    appendRiskAuditLog({
      risk_id: item.entity_id,
      risk_code: item.entity_code,
      risk_title: item.entity_title,
      event_type: "DETAILS_UPDATE",
      field_label: `Approval ${decision}${synced ? " (Synced)" : ""}`,
      old_value: "PENDING",
      new_value: `${decision} — ${item.action_summary}`,
      changed_by: session.username,
      actor_role: session.role,
      reason: item.checker_comment,
    });
  } else {
    store.controlAuditLogs.unshift({
      id: nextId(),
      control_id: item.entity_type === "CONTROL" ? item.entity_id : 0,
      control_code: item.entity_code,
      control_title: item.entity_title,
      event_type: "DETAILS_UPDATE",
      field_label: `${item.entity_type} Approval${synced ? " (Synced)" : ""}`,
      old_value: "PENDING",
      new_value: `${decision} — ${item.action_summary}`,
      changed_by: session.username,
      actor_role: session.role,
      reason: item.checker_comment,
      created_at: new Date().toISOString(),
    });
  }

  return NextResponse.json(item);
}
