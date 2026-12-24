import { NextRequest, NextResponse } from "next/server";
import { getStore, nextId, parseSpreadsheetRows, requireRoles } from "@/lib/grc-store";

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can import infrastructure controls."
  );
  if (session instanceof NextResponse) return session;
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "bad_request", message: "CSV or XLSX file is required" }, { status: 400 });
  }
  const lower = file.name.toLowerCase();
  if (!lower.endsWith(".csv") && !lower.endsWith(".xlsx")) {
    return NextResponse.json(
      { error: "bad_request", message: "Only .csv and .xlsx files are supported" },
      { status: 400 }
    );
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const rows = parseSpreadsheetRows(file.name, buffer);
  const store = getStore();
  const domainByCode = new Map(store.infraDomains.map((d) => [d.code.toUpperCase(), d]));

  let importedRows = 0;
  let rejectedRows = 0;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const domainCode = (r[0] || "").trim().toUpperCase();
    const controlRef = (r[1] || "").trim().toUpperCase();
    const title = (r[2] || "").trim();
    const pillar = (r[3] || "RELIABILITY").trim().toUpperCase();
    const criticality = (r[4] || "HIGH").trim().toUpperCase();
    const guidance = (r[5] || "").trim();

    if (i === 0 && (domainCode === "DOMAIN" || domainCode === "DOMAIN_CODE" || controlRef === "CONTROL_REF")) {
      continue;
    }
    const dom = domainByCode.get(domainCode);
    if (!dom || !controlRef || !title) {
      rejectedRows += 1;
      continue;
    }
    const existing = store.infraControls.find((c) => c.control_ref.toUpperCase() === controlRef);
    if (existing) {
      existing.domain_id = dom.id;
      existing.domain_code = dom.code;
      existing.title = title;
      existing.pillar = pillar || "RELIABILITY";
      existing.criticality = criticality || "HIGH";
      existing.guidance = guidance || existing.guidance;
    } else {
      const created = {
        id: nextId(),
        domain_id: dom.id,
        domain_code: dom.code,
        control_ref: controlRef,
        title,
        pillar: pillar || "RELIABILITY",
        criticality: criticality || "HIGH",
        guidance: guidance || null,
      };
      store.infraControls.push(created);
      for (const a of store.infraAssessments) {
        store.infraResponses.push({
          id: nextId(),
          assessment_id: a.id,
          control_id: created.id,
          answer: "UNANSWERED",
          evidence_note: null,
          gap: null,
          recommendation: null,
          owner: a.assessor || "Head of IT Infrastructure",
          target_date: null,
          status: "OPEN",
        });
      }
    }
    importedRows += 1;
  }

  for (const d of store.infraDomains) {
    d.control_count = store.infraControls.filter((c) => c.domain_id === d.id).length;
  }

  return NextResponse.json({ filename: file.name, importedRows, rejectedRows }, { status: 201 });
}
