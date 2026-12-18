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

export function exportAiAuditReportPdf(
  ctx: AiAuditReportExportContext,
  dateStamp: string,
  customFilename?: string
) {
  // A4 Landscape: 842 x 595 pt
  const W = 842;
  const H = 595;
  const M = 32;
  const CW = W - M * 2; // 778pt content width
  const BOTTOM_MIN = 44;
  const pages: string[] = [];

  const drawText = (
    buf: string[],
    text: string,
    x: number,
    y: number,
    size: number,
    bold = false,
    rgb = "0.10 0.16 0.26"
  ) => {
    buf.push(
      `BT /${bold ? "F2" : "F1"} ${size} Tf ${rgb} rg ${x.toFixed(1)} ${y.toFixed(1)} Td (${pdfSanitize(text)}) Tj ET`
    );
  };

  const drawPageTopHeader = (buf: string[], sectionTitle: string, subtitle: string) => {
    drawText(buf, sectionTitle, M, H - 36, 12.5, true, "0.09 0.18 0.29");
    drawText(
      buf,
      truncateText(subtitle, 134),
      M,
      H - 51,
      8.2,
      false,
      "0.39 0.46 0.55"
    );
    buf.push(`0.86 0.90 0.94 RG 0.7 w ${M} ${H - 58} ${CW} 0 re S`);
  };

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

  // Helper for paginated multi-line tables
  type TableCol = { label: string; width: number; maxChars: number };
  const renderPaginatedTable = (
    sectionTitle: string,
    sectionSubtitle: string,
    cols: TableCol[],
    rows: Array<{
      cells: string[];
      badgeCol?: number;
      badgeValue?: string;
    }>,
    emptyText: string
  ) => {
    let buf: string[] = [];
    let cursorY = 0;

    const startPage = (cont: boolean) => {
      buf = [];
      drawPageTopHeader(
        buf,
        cont ? `${sectionTitle} (Continued)` : sectionTitle,
        sectionSubtitle
      );
      const headerY = H - 84;
      buf.push(`0.09 0.18 0.29 rg ${M} ${headerY} ${CW} 22 re f`);
      let cx = M + 6;
      cols.forEach((col) => {
        drawText(buf, col.label, cx, headerY + 7.5, 7.8, true, "1 1 1");
        cx += col.width;
      });
      cursorY = headerY;
    };

    startPage(false);

    if (rows.length === 0) {
      drawText(buf, emptyText, M + 10, cursorY - 24, 9, false, "0.42 0.49 0.58");
      pages.push(buf.join("\n"));
      return;
    }

    rows.forEach((row, rIdx) => {
      const wrappedCols = row.cells.map((txt, cIdx) =>
        wrapText(txt || "-", cols[cIdx].maxChars, 8)
      );
      const maxLines = Math.max(1, ...wrappedCols.map((w) => w.length));
      const rowH = Math.max(24, maxLines * 9.5 + 10);

      if (cursorY - rowH < BOTTOM_MIN) {
        pages.push(buf.join("\n"));
        startPage(true);
      }

      const ry = cursorY - rowH;
      const bg = rIdx % 2 === 0 ? "1 1 1" : "0.97 0.98 0.99";
      buf.push(`${bg} rg 0.87 0.90 0.94 RG 0.5 w ${M} ${ry.toFixed(1)} ${CW} ${rowH.toFixed(1)} re B`);

      let rx = M + 6;
      wrappedCols.forEach((lines, cIdx) => {
        if (row.badgeCol === cIdx && row.badgeValue) {
          const bc = riskPdfColors(row.badgeValue);
          const badgeW = Math.min(cols[cIdx].width - 10, 52);
          buf.push(
            `${bc.fill} rg ${bc.border} RG 0.7 w ${rx.toFixed(1)} ${(ry + rowH - 19).toFixed(1)} ${badgeW.toFixed(1)} 13 re B`
          );
          drawText(buf, truncateText(row.badgeValue, 10), rx + 5, ry + rowH - 15.5, 7.2, true, bc.text);
        } else {
          lines.forEach((ln, li) => {
            drawText(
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
  };

  // ----- PAGES 4+: Section II Detailed Objectives Checklist Table (OBJ-01 to OBJ-11) -----
  renderPaginatedTable(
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
  renderPaginatedTable(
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
  renderPaginatedTable(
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
  renderPaginatedTable(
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
  renderPaginatedTable(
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

  // Stamp consistent footers across all pages
  const totalPages = pages.length;
  for (let i = 0; i < totalPages; i++) {
    pages[i] += `\nBT /F1 7.8 Tf 0.48 0.54 0.62 rg ${M}.0 20.0 Td (${pdfSanitize(
      `Enterprise GRC 360 - ${ctx.assessmentCode} AI Usage, Awareness & Readiness IS Audit Control (${ctx.editionLabel})`
    )}) Tj ET`;
    pages[i] += `\nBT /F1 7.8 Tf 0.48 0.54 0.62 rg ${(W - M - 58).toFixed(1)} 20.0 Td (Page ${i + 1} of ${totalPages}) Tj ET`;
  }

  // Assemble PDF 1.4 objects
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
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`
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

  triggerDownload(
    new Blob([pdf], { type: "application/pdf" }),
    customFilename ||
      `${ctx.assessmentCode}-ai-audit-report-${slugToken(ctx.editionLabel)}-${dateStamp}.pdf`
  );
}
