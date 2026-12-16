import { NextRequest, NextResponse } from "next/server";
import { getStore, nextId, parseSpreadsheetRows, requireRoles } from "@/lib/grc-store";

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers cannot import NBE audit checklists."
  );
  if (session instanceof NextResponse) return session;
  try {
    const form = await req.formData();
    const file = form.get("file");
    const directiveName = String(form.get("directiveName") || "NBE Regulatory Audit Checklist").trim();

    if (!(file instanceof File) || file.size === 0 || file.size > 10485760) {
      return NextResponse.json(
        { error: "bad_request", message: "Empty file or upload exceeds configured limit" },
        { status: 400 }
      );
    }

    const filename = file.name || "nbe-checklist.csv";
    const lower = filename.toLowerCase();
    if (!lower.endsWith(".csv") && !lower.endsWith(".xlsx")) {
      return NextResponse.json(
        { error: "bad_request", message: "Only .xlsx or .csv NBE checklist files are accepted" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const table = parseSpreadsheetRows(filename, buffer);
    if (table.length < 2) {
      return NextResponse.json(
        { error: "bad_request", message: "Checklist file must include a header row and at least one requirement row" },
        { status: 400 }
      );
    }

    const store = getStore();
    const now = new Date().toISOString();
    const imported: typeof store.nbeRequirements = [];
    let rejected = 0;

    table.slice(1).forEach((cols) => {
      const clauseRef = (cols[0] || "").trim();
      const requirementText = (cols[1] || "").trim();
      if (!clauseRef || !requirementText) {
        rejected += 1;
        return;
      }
      const category = (cols[2] || "Regulatory Supervision").trim();
      const mappedPolicy = (cols[3] || "").trim();
      const mappedControl = (cols[4] || "").trim();
      const rawApp = (cols[5] || "UNASSESSED").trim().toUpperCase();
      const applicability = (["APPLICABLE", "PARTIAL", "NOT_APPLICABLE", "UNASSESSED"].includes(rawApp)
        ? rawApp
        : "UNASSESSED") as "APPLICABLE" | "PARTIAL" | "NOT_APPLICABLE" | "UNASSESSED";

      const rawStatus = (cols[6] || "UNASSESSED").trim().toUpperCase();
      const compliance_status = (["COMPLIANT", "PARTIALLY_COMPLIANT", "NON_COMPLIANT", "UNASSESSED"].includes(
        rawStatus
      )
        ? rawStatus
        : "UNASSESSED") as "COMPLIANT" | "PARTIALLY_COMPLIANT" | "NON_COMPLIANT" | "UNASSESSED";

      imported.push({
        id: nextId(),
        clause_ref: clauseRef,
        directive_name: directiveName,
        category,
        requirement_text: requirementText,
        mapped_policy: mappedPolicy,
        mapped_control: mappedControl,
        applicability,
        compliance_status,
        gap_classification: "NONE",
        management_response: "",
        evidence_version: "v1.0",
        exam_request_ref: "",
        attestation_status: "PENDING",
        updated_at: now,
      });
    });

    if (!imported.length) {
      return NextResponse.json(
        { error: "bad_request", message: "No valid requirement rows found (expected Clause Ref in col A and Requirement in col B)" },
        { status: 400 }
      );
    }

    store.nbeRequirements = [...imported, ...store.nbeRequirements];
    store.nbeChecklistImported = true;
    store.nbeChecklistFilename = filename;
    store.nbeChecklistImportedAt = now;

    return NextResponse.json(
      {
        importedRows: imported.length,
        rejectedRows: rejected,
        filename,
        importedAt: now,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "bad_request", message: "Failed to parse NBE checklist workbook" },
      { status: 400 }
    );
  }
}
