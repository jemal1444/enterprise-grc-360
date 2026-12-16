import { NextRequest, NextResponse } from "next/server";
import { getStore, nextId, parseSpreadsheetRows, parseXlsxChecklist, requireRoles } from "@/lib/grc-store";

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers cannot import audit checklists."
  );
  if (session instanceof NextResponse) return session;
  const auth = session.username;
  try {
    const form = await req.formData();
    const file = form.get("file");
    const name = String(form.get("name") || "Checklist Template").trim();
    const importedBy = String(form.get("importedBy") || auth || "system").trim();
    const rawEngagementId = form.get("engagementId");

    if (!(file instanceof File) || file.size === 0 || file.size > 10485760) {
      return NextResponse.json(
        { error: "bad_request", message: "Empty file or upload exceeds configured limit" },
        { status: 400 }
      );
    }
    const filename = file.name || "checklist.xlsx";
    const lower = filename.toLowerCase();
    if (!lower.endsWith(".xlsx") && !lower.endsWith(".csv")) {
      return NextResponse.json(
        { error: "bad_request", message: "Only .xlsx or .csv workbooks are accepted" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const store = getStore();
    let rows: Array<{ ref: string | null; question: string; expectedEvidence: string | null; controlId: number | null }> = [];
    let rejected = 0;

    if (lower.endsWith(".xlsx")) {
      const parsed = parseXlsxChecklist(buffer);
      rows = parsed.rows;
      rejected = parsed.rejected;
    } else {
      const table = parseSpreadsheetRows(filename, buffer);
      table.slice(1).forEach((cols) => {
        const ref = (cols[0] || "").trim() || null;
        const question = (cols[1] || "").trim();
        const expectedEvidence = (cols[2] || "").trim() || null;
        const ctrl = (cols[3] || "").trim();
        if (!question) {
          if (ref || expectedEvidence) rejected += 1;
          return;
        }
        let controlId: number | null = null;
        if (ctrl && Number.isInteger(Number(ctrl)) && store.controls.some((c) => c.id === Number(ctrl))) {
          controlId = Number(ctrl);
        }
        rows.push({ ref, question, expectedEvidence, controlId });
      });
    }

    const templateId = nextId();
    const batchId = nextId();
    const now = new Date().toISOString();
    const engagementId =
      rawEngagementId && Number.isFinite(Number(rawEngagementId))
        ? Number(rawEngagementId)
        : store.engagements[0]?.id ?? null;

    store.checklistTemplates.unshift({
      id: templateId,
      name: name || filename.replace(/\.(xlsx|csv)$/i, ""),
      source_filename: filename,
      created_by: importedBy,
      created_at: now,
      item_count: rows.length,
      status: "IN_PROGRESS",
      engagement_id: engagementId,
      completed_at: null,
      reviewed_by: null,
    });
    rows.forEach((row, index) => {
      store.checklistItems.push({
        id: nextId(),
        template_id: templateId,
        item_ref: row.ref,
        question: row.question,
        expected_evidence: row.expectedEvidence,
        control_id: row.controlId,
        sort_order: index,
        result: "PENDING",
        auditor_comment: null,
        tested_by: null,
        tested_at: null,
      });
    });

    return NextResponse.json(
      {
        batchId,
        templateId,
        filename,
        importedRows: rows.length,
        rejectedRows: rejected,
        message: "Checklist import completed; review mapping before assigning it to an audit engagement.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "bad_request", message: "Checklist import failed" },
      { status: 400 }
    );
  }
}
