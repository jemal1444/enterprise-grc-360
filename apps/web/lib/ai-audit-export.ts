import {
  buildXlsxWorkbook,
  pdfSanitize,
  triggerDownload,
  truncateText,
  wrapText,
  type XlsxCellInput,
} from "@/lib/risk-export";

export interface AiAuditReportFindingRow {
  no: number;
  findingCode: string;
  title: string;
  findingStatement: string;
  criteria: string;
  scopeAreaCode?: string;
  iso42001Clauses?: string[];
  nbeRequirements?: string[];
  iso27001Refs?: string[];
  linkedControlRefs?: string[];
  threat: string;
  vulnerability: string;
  impact: string;
  severity: string;
  recommendation: string;
  managementResponse: string;
  actionPlan: string;
  owner: string;
  dueDate: string;
  status: string;
}

export interface AiAuditReportControlRow {
  itemRef: string;
  scopeCode: string;
  scopeLabel: string;
  isoRef: string;
  question: string;
  expectedEvidence: string;
  result: string;
  auditorComment: string;
  testedBy: string;
}

export interface AiAuditReportExportContext {
  assessmentCode: string;
  title: string;
  subtitle: string;
  editionLabel: string;
  preparedBy: string;
  audience: string;
  assessmentPeriod: string;
  auditeeUnits: string;
  methodology: string;
  engagementStatus: string;
  overallRating: string;
  generatedAt: string;
  findingFilterLabel: string;
  executiveBackground: readonly string[];
  methodologySummary: readonly string[];
  introduction: readonly string[];
  executiveSummaryIntro: readonly string[];
  executiveKeyGaps: readonly string[];
  acknowledgement: string;
  standards: readonly string[];
  scopeIntro: string;
  scopeHighlights: ReadonlyArray<{ pillar: string; areas: string; summary: string }>;
  scopeAreas: ReadonlyArray<{ code: string; title: string; description: string }>;
  objectiveIntro: string;
  objectives: readonly string[];
  objectiveTargets: ReadonlyArray<{
    id: string;
    pillarLabel: string;
    targetArea: string;
    statement: string;
    benchmarkRef: string;
    expectedOutcome: string;
    linkedControlsSummary?: string;
  }>;
  findings: AiAuditReportFindingRow[];
  controls: AiAuditReportControlRow[];
  checklistStats: {
    total: number;
    pass: number;
    fail: number;
    na: number;
    pending: number;
    complianceRate: number;
    evaluatedPct: number;
  };
}

function slugToken(val: string): string {
  return val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "report";
}

function resultXlsxStyle(result: string): number {
  const norm = result.toUpperCase();
  if (norm === "FAIL") return 3;
  if (norm === "PENDING") return 4;
  if (norm === "N/A") return 5;
  return 6;
}

function severityXlsxStyle(severity: string): number {
  const norm = severity.toUpperCase();
  if (norm === "CRITICAL" || norm === "HIGH") return 3;
  if (norm === "MEDIUM") return 4;
  return 6;
}

function statusXlsxStyle(status: string): number {
  const norm = status.toUpperCase();
  if (norm === "VERIFIED" || norm === "CLOSED" || norm === "COMPLETED") return 6;
  if (norm === "SUBMITTED_FOR_VERIFICATION" || norm === "IN_PROGRESS" || norm === "REPORTING") {
    return 5;
  }
  return 4;
}

/* -------------------------------------------------------------------------- */
/* Dedicated AI IS Audit Assessment Control Multi-Sheet Excel (.xlsx) Export  */
/* -------------------------------------------------------------------------- */

export function exportAiAuditReportExcel(
  ctx: AiAuditReportExportContext,
  dateStamp: string
) {
  const highCount = ctx.findings.filter((f) =>
    ["CRITICAL", "HIGH"].includes(f.severity.toUpperCase())
  ).length;
  const medCount = ctx.findings.filter(
    (f) => f.severity.toUpperCase() === "MEDIUM"
  ).length;
  const openCount = ctx.findings.filter(
    (f) => !["VERIFIED", "CLOSED"].includes(f.status.toUpperCase())
  ).length;

  // Sheet 1: Executive & Methodology
  const execRows: XlsxCellInput[][] = [
    [{ value: `${ctx.assessmentCode} — ${ctx.title}`, style: 2 }],
    [
      `${ctx.editionLabel} | Generated: ${ctx.generatedAt} | Scope Filter: ${ctx.findingFilterLabel}`,
    ],
    [],
    [
      { value: "Assessment Profile", style: 1 },
      { value: "Value", style: 1 },
      { value: "Assurance Summary KPI", style: 1 },
      { value: "Metric Value", style: 1 },
    ],
    [
      "Assessment Code",
      ctx.assessmentCode,
      "Findings Included in Export",
      `${ctx.findings.length} (${highCount} High/Critical, ${medCount} Medium)`,
    ],
    [
      "Prepared By",
      ctx.preparedBy,
      "Open / Pending Verification Findings",
      openCount,
    ],
    [
      "Target Audience",
      ctx.audience,
      "Applicable Control Compliance Rate",
      `${ctx.checklistStats.complianceRate}% (${ctx.checklistStats.pass} Pass / ${ctx.checklistStats.fail} Fail)`,
    ],
    [
      "Assessment Period",
      ctx.assessmentPeriod,
      "Checklist Evaluation Breakdown",
      `${ctx.checklistStats.total} Controls (${ctx.checklistStats.pass} Pass, ${ctx.checklistStats.fail} Fail, ${ctx.checklistStats.na} N/A, ${ctx.checklistStats.pending} Pending)`,
    ],
    [
      "Auditee Units",
      ctx.auditeeUnits,
      "Auditable AI Control Areas",
      `${ctx.scopeAreas.length} Areas (AI-01 to AI-12)`,
    ],
    [
      "Engagement Status / Opinion",
      `${ctx.engagementStatus} | ${ctx.overallRating}`,
      "Audit Methodology",
      ctx.methodology,
    ],
    [],
    [{ value: "1. Executive Background", style: 2 }],
    [{ value: "Section", style: 1 }, { value: "Narrative & Context", style: 1 }],
    ...ctx.executiveBackground.map((p, idx) => [`Background ${idx + 1}`, p]),
    [],
    [{ value: "2. Section I — Introduction (Preliminary IS Audit Report)", style: 2 }],
    [{ value: "Paragraph", style: 1 }, { value: "Preliminary Report Narrative", style: 1 }],
    ...ctx.introduction.map((p, idx) => [`Introduction ${idx + 1}`, p]),
    [],
    [{ value: "3. Risk-Based Internal Audit (RBIA) Methodology & Standards", style: 2 }],
    [{ value: "Methodology Element", style: 1 }, { value: "Description", style: 1 }],
    ...ctx.methodologySummary.map((p, idx) => [`Methodology ${idx + 1}`, p]),
    ["Applicable Standards & Criteria", ctx.standards.join(" | ")],
    [],
    [{ value: "4. Scope Coverage Pillars (4-Pillar Architecture)", style: 2 }],
    [
      { value: "Governance Pillar", style: 1 },
      { value: "Control Areas", style: 1 },
      { value: "Coverage Focus", style: 1 },
    ],
    ...ctx.scopeHighlights.map((h) => [h.pillar, h.areas, h.summary]),
    [],
    [{ value: "5. Executive Summary & Preliminary Assessment Gaps", style: 2 }],
    ...ctx.executiveSummaryIntro.map((p, idx) => [`Executive Summary ${idx + 1}`, p]),
    [{ value: "Gap #", style: 1 }, { value: "Key Preliminary Gap Identified", style: 1 }],
    ...ctx.executiveKeyGaps.map((g, idx) => [
      { value: `Gap #${idx + 1}`, style: 3 },
      g,
    ]),
    ["Stakeholder Acknowledgement", { value: ctx.acknowledgement, style: 6 }],
  ];

  // Sheet 2: Scope & Objectives
  const scopeRows: XlsxCellInput[][] = [
    [{ value: "Section III — Scope of the Assessment (12 Auditable AI Control Areas)", style: 2 }],
    [ctx.scopeIntro],
    [],
    [
      { value: "Area Code", style: 1 },
      { value: "Auditable AI Control Area", style: 1 },
      { value: "Scope & Examination Focus", style: 1 },
    ],
    ...ctx.scopeAreas.map((a) => [a.code, a.title, a.description]),
    [],
    [{ value: "Section II — Detailed Audit Objectives Checklist (11 Assurance Targets)", style: 2 }],
    [ctx.objectiveIntro],
    [],
    [
      { value: "Objective ID", style: 1 },
      { value: "Pillar", style: 1 },
      { value: "Target Area", style: 1 },
      { value: "Audit Objective Statement", style: 1 },
      { value: "Standards / Regulatory Benchmark", style: 1 },
      { value: "Expected Target Outcome", style: 1 },
      { value: "Linked Controls & Status", style: 1 },
    ],
    ...ctx.objectiveTargets.map((o) => [
      o.id,
      o.pillarLabel,
      o.targetArea,
      o.statement,
      o.benchmarkRef,
      o.expectedOutcome,
      o.linkedControlsSummary || "-",
    ]),
  ];

  // Sheet 3: Finding Criteria
  const criteriaRows: XlsxCellInput[][] = [
    [
      {
        value: `Finding Criteria Analysis (${ctx.findings.length} Findings — Scope: ${ctx.findingFilterLabel})`,
        style: 2,
      },
    ],
    [],
    [
      { value: "No.", style: 1 },
      { value: "Finding Code", style: 1 },
      { value: "Finding Statement", style: 1 },
      { value: "Criteria (ISO/IEC 42001:2023 / NBE / Policy)", style: 1 },
      { value: "Threat", style: 1 },
      { value: "Vulnerability", style: 1 },
      { value: "Impact", style: 1 },
      { value: "Risk Level", style: 1 },
      { value: "Status", style: 1 },
    ],
    ...ctx.findings.map((f) => [
      f.no,
      f.findingCode,
      f.findingStatement,
      f.criteria,
      f.threat,
      f.vulnerability,
      f.impact,
      { value: f.severity, style: severityXlsxStyle(f.severity) },
      { value: f.status, style: statusXlsxStyle(f.status) },
    ]),
  ];

  // Sheet 4: Recommendations & CAPA
  const recRows: XlsxCellInput[][] = [
    [
      {
        value: `Recommendation & Management CAPA Roadmap (${ctx.findings.length} Actions)`,
        style: 2,
      },
    ],
    [],
    [
      { value: "No.", style: 1 },
      { value: "Finding Code", style: 1 },
      { value: "Risk Level", style: 1 },
      { value: "Audit Recommendation", style: 1 },
      { value: "Management Response", style: 1 },
      { value: "CAPA Action Plan", style: 1 },
      { value: "Action Owner", style: 1 },
      { value: "Target Due Date", style: 1 },
      { value: "Status", style: 1 },
    ],
    ...ctx.findings.map((f) => [
      f.no,
      f.findingCode,
      { value: f.severity, style: severityXlsxStyle(f.severity) },
      f.recommendation,
      f.managementResponse,
      f.actionPlan,
      f.owner,
      f.dueDate,
      { value: f.status, style: statusXlsxStyle(f.status) },
    ]),
  ];

  // Sheet 5: Control Checklist
  const checklistRows: XlsxCellInput[][] = [
    [
      {
        value: `AI Control Compliance Checklist (${ctx.checklistStats.complianceRate}% Applicable Compliance)`,
        style: 2,
      },
    ],
    [],
    [
      { value: "Control Ref", style: 1 },
      { value: "Scope Area", style: 1 },
      { value: "ISO / NBE Reference", style: 1 },
      { value: "Control Requirement", style: 1 },
      { value: "Expected Evidence", style: 1 },
      { value: "Result", style: 1 },
      { value: "Auditor Observation", style: 1 },
      { value: "Tested By", style: 1 },
    ],
    ...ctx.controls.map((c) => [
      c.itemRef,
      `${c.scopeCode} — ${c.scopeLabel}`,
      c.isoRef,
      c.question,
      c.expectedEvidence,
      { value: c.result, style: resultXlsxStyle(c.result) },
      c.auditorComment,
      c.testedBy,
    ]),
  ];

  // Sheet 6: ISO 42001 & NBE Compliance Mapping
  const mappingRows: XlsxCellInput[][] = [
    [
      {
        value: `ISO/IEC 42001:2023 & NBE Regulatory Compliance Mapping (${ctx.findings.length} Findings)`,
        style: 2,
      },
    ],
    [],
    [
      { value: "Finding Code", style: 1 },
      { value: "Scope Area", style: 1 },
      { value: "AI Audit Finding", style: 1 },
      { value: "ISO/IEC 42001:2023 Clauses", style: 1 },
      { value: "NBE Regulatory Requirements", style: 1 },
      { value: "ISO/IEC 27001/27002", style: 1 },
      { value: "Linked Controls", style: 1 },
      { value: "Risk Level", style: 1 },
    ],
    ...ctx.findings.map((f) => [
      f.findingCode,
      f.scopeAreaCode || "-",
      f.findingStatement,
      (f.iso42001Clauses || [f.criteria]).join(" | "),
      (f.nbeRequirements || ["NBE Information Security & IT Risk Directives"]).join(" | "),
      (f.iso27001Refs || ["ISO/IEC 27001 / 27002"]).join(" | "),
      (f.linkedControlRefs || []).join(", ") || "-",
      { value: f.severity, style: severityXlsxStyle(f.severity) },
    ]),
  ];

  const bytes = buildXlsxWorkbook([
    {
      name: "Executive & Methodology",
      rows: execRows,
      colWidths: [34, 62, 34, 48],
    },
    {
      name: "Scope & Objectives",
      rows: scopeRows,
      colWidths: [16, 24, 34, 48, 36, 44, 30],
    },
    {
      name: "Finding Criteria",
      rows: criteriaRows,
      colWidths: [8, 18, 44, 42, 34, 34, 34, 14, 18],
    },
    {
      name: "Recommendations & CAPA",
      rows: recRows,
      colWidths: [8, 18, 14, 48, 42, 46, 26, 15, 20],
    },
    {
      name: "Control Checklist",
      rows: checklistRows,
      colWidths: [14, 30, 32, 46, 38, 12, 46, 20],
    },
    {
      name: "Compliance Mapping",
      rows: mappingRows,
      colWidths: [16, 12, 44, 38, 42, 30, 22, 14],
    },
  ]);

  triggerDownload(
    new Blob([bytes.buffer as ArrayBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `${ctx.assessmentCode}-ai-audit-report-${slugToken(ctx.editionLabel)}-${dateStamp}.xlsx`
  );
}

/* -------------------------------------------------------------------------- */
/* Dedicated AI IS Audit Assessment Control PDF 1.4 Generator                 */
/* -------------------------------------------------------------------------- */

function riskPdfColors(level: string): { fill: string; border: string; text: string } {
  const norm = level.toUpperCase();
  if (norm === "CRITICAL" || norm === "HIGH" || norm === "FAIL" || norm === "COMPLIANCE") {
    return { fill: "1.00 0.89 0.90", border: "0.95 0.72 0.75", text: "0.70 0.14 0.22" };
  }
  if (norm === "MEDIUM" || norm === "PENDING" || norm === "READINESS") {
    return { fill: "1.00 0.94 0.85", border: "0.96 0.80 0.62", text: "0.70 0.34 0.08" };
  }
  if (norm === "N/A" || norm === "GOVERNANCE") {
    return { fill: "0.93 0.95 0.98", border: "0.80 0.86 0.94", text: "0.18 0.31 0.48" };
  }
  return { fill: "0.91 0.97 0.94", border: "0.76 0.91 0.83", text: "0.08 0.45 0.31" };
}

type PdfTableCol = { label: string; width: number; maxChars: number };
type PdfTableRow = {
  cells: string[];
  badgeCol?: number;
  badgeValue?: string;
};

const PDF_W = 842;
const PDF_H = 595;
const PDF_M = 32;
const PDF_CW = PDF_W - PDF_M * 2; // 778pt content width
const PDF_BOTTOM_MIN = 44;

function pdfDrawText(
  buf: string[],
  text: string,
  x: number,
  y: number,
  size: number,
  bold = false,
  rgb = "0.10 0.16 0.26"
) {
  buf.push(
    `BT /${bold ? "F2" : "F1"} ${size} Tf ${rgb} rg ${x.toFixed(1)} ${y.toFixed(1)} Td (${pdfSanitize(text)}) Tj ET`
  );
}

function pdfDrawPageTopHeader(buf: string[], sectionTitle: string, subtitle: string) {
  pdfDrawText(buf, sectionTitle, PDF_M, PDF_H - 36, 12.5, true, "0.09 0.18 0.29");
  pdfDrawText(
    buf,
    truncateText(subtitle, 134),
    PDF_M,
    PDF_H - 51,
    8.2,
    false,
    "0.39 0.46 0.55"
  );
  buf.push(`0.86 0.90 0.94 RG 0.7 w ${PDF_M} ${PDF_H - 58} ${PDF_CW} 0 re S`);
}

function pdfRenderPaginatedTable(
  pages: string[],
  sectionTitle: string,
  sectionSubtitle: string,
  cols: PdfTableCol[],
  rows: PdfTableRow[],
  emptyText: string
) {
  let buf: string[] = [];
  let cursorY = 0;

  const startPage = (cont: boolean) => {
    buf = [];
    pdfDrawPageTopHeader(
      buf,
      cont ? `${sectionTitle} (Continued)` : sectionTitle,
      sectionSubtitle
    );
    const headerY = PDF_H - 84;
    buf.push(`0.09 0.18 0.29 rg ${PDF_M} ${headerY} ${PDF_CW} 22 re f`);
    let cx = PDF_M + 6;
    cols.forEach((col) => {
      pdfDrawText(buf, col.label, cx, headerY + 7.5, 7.8, true, "1 1 1");
      cx += col.width;
    });
    cursorY = headerY;
  };

  startPage(false);

  if (rows.length === 0) {
    pdfDrawText(buf, emptyText, PDF_M + 10, cursorY - 24, 9, false, "0.42 0.49 0.58");
    pages.push(buf.join("\n"));
    return;
  }

  rows.forEach((row, rIdx) => {
    const wrappedCols = row.cells.map((txt, cIdx) =>
      wrapText(txt || "-", cols[cIdx].maxChars, 8)
    );
    const maxLines = Math.max(1, ...wrappedCols.map((w) => w.length));
    const rowH = Math.max(24, maxLines * 9.5 + 10);

    if (cursorY - rowH < PDF_BOTTOM_MIN) {
      pages.push(buf.join("\n"));
      startPage(true);
    }

    const ry = cursorY - rowH;
    const bg = rIdx % 2 === 0 ? "1 1 1" : "0.97 0.98 0.99";
    buf.push(`${bg} rg 0.87 0.90 0.94 RG 0.5 w ${PDF_M} ${ry.toFixed(1)} ${PDF_CW} ${rowH.toFixed(1)} re B`);

    let rx = PDF_M + 6;
    wrappedCols.forEach((lines, cIdx) => {
      if (row.badgeCol === cIdx && row.badgeValue) {
        const bc = riskPdfColors(row.badgeValue);
        const badgeW = Math.min(cols[cIdx].width - 10, 60);
        buf.push(
          `${bc.fill} rg ${bc.border} RG 0.7 w ${rx.toFixed(1)} ${(ry + rowH - 19).toFixed(1)} ${badgeW.toFixed(1)} 13 re B`
        );
        pdfDrawText(buf, truncateText(row.badgeValue, 12), rx + 5, ry + rowH - 15.5, 7.0, true, bc.text);
      } else {
        lines.forEach((ln, li) => {
          pdfDrawText(
            buf,
            ln,
            rx,
            ry + rowH - 12 - li * 9.5,
            7.2,
            cIdx === 0 && li === 0,
            cIdx === 0 ? "0.09 0.18 0.29" : "0.21 0.28 0.37"
          );
        });
      }
      rx += cols[cIdx].width;
    });

    cursorY = ry;
  });

  pages.push(buf.join("\n"));
}

function pdfFinalizeAndDownload(pages: string[], footerLabel: string, filename: string) {
  const totalPages = pages.length;
  for (let i = 0; i < totalPages; i++) {
    pages[i] += `\nBT /F1 7.8 Tf 0.48 0.54 0.62 rg ${PDF_M}.0 20.0 Td (${pdfSanitize(
      footerLabel
    )}) Tj ET`;
    pages[i] += `\nBT /F1 7.8 Tf 0.48 0.54 0.62 rg ${(PDF_W - PDF_M - 58).toFixed(1)} 20.0 Td (Page ${i + 1} of ${totalPages}) Tj ET`;
  }

  const objects: string[] = [];
  const pageObjIds: number[] = [];
  const nextObjId = () => objects.length + 1;

  objects.push("");
  objects.push("");
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");

  for (const stream of pages) {
    const contentId = nextObjId();
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pageId = nextObjId();
    pageObjIds.push(pageId);
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PDF_W} ${PDF_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`
    );
  }

  objects[0] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[1] = `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjIds.length} >>`;

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  objects.forEach((body, idx) => {
    offsets.push(pdf.length);
    pdf += `${idx + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  triggerDownload(new Blob([pdf], { type: "application/pdf" }), filename);
}

export function exportAiAuditReportPdf(
  ctx: AiAuditReportExportContext,
  dateStamp: string,
  customFilename?: string
) {
  const H = PDF_H;
  const M = PDF_M;
  const CW = PDF_CW;
  const pages: string[] = [];
  const drawText = pdfDrawText;
  const drawPageTopHeader = pdfDrawPageTopHeader;

  // ----- PAGE 1: Executive Banner, KPIs, Executive Background, RBIA Methodology & 4 Pillars -----
  const p1: string[] = [];
  p1.push(`0.09 0.18 0.29 rg ${M} ${H - 88} ${CW} 58 re f`);
  p1.push(`0.14 0.62 0.57 rg ${M} ${H - 91} ${CW} 3 re f`);
  drawText(
    p1,
    `${ctx.assessmentCode} | ${ctx.editionLabel.toUpperCase()}`,
    M + 14,
    H - 46,
    8.5,
    true,
    "0.58 0.90 0.85"
  );
  drawText(p1, truncateText(ctx.title, 95), M + 14, H - 64, 13.5, true, "1 1 1");
  drawText(
    p1,
    truncateText(
      `Prepared By: ${ctx.preparedBy}  |  Audience: ${ctx.audience}  |  Period: ${ctx.assessmentPeriod}  |  Generated: ${ctx.generatedAt}`,
      138
    ),
    M + 14,
    H - 79,
    7.8,
    false,
    "0.84 0.89 0.95"
  );

  // 4 Summary KPI cards
  const highCount = ctx.findings.filter((f) =>
    ["CRITICAL", "HIGH"].includes(f.severity.toUpperCase())
  ).length;
  const medCount = ctx.findings.filter(
    (f) => f.severity.toUpperCase() === "MEDIUM"
  ).length;

  const kpis = [
    {
      label: "FINDINGS IN SCOPE",
      value: `${ctx.findings.length} / 10`,
      sub: `${highCount} High · ${medCount} Medium (${ctx.findingFilterLabel})`,
      accent: "0.83 0.29 0.35",
    },
    {
      label: "CONTROL COMPLIANCE",
      value: `${ctx.checklistStats.complianceRate}%`,
      sub: `${ctx.checklistStats.pass} Pass · ${ctx.checklistStats.fail} Fail · ${ctx.checklistStats.na} N/A`,
      accent: "0.14 0.62 0.57",
    },
    {
      label: "AUDITABLE AI SCOPE",
      value: `${ctx.scopeAreas.length} Control Areas`,
      sub: "AI-01 through AI-12 (FY 2026/2027)",
      accent: "0.26 0.52 0.84",
    },
    {
      label: "ENGAGEMENT OPINION",
      value: truncateText(ctx.overallRating, 20),
      sub: `Status: ${ctx.engagementStatus} | RBIA`,
      accent: "0.89 0.48 0.21",
    },
  ];
  const kpiGap = 10;
  const kpiW = (CW - kpiGap * 3) / 4;
  const kpiY = H - 150;
  kpis.forEach((k, idx) => {
    const kx = M + idx * (kpiW + kpiGap);
    p1.push(`0.98 0.99 1.00 rg 0.87 0.90 0.94 RG 0.8 w ${kx.toFixed(1)} ${kpiY} ${kpiW.toFixed(1)} 50 re B`);
    p1.push(`${k.accent} rg ${kx.toFixed(1)} ${kpiY + 47} ${kpiW.toFixed(1)} 3 re f`);
    drawText(p1, k.label, kx + 9, kpiY + 35, 7.5, true, "0.41 0.48 0.57");
    drawText(p1, k.value, kx + 9, kpiY + 19, 12, true, "0.09 0.18 0.29");
    drawText(p1, truncateText(k.sub, 38), kx + 9, kpiY + 6, 7.2, false, "0.45 0.52 0.60");
  });

  // Two columns: Executive Background (left) & RBIA Methodology (right)
  const twoGap = 14;
  const halfW = (CW - twoGap) / 2;
  const rightX = M + halfW + twoGap;
  const boxTop = H - 166;
  const boxH = 190;

  // Left card: Executive Background
  p1.push(`0.99 0.99 1.00 rg 0.86 0.90 0.94 RG 0.8 w ${M} ${boxTop - boxH} ${halfW} ${boxH} re B`);
  p1.push(`0.09 0.18 0.29 rg ${M} ${boxTop - 22} ${halfW} 22 re f`);
  drawText(p1, "1. EXECUTIVE BACKGROUND & MANDATE", M + 10, boxTop - 15, 8.8, true, "1 1 1");
  let bgY = boxTop - 38;
  ctx.executiveBackground.forEach((para) => {
    const lines = wrapText(para, 76, 6);
    lines.forEach((ln) => {
      drawText(p1, ln, M + 10, bgY, 8.1, false, "0.20 0.27 0.36");
      bgY -= 11;
    });
    bgY -= 5;
  });
  drawText(
    p1,
    truncateText(`Auditee Units: ${ctx.auditeeUnits}`, 74),
    M + 10,
    boxTop - boxH + 10,
    7.6,
    true,
    "0.12 0.27 0.43"
  );

  // Right card: RBIA Methodology & Standards
  p1.push(`0.99 0.99 1.00 rg 0.86 0.90 0.94 RG 0.8 w ${rightX} ${boxTop - boxH} ${halfW} ${boxH} re B`);
  p1.push(`0.14 0.62 0.57 rg ${rightX} ${boxTop - 22} ${halfW} 22 re f`);
  drawText(p1, "2. RBIA METHODOLOGY & ASSURANCE BENCHMARKS", rightX + 10, boxTop - 15, 8.8, true, "1 1 1");
  let methY = boxTop - 38;
  ctx.methodologySummary.forEach((para) => {
    const lines = wrapText(para, 76, 6);
    lines.forEach((ln) => {
      drawText(p1, ln, rightX + 10, methY, 8.1, false, "0.20 0.27 0.36");
      methY -= 11;
    });
    methY -= 5;
  });
  drawText(
    p1,
    truncateText(`Standards: ${ctx.standards.slice(0, 3).join(" | ")}`, 76),
    rightX + 10,
    boxTop - boxH + 10,
    7.4,
    true,
    "0.08 0.42 0.36"
  );

  // Bottom of Page 1: 4 Coverage Pillars
  const pilTitleY = boxTop - boxH - 18;
  drawText(p1, "3. GOVERNANCE & SCOPE COVERAGE PILLARS (AI-01 TO AI-12)", M, pilTitleY, 9.5, true, "0.09 0.18 0.29");
  const pilY = 52;
  const pilH = pilTitleY - pilY - 8;
  const pilGap = 10;
  const pilW = (CW - pilGap * 3) / 4;
  ctx.scopeHighlights.slice(0, 4).forEach((item, idx) => {
    const px = M + idx * (pilW + pilGap);
    p1.push(`0.97 0.98 0.99 rg 0.86 0.90 0.94 RG 0.8 w ${px.toFixed(1)} ${pilY} ${pilW.toFixed(1)} ${pilH.toFixed(1)} re B`);
    p1.push(`0.14 0.62 0.57 rg ${px.toFixed(1)} ${(pilY + pilH - 3).toFixed(1)} ${pilW.toFixed(1)} 3 re f`);
    drawText(p1, truncateText(item.pillar, 32), px + 8, pilY + pilH - 16, 8.2, true, "0.09 0.18 0.29");
    drawText(p1, `Areas: ${item.areas}`, px + 8, pilY + pilH - 28, 7.5, true, "0.08 0.47 0.36");
    wrapText(item.summary, 35, 6).forEach((ln, li) => {
      drawText(p1, ln, px + 8, pilY + pilH - 42 - li * 10.5, 7.5, false, "0.28 0.36 0.46");
    });
  });

  pages.push(p1.join("\n"));

  // ----- PAGE 2: Section I. Introduction & Section II. Objective Statement & 11 Targets -----
  const pIntro: string[] = [];
  drawPageTopHeader(
    pIntro,
    "Section I. Introduction & Section II. Audit Assessment Objectives",
    `${ctx.assessmentCode} | ${ctx.editionLabel} | Approved 2026/2027 Financial Year Internal Audit Plan`
  );
  let yi = H - 76;
  drawText(pIntro, "I. INTRODUCTION", M, yi, 9.2, true, "0.09 0.18 0.29");
  yi -= 14;
  ctx.introduction.forEach((para) => {
    wrapText(para, 152, 5).forEach((ln) => {
      drawText(pIntro, ln, M, yi, 7.9, false, "0.19 0.26 0.36");
      yi -= 10.2;
    });
    yi -= 4;
  });

  yi -= 6;
  drawText(pIntro, "II. OBJECTIVE OF THE IS AUDIT ASSESSMENT", M, yi, 9.2, true, "0.09 0.18 0.29");
  yi -= 13;
  wrapText(ctx.objectiveIntro, 152, 4).forEach((ln) => {
    drawText(pIntro, ln, M, yi, 7.9, false, "0.19 0.26 0.36");
    yi -= 10.2;
  });
  yi -= 6;

  // 11 Objectives in 2 balanced columns
  const objBoxTop = yi;
  const objBoxH = Math.max(130, objBoxTop - 44);
  pIntro.push(
    `0.98 0.99 1.00 rg 0.86 0.90 0.94 RG 0.8 w ${M} ${objBoxTop - objBoxH} ${CW} ${objBoxH} re B`
  );
  drawText(
    pIntro,
    `SPECIFIC ASSESSMENT OBJECTIVES CHECKLIST (${ctx.objectives.length} TARGETS)`,
    M + 10,
    objBoxTop - 15,
    8.4,
    true,
    "0.08 0.42 0.36"
  );
  const objColW = (CW - 30) / 2;
  ctx.objectives.slice(0, 12).forEach((objText, idx) => {
    const col = idx < 6 ? 0 : 1;
    const row = idx % 6;
    const ox = M + 10 + col * (objColW + 10);
    const oy = objBoxTop - 30 - row * 24;
    if (oy > objBoxTop - objBoxH + 10) {
      const lines = wrapText(`${idx + 1}. ${objText}`, 73, 2);
      lines.forEach((ln, li) => {
        drawText(pIntro, ln, ox, oy - li * 9.5, 7.3, li === 0, "0.18 0.25 0.35");
      });
    }
  });
  pages.push(pIntro.join("\n"));

  // ----- PAGE 3: Executive Summary, 10 Preliminary Gaps & 12 Scope Areas -----
  const p2: string[] = [];
  drawPageTopHeader(
    p2,
    "4. Executive Summary, Key Preliminary Gaps & Scope Architecture",
    `${ctx.assessmentCode} | ${ctx.editionLabel} | Risk-Based Internal Audit (RBIA)`
  );

  let y2 = H - 76;
  ctx.executiveSummaryIntro.forEach((para) => {
    wrapText(para, 152, 4).forEach((ln) => {
      drawText(p2, ln, M, y2, 8.1, false, "0.19 0.26 0.36");
      y2 -= 10.5;
    });
    y2 -= 3;
  });

  // 10 Key Gaps box (2 columns of 5)
  const gapBoxTop = y2 - 4;
  const gapBoxH = 148;
  p2.push(`1.00 0.97 0.97 rg 0.93 0.74 0.77 RG 0.8 w ${M} ${gapBoxTop - gapBoxH} ${CW} ${gapBoxH} re B`);
  drawText(
    p2,
    `KEY PRELIMINARY ASSESSMENT GAPS IDENTIFIED (${ctx.executiveKeyGaps.length})`,
    M + 10,
    gapBoxTop - 15,
    8.5,
    true,
    "0.62 0.08 0.22"
  );
  const gapColW = (CW - 30) / 2;
  ctx.executiveKeyGaps.slice(0, 10).forEach((gap, idx) => {
    const col = idx < 5 ? 0 : 1;
    const row = idx % 5;
    const gx = M + 10 + col * (gapColW + 10);
    const gy = gapBoxTop - 30 - row * 23;
    const lines = wrapText(`#${idx + 1}. ${gap}`, 72, 2);
    lines.forEach((ln, li) => {
      drawText(p2, ln, gx, gy - li * 9.5, 7.3, li === 0, "0.24 0.16 0.20");
    });
  });

  // Acknowledgement strip
  const ackY = gapBoxTop - gapBoxH - 26;
  p2.push(`0.94 0.99 0.96 rg 0.65 0.90 0.78 RG 0.8 w ${M} ${ackY} ${CW} 20 re B`);
  drawText(p2, truncateText(ctx.acknowledgement, 145), M + 10, ackY + 7, 7.8, true, "0.06 0.37 0.27");

  // 12 Scope Areas (2 columns x 6 rows)
  const scopeTitleY = ackY - 18;
  drawText(p2, "5. SCOPE OF THE ASSESSMENT (AI-01 TO AI-12)", M, scopeTitleY, 9.5, true, "0.09 0.18 0.29");
  const scGap = 10;
  const scW = (CW - scGap) / 2;
  const scRowH = 31;
  ctx.scopeAreas.slice(0, 12).forEach((area, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = M + col * (scW + scGap);
    const sy = scopeTitleY - 10 - (row + 1) * scRowH - row * 3;
    const bg = row % 2 === 0 ? "0.98 0.99 1.00" : "1 1 1";
    p2.push(`${bg} rg 0.87 0.90 0.94 RG 0.6 w ${sx.toFixed(1)} ${sy.toFixed(1)} ${scW.toFixed(1)} ${scRowH} re B`);
    drawText(p2, `${area.code} | ${truncateText(area.title, 48)}`, sx + 7, sy + scRowH - 11, 7.8, true, "0.09 0.18 0.29");
    drawText(p2, truncateText(area.description, 88), sx + 7, sy + 6, 7.0, false, "0.33 0.41 0.50");
  });

  pages.push(p2.join("\n"));

  // ----- PAGES 4+: Section II Detailed Objectives Checklist Table (OBJ-01 to OBJ-11) -----
  pdfRenderPaginatedTable(
    pages,
    `3B. Detailed Objectives Checklist — Compliance, Governance & Employee Awareness (${ctx.objectiveTargets.length} Targets)`,
    `Mapping assessment targets to Governance, Compliance, Employee Awareness & Readiness pillars and live control status`,
    [
      { label: "TARGET", width: 58, maxChars: 10 },
      { label: "PILLAR", width: 92, maxChars: 18 },
      { label: "TARGET AREA & AUDIT OBJECTIVE", width: 230, maxChars: 50 },
      { label: "EXPECTED TARGET OUTCOME", width: 168, maxChars: 36 },
      { label: "BENCHMARK REFERENCE", width: 132, maxChars: 28 },
      { label: "CONTROLS", width: 98, maxChars: 20 },
    ],
    ctx.objectiveTargets.map((o) => ({
      cells: [
        o.id,
        o.pillarLabel.toUpperCase(),
        `${o.targetArea}: ${o.statement}`,
        o.expectedOutcome,
        o.benchmarkRef,
        o.linkedControlsSummary || "-",
      ],
      badgeCol: 1,
      badgeValue: o.pillarLabel.toUpperCase(),
    })),
    "No assessment objectives defined."
  );

  // ----- PAGES 5+: Finding Criteria Analysis Table -----
  pdfRenderPaginatedTable(
    pages,
    `6. Finding Criteria Analysis Table (${ctx.findings.length} Findings)`,
    `Criteria: ISO/IEC 42001:2023, ISO/IEC 27001/27002 & NBE Directives | Filter: ${ctx.findingFilterLabel}`,
    [
      { label: "NO. / CODE", width: 72, maxChars: 14 },
      { label: "FINDING STATEMENT", width: 148, maxChars: 31 },
      { label: "CRITERIA (ISO/IEC 42001:2023)", width: 140, maxChars: 30 },
      { label: "THREAT", width: 118, maxChars: 25 },
      { label: "VULNERABILITY", width: 120, maxChars: 25 },
      { label: "IMPACT", width: 122, maxChars: 26 },
      { label: "RISK", width: 58, maxChars: 10 },
    ],
    ctx.findings.map((f) => ({
      cells: [
        `#${f.no} ${f.findingCode}`,
        f.findingStatement,
        f.criteria,
        f.threat,
        f.vulnerability,
        f.impact,
        f.severity.toUpperCase(),
      ],
      badgeCol: 6,
      badgeValue: f.severity.toUpperCase(),
    })),
    "No findings match the active report scope filter."
  );

  // ----- PAGES 5B+: ISO/IEC 42001 & NBE Regulatory Compliance Mapping -----
  pdfRenderPaginatedTable(
    pages,
    `6B. ISO/IEC 42001 & NBE Regulatory Compliance Mapping (${ctx.findings.length} Findings)`,
    `Direct traceability linking ISO/IEC 42001:2023 clauses, NBE mandates & ISO 27001/27002 to AI audit findings`,
    [
      { label: "CODE / SCOPE", width: 78, maxChars: 14 },
      { label: "AI AUDIT FINDING", width: 170, maxChars: 36 },
      { label: "ISO/IEC 42001:2023 CLAUSES", width: 168, maxChars: 36 },
      { label: "NBE REGULATORY MANDATES", width: 182, maxChars: 39 },
      { label: "ISO 27001 & CONTROLS", width: 122, maxChars: 26 },
      { label: "RISK", width: 58, maxChars: 10 },
    ],
    ctx.findings.map((f) => ({
      cells: [
        `${f.findingCode} (${f.scopeAreaCode || "AI"})`,
        f.findingStatement,
        (f.iso42001Clauses || [f.criteria]).join("; "),
        (f.nbeRequirements || ["NBE InfoSec & IT Risk Directives"]).join("; "),
        `${(f.iso27001Refs || []).join(", ")} | ${(f.linkedControlRefs || []).join(", ")}`,
        f.severity.toUpperCase(),
      ],
      badgeCol: 5,
      badgeValue: f.severity.toUpperCase(),
    })),
    "No compliance mapping records match the active filter."
  );

  // ----- PAGES 5+: Recommendation & Management CAPA Roadmap Table -----
  pdfRenderPaginatedTable(
    pages,
    `7. Recommendation & Management CAPA Roadmap (${ctx.findings.length} Actions)`,
    `Actionable remediation plan, management responses, responsible owners & target dates`,
    [
      { label: "CODE & RISK", width: 78, maxChars: 14 },
      { label: "AUDIT RECOMMENDATION", width: 192, maxChars: 42 },
      { label: "MANAGEMENT RESPONSE", width: 150, maxChars: 32 },
      { label: "CAPA ACTION PLAN", width: 165, maxChars: 36 },
      { label: "OWNER", width: 78, maxChars: 16 },
      { label: "TARGET DUE", width: 57, maxChars: 11 },
      { label: "STATUS", width: 58, maxChars: 11 },
    ],
    ctx.findings.map((f) => ({
      cells: [
        `${f.findingCode} (${f.severity.toUpperCase()})`,
        f.recommendation,
        f.managementResponse,
        f.actionPlan,
        f.owner,
        f.dueDate,
        f.status,
      ],
      badgeCol: 6,
      badgeValue: f.status,
    })),
    "No recommendations match the active report scope filter."
  );

  // ----- FINAL PAGE(S): Control Compliance Checklist Summary -----
  pdfRenderPaginatedTable(
    pages,
    `8. AI Control Compliance Checklist Summary (${ctx.controls.length} Controls)`,
    `Compliance Rate: ${ctx.checklistStats.complianceRate}% (${ctx.checklistStats.pass} Pass / ${ctx.checklistStats.fail} Fail / ${ctx.checklistStats.na} N/A / ${ctx.checklistStats.pending} Pending)`,
    [
      { label: "CONTROL REF", width: 66, maxChars: 12 },
      { label: "SCOPE & ISO BENCHMARK", width: 148, maxChars: 32 },
      { label: "CONTROL REQUIREMENT", width: 256, maxChars: 56 },
      { label: "RESULT", width: 58, maxChars: 10 },
      { label: "AUDITOR OBSERVATION", width: 250, maxChars: 55 },
    ],
    ctx.controls.map((c) => ({
      cells: [
        c.itemRef,
        `${c.scopeCode} ${c.scopeLabel} | ${c.isoRef}`,
        c.question,
        c.result,
        c.auditorComment,
      ],
      badgeCol: 3,
      badgeValue: c.result,
    })),
    "No control checklist records available."
  );

  pdfFinalizeAndDownload(
    pages,
    `Enterprise GRC 360 - ${ctx.assessmentCode} AI Usage, Awareness & Readiness IS Audit Control (${ctx.editionLabel})`,
    customFilename ||
      `${ctx.assessmentCode}-ai-audit-report-${slugToken(ctx.editionLabel)}-${dateStamp}.pdf`
  );
}

export function exportAiIntroObjectivesPdf(
  ctx: AiAuditReportExportContext,
  dateStamp: string,
  customFilename?: string
) {
  const H = PDF_H;
  const M = PDF_M;
  const CW = PDF_CW;
  const pages: string[] = [];

  // ----- PAGE 1: Header Banner, Assessment Metadata, Standards & Section I. Introduction -----
  const p1: string[] = [];
  p1.push(`0.09 0.18 0.29 rg ${M} ${H - 88} ${CW} 58 re f`);
  p1.push(`0.14 0.62 0.57 rg ${M} ${H - 91} ${CW} 3 re f`);
  pdfDrawText(
    p1,
    `${ctx.assessmentCode} | SECTION I (INTRODUCTION) & SECTION II (OBJECTIVES CHECKLIST)`,
    M + 14,
    H - 46,
    8.5,
    true,
    "0.58 0.90 0.85"
  );
  pdfDrawText(p1, truncateText(ctx.title, 95), M + 14, H - 64, 13.5, true, "1 1 1");
  pdfDrawText(
    p1,
    truncateText(
      `Prepared By: ${ctx.preparedBy}  |  Audience: ${ctx.audience}  |  Period: ${ctx.assessmentPeriod}  |  Generated: ${ctx.generatedAt}`,
      138
    ),
    M + 14,
    H - 79,
    7.8,
    false,
    "0.84 0.89 0.95"
  );

  // Applicable Standards & Methodology Strip
  const metaY = H - 134;
  p1.push(`0.97 0.98 1.00 rg 0.86 0.90 0.94 RG 0.8 w ${M} ${metaY} ${CW} 34 re B`);
  pdfDrawText(
    p1,
    truncateText(
      `Methodology: ${ctx.methodology}  |  Auditee Units: ${ctx.auditeeUnits}  |  Scope: ${ctx.scopeAreas.length} AI Control Areas (AI-01 to AI-12)`,
      138
    ),
    M + 10,
    metaY + 20,
    8.0,
    true,
    "0.09 0.18 0.29"
  );
  pdfDrawText(
    p1,
    truncateText(`Benchmarks & Standards: ${ctx.standards.join("  |  ")}`, 144),
    M + 10,
    metaY + 7,
    7.4,
    false,
    "0.24 0.35 0.48"
  );

  // Section I. Introduction Card
  const introBoxTop = metaY - 12;
  const introBoxH = introBoxTop - 48;
  p1.push(
    `0.99 0.99 1.00 rg 0.86 0.90 0.94 RG 0.8 w ${M} ${introBoxTop - introBoxH} ${CW} ${introBoxH} re B`
  );
  p1.push(`0.09 0.18 0.29 rg ${M} ${introBoxTop - 24} ${CW} 24 re f`);
  pdfDrawText(
    p1,
    "I. INTRODUCTION — CONTEXT, RBIA MANDATE & GOVERNANCE PURPOSE",
    M + 12,
    introBoxTop - 16,
    9.2,
    true,
    "1 1 1"
  );

  let yIntro = introBoxTop - 42;
  ctx.introduction.forEach((para, idx) => {
    const lines = wrapText(para, 140, 8);
    pdfDrawText(p1, `Paragraph ${idx + 1}`, M + 14, yIntro, 7.6, true, "0.08 0.47 0.36");
    yIntro -= 12;
    lines.forEach((ln) => {
      if (yIntro > introBoxTop - introBoxH + 22) {
        pdfDrawText(p1, ln, M + 14, yIntro, 8.8, false, "0.18 0.25 0.35");
        yIntro -= 12.2;
      }
    });
    yIntro -= 10;
  });

  pages.push(p1.join("\n"));

  // ----- PAGE 2: Section II. Objective Statement, 4 Pillar Cards & 11-Target Checklist -----
  const p2: string[] = [];
  pdfDrawPageTopHeader(
    p2,
    "II. Objective of the IS Audit Assessment & Assurance Targets",
    `${ctx.assessmentCode} | Compliance, Governance, Employee Awareness & Readiness Checklist (${ctx.objectiveTargets.length} Targets)`
  );

  let y2 = H - 78;
  wrapText(ctx.objectiveIntro, 150, 4).forEach((ln) => {
    pdfDrawText(p2, ln, M, y2, 8.4, false, "0.18 0.25 0.35");
    y2 -= 11.2;
  });

  // 4 Pillar Breakdown Cards
  const countByPillar = (labelPart: string) =>
    ctx.objectiveTargets.filter((o) =>
      o.pillarLabel.toUpperCase().includes(labelPart.toUpperCase())
    ).length;

  const pillarCards = [
    {
      label: "GOVERNANCE",
      count: `${countByPillar("GOV")} Targets`,
      sub: "AI Framework, RACI, Inventory & Approval Policy",
      accent: "0.24 0.34 0.72",
    },
    {
      label: "COMPLIANCE & SECURITY",
      count: `${countByPillar("COMP")} Targets`,
      sub: "Data Protection, 3rd-Party Clauses & NBE / ISO 42001",
      accent: "0.70 0.14 0.22",
    },
    {
      label: "EMPLOYEE AWARENESS",
      count: `${countByPillar("AWARE")} Targets`,
      sub: "Staff AI Literacy, Verification & Human Oversight",
      accent: "0.08 0.47 0.36",
    },
    {
      label: "READINESS & CONTROL RATE",
      count: `${countByPillar("READ")} Targets (${ctx.checklistStats.complianceRate}%)`,
      sub: `${ctx.checklistStats.pass} Pass · ${ctx.checklistStats.fail} Fail · ${ctx.checklistStats.na} N/A`,
      accent: "0.76 0.38 0.08",
    },
  ];
  const pCardGap = 10;
  const pCardW = (CW - pCardGap * 3) / 4;
  const pCardY = y2 - 54;
  pillarCards.forEach((card, idx) => {
    const cx = M + idx * (pCardW + pCardGap);
    p2.push(`0.98 0.99 1.00 rg 0.87 0.90 0.94 RG 0.8 w ${cx.toFixed(1)} ${pCardY} ${pCardW.toFixed(1)} 48 re B`);
    p2.push(`${card.accent} rg ${cx.toFixed(1)} ${pCardY + 45} ${pCardW.toFixed(1)} 3 re f`);
    pdfDrawText(p2, card.label, cx + 9, pCardY + 34, 7.4, true, "0.40 0.47 0.56");
    pdfDrawText(p2, card.count, cx + 9, pCardY + 18, 10.6, true, "0.09 0.18 0.29");
    pdfDrawText(p2, truncateText(card.sub, 38), cx + 9, pCardY + 6, 6.9, false, "0.44 0.51 0.60");
  });

  // 11 Specific Objectives Checklist Box
  const listTop = pCardY - 12;
  const listH = listTop - 44;
  p2.push(`0.98 0.99 1.00 rg 0.86 0.90 0.94 RG 0.8 w ${M} ${listTop - listH} ${CW} ${listH} re B`);
  pdfDrawText(
    p2,
    `SPECIFIC ASSESSMENT OBJECTIVES CHECKLIST (${ctx.objectives.length} VERBATIM TARGETS)`,
    M + 10,
    listTop - 16,
    8.6,
    true,
    "0.08 0.42 0.36"
  );
  const colW = (CW - 32) / 2;
  ctx.objectives.slice(0, 12).forEach((objText, idx) => {
    const col = idx < 6 ? 0 : 1;
    const row = idx % 6;
    const ox = M + 12 + col * (colW + 10);
    const oy = listTop - 36 - row * 48;
    if (oy > listTop - listH + 14) {
      const code = `OBJ-${String(idx + 1).padStart(2, "0")}`;
      pdfDrawText(p2, code, ox, oy, 7.5, true, "0.09 0.18 0.29");
      wrapText(objText, 64, 3).forEach((ln, li) => {
        pdfDrawText(p2, ln, ox + 38, oy - li * 10.2, 7.6, false, "0.20 0.27 0.36");
      });
    }
  });

  pages.push(p2.join("\n"));

  // ----- PAGE 3+: Detailed Objectives Target Matrix (OBJ-01 to OBJ-11) -----
  pdfRenderPaginatedTable(
    pages,
    `II-B. Detailed Objectives Target Matrix — Compliance, Governance & Awareness (${ctx.objectiveTargets.length} Targets)`,
    `Traceability of audit objectives to expected target outcomes, ISO/NBE benchmarks & live checklist controls`,
    [
      { label: "TARGET", width: 56, maxChars: 10 },
      { label: "PILLAR", width: 92, maxChars: 18 },
      { label: "TARGET AREA & AUDIT OBJECTIVE", width: 232, maxChars: 50 },
      { label: "EXPECTED TARGET OUTCOME", width: 168, maxChars: 36 },
      { label: "BENCHMARK REFERENCE", width: 132, maxChars: 28 },
      { label: "LINKED CONTROLS", width: 98, maxChars: 20 },
    ],
    ctx.objectiveTargets.map((o) => ({
      cells: [
        o.id,
        o.pillarLabel.toUpperCase(),
        `${o.targetArea}: ${o.statement}`,
        o.expectedOutcome,
        o.benchmarkRef,
        o.linkedControlsSummary || "-",
      ],
      badgeCol: 1,
      badgeValue: o.pillarLabel.toUpperCase(),
    })),
    "No assessment objectives defined."
  );

  pdfFinalizeAndDownload(
    pages,
    `Enterprise GRC 360 - ${ctx.assessmentCode} Introduction & Objectives Report (${ctx.editionLabel})`,
    customFilename ||
      `${ctx.assessmentCode}-introduction-objectives-${dateStamp}.pdf`
  );
}

/* -------------------------------------------------------------------------- */
/* Dedicated ISO/IEC 42001 Clause Mapping Matrix & Coverage Metrics Exports   */
/* -------------------------------------------------------------------------- */

export interface Iso42001ClauseExportRow {
  clauseId: string;
  clauseTitle: string;
  clauseGroup: "MANAGEMENT_CLAUSES" | "ANNEX_A_CONTROLS";
  mappingCategory: "GOVERNANCE_POLICY" | "DATA_THIRD_PARTY" | "RISK_AWARENESS";
  requirementSummary: string;
  findingCodes: string[];
  nbeAlignment: string[];
  iso27001Alignment: string[];
  linkedControlRefs: string[];
  targetEvidence: string;
}

export interface Iso42001FindingExportMeta {
  findingCode: string;
  title: string;
  severity: string;
  status: string;
  owner: string;
  scopeAreaCode: string;
  iso42001Clauses: string[];
  nbeRequirements: string[];
  iso27001Refs: string[];
  linkedControlRefs: string[];
}

export interface Iso42001ComplianceCoverageContext {
  assessmentCode: string;
  title: string;
  generatedAt: string;
  filterSummary: string;
  clauses: Iso42001ClauseExportRow[];
  findings: Iso42001FindingExportMeta[];
  controlStatusByRef: Map<string, { result: string; comment: string }>;
}

export interface Iso42001PerClauseCoverage {
  clauseId: string;
  openFindings: number;
  closedFindings: number;
  highestSeverity: string;
  controlPass: number;
  controlFail: number;
  controlNa: number;
  controlPending: number;
  clauseCoveragePct: number;
  clauseStatus: "REMEDIATED" | "OPEN_GAP" | "NO_FINDINGS";
}

export interface Iso42001CoverageMetricsSummary {
  totalClauses: number;
  managementClauses: number;
  annexAClauses: number;
  clausesWithOpenFindings: number;
  clausesFullyRemediated: number;
  clauseRemediationPct: number;
  uniqueControlsCount: number;
  controlPass: number;
  controlFail: number;
  controlNa: number;
  controlPending: number;
  controlCompliancePct: number;
  nbeAlignmentCount: number;
  iso27001AlignmentCount: number;
  totalFindingsMapped: number;
  openFindingsMapped: number;
  closedFindingsMapped: number;
  categoryBreakdown: Array<{
    key: "GOVERNANCE_POLICY" | "DATA_THIRD_PARTY" | "RISK_AWARENESS";
    label: string;
    clausesCount: number;
    findingsCount: number;
    openFindingsCount: number;
    controlPass: number;
    controlFail: number;
    controlCompliancePct: number;
  }>;
  perClauseById: Map<string, Iso42001PerClauseCoverage>;
}

function severityRank(sev: string): number {
  const s = sev.toUpperCase();
  if (s === "CRITICAL") return 4;
  if (s === "HIGH") return 3;
  if (s === "MEDIUM") return 2;
  return 1;
}

export function computeIso42001CoverageMetrics(
  ctx: Iso42001ComplianceCoverageContext
): Iso42001CoverageMetricsSummary {
  const findingByCode = new Map(ctx.findings.map((f) => [f.findingCode, f]));
  const perClauseById = new Map<string, Iso42001PerClauseCoverage>();

  const uniqueControls = new Set<string>();
  const uniqueNbe = new Set<string>();
  const uniqueIso27k = new Set<string>();
  const uniqueFindings = new Set<string>();

  let managementClauses = 0;
  let annexAClauses = 0;
  let clausesWithOpenFindings = 0;
  let clausesFullyRemediated = 0;

  for (const row of ctx.clauses) {
    if (row.clauseGroup === "MANAGEMENT_CLAUSES") managementClauses += 1;
    else annexAClauses += 1;

    row.nbeAlignment.forEach((n) => uniqueNbe.add(n));
    row.iso27001Alignment.forEach((i) => uniqueIso27k.add(i));

    let openFindings = 0;
    let closedFindings = 0;
    let highestRank = 0;
    let highestSeverity = "MEDIUM";

    for (const code of row.findingCodes) {
      uniqueFindings.add(code);
      const f = findingByCode.get(code);
      const st = (f?.status || "OPEN").toUpperCase();
      const sev = (f?.severity || "HIGH").toUpperCase();
      if (severityRank(sev) > highestRank) {
        highestRank = severityRank(sev);
        highestSeverity = sev;
      }
      if (st === "CLOSED" || st === "VERIFIED") {
        closedFindings += 1;
      } else {
        openFindings += 1;
      }
    }

    if (openFindings > 0) clausesWithOpenFindings += 1;
    else clausesFullyRemediated += 1;

    let controlPass = 0;
    let controlFail = 0;
    let controlNa = 0;
    let controlPending = 0;

    for (const ref of row.linkedControlRefs) {
      uniqueControls.add(ref);
      const res = (ctx.controlStatusByRef.get(ref)?.result || "PENDING").toUpperCase();
      if (res === "PASS") controlPass += 1;
      else if (res === "FAIL") controlFail += 1;
      else if (res === "N/A") controlNa += 1;
      else controlPending += 1;
    }

    const applicable = controlPass + controlFail;
    const clauseCoveragePct = applicable > 0 ? Math.round((controlPass / applicable) * 100) : 0;
    const clauseStatus: Iso42001PerClauseCoverage["clauseStatus"] =
      row.findingCodes.length === 0
        ? "NO_FINDINGS"
        : openFindings > 0
          ? "OPEN_GAP"
          : "REMEDIATED";

    perClauseById.set(row.clauseId, {
      clauseId: row.clauseId,
      openFindings,
      closedFindings,
      highestSeverity,
      controlPass,
      controlFail,
      controlNa,
      controlPending,
      clauseCoveragePct,
      clauseStatus,
    });
  }

  let controlPass = 0;
  let controlFail = 0;
  let controlNa = 0;
  let controlPending = 0;
  for (const ref of uniqueControls) {
    const res = (ctx.controlStatusByRef.get(ref)?.result || "PENDING").toUpperCase();
    if (res === "PASS") controlPass += 1;
    else if (res === "FAIL") controlFail += 1;
    else if (res === "N/A") controlNa += 1;
    else controlPending += 1;
  }

  const totalApplicable = controlPass + controlFail;
  const controlCompliancePct =
    totalApplicable > 0 ? Math.round((controlPass / totalApplicable) * 100) : 0;
  const totalClauses = ctx.clauses.length;
  const clauseRemediationPct =
    totalClauses > 0 ? Math.round((clausesFullyRemediated / totalClauses) * 100) : 0;

  let openFindingsMapped = 0;
  let closedFindingsMapped = 0;
  for (const code of uniqueFindings) {
    const st = (findingByCode.get(code)?.status || "OPEN").toUpperCase();
    if (st === "CLOSED" || st === "VERIFIED") closedFindingsMapped += 1;
    else openFindingsMapped += 1;
  }

  const categories: Array<{
    key: "GOVERNANCE_POLICY" | "DATA_THIRD_PARTY" | "RISK_AWARENESS";
    label: string;
  }> = [
    { key: "GOVERNANCE_POLICY", label: "Governance & Policy" },
    { key: "DATA_THIRD_PARTY", label: "Data Privacy & 3rd-Party AI" },
    { key: "RISK_AWARENESS", label: "Awareness, Risk & Readiness" },
  ];

  const categoryBreakdown = categories.map((cat) => {
    const catRows = ctx.clauses.filter((c) => c.mappingCategory === cat.key);
    const catFindings = new Set<string>();
    const catControls = new Set<string>();
    for (const r of catRows) {
      r.findingCodes.forEach((f) => catFindings.add(f));
      r.linkedControlRefs.forEach((c) => catControls.add(c));
    }
    let catOpen = 0;
    for (const fCode of catFindings) {
      const st = (findingByCode.get(fCode)?.status || "OPEN").toUpperCase();
      if (st !== "CLOSED" && st !== "VERIFIED") catOpen += 1;
    }
    let catPass = 0;
    let catFail = 0;
    for (const ref of catControls) {
      const res = (ctx.controlStatusByRef.get(ref)?.result || "PENDING").toUpperCase();
      if (res === "PASS") catPass += 1;
      else if (res === "FAIL") catFail += 1;
    }
    const denom = catPass + catFail;
    return {
      key: cat.key,
      label: cat.label,
      clausesCount: catRows.length,
      findingsCount: catFindings.size,
      openFindingsCount: catOpen,
      controlPass: catPass,
      controlFail: catFail,
      controlCompliancePct: denom > 0 ? Math.round((catPass / denom) * 100) : 0,
    };
  });

  return {
    totalClauses,
    managementClauses,
    annexAClauses,
    clausesWithOpenFindings,
    clausesFullyRemediated,
    clauseRemediationPct,
    uniqueControlsCount: uniqueControls.size,
    controlPass,
    controlFail,
    controlNa,
    controlPending,
    controlCompliancePct,
    nbeAlignmentCount: uniqueNbe.size,
    iso27001AlignmentCount: uniqueIso27k.size,
    totalFindingsMapped: uniqueFindings.size,
    openFindingsMapped,
    closedFindingsMapped,
    categoryBreakdown,
    perClauseById,
  };
}

export function exportIso42001ClauseMappingCsv(
  ctx: Iso42001ComplianceCoverageContext,
  dateStamp: string
) {
  const metrics = computeIso42001CoverageMetrics(ctx);
  const findingByCode = new Map(ctx.findings.map((f) => [f.findingCode, f]));
  const escapeCsv = (val: string | number) => `"${String(val).replaceAll('"', '""')}"`;

  const lines: string[] = [
    ["ISO/IEC 42001:2023 Clause Mapping & Compliance Coverage Metrics", ctx.assessmentCode]
      .map(escapeCsv)
      .join(","),
    ["Generated At", ctx.generatedAt, "Scope Filter", ctx.filterSummary].map(escapeCsv).join(","),
    "",
    ["Compliance Coverage Metric", "Value", "Detail"].map(escapeCsv).join(","),
    [
      "ISO/IEC 42001 Mapped Clauses",
      metrics.totalClauses,
      `${metrics.managementClauses} Management Clauses (4.1-8.3) | ${metrics.annexAClauses} Annex A Controls`,
    ]
      .map(escapeCsv)
      .join(","),
    [
      "Clause Remediation Rate",
      `${metrics.clauseRemediationPct}%`,
      `${metrics.clausesFullyRemediated} Remediated | ${metrics.clausesWithOpenFindings} Open Gaps`,
    ]
      .map(escapeCsv)
      .join(","),
    [
      "Control Verification Compliance Rate",
      `${metrics.controlCompliancePct}%`,
      `${metrics.controlPass} Pass | ${metrics.controlFail} Fail | ${metrics.controlNa} N/A | ${metrics.controlPending} Pending (${metrics.uniqueControlsCount} Unique Controls)`,
    ]
      .map(escapeCsv)
      .join(","),
    [
      "Cross-Framework Alignments",
      `${metrics.nbeAlignmentCount} NBE / ${metrics.iso27001AlignmentCount} ISO 27001`,
      `${metrics.openFindingsMapped} Open Findings | ${metrics.closedFindingsMapped} Closed Findings`,
    ]
      .map(escapeCsv)
      .join(","),
    "",
    [
      "ISO/IEC 42001 Clause",
      "Clause Group",
      "Clause Title",
      "Domain Category",
      "Requirement Summary",
      "Mapped AI Audit Findings",
      "Finding Severities & Statuses",
      "Clause Compliance Status",
      "Control Compliance %",
      "Linked Controls & Results",
      "NBE Directives",
      "ISO 27001/27002 Alignment",
      "Target Assurance Evidence",
    ]
      .map(escapeCsv)
      .join(","),
    ...ctx.clauses.map((r) => {
      const perClause = metrics.perClauseById.get(r.clauseId);
      const sevStatus = r.findingCodes
        .map((code) => {
          const f = findingByCode.get(code);
          return `${code}:${(f?.severity || "HIGH").toUpperCase()}/${f?.status || "OPEN"}`;
        })
        .join("; ");
      const ctlStatus = r.linkedControlRefs
        .map((ref) => `${ref}:${ctx.controlStatusByRef.get(ref)?.result || "PENDING"}`)
        .join("; ");
      return [
        r.clauseId,
        r.clauseGroup === "MANAGEMENT_CLAUSES" ? "Management System Clause" : "Annex A Control",
        r.clauseTitle,
        r.mappingCategory,
        r.requirementSummary,
        r.findingCodes.join("; "),
        sevStatus,
        perClause?.clauseStatus || "OPEN_GAP",
        `${perClause?.clauseCoveragePct ?? 0}%`,
        ctlStatus,
        r.nbeAlignment.join("; "),
        r.iso27001Alignment.join("; "),
        r.targetEvidence,
      ]
        .map(escapeCsv)
        .join(",");
    }),
  ];

  triggerDownload(
    new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" }),
    `iso-42001-clause-mapping-coverage-${dateStamp}.csv`
  );
}

export function exportIso42001ClauseMappingExcel(
  ctx: Iso42001ComplianceCoverageContext,
  dateStamp: string
) {
  const metrics = computeIso42001CoverageMetrics(ctx);

  const summaryRows: XlsxCellInput[][] = [
    [{ value: `${ctx.assessmentCode} — ISO/IEC 42001:2023 Clause Mapping & Compliance Coverage`, style: 2 }],
    [`Generated: ${ctx.generatedAt} | Filter Scope: ${ctx.filterSummary}`],
    [],
    [
      { value: "Coverage Metric", style: 1 },
      { value: "Value", style: 1 },
      { value: "Breakdown & Notes", style: 1 },
    ],
    [
      "ISO/IEC 42001 Mapped Clauses",
      metrics.totalClauses,
      `${metrics.managementClauses} Management System Clauses (4.1-8.3) | ${metrics.annexAClauses} Annex A Controls`,
    ],
    [
      "Clause Remediation Closure %",
      `${metrics.clauseRemediationPct}%`,
      `${metrics.clausesFullyRemediated} Fully Remediated | ${metrics.clausesWithOpenFindings} With Open Findings`,
    ],
    [
      "Applicable Control Compliance Rate",
      `${metrics.controlCompliancePct}%`,
      `${metrics.controlPass} Pass | ${metrics.controlFail} Fail | ${metrics.controlNa} N/A | ${metrics.controlPending} Pending (${metrics.uniqueControlsCount} Unique Controls)`,
    ],
    [
      "Mapped AI IS Audit Findings",
      metrics.totalFindingsMapped,
      `${metrics.openFindingsMapped} Open / Remediation Active | ${metrics.closedFindingsMapped} Closed / Verified`,
    ],
    [
      "Cross-Framework Regulatory Alignments",
      metrics.nbeAlignmentCount + metrics.iso27001AlignmentCount,
      `${metrics.nbeAlignmentCount} NBE Directives | ${metrics.iso27001AlignmentCount} ISO/IEC 27001/27002 Controls`,
    ],
    [],
    [{ value: "Compliance Coverage by Governance Domain", style: 2 }],
    [
      { value: "Domain Category", style: 1 },
      { value: "ISO Clauses", style: 1 },
      { value: "Mapped Findings", style: 1 },
      { value: "Open Findings", style: 1 },
      { value: "Controls Pass", style: 1 },
      { value: "Controls Fail", style: 1 },
      { value: "Control Compliance %", style: 1 },
    ],
    ...metrics.categoryBreakdown.map((cat) => [
      cat.label,
      cat.clausesCount,
      cat.findingsCount,
      cat.openFindingsCount,
      cat.controlPass,
      cat.controlFail,
      {
        value: `${cat.controlCompliancePct}%`,
        style: cat.controlCompliancePct >= 80 ? 6 : cat.controlCompliancePct >= 40 ? 4 : 3,
      },
    ]),
  ];

  const matrixRows: XlsxCellInput[][] = [
    [{ value: "ISO/IEC 42001:2023 Clause-to-Finding & Control Compliance Matrix", style: 2 }],
    [],
    [
      { value: "Clause ID", style: 1 },
      { value: "Clause Group", style: 1 },
      { value: "Clause Title", style: 1 },
      { value: "Domain Category", style: 1 },
      { value: "Requirement Summary", style: 1 },
      { value: "Mapped Findings", style: 1 },
      { value: "Open / Closed Findings", style: 1 },
      { value: "Clause Status", style: 1 },
      { value: "Linked Controls & Verification", style: 1 },
      { value: "Control Compliance %", style: 1 },
      { value: "NBE Directives Alignment", style: 1 },
      { value: "ISO 27001 / 27002 Alignment", style: 1 },
      { value: "Expected Assurance Evidence", style: 1 },
    ],
    ...ctx.clauses.map((r) => {
      const pc = metrics.perClauseById.get(r.clauseId);
      const ctlSummary = r.linkedControlRefs
        .map((ref) => `${ref} (${ctx.controlStatusByRef.get(ref)?.result || "PENDING"})`)
        .join("; ");
      const statusText =
        pc?.clauseStatus === "REMEDIATED"
          ? "REMEDIATED"
          : pc?.clauseStatus === "NO_FINDINGS"
            ? "COVERED"
            : "OPEN GAP";
      return [
        r.clauseId,
        r.clauseGroup === "MANAGEMENT_CLAUSES" ? "Management Clause" : "Annex A Control",
        r.clauseTitle,
        r.mappingCategory,
        r.requirementSummary,
        r.findingCodes.join("; "),
        `${pc?.openFindings ?? 0} Open / ${pc?.closedFindings ?? 0} Closed`,
        {
          value: statusText,
          style: statusText === "REMEDIATED" || statusText === "COVERED" ? 6 : 3,
        },
        ctlSummary,
        {
          value: `${pc?.clauseCoveragePct ?? 0}%`,
          style: (pc?.clauseCoveragePct ?? 0) >= 80 ? 6 : (pc?.clauseCoveragePct ?? 0) >= 40 ? 4 : 3,
        },
        r.nbeAlignment.join("; "),
        r.iso27001Alignment.join("; "),
        r.targetEvidence,
      ];
    }),
  ];

  const crosswalkRows: XlsxCellInput[][] = [
    [{ value: "AI IS Audit Findings Crosswalk (ISO/IEC 42001, NBE & ISO 27001)", style: 2 }],
    [],
    [
      { value: "Finding Code", style: 1 },
      { value: "Scope", style: 1 },
      { value: "Finding Title", style: 1 },
      { value: "Severity", style: 1 },
      { value: "Status", style: 1 },
      { value: "ISO/IEC 42001 Clauses", style: 1 },
      { value: "NBE Requirements", style: 1 },
      { value: "ISO 27001 / 27002", style: 1 },
      { value: "Linked Controls", style: 1 },
      { value: "Owner", style: 1 },
    ],
    ...ctx.findings.map((f) => [
      f.findingCode,
      f.scopeAreaCode,
      f.title,
      { value: f.severity, style: severityXlsxStyle(f.severity) },
      { value: f.status, style: statusXlsxStyle(f.status) },
      f.iso42001Clauses.join("; "),
      f.nbeRequirements.join("; "),
      f.iso27001Refs.join("; "),
      f.linkedControlRefs
        .map((ref) => `${ref} (${ctx.controlStatusByRef.get(ref)?.result || "PENDING"})`)
        .join("; "),
      f.owner,
    ]),
  ];

  const xlsx = buildXlsxWorkbook([
    { name: "Coverage Metrics", rows: summaryRows },
    { name: "ISO 42001 Clause Matrix", rows: matrixRows },
    { name: "Findings Crosswalk", rows: crosswalkRows },
  ]);

  triggerDownload(
    new Blob([xlsx.buffer as ArrayBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `iso-42001-clause-mapping-coverage-${dateStamp}.xlsx`
  );
}

export function exportIso42001ClauseMappingPdf(
  ctx: Iso42001ComplianceCoverageContext,
  dateStamp: string
) {
  const metrics = computeIso42001CoverageMetrics(ctx);
  const M = PDF_M;
  const H = PDF_H;
  const CW = PDF_CW;
  const pages: string[] = [];

  // Page 1: Coverage Metrics Executive Sheet
  const p1: string[] = [];
  p1.push(`0.09 0.18 0.29 rg ${M} ${H - 104} ${CW} 72 re f`);
  p1.push(`0.06 0.46 0.43 rg ${M} ${H - 108} ${CW} 4 re f`);
  pdfDrawText(
    p1,
    `ISO/IEC 42001:2023 COMPLIANCE MAPPING & COVERAGE METRICS`,
    M + 14,
    H - 52,
    8.5,
    true,
    "0.60 0.88 0.84"
  );
  pdfDrawText(
    p1,
    truncateText(`${ctx.assessmentCode} — ${ctx.title}`, 76),
    M + 14,
    H - 72,
    14.5,
    true,
    "1 1 1"
  );
  pdfDrawText(
    p1,
    truncateText(`Generated: ${ctx.generatedAt} | Filter Scope: ${ctx.filterSummary}`, 110),
    M + 14,
    H - 90,
    8.2,
    false,
    "0.83 0.88 0.94"
  );

  // 4 Coverage KPI Cards
  const kpiGap = 10;
  const kpiW = (CW - kpiGap * 3) / 4;
  const kpiY = H - 178;
  const kpiCards = [
    {
      label: "MAPPED ISO 42001 CLAUSES",
      val: `${metrics.totalClauses} Clauses`,
      sub: `${metrics.managementClauses} Clauses 4-8 | ${metrics.annexAClauses} Annex A`,
    },
    {
      label: "CONTROL COMPLIANCE RATE",
      val: `${metrics.controlCompliancePct}%`,
      sub: `${metrics.controlPass} Pass | ${metrics.controlFail} Fail | ${metrics.controlPending} Pending`,
    },
    {
      label: "CLAUSE REMEDIATION RATE",
      val: `${metrics.clauseRemediationPct}%`,
      sub: `${metrics.clausesFullyRemediated} Closed | ${metrics.clausesWithOpenFindings} Open Gaps`,
    },
    {
      label: "CROSS-FRAMEWORK LINKS",
      val: `${metrics.nbeAlignmentCount} NBE / ${metrics.iso27001AlignmentCount} ISO 27k`,
      sub: `${metrics.totalFindingsMapped} Mapped Audit Findings`,
    },
  ];
  kpiCards.forEach((c, idx) => {
    const x = M + idx * (kpiW + kpiGap);
    p1.push(`0.97 0.98 1.00 rg 0.85 0.89 0.94 RG 0.8 w ${x.toFixed(1)} ${kpiY} ${kpiW.toFixed(1)} 58 re B`);
    pdfDrawText(p1, c.label, x + 10, kpiY + 42, 7.2, true, "0.39 0.46 0.55");
    pdfDrawText(p1, c.val, x + 10, kpiY + 23, 12.2, true, "0.09 0.18 0.29");
    pdfDrawText(p1, truncateText(c.sub, 38), x + 10, kpiY + 8, 7.0, false, "0.42 0.49 0.58");
  });

  // Domain Category Coverage Table
  let y = kpiY - 24;
  pdfDrawText(
    p1,
    "Compliance Coverage Breakdown by Governance Domain",
    M,
    y,
    11,
    true,
    "0.09 0.18 0.29"
  );
  y -= 10;
  const catHeaderY = y - 22;
  p1.push(`0.09 0.18 0.29 rg ${M} ${catHeaderY} ${CW} 22 re f`);
  const catCols = [
    { label: "DOMAIN CATEGORY", x: M + 8 },
    { label: "ISO CLAUSES", x: M + 240 },
    { label: "MAPPED FINDINGS", x: M + 340 },
    { label: "OPEN FINDINGS", x: M + 455 },
    { label: "CONTROLS PASS / FAIL", x: M + 565 },
    { label: "COMPLIANCE %", x: M + 700 },
  ];
  catCols.forEach((c) => pdfDrawText(p1, c.label, c.x, catHeaderY + 7.5, 7.8, true, "1 1 1"));
  y = catHeaderY;
  metrics.categoryBreakdown.forEach((cat, idx) => {
    const rowH = 26;
    const ry = y - rowH;
    const bg = idx % 2 === 0 ? "1 1 1" : "0.97 0.98 0.99";
    p1.push(`${bg} rg 0.87 0.90 0.94 RG 0.6 w ${M} ${ry} ${CW} ${rowH} re B`);
    pdfDrawText(p1, cat.label, M + 8, ry + 9, 8.3, true, "0.09 0.18 0.29");
    pdfDrawText(p1, String(cat.clausesCount), M + 240, ry + 9, 8.3, false, "0.21 0.28 0.37");
    pdfDrawText(p1, String(cat.findingsCount), M + 340, ry + 9, 8.3, false, "0.21 0.28 0.37");
    pdfDrawText(p1, String(cat.openFindingsCount), M + 455, ry + 9, 8.3, false, "0.21 0.28 0.37");
    pdfDrawText(
      p1,
      `${cat.controlPass} Pass / ${cat.controlFail} Fail`,
      M + 565,
      ry + 9,
      8.3,
      false,
      "0.21 0.28 0.37"
    );
    pdfDrawText(
      p1,
      `${cat.controlCompliancePct}%`,
      M + 700,
      ry + 9,
      8.5,
      true,
      cat.controlCompliancePct >= 80 ? "0.08 0.45 0.31" : "0.70 0.14 0.22"
    );
    y = ry;
  });

  pages.push(p1.join("\n"));

  // Page 2+: Full Clause Mapping Matrix
  pdfRenderPaginatedTable(
    pages,
    "ISO/IEC 42001:2023 Clause Mapping Matrix & Control Verification Status",
    `Mapped clauses (${metrics.totalClauses}), linked audit findings, NBE/ISO 27001 alignments, and compliance coverage`,
    [
      { label: "CLAUSE & TITLE", width: 122, maxChars: 24 },
      { label: "REQUIREMENT SUMMARY", width: 184, maxChars: 38 },
      { label: "MAPPED FINDINGS", width: 108, maxChars: 22 },
      { label: "NBE & ISO 27001 ALIGNMENT", width: 168, maxChars: 34 },
      { label: "CONTROLS & COVERAGE", width: 118, maxChars: 24 },
      { label: "STATUS", width: 78, maxChars: 12 },
    ],
    ctx.clauses.map((r) => {
      const pc = metrics.perClauseById.get(r.clauseId);
      const badgeValue =
        pc?.clauseStatus === "REMEDIATED"
          ? "PASS"
          : pc?.clauseStatus === "NO_FINDINGS"
            ? "PASS"
            : "FAIL";
      const ctlLines = r.linkedControlRefs
        .map((ref) => `${ref}:${ctx.controlStatusByRef.get(ref)?.result || "PENDING"}`)
        .join(", ");
      return {
        cells: [
          `${r.clauseId} - ${r.clauseTitle}`,
          r.requirementSummary,
          r.findingCodes.join(", "),
          [...r.nbeAlignment, ...r.iso27001Alignment].join(" | "),
          `${pc?.clauseCoveragePct ?? 0}% (${ctlLines})`,
          badgeValue === "PASS" ? "REMEDIATED" : "OPEN GAP",
        ],
        badgeCol: 5,
        badgeValue,
      };
    }),
    "No ISO/IEC 42001 clauses match the current filter."
  );

  pdfFinalizeAndDownload(
    pages,
    `Enterprise GRC 360 - ${ctx.assessmentCode} ISO/IEC 42001 Clause Mapping & Coverage Report`,
    `iso-42001-clause-mapping-coverage-${dateStamp}.pdf`
  );
}


