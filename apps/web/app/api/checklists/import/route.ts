import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, parseXlsxChecklist } from "@/lib/grc-store";

export async function POST(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  try {
    const form = await req.formData();
    const file = form.get("file");
    const name = String(form.get("name") || "Checklist Template").trim();
    const importedBy = String(form.get("importedBy") || auth || "system").trim();

    if (!(file instanceof File) || file.size === 0 || file.size > 10485760) {
      return NextResponse.json(
        { error: "bad_request", message: "Empty file or upload exceeds configured limit" },
        { status: 400 }
      );
    }
    const filename = file.name || "checklist.xlsx";
    if (!filename.toLowerCase().endsWith(".xlsx")) {
      return NextResponse.json(
        { error: "bad_request", message: "Only .xlsx workbooks are accepted" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { rows, rejected } = parseXlsxChecklist(buffer);
    const templateId = nextId();
    const batchId = nextId();
    getStore().checklistTemplates.unshift({
      id: templateId,
      name: name || filename.replace(/\.xlsx$/i, ""),
      source_filename: filename,
      created_by: importedBy,
      created_at: new Date().toISOString(),
      item_count: rows.length,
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
