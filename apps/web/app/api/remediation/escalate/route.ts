import { NextRequest, NextResponse } from "next/server";
import { getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    [
      "GRC_ADMIN",
      "INTERNAL_AUDITOR",
      "IT_RISK_MANAGER",
      "IS_SECURITY_OFFICER",
      "COMPLIANCE_OFFICER",
      "IT_CONTROL_OWNER",
    ],
    "Only authorized GRC or IT assurance roles can escalate gaps to remediation findings."
  );
  if (session instanceof NextResponse) return session;

  const body = await req.json().catch(() => ({}));
  const sourceType = String(body?.sourceType || "").toUpperCase();
  const sourceId = Number(body?.sourceId);

  if (
    sourceType !== "NBE_GAP" &&
    sourceType !== "SHARIAH_RULING" &&
    sourceType !== "PURIFICATION" &&
    sourceType !== "IT_GRC_RECORD"
  ) {
    return NextResponse.json(
      { error: "bad_request", message: "Valid sourceType (NBE_GAP | SHARIAH_RULING | PURIFICATION | IT_GRC_RECORD) is required." },
      { status: 400 }
    );
  }
  if (!Number.isFinite(sourceId)) {
    return NextResponse.json(
      { error: "bad_request", message: "Valid numeric sourceId is required." },
      { status: 400 }
    );
  }

  const store = getStore();
  let refCode = "";
  let title = "";
  let description = "";
  let severity = "HIGH";
  let owner = "Compliance & Risk Lead";
  let moduleLabel = "NBE Audit";
  let rootCauseLabel =
    sourceType === "NBE_GAP" ? "Regulatory compliance gap" : "Shariah governance review item";

  if (sourceType === "NBE_GAP") {
    const reqItem = store.nbeRequirements.find((r) => r.id === sourceId);
    if (!reqItem) {
      return NextResponse.json({ error: "not_found", message: "NBE requirement not found." }, { status: 404 });
    }
    refCode = `FND-NBE-${reqItem.clause_ref.replaceAll(/[^A-Za-z0-9]/g, "")}`.slice(0, 28);
    title = `NBE Gap: ${reqItem.directive_name} (${reqItem.clause_ref})`;
    description = reqItem.management_response || reqItem.requirement_text;
    severity =
      reqItem.gap_classification === "CRITICAL"
        ? "CRITICAL"
        : reqItem.compliance_status === "NON_COMPLIANT" || reqItem.gap_classification === "MAJOR"
        ? "HIGH"
        : "MEDIUM";
    owner = "Regulatory Compliance Lead";
    moduleLabel = "NBE Audit Checklist";
  } else if (sourceType === "SHARIAH_RULING") {
    const ruling = (store.shariahRulings || []).find((s) => s.id === sourceId);
    if (!ruling) {
      return NextResponse.json({ error: "not_found", message: "Shariah ruling not found." }, { status: 404 });
    }
    refCode = `FND-SH-${ruling.ruling_code.replaceAll(/[^A-Za-z0-9]/g, "")}`.slice(0, 28);
    title = `Shariah Governance Action: ${ruling.title}`;
    description = ruling.ruling_summary || `Follow-up remediation required for ${ruling.ruling_code} (${ruling.contract_type}).`;
    severity = "HIGH";
    owner = ruling.ssb_scholar_chair || "Shariah Compliance Officer";
    moduleLabel = "Policy Management";
  } else if (sourceType === "PURIFICATION") {
    const pur = (store.purificationLedger || []).find((p) => p.id === sourceId);
    if (!pur) {
      return NextResponse.json({ error: "not_found", message: "Purification entry not found." }, { status: 404 });
    }
    refCode = `FND-PUR-${pur.entry_code.replaceAll(/[^A-Za-z0-9]/g, "")}`.slice(0, 28);
    title = `Purification Disbursement Required (${pur.entry_code})`;
    description = `Non-Shariah compliant income of ${pur.currency || "ETB"} ${Number(pur.amount_etb || 0).toLocaleString()} requires charity transfer to ${pur.charity_account}.`;
    severity = "HIGH";
    owner = "IFB Finance & Shariah Committee";
    moduleLabel = "Policy Management";
  } else {
    const rawRef = String(body?.refCode || `ITG-${sourceId}`).replaceAll(/[^A-Za-z0-9-]/g, "");
    const collectionLabel = String(body?.collectionLabel || "IT GRC").trim();
    const rawTitle = String(body?.title || `IT GRC Gap ${rawRef}`).trim();
    refCode = `FND-IT-${rawRef}`.slice(0, 32).toUpperCase();
    title = `${collectionLabel}: ${rawTitle}`.slice(0, 180);
    description = String(
      body?.description || `Escalated directly from ${collectionLabel} register (${rawRef}) for CAPA remediation and independent audit closure.`
    );
    const sevInput = String(body?.severity || "HIGH").toUpperCase();
    severity = ["CRITICAL", "HIGH", "MEDIUM", "LOW"].includes(sevInput) ? sevInput : "HIGH";
    owner = String(body?.owner || "IT Control Owner").trim();
    moduleLabel = "IT Audit & Remediation";
    rootCauseLabel = `Technology GRC exception escalated from ${collectionLabel}`;
  }

  // Idempotent guard — don't duplicate active finding
  const existing = store.findings.find((f) => f.finding_code === refCode);
  if (existing) {
    return NextResponse.json({
      alreadyExists: true,
      finding: existing,
      message: `Remediation finding ${existing.finding_code} already exists.`,
    });
  }

  const dueDate =
    typeof body?.dueDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)
      ? body.dueDate
      : new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
  const finding = {
    id: nextId(),
    finding_code: refCode,
    title,
    description,
    severity,
    root_cause: rootCauseLabel,
    recommendation: "Complete remediation evidence, owner sign-off, and independent audit verification.",
    engagement_id: null,
    status: "OPEN",
    owner,
    due_date: dueDate,
    management_response: null,
    action_plan: "Assigned to owner for remediation evidence upload and verification.",
    escalated: true,
    verification_status: "PENDING" as const,
    verified_by: null,
    reopen_reason: null,
    created_at: new Date().toISOString(),
  };
  store.findings.unshift(finding);

  store.workItems.unshift({
    id: nextId(),
    module: moduleLabel,
    title: `Remediate ${refCode}: ${title}`,
    description,
    status: "OPEN",
    priority: severity,
    owner,
    dueDate,
    createdAt: new Date().toISOString(),
  });

  store.approvalRequests.unshift({
    id: nextId(),
    entity_type: "CONTROL",
    entity_id: finding.id,
    entity_code: refCode,
    entity_title: title,
    action_summary: `Review escalated ${sourceType.replaceAll("_", " ")} remediation plan`,
    proposed_change: `Escalated by ${session.username} into Audit Findings with due date ${dueDate}.`,
    maker_username: session.username,
    maker_role: session.role,
    checker_username: null,
    checker_role: null,
    checker_comment: null,
    status: "PENDING",
    due_date: dueDate,
    created_at: new Date().toISOString(),
    decided_at: null,
  });

  return NextResponse.json({ alreadyExists: false, finding, dueDate }, { status: 201 });
}
