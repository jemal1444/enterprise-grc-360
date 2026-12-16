import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  return NextResponse.json({
    imported: store.nbeChecklistImported,
    filename: store.nbeChecklistFilename,
    importedAt: store.nbeChecklistImportedAt,
    requirements: store.nbeRequirements,
    examRequests: store.nbeExamRequests,
    submissions: store.nbeSubmissions,
  });
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers cannot create NBE audit requirements or submission packs."
  );
  if (session instanceof NextResponse) return session;
  const auth = session.username;
  const store = getStore();
  const body = await req.json();
  const kind = String(body?.kind || "requirement");

  if (kind === "examRequest") {
    const subject = String(body?.subject || "").trim();
    if (!subject) {
      return NextResponse.json({ error: "bad_request", message: "Request subject is required" }, { status: 400 });
    }
    const id = nextId();
    const created = {
      id,
      request_code: String(body?.requestCode || `NBE-EX-${String(id).slice(-3)}`),
      subject,
      examiner_ref: String(body?.examinerRef || "NBE Supervision"),
      requested_date: String(body?.requestedDate || new Date().toISOString().slice(0, 10)),
      due_date: String(body?.dueDate || ""),
      owner: String(body?.owner || auth),
      status: (String(body?.status || "OPEN").toUpperCase() as "OPEN" | "PREPARING" | "SUBMITTED" | "CLOSED"),
      response_summary: String(body?.responseSummary || ""),
    };
    store.nbeExamRequests.unshift(created);
    return NextResponse.json(created, { status: 201 });
  }

  if (kind === "submission") {
    const title = String(body?.title || "").trim();
    if (!title) {
      return NextResponse.json({ error: "bad_request", message: "Submission title is required" }, { status: 400 });
    }
    const id = nextId();
    const packType = (["SUBMISSION_PACK", "CORRESPONDENCE", "PERIODIC_ATTESTATION"].includes(
      String(body?.packType || "").toUpperCase()
    )
      ? String(body.packType).toUpperCase()
      : "SUBMISSION_PACK") as "SUBMISSION_PACK" | "CORRESPONDENCE" | "PERIODIC_ATTESTATION";
    const status = (["DRAFT", "READY", "SUBMITTED", "ATTESTED"].includes(
      String(body?.status || "").toUpperCase()
    )
      ? String(body.status).toUpperCase()
      : "DRAFT") as "DRAFT" | "READY" | "SUBMITTED" | "ATTESTED";
    const created = {
      id,
      pack_code: String(body?.packCode || `NBE-SUB-${String(id).slice(-3)}`),
      title,
      period: String(body?.period || "Q4 2026"),
      pack_type: packType,
      status,
      submitted_by: auth,
      submitted_at: status === "SUBMITTED" || status === "ATTESTED" ? new Date().toISOString() : null,
      notes: String(body?.notes || ""),
    };
    store.nbeSubmissions.unshift(created);
    return NextResponse.json(created, { status: 201 });
  }

  const clauseRef = String(body?.clauseRef || "").trim();
  const requirementText = String(body?.requirementText || "").trim();
  if (!clauseRef || !requirementText) {
    return NextResponse.json(
      { error: "bad_request", message: "Clause reference and requirement text are required" },
      { status: 400 }
    );
  }
  const created = {
    id: nextId(),
    clause_ref: clauseRef,
    directive_name: String(body?.directiveName || "NBE Approved Checklist"),
    category: String(body?.category || "Regulatory Compliance"),
    requirement_text: requirementText,
    mapped_policy: String(body?.mappedPolicy || ""),
    mapped_control: String(body?.mappedControl || ""),
    applicability: "UNASSESSED" as const,
    compliance_status: "UNASSESSED" as const,
    gap_classification: "NONE" as const,
    management_response: "",
    evidence_version: "v1.0",
    exam_request_ref: String(body?.examRequestRef || ""),
    attestation_status: "PENDING" as const,
    updated_at: new Date().toISOString(),
  };
  store.nbeRequirements.unshift(created);
  store.nbeChecklistImported = true;
  if (!store.nbeChecklistFilename) store.nbeChecklistFilename = "Manual NBE Register";
  if (!store.nbeChecklistImportedAt) store.nbeChecklistImportedAt = new Date().toISOString();
  return NextResponse.json(created, { status: 201 });
}
