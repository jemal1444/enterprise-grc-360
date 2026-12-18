import type { EnterpriseRiskItem } from "@/components/EnterpriseRiskMatrix";

export interface RiskTrendPoint {
  month: string;
  activeRisks: number;
  criticalHigh: number;
  avgScore: number;
}

export interface DepartmentThresholdBreachInfo {
  department: string;
  count: number;
  riskCodes: string[];
}

export interface RiskExportContext {
  basis: "INHERENT" | "RESIDUAL";
  activeOnly: boolean;
  categoryLabel: string;
  ownerLabel: string;
  searchTerm: string;
  scopeLabel: string;
  deptCriticalLimit?: number;
  breachedDepartments?: DepartmentThresholdBreachInfo[];
  breachedCellKeys?: string[];
  bandCounts: {
    ALL: number;
    CRITICAL: number;
    HIGH: number;
    MODERATE: number;
    LOW: number;
  };
  scopedRisks: EnterpriseRiskItem[];
  filteredRisks: EnterpriseRiskItem[];
  trendData: RiskTrendPoint[];
}

export const PROBABILITY_SCORING_CRITERIA = [
  {
    level: "L5",
    label: "Almost Certain",
    probability: ">80% annual probability",
    criteria:
      "Recurring pattern or active control threat observed in the current operating cycle.",
  },
  {
    level: "L4",
    label: "Likely",
    probability: "51% - 80% annual probability",
    criteria:
      "Anticipated at least once annually across core banking or branch operations.",
  },
  {
    level: "L3",
    label: "Possible",
    probability: "21% - 50% annual probability",
    criteria:
      "Plausible within a 1-3 year horizon under normal business or vendor variability.",
  },
  {
    level: "L2",
    label: "Unlikely",
    probability: "5% - 20% annual probability",
    criteria: "Expected only under stressed scenarios (1 in 5-10 years).",
  },
  {
    level: "L1",
    label: "Rare",
    probability: "<5% annual probability",
    criteria: "Isolated edge event expected less than once in 10 years.",
  },
] as const;

export const IMPACT_SCORING_CRITERIA = [
  {
    level: "I1",
    label: "Negligible",
    criteria:
      "Minimal operational friction; <0.25% Tier-1 capital impact; no NBE or Shariah breach.",
  },
  {
    level: "I2",
    label: "Minor",
    criteria:
      "Localized channel/process delay; minor internal policy exception with rapid recovery.",
  },
  {
    level: "I3",
    label: "Moderate",
    criteria:
      "Material branch or service disruption; supervisory inquiry or contained financial loss.",
  },
  {
    level: "I4",
    label: "Major",
    criteria:
      "Core switch/ledger outage >4h, NBE directive breach, or significant Tier-1 capital hit.",
  },
  {
    level: "I5",
    label: "Severe",
    criteria:
      "Systemic operational outage, Shariah/regulatory sanction, or severe capital impairment.",
  },
] as const;

export const SEVERITY_BAND_NOTES = [
  {
    range: "1 - 4",
    band: "Low",
    scoreSample: 2,
    guidance: "Routine monitoring under departmental control self-assessment.",
  },
  {
    range: "5 - 9",
    band: "Moderate",
    scoreSample: 6,
    guidance: "Assigned control owner remediation within scheduled cycle.",
  },
  {
    range: "10 - 16",
    band: "High",
    scoreSample: 12,
    guidance: "Executive action plan with dated milestones and quarterly committee review.",
  },
  {
    range: "17 - 25",
    band: "Critical",
    scoreSample: 20,
    guidance:
      "Immediate Executive Risk & Board Committee escalation when departmental limit exceeded.",
  },
] as const;

function getCoords(risk: EnterpriseRiskItem, basis: "INHERENT" | "RESIDUAL") {
  const rawL =
    basis === "INHERENT"
      ? risk.inherent_likelihood ?? risk.residual_likelihood ?? 3
      : risk.residual_likelihood ?? risk.inherent_likelihood ?? 2;
  const rawI =
    basis === "INHERENT"
      ? risk.inherent_impact ?? risk.residual_impact ?? 3
      : risk.residual_impact ?? risk.inherent_impact ?? 2;
  const likelihood = Math.min(5, Math.max(1, Math.round(rawL)));
  const impact = Math.min(5, Math.max(1, Math.round(rawI)));
  const score = likelihood * impact;
  const band =
    score >= 17 ? "Critical" : score >= 10 ? "High" : score >= 5 ? "Moderate" : "Low";
  return { likelihood, impact, score, band };
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function csvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRiskRegisterCsv(
  risks: EnterpriseRiskItem[],
  dateStamp: string
) {
  const headers = [
    "Risk Code",
    "Title",
    "Category",
    "Risk Owner",
    "Remediation Owner",
    "Target Completion Date",
    "Status",
    "Treatment",
    "Inherent Likelihood",
    "Inherent Impact",
    "Inherent Score",
    "Inherent Severity",
    "Residual Likelihood",
    "Residual Impact",
    "Residual Score",
    "Residual Severity",
    "Created Date",
    "Description",
  ];

  const rows: string[][] = [headers];
  for (const r of risks) {
    const inh = getCoords(r, "INHERENT");
    const res = getCoords(r, "RESIDUAL");
    rows.push([
      r.risk_code,
      r.title,
      r.category || "Enterprise",
      r.owner || "Unassigned",
      r.remediation_owner || r.owner || "Unassigned",
      r.remediation_target_date || "",
      r.status,
      r.treatment,
      String(inh.likelihood),
      String(inh.impact),
      String(inh.score),
      inh.band,
      String(res.likelihood),
      String(res.impact),
      String(res.score),
      res.band,
      (r.created_at || "").slice(0, 10),
      r.description || "",
    ]);
  }

  const csv = "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  triggerDownload(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
    `enterprise-risk-register-${dateStamp}.csv`
  );
}

export interface RiskAuditLogExportItem {
  id: number;
  risk_code: string;
  risk_title: string;
  event_type: string;
  field_label: string;
  old_value: string | null;
  new_value: string;
  changed_by: string;
  actor_role?: string;
  reason: string | null;
  created_at: string;
}

export function exportRiskAuditLogCsv(
  logs: RiskAuditLogExportItem[],
  dateStamp: string
) {
  const headers = [
    "Timestamp",
    "Risk Code",
    "Risk Title",
    "Event Type",
    "Field Changed",
    "Previous Value",
    "New Value",
    "Changed By",
    "Actor Role",
    "Justification / Reason",
  ];
  const rows: string[][] = [headers];
  for (const log of logs) {
    const roleLabel =
      log.actor_role === "INTERNAL_AUDITOR"
        ? "Internal Auditor"
        : log.actor_role === "GRC_ADMIN"
          ? "Administrator"
          : log.actor_role || "Administrator";
    rows.push([
      log.created_at,
      log.risk_code,
      log.risk_title,
      log.event_type,
      log.field_label,
      log.old_value ?? "—",
      log.new_value,
      log.changed_by,
      roleLabel,
      log.reason ?? "",
    ]);
  }
  const csv = "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  triggerDownload(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
    `enterprise-risk-audit-log-${dateStamp}.csv`
  );
}

/* -------------------------------------------------------------------------- */
/* Minimal OpenXML (.xlsx) Multi-Sheet Generator (Zero external dependencies) */
/* -------------------------------------------------------------------------- */

function xmlEscape(val: string | number | null | undefined): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function colLetters(colIndex: number): string {
  let n = colIndex + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

export type XlsxCellInput =
  | string
  | number
  | { value: string | number; style?: number };

function buildWorksheetXml(
  rows: XlsxCellInput[][],
  colWidths?: number[],
  rowHeights?: Record<number, number>
): string {
  const colsXml = colWidths?.length
    ? `<cols>${colWidths
        .map(
          (w, idx) =>
            `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`
        )
        .join("")}</cols>`
    : "";

  const rowsXml = rows
    .map((row, rIdx) => {
      const rNum = rIdx + 1;
      const customHt = rowHeights?.[rNum];
      const htAttr = customHt ? ` ht="${customHt}" customHeight="1"` : "";
      const cellsXml = row
        .map((cell, cIdx) => {
          const ref = `${colLetters(cIdx)}${rNum}`;
          const raw =
            typeof cell === "object" && cell !== null ? cell.value : cell;
          const styleIdx =
            typeof cell === "object" && cell !== null && cell.style != null
              ? cell.style
              : 0;
          const styleAttr = styleIdx > 0 ? ` s="${styleIdx}"` : "";
          if (typeof raw === "number" && Number.isFinite(raw)) {
            return `<c r="${ref}"${styleAttr}><v>${raw}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t>${xmlEscape(raw)}</t></is></c>`;
        })
        .join("");
      return `<row r="${rNum}"${htAttr}>${cellsXml}</row>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
${colsXml}
<sheetData>${rowsXml}</sheetData>
</worksheet>`;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipStore(files: Array<{ name: string; content: string }>): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const dataBytes = encoder.encode(file.content);
    const crc = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // STORE
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalSize);
  let cursor = 0;
  for (const part of localParts) {
    out.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    out.set(part, cursor);
    cursor += part.length;
  }
  out.set(eocd, cursor);
  return out;
}

export function buildXlsxWorkbook(
  sheets: Array<{
    name: string;
    rows: XlsxCellInput[][];
    colWidths?: number[];
    rowHeights?: Record<number, number>;
  }>
): Uint8Array {
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font><sz val="10"/><name val="Calibri"/><color rgb="FF18243A"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font>
    <font><b/><sz val="13"/><name val="Calibri"/><color rgb="FF182E4B"/></font>
  </fonts>
  <fills count="7">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF182E4B"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFDFE2"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFEDD8"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFF7DF"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE9F6EF"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFDCE4EE"/></left>
      <right style="thin"><color rgb="FFDCE4EE"/></right>
      <top style="thin"><color rgb="FFDCE4EE"/></top>
      <bottom style="thin"><color rgb="FFDCE4EE"/></bottom>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="7">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="6" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
  </cellXfs>
</styleSheet>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheets
    .map(
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join("\n  ")}
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${sheets
      .map(
        (s, i) =>
          `<sheet name="${xmlEscape(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`
      )
      .join("\n    ")}
  </sheets>
</workbook>`;

  const wbRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${sheets
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
    )
    .join("\n  ")}
  <Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const files: Array<{ name: string; content: string }> = [
    { name: "[Content_Types].xml", content: contentTypesXml },
    { name: "_rels/.rels", content: rootRelsXml },
    { name: "xl/workbook.xml", content: workbookXml },
    { name: "xl/_rels/workbook.xml.rels", content: wbRelsXml },
    { name: "xl/styles.xml", content: stylesXml },
  ];

  sheets.forEach((s, idx) => {
    files.push({
      name: `xl/worksheets/sheet${idx + 1}.xml`,
      content: buildWorksheetXml(s.rows, s.colWidths, s.rowHeights),
    });
  });

  return buildZipStore(files);
}

function bandStyle(score: number): number {
  if (score >= 17) return 3;
  if (score >= 10) return 4;
  if (score >= 5) return 5;
  return 6;
}

function buildRegisterSheetRows(risks: EnterpriseRiskItem[]): XlsxCellInput[][] {
  const header: XlsxCellInput[] = [
    { value: "Risk Code", style: 1 },
    { value: "Title", style: 1 },
    { value: "Category", style: 1 },
    { value: "Risk Owner", style: 1 },
    { value: "Remediation Owner", style: 1 },
    { value: "Target Date", style: 1 },
    { value: "Status", style: 1 },
    { value: "Treatment", style: 1 },
    { value: "Inherent L", style: 1 },
    { value: "Inherent I", style: 1 },
    { value: "Inherent Score", style: 1 },
    { value: "Inherent Severity", style: 1 },
    { value: "Residual L", style: 1 },
    { value: "Residual I", style: 1 },
    { value: "Residual Score", style: 1 },
    { value: "Residual Severity", style: 1 },
    { value: "Created Date", style: 1 },
    { value: "Description", style: 1 },
  ];

  const rows: XlsxCellInput[][] = [header];
  for (const r of risks) {
    const inh = getCoords(r, "INHERENT");
    const res = getCoords(r, "RESIDUAL");
    rows.push([
      r.risk_code,
      r.title,
      r.category || "Enterprise",
      r.owner || "Unassigned",
      r.remediation_owner || r.owner || "Unassigned",
      r.remediation_target_date || "—",
      r.status,
      r.treatment,
      inh.likelihood,
      inh.impact,
      inh.score,
      { value: inh.band, style: bandStyle(inh.score) },
      res.likelihood,
      res.impact,
      res.score,
      { value: res.band, style: bandStyle(res.score) },
      (r.created_at || "").slice(0, 10),
      r.description || "",
    ]);
  }
  return rows;
}

export function exportRiskRegisterExcel(
  risks: EnterpriseRiskItem[],
  dateStamp: string
) {
  const bytes = buildXlsxWorkbook([
    {
      name: "Risk Register",
      rows: buildRegisterSheetRows(risks),
      colWidths: [14, 38, 16, 24, 24, 14, 14, 14, 11, 11, 14, 16, 11, 11, 14, 16, 14, 44],
    },
  ]);

  triggerDownload(
    new Blob([bytes.buffer as ArrayBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `enterprise-risk-register-${dateStamp}.xlsx`
  );
}

interface ExposureSummaryBucket {
  label: string;
  count: number;
  criticalHigh: number;
  avgInherent: number;
  avgResidual: number;
}

export interface MatrixSummaryMetrics {
  totalScoped: number;
  filteredCount: number;
  avgInherent: number;
  avgResidual: number;
  riskReductionPct: number;
  statusCounts: { open: number; monitoring: number; closed: number; other: number };
  treatmentCounts: { mitigate: number; transfer: number; accept: number; avoid: number };
  milestoneCounts: { total: number; completed: number; overdue: number };
  ownerBreakdown: ExposureSummaryBucket[];
  categoryBreakdown: ExposureSummaryBucket[];
}

export function computeMatrixSummaryMetrics(
  ctx: RiskExportContext,
  dateStamp: string
): MatrixSummaryMetrics {
  const list = ctx.scopedRisks;
  let inhSum = 0;
  let resSum = 0;
  const statusCounts = { open: 0, monitoring: 0, closed: 0, other: 0 };
  const treatmentCounts = { mitigate: 0, transfer: 0, accept: 0, avoid: 0 };
  const milestoneCounts = { total: 0, completed: 0, overdue: 0 };

  const ownerMap = new Map<
    string,
    { count: number; criticalHigh: number; inhSum: number; resSum: number }
  >();
  const categoryMap = new Map<
    string,
    { count: number; criticalHigh: number; inhSum: number; resSum: number }
  >();

  for (const r of list) {
    const inh = getCoords(r, "INHERENT");
    const res = getCoords(r, "RESIDUAL");
    const active = ctx.basis === "INHERENT" ? inh : res;
    inhSum += inh.score;
    resSum += res.score;

    const st = (r.status || "").toUpperCase();
    if (st === "OPEN") statusCounts.open += 1;
    else if (st === "MONITORING" || st === "MITIGATED") statusCounts.monitoring += 1;
    else if (st === "CLOSED") statusCounts.closed += 1;
    else statusCounts.other += 1;

    const tr = (r.treatment || "").toUpperCase();
    if (tr === "MITIGATE") treatmentCounts.mitigate += 1;
    else if (tr === "TRANSFER") treatmentCounts.transfer += 1;
    else if (tr === "ACCEPT") treatmentCounts.accept += 1;
    else if (tr === "AVOID") treatmentCounts.avoid += 1;

    for (const ms of r.remediation_milestones ?? []) {
      milestoneCounts.total += 1;
      if (ms.status === "COMPLETED") {
        milestoneCounts.completed += 1;
      } else if (ms.target_date && ms.target_date < dateStamp) {
        milestoneCounts.overdue += 1;
      }
    }

    const ownerName = r.owner?.trim() || "Unassigned";
    const oBucket = ownerMap.get(ownerName) ?? {
      count: 0,
      criticalHigh: 0,
      inhSum: 0,
      resSum: 0,
    };
    oBucket.count += 1;
    if (active.score >= 10) oBucket.criticalHigh += 1;
    oBucket.inhSum += inh.score;
    oBucket.resSum += res.score;
    ownerMap.set(ownerName, oBucket);

    const catName = r.category?.trim() || "Enterprise";
    const cBucket = categoryMap.get(catName) ?? {
      count: 0,
      criticalHigh: 0,
      inhSum: 0,
      resSum: 0,
    };
    cBucket.count += 1;
    if (active.score >= 10) cBucket.criticalHigh += 1;
    cBucket.inhSum += inh.score;
    cBucket.resSum += res.score;
    categoryMap.set(catName, cBucket);
  }

  const avgInherent = list.length ? Number((inhSum / list.length).toFixed(1)) : 0;
  const avgResidual = list.length ? Number((resSum / list.length).toFixed(1)) : 0;
  const riskReductionPct =
    avgInherent > 0
      ? Number((((avgInherent - avgResidual) / avgInherent) * 100).toFixed(1))
      : 0;

  const toSortedBuckets = (
    map: Map<string, { count: number; criticalHigh: number; inhSum: number; resSum: number }>
  ): ExposureSummaryBucket[] =>
    Array.from(map.entries())
      .map(([label, b]) => ({
        label,
        count: b.count,
        criticalHigh: b.criticalHigh,
        avgInherent: Number((b.inhSum / b.count).toFixed(1)),
        avgResidual: Number((b.resSum / b.count).toFixed(1)),
      }))
      .sort((a, b) => b.count - a.count || b.avgResidual - a.avgResidual || a.label.localeCompare(b.label));

  return {
    totalScoped: list.length,
    filteredCount: ctx.filteredRisks.length,
    avgInherent,
    avgResidual,
    riskReductionPct,
    statusCounts,
    treatmentCounts,
    milestoneCounts,
    ownerBreakdown: toSortedBuckets(ownerMap),
    categoryBreakdown: toSortedBuckets(categoryMap),
  };
}

export function exportRiskMatrixExcel(
  ctx: RiskExportContext,
  dateStamp: string
) {
  const summary = computeMatrixSummaryMetrics(ctx, dateStamp);
  const limit = ctx.deptCriticalLimit ?? 1;
  const breachedDepartments = ctx.breachedDepartments ?? [];
  const breachedCellSet = new Set(ctx.breachedCellKeys ?? []);
  const cellMap = new Map<string, EnterpriseRiskItem[]>();
  for (const r of ctx.scopedRisks) {
    const c = getCoords(r, ctx.basis);
    const key = `${c.likelihood}-${c.impact}`;
    const list = cellMap.get(key) || [];
    list.push(r);
    cellMap.set(key, list);
  }

  const likelihoodNames: Record<number, string> = {
    5: "L5 - Almost Certain",
    4: "L4 - Likely",
    3: "L3 - Possible",
    2: "L2 - Unlikely",
    1: "L1 - Rare",
  };

  const thresholdBannerRow: XlsxCellInput[] =
    breachedDepartments.length > 0
      ? [
          { value: "THRESHOLD BREACH ALERT", style: 3 },
          {
            value: `${breachedDepartments.length} department(s) exceed limit (<= ${limit} active critical risk)`,
            style: 3,
          },
          {
            value: breachedDepartments
              .map((b) => `${b.department}: ${b.count} (${b.riskCodes.join(", ")})`)
              .join(" | "),
            style: 3,
          },
        ]
      : [
          { value: "THRESHOLD STATUS OK", style: 6 },
          {
            value: `All active departments within critical risk limit (<= ${limit} per dept)`,
            style: 6,
          },
          { value: "No active departmental breaches detected", style: 6 },
        ];

  const matrixRows: XlsxCellInput[][] = [
    [{ value: "Enterprise GRC 360 - 5x5 Enterprise Risk Matrix", style: 2 }],
    [
      `Generated: ${dateStamp}`,
      `Scoring Basis: ${ctx.basis}`,
      `Category: ${ctx.categoryLabel}`,
      `Owner: ${ctx.ownerLabel}`,
      `Status: ${ctx.activeOnly ? "Active Only" : "All Statuses"}`,
    ],
    [
      `Active Filter Scope: ${ctx.scopeLabel}`,
      ctx.searchTerm ? `Search: ${ctx.searchTerm}` : "Search: None",
      `Avg Inherent: ${summary.avgInherent}`,
      `Avg Residual: ${summary.avgResidual}`,
      `Control Reduction: ${summary.riskReductionPct}%`,
    ],
    thresholdBannerRow,
    [],
    [
      { value: "Quadrant Summary", style: 1 },
      { value: "Critical (17-25)", style: 1 },
      { value: "High (10-16)", style: 1 },
      { value: "Moderate (5-9)", style: 1 },
      { value: "Low (1-4)", style: 1 },
      { value: "Total Scoped", style: 1 },
    ],
    [
      "Risk Count",
      { value: ctx.bandCounts.CRITICAL, style: 3 },
      { value: ctx.bandCounts.HIGH, style: 4 },
      { value: ctx.bandCounts.MODERATE, style: 5 },
      { value: ctx.bandCounts.LOW, style: 6 },
      ctx.bandCounts.ALL,
    ],
    [],
    [
      { value: "Likelihood \\ Impact", style: 1 },
      { value: "I1 - Negligible", style: 1 },
      { value: "I2 - Minor", style: 1 },
      { value: "I3 - Moderate", style: 1 },
      { value: "I4 - Major", style: 1 },
      { value: "I5 - Severe", style: 1 },
    ],
  ];

  const matrixRowHeights: Record<number, number> = { 4: 26, 6: 22, 9: 22 };
  for (const l of [5, 4, 3, 2, 1]) {
    const row: XlsxCellInput[] = [{ value: likelihoodNames[l], style: 1 }];
    for (const i of [1, 2, 3, 4, 5]) {
      const score = l * i;
      const cellKey = `${l}-${i}`;
      const list = cellMap.get(cellKey) || [];
      const codes = list.map((r) => r.risk_code).join(", ");
      const breachTag = breachedCellSet.has(cellKey) ? " | [DEPT LIMIT BREACH]" : "";
      const label =
        list.length > 0
          ? `Score ${score} | ${list.length} risk(s): ${codes}${breachTag}`
          : `Score ${score} | 0 risks`;
      row.push({ value: label, style: bandStyle(score) });
    }
    matrixRows.push(row);
    matrixRowHeights[matrixRows.length] = 44;
  }

  if (breachedDepartments.length > 0) {
    matrixRows.push(
      [],
      [
        { value: "Breached Department / Owner", style: 1 },
        { value: "Active Critical Count", style: 1 },
        { value: "Dept Limit", style: 1 },
        { value: "Excess Over Limit", style: 1 },
        { value: "Critical Risk Codes", style: 1 },
      ],
      ...breachedDepartments.map((b) => [
        { value: b.department, style: 3 },
        { value: b.count, style: 3 },
        { value: limit, style: 3 },
        { value: b.count - limit, style: 3 },
        { value: b.riskCodes.join(", "), style: 3 },
      ])
    );
  }

  const summaryRows: XlsxCellInput[][] = [
    [{ value: "Enterprise Risk Matrix - Executive Summary Metrics", style: 2 }],
    [`Report Date: ${dateStamp}`, `Category Filter: ${ctx.categoryLabel}`, `Risk Owner Filter: ${ctx.ownerLabel}`, `Basis: ${ctx.basis}`],
    [],
    [
      { value: "Executive Metric", style: 1 },
      { value: "Value", style: 1 },
      { value: "Scope / Interpretation", style: 1 },
    ],
    ["Total Scoped Risks", summary.totalScoped, "Risks matching active category, owner, status, and search filters"],
    ["Filtered Register Rows", summary.filteredCount, `Rows matching ${ctx.scopeLabel}`],
    ["Critical Severity (17-25)", ctx.bandCounts.CRITICAL, `${ctx.basis} score >= 17`],
    ["High Severity (10-16)", ctx.bandCounts.HIGH, `${ctx.basis} score 10-16`],
    ["Moderate Severity (5-9)", ctx.bandCounts.MODERATE, `${ctx.basis} score 5-9`],
    ["Low Severity (1-4)", ctx.bandCounts.LOW, `${ctx.basis} score 1-4`],
    ["Average Inherent Risk Score", summary.avgInherent, "Mean inherent score across scoped risks (1-25 scale)"],
    ["Average Residual Risk Score", summary.avgResidual, "Mean residual score across scoped risks (1-25 scale)"],
    ["Control Risk Reduction (%)", `${summary.riskReductionPct}%`, "Percentage reduction from average inherent to residual exposure"],
    [
      "Departmental Critical Limit",
      `<= ${limit} active critical risk(s)`,
      "Maximum acceptable active critical risks per department/owner",
    ],
    [
      "Active Threshold Breaches",
      breachedDepartments.length > 0
        ? { value: `${breachedDepartments.length} department(s) in breach`, style: 3 }
        : { value: "0 breaches (Within appetite)", style: 6 },
      breachedDepartments.length > 0
        ? breachedDepartments.map((b) => `${b.department} (${b.count})`).join(", ")
        : "No department exceeds acceptable active critical limit",
    ],
    [
      "Status Distribution",
      `Open: ${summary.statusCounts.open} | Monitoring/Mitigated: ${summary.statusCounts.monitoring} | Closed: ${summary.statusCounts.closed}`,
      "Lifecycle posture across scoped risks",
    ],
    [
      "Treatment Strategy Mix",
      `Mitigate: ${summary.treatmentCounts.mitigate} | Transfer: ${summary.treatmentCounts.transfer} | Accept: ${summary.treatmentCounts.accept} | Avoid: ${summary.treatmentCounts.avoid}`,
      "Approved risk response distribution",
    ],
    [
      "Remediation Milestones",
      `${summary.milestoneCounts.completed} / ${summary.milestoneCounts.total} Completed (${summary.milestoneCounts.overdue} Overdue)`,
      "Tracked target completion milestones across scoped risks",
    ],
    [],
    [
      { value: "Active Departmental Threshold Breach Warnings", style: 1 },
      { value: "Active Critical Count", style: 1 },
      { value: "Acceptable Limit", style: 1 },
      { value: "Alert Status", style: 1 },
      { value: "Impacted Risk Codes", style: 1 },
    ],
    ...(breachedDepartments.length > 0
      ? breachedDepartments.map((b) => [
          b.department,
          b.count,
          limit,
          { value: `BREACH (+${b.count - limit})`, style: 3 },
          b.riskCodes.join(", "),
        ])
      : [
          [
            "All Active Departments",
            0,
            limit,
            { value: "WITHIN APPETITE", style: 6 },
            "None exceeding threshold",
          ],
        ]),
    [],
    [
      { value: "Exposure by Risk Owner / Department", style: 1 },
      { value: "Scoped Risks", style: 1 },
      { value: "Critical & High", style: 1 },
      { value: "Avg Inherent Score", style: 1 },
      { value: "Avg Residual Score", style: 1 },
    ],
    ...summary.ownerBreakdown.map((b) => [
      b.label,
      b.count,
      b.criticalHigh,
      b.avgInherent,
      b.avgResidual,
    ]),
    [],
    [
      { value: "Exposure by Risk Category", style: 1 },
      { value: "Scoped Risks", style: 1 },
      { value: "Critical & High", style: 1 },
      { value: "Avg Inherent Score", style: 1 },
      { value: "Avg Residual Score", style: 1 },
    ],
    ...summary.categoryBreakdown.map((b) => [
      b.label,
      b.count,
      b.criticalHigh,
      b.avgInherent,
      b.avgResidual,
    ]),
  ];

  const criteriaRows: XlsxCellInput[][] = [
    [{ value: "Probability & Impact Scoring Criteria Notes (Bank Evaluator Guide)", style: 2 }],
    [
      "Methodology",
      "Bank evaluators score each risk on two dimensions from 1 to 5. Composite Score = Likelihood x Impact (1-25). Inherent Risk reflects gross exposure before controls; Residual Risk reflects net exposure after verified controls.",
    ],
    [],
    [
      { value: "Likelihood Level", style: 1 },
      { value: "Rating", style: 1 },
      { value: "Annual Probability", style: 1 },
      { value: "Bank Evaluator Criteria Note", style: 1 },
    ],
    ...PROBABILITY_SCORING_CRITERIA.map((p) => [
      p.level,
      p.label,
      p.probability,
      p.criteria,
    ]),
    [],
    [
      { value: "Impact Level", style: 1 },
      { value: "Rating", style: 1 },
      { value: "Scale", style: 1 },
      { value: "Bank Evaluator Criteria Note", style: 1 },
    ],
    ...IMPACT_SCORING_CRITERIA.map((imp) => [
      imp.level,
      imp.label,
      "1 - 5 Severity",
      imp.criteria,
    ]),
    [],
    [
      { value: "Score Range", style: 1 },
      { value: "Severity Band", style: 1 },
      { value: "Matrix Color Tier", style: 1 },
      { value: "Governance & Escalation Note", style: 1 },
    ],
    ...SEVERITY_BAND_NOTES.map((b) => [
      b.range,
      { value: b.band, style: bandStyle(b.scoreSample) },
      b.band.toUpperCase(),
      b.guidance,
    ]),
  ];

  const trendRows: XlsxCellInput[][] = [
    [
      { value: "Month", style: 1 },
      { value: "Active Risks", style: 1 },
      { value: "Critical & High Risks", style: 1 },
      { value: "Average Risk Score", style: 1 },
    ],
    ...ctx.trendData.map((t) => [t.month, t.activeRisks, t.criticalHigh, t.avgScore]),
  ];

  const bytes = buildXlsxWorkbook([
    {
      name: "Risk Matrix 5x5",
      rows: matrixRows,
      colWidths: [26, 30, 30, 30, 30, 30],
      rowHeights: matrixRowHeights,
    },
    {
      name: "Summary Metrics",
      rows: summaryRows,
      colWidths: [36, 42, 48, 22, 26],
    },
    {
      name: "Scoring Criteria",
      rows: criteriaRows,
      colWidths: [18, 24, 28, 68],
    },
    {
      name: "Risk Register",
      rows: buildRegisterSheetRows(ctx.filteredRisks),
      colWidths: [14, 38, 16, 24, 24, 14, 14, 14, 11, 11, 14, 16, 11, 11, 14, 16, 14, 44],
    },
    {
      name: "6-Month Trend",
      rows: trendRows,
      colWidths: [18, 16, 22, 20],
    },
  ]);

  triggerDownload(
    new Blob([bytes.buffer as ArrayBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `enterprise-risk-matrix-${dateStamp}.xlsx`
  );
}

/* -------------------------------------------------------------------------- */
/* Self-contained PDF 1.4 Generator for Enterprise Risk Matrix Report         */
/* -------------------------------------------------------------------------- */

export function pdfSanitize(str: string): string {
  return str
    .replace(/\u00d7/g, "x")
    .replace(/\u2014|\u2013/g, "-")
    .replace(/\u00b7/g, "|")
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7e]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

export function truncateText(text: string, maxChars: number): string {
  const clean = text.trim();
  if (clean.length <= maxChars) return clean;
  return clean.slice(0, Math.max(1, maxChars - 3)) + "...";
}

export function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return ["-"];
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w.length > maxChars ? w.slice(0, maxChars) : w;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    lines[maxLines - 1] = truncateText(lines[maxLines - 1], maxChars);
  }
  return lines;
}

function bandPdfColors(score: number): { fill: string; border: string; text: string } {
  if (score >= 17) {
    return { fill: "1.00 0.87 0.89", border: "0.96 0.72 0.75", text: "0.71 0.17 0.23" };
  }
  if (score >= 10) {
    return { fill: "1.00 0.93 0.85", border: "0.96 0.81 0.64", text: "0.69 0.34 0.10" };
  }
  if (score >= 5) {
    return { fill: "1.00 0.97 0.87", border: "0.95 0.88 0.66", text: "0.58 0.40 0.09" };
  }
  return { fill: "0.91 0.96 0.94", border: "0.80 0.92 0.85", text: "0.11 0.42 0.30" };
}

export function exportRiskMatrixPdf(
  ctx: RiskExportContext,
  dateStamp: string
) {
  const summary = computeMatrixSummaryMetrics(ctx, dateStamp);
  const limit = ctx.deptCriticalLimit ?? 1;
  const breachedDepartments = ctx.breachedDepartments ?? [];
  const breachedCellSet = new Set(ctx.breachedCellKeys ?? []);
  // A4 Landscape: 842 x 595 points
  const W = 842;
  const H = 595;
  const M = 32;
  const pages: string[] = [];

  // ----- PAGE 1: Executive Header, Quadrant KPIs, Threshold Warning Strip, 5x5 Heat Map, Trend & Summary Metrics -----
  const p1: string[] = [];
  const drawText = (
    buf: string[],
    text: string,
    x: number,
    y: number,
    size: number,
    bold = false,
    rgb = "0.09 0.14 0.23"
  ) => {
    buf.push(
      `BT /${bold ? "F2" : "F1"} ${size} Tf ${rgb} rg ${x.toFixed(1)} ${y.toFixed(1)} Td (${pdfSanitize(text)}) Tj ET`
    );
  };

  // Top navy banner
  p1.push(`0.09 0.18 0.29 rg ${M} ${H - 80} ${W - M * 2} 50 re f`);
  drawText(
    p1,
    "ENTERPRISE GRC 360 - ENTERPRISE RISK MATRIX REPORT",
    M + 14,
    H - 48,
    13,
    true,
    "1 1 1"
  );
  drawText(
    p1,
    truncateText(
      `Generated: ${dateStamp}  |  Basis: ${ctx.basis}  |  Category: ${ctx.categoryLabel}  |  Owner: ${ctx.ownerLabel}  |  Scope: ${ctx.scopeLabel}`,
      128
    ),
    M + 14,
    H - 65,
    8.5,
    false,
    "0.83 0.89 0.95"
  );

  // Quadrant Summary Strip (5 KPI cards)
  const kpiCards = [
    { label: "Total Scoped", val: ctx.bandCounts.ALL, sub: "1-25 score", rgb: "0.09 0.18 0.29" },
    { label: "Critical Quadrant", val: ctx.bandCounts.CRITICAL, sub: "17-25 score", rgb: "0.83 0.29 0.35" },
    { label: "High Quadrant", val: ctx.bandCounts.HIGH, sub: "10-16 score", rgb: "0.89 0.48 0.21" },
    { label: "Moderate Quadrant", val: ctx.bandCounts.MODERATE, sub: "5-9 score", rgb: "0.83 0.61 0.15" },
    { label: "Low Quadrant", val: ctx.bandCounts.LOW, sub: "1-4 score", rgb: "0.15 0.64 0.49" },
  ];
  const cardGap = 10;
  const cardW = (W - M * 2 - cardGap * 4) / 5;
  const cardY = H - 134;
  kpiCards.forEach((c, idx) => {
    const cx = M + idx * (cardW + cardGap);
    p1.push(`0.98 0.98 0.99 rg 0.89 0.91 0.94 RG 0.8 w ${cx.toFixed(1)} ${cardY} ${cardW.toFixed(1)} 44 re B`);
    p1.push(`${c.rgb} rg ${cx.toFixed(1)} ${cardY + 41} ${cardW.toFixed(1)} 3 re f`);
    drawText(p1, c.label, cx + 10, cardY + 29, 8.5, true, "0.41 0.47 0.55");
    drawText(p1, String(c.val), cx + 10, cardY + 11, 14.5, true, "0.09 0.18 0.29");
    drawText(p1, c.sub, cx + cardW - 56, cardY + 12, 7.5, false, "0.52 0.57 0.64");
  });

  // Active Departmental Threshold Warning Strip
  const warnY = H - 166;
  if (breachedDepartments.length > 0) {
    p1.push(`1.00 0.95 0.95 rg 0.83 0.24 0.31 RG 0.9 w ${M} ${warnY} ${W - M * 2} 24 re B`);
    const breachSummary = breachedDepartments
      .map((b) => `${b.department} (${b.count}/${limit}: ${b.riskCodes.join(", ")})`)
      .join(" | ");
    drawText(
      p1,
      truncateText(
        `THRESHOLD BREACH WARNING (${breachedDepartments.length} dept > ${limit} active critical): ${breachSummary}`,
        142
      ),
      M + 10,
      warnY + 9,
      8,
      true,
      "0.62 0.07 0.22"
    );
  } else {
    p1.push(`0.94 0.99 0.96 rg 0.15 0.64 0.49 RG 0.8 w ${M} ${warnY} ${W - M * 2} 24 re B`);
    drawText(
      p1,
      `DEPARTMENTAL THRESHOLD OK: All active departments are within acceptable critical risk limit (<= ${limit} active critical risk per dept).`,
      M + 10,
      warnY + 9,
      8,
      true,
      "0.11 0.42 0.30"
    );
  }

  // 5x5 Matrix on Left, 6-Month Trend Table + Executive Summary Metrics on Right
  const matrixLeft = M + 48;
  const matrixTop = H - 196;
  const cellW = 86;
  const cellH = 52;
  const cellGap = 4;

  drawText(p1, `5x5 Risk Matrix Heat Map (${ctx.basis} Exposure)`, M, H - 184, 11, true);

  const cellMap = new Map<string, EnterpriseRiskItem[]>();
  for (const r of ctx.scopedRisks) {
    const c = getCoords(r, ctx.basis);
    const key = `${c.likelihood}-${c.impact}`;
    const list = cellMap.get(key) || [];
    list.push(r);
    cellMap.set(key, list);
  }

  const lLevels = [5, 4, 3, 2, 1];
  const lNames: Record<number, string> = {
    5: "L5 Almost",
    4: "L4 Likely",
    3: "L3 Possible",
    2: "L2 Unlikely",
    1: "L1 Rare",
  };
  const iNames: Record<number, string> = {
    1: "I1 Negligible",
    2: "I2 Minor",
    3: "I3 Moderate",
    4: "I4 Major",
    5: "I5 Severe",
  };

  lLevels.forEach((l, rIdx) => {
    const cy = matrixTop - (rIdx + 1) * cellH - rIdx * cellGap;
    drawText(p1, lNames[l], M, cy + cellH / 2 - 3, 7.5, true, "0.37 0.44 0.52");
    for (let i = 1; i <= 5; i++) {
      const cx = matrixLeft + (i - 1) * (cellW + cellGap);
      const score = l * i;
      const cellKey = `${l}-${i}`;
      const colors = bandPdfColors(score);
      const list = cellMap.get(cellKey) || [];
      const isBreachedCell = breachedCellSet.has(cellKey);
      const borderRgb = isBreachedCell ? "0.70 0.08 0.22" : colors.border;
      const borderWidth = isBreachedCell ? "1.8" : "0.8";
      p1.push(
        `${colors.fill} rg ${borderRgb} RG ${borderWidth} w ${cx.toFixed(1)} ${cy.toFixed(1)} ${cellW} ${cellH} re B`
      );
      drawText(p1, `Score ${score}`, cx + 6, cy + cellH - 12, 8, true, colors.text);
      if (isBreachedCell) {
        p1.push(`0.70 0.08 0.22 rg ${(cx + cellW - 38).toFixed(1)} ${(cy + cellH - 14).toFixed(1)} 33 10 re f`);
        drawText(p1, "BREACH", cx + cellW - 35, cy + cellH - 11.5, 6.2, true, "1 1 1");
      } else if (list.length > 0) {
        drawText(
          p1,
          `${list.length} risk${list.length > 1 ? "s" : ""}`,
          cx + cellW - 36,
          cy + cellH - 12,
          7.5,
          true,
          colors.text
        );
      }
      if (list.length > 0) {
        const codesText = list.map((r) => r.risk_code).join(", ");
        const lines = wrapText(codesText, 16, 2);
        lines.forEach((ln, li) => {
          drawText(p1, ln, cx + 6, cy + cellH - 25 - li * 9.5, 7.2, false, colors.text);
        });
      } else {
        drawText(p1, "0 risks", cx + 6, cy + 11, 7.2, false, colors.text);
      }
    }
  });

  // X-axis labels
  const xLabelY = matrixTop - 5 * cellH - 4 * cellGap - 15;
  for (let i = 1; i <= 5; i++) {
    const cx = matrixLeft + (i - 1) * (cellW + cellGap);
    drawText(p1, iNames[i], cx + 10, xLabelY, 8, true, "0.37 0.44 0.52");
  }

  // Right column: 6-Month Risk Trend & Executive Summary Metrics
  const rightX = matrixLeft + 5 * (cellW + cellGap) + 18;
  const rightW = W - M - rightX;
  drawText(p1, "6-Month Historical Risk Trend", rightX, H - 184, 11, true);
  p1.push(`0.98 0.98 0.99 rg 0.89 0.91 0.94 RG 0.8 w ${rightX.toFixed(1)} ${matrixTop - 166} ${rightW.toFixed(1)} 166 re B`);

  // Trend table headers
  p1.push(`0.09 0.18 0.29 rg ${rightX.toFixed(1)} ${matrixTop - 22} ${rightW.toFixed(1)} 22 re f`);
  drawText(p1, "Month", rightX + 8, matrixTop - 15, 8, true, "1 1 1");
  drawText(p1, "Active", rightX + 84, matrixTop - 15, 8, true, "1 1 1");
  drawText(p1, "Crit/High", rightX + 132, matrixTop - 15, 8, true, "1 1 1");
  drawText(p1, "Avg Score", rightX + 194, matrixTop - 15, 8, true, "1 1 1");

  ctx.trendData.forEach((pt, idx) => {
    const ry = matrixTop - 40 - idx * 23;
    if (idx % 2 === 1) {
      p1.push(`0.95 0.97 0.99 rg ${rightX + 1} ${ry - 4} ${rightW - 2} 21 re f`);
    }
    drawText(p1, pt.month, rightX + 8, ry + 3, 8.5, true);
    drawText(p1, String(pt.activeRisks), rightX + 92, ry + 3, 8.5, false);
    drawText(p1, String(pt.criticalHigh), rightX + 146, ry + 3, 8.5, false, "0.83 0.29 0.35");
    drawText(p1, pt.avgScore.toFixed(1), rightX + 204, ry + 3, 8.5, false);
  });

  // Executive Summary Metrics Card below trend
  const noteY = 76;
  const noteH = 144;
  p1.push(`0.96 0.97 0.99 rg 0.89 0.91 0.94 RG 0.8 w ${rightX.toFixed(1)} ${noteY} ${rightW.toFixed(1)} ${noteH} re B`);
  p1.push(`0.09 0.18 0.29 rg ${rightX.toFixed(1)} ${noteY + noteH - 22} ${rightW.toFixed(1)} 22 re f`);
  drawText(p1, "Executive Summary Metrics", rightX + 10, noteY + noteH - 15, 9, true, "1 1 1");
  drawText(
    p1,
    `Avg Inherent: ${summary.avgInherent.toFixed(1)}  |  Avg Residual: ${summary.avgResidual.toFixed(1)}  |  Reduction: ${summary.riskReductionPct}%`,
    rightX + 10,
    noteY + 106,
    8,
    true,
    "0.09 0.18 0.29"
  );
  drawText(
    p1,
    `Status: Open ${summary.statusCounts.open} | Monitoring ${summary.statusCounts.monitoring} | Closed ${summary.statusCounts.closed}`,
    rightX + 10,
    noteY + 90,
    8,
    false,
    "0.33 0.40 0.49"
  );
  drawText(
    p1,
    `Treatments: Mitigate ${summary.treatmentCounts.mitigate} | Transfer ${summary.treatmentCounts.transfer} | Accept/Avoid ${summary.treatmentCounts.accept + summary.treatmentCounts.avoid}`,
    rightX + 10,
    noteY + 74,
    8,
    false,
    "0.33 0.40 0.49"
  );
  drawText(
    p1,
    `Milestones: ${summary.milestoneCounts.completed}/${summary.milestoneCounts.total} Completed (${summary.milestoneCounts.overdue} Overdue)`,
    rightX + 10,
    noteY + 58,
    8,
    false,
    "0.33 0.40 0.49"
  );
  drawText(
    p1,
    `Dept Critical Breaches: ${breachedDepartments.length} (Limit <= ${limit} active critical)`,
    rightX + 10,
    noteY + 42,
    8,
    true,
    breachedDepartments.length > 0 ? "0.70 0.08 0.22" : "0.11 0.42 0.30"
  );
  drawText(
    p1,
    truncateText(`Category: ${ctx.categoryLabel}  |  Owner: ${ctx.ownerLabel}`, 46),
    rightX + 10,
    noteY + 26,
    8,
    false,
    "0.33 0.40 0.49"
  );
  drawText(
    p1,
    truncateText(
      `Register Rows: ${ctx.filteredRisks.length} (${ctx.activeOnly ? "Active" : "All"}) | Search: ${ctx.searchTerm.trim() || "None"}`,
      46
    ),
    rightX + 10,
    noteY + 10,
    8,
    false,
    "0.33 0.40 0.49"
  );

  drawText(p1, "Enterprise GRC 360 - Confidential Internal Risk Report", M, 20, 8, false, "0.52 0.57 0.64");
  pages.push(p1.join("\n"));

  // ----- PAGE 2: Probability & Impact Scoring Criteria Notes & Departmental Threshold Assessment -----
  const p2: string[] = [];
  drawText(
    p2,
    "Probability & Impact Scoring Criteria Notes & Threshold Assessment",
    M,
    H - 42,
    13,
    true,
    "0.09 0.18 0.29"
  );
  drawText(
    p2,
    `Bank Evaluator Scoring Scale (1-5 Likelihood x 1-5 Impact = 1-25)  |  Acceptable Dept Critical Limit: <= ${limit} active critical risk(s)`,
    M,
    H - 58,
    8.5,
    false,
    "0.41 0.47 0.55"
  );

  // Departmental Threshold Assessment Section
  const threshTop = H - 78;
  drawText(p2, "1. Departmental Critical Risk Threshold Warnings", M, threshTop, 10, true, "0.09 0.18 0.29");
  const threshBoxY = threshTop - 68;
  if (breachedDepartments.length > 0) {
    p2.push(`1.00 0.96 0.96 rg 0.83 0.24 0.31 RG 0.8 w ${M} ${threshBoxY} ${W - M * 2} 60 re B`);
    breachedDepartments.slice(0, 3).forEach((b, idx) => {
      drawText(
        p2,
        truncateText(
          `ALERT: ${b.department} holds ${b.count} active critical risk(s) (Limit: ${limit}, Excess: +${b.count - limit}) -> Codes: ${b.riskCodes.join(", ")}`,
          128
        ),
        M + 10,
        threshBoxY + 43 - idx * 16,
        8.2,
        true,
        "0.62 0.07 0.22"
      );
    });
  } else {
    p2.push(`0.94 0.99 0.96 rg 0.15 0.64 0.49 RG 0.8 w ${M} ${threshBoxY + 24} ${W - M * 2} 36 re B`);
    drawText(
      p2,
      `WITHIN APPETITE: No business unit or risk owner exceeds the acceptable limit of ${limit} active critical risk(s).`,
      M + 10,
      threshBoxY + 38,
      8.5,
      true,
      "0.11 0.42 0.30"
    );
  }

  // Two-column Scoring Criteria Tables
  const tableTop = H - 178;
  const colGap = 16;
  const halfW = (W - M * 2 - colGap) / 2;
  const rightCritX = M + halfW + colGap;

  drawText(p2, "2. Probability / Likelihood Criteria (L1-L5)", M, tableTop + 8, 10, true, "0.09 0.18 0.29");
  drawText(p2, "3. Impact / Severity Criteria (I1-I5)", rightCritX, tableTop + 8, 10, true, "0.09 0.18 0.29");

  // Headers
  p2.push(`0.09 0.18 0.29 rg ${M} ${tableTop - 20} ${halfW} 20 re f`);
  drawText(p2, "Level & Probability", M + 8, tableTop - 13, 8, true, "1 1 1");
  drawText(p2, "Bank Evaluator Criteria", M + 128, tableTop - 13, 8, true, "1 1 1");

  p2.push(`0.09 0.18 0.29 rg ${rightCritX} ${tableTop - 20} ${halfW} 20 re f`);
  drawText(p2, "Level & Rating", rightCritX + 8, tableTop - 13, 8, true, "1 1 1");
  drawText(p2, "Bank Evaluator Criteria", rightCritX + 102, tableTop - 13, 8, true, "1 1 1");

  const critRowH = 40;
  PROBABILITY_SCORING_CRITERIA.forEach((pItem, idx) => {
    const ry = tableTop - 20 - (idx + 1) * critRowH;
    const bg = idx % 2 === 0 ? "1 1 1" : "0.97 0.98 0.99";
    p2.push(`${bg} rg 0.89 0.91 0.94 RG 0.6 w ${M} ${ry} ${halfW} ${critRowH} re B`);
    drawText(p2, `${pItem.level} ${pItem.label}`, M + 8, ry + 24, 8, true, "0.09 0.18 0.29");
    drawText(p2, pItem.probability, M + 8, ry + 11, 7.2, false, "0.41 0.47 0.55");
    wrapText(pItem.criteria, 48, 2).forEach((ln, li) => {
      drawText(p2, ln, M + 128, ry + 24 - li * 11, 7.5, false, "0.20 0.26 0.35");
    });
  });

  IMPACT_SCORING_CRITERIA.forEach((iItem, idx) => {
    const ry = tableTop - 20 - (idx + 1) * critRowH;
    const bg = idx % 2 === 0 ? "1 1 1" : "0.97 0.98 0.99";
    p2.push(`${bg} rg 0.89 0.91 0.94 RG 0.6 w ${rightCritX} ${ry} ${halfW} ${critRowH} re B`);
    drawText(p2, `${iItem.level} ${iItem.label}`, rightCritX + 8, ry + 21, 8, true, "0.09 0.18 0.29");
    wrapText(iItem.criteria, 53, 2).forEach((ln, li) => {
      drawText(p2, ln, rightCritX + 102, ry + 24 - li * 11, 7.5, false, "0.20 0.26 0.35");
    });
  });

  // Composite Score Bands strip at bottom of Page 2
  const bandY = 64;
  drawText(p2, "4. Composite Score Bands & Governance Escalation Guidance (L x I = 1-25)", M, bandY + 62, 10, true, "0.09 0.18 0.29");
  const bandW = (W - M * 2 - 30) / 4;
  SEVERITY_BAND_NOTES.forEach((b, idx) => {
    const bx = M + idx * (bandW + 10);
    const bc = bandPdfColors(b.scoreSample);
    p2.push(`${bc.fill} rg ${bc.border} RG 0.8 w ${bx.toFixed(1)} ${bandY} ${bandW.toFixed(1)} 52 re B`);
    drawText(p2, `${b.band} (${b.range})`, bx + 8, bandY + 37, 8.5, true, bc.text);
    wrapText(b.guidance, 34, 2).forEach((ln, li) => {
      drawText(p2, ln, bx + 8, bandY + 23 - li * 10, 7.2, false, bc.text);
    });
  });

  drawText(p2, "Enterprise GRC 360 - Bank Evaluator Scoring Criteria & Thresholds", M, 20, 8, false, "0.52 0.57 0.64");
  pages.push(p2.join("\n"));

  // ----- PAGE 3+: Filtered Enterprise Risk Register Table -----
  const colDefs = [
    { label: "Code", w: 62 },
    { label: "Risk Title", w: 215 },
    { label: "Category", w: 78 },
    { label: "Owner", w: 120 },
    { label: "Inherent", w: 75 },
    { label: "Residual", w: 75 },
    { label: "Treatment", w: 73 },
    { label: "Status", w: 80 },
  ];

  const rowsPerPage = 16;
  const totalRegisterPages = Math.max(1, Math.ceil(ctx.filteredRisks.length / rowsPerPage));

  for (let pIdx = 0; pIdx < totalRegisterPages; pIdx++) {
    const pBuf: string[] = [];
    drawText(pBuf, "Enterprise Risk Register (Filtered Scope)", M, H - 42, 13, true, "0.09 0.18 0.29");
    drawText(
      pBuf,
      truncateText(
        `Scope: ${ctx.scopeLabel}  |  Category: ${ctx.categoryLabel}  |  Owner: ${ctx.ownerLabel}  |  Total Rows: ${ctx.filteredRisks.length}`,
        128
      ),
      M,
      H - 58,
      8.5,
      false,
      "0.41 0.47 0.55"
    );

    const headerY = H - 88;
    pBuf.push(`0.09 0.18 0.29 rg ${M} ${headerY} ${W - M * 2} 22 re f`);
    let cx = M + 6;
    for (const col of colDefs) {
      drawText(pBuf, col.label, cx, headerY + 7, 8.5, true, "1 1 1");
      cx += col.w;
    }

    const slice = ctx.filteredRisks.slice(pIdx * rowsPerPage, (pIdx + 1) * rowsPerPage);
    if (slice.length === 0) {
      drawText(pBuf, "No risks match the active filter criteria.", M + 8, headerY - 26, 9.5, false, "0.45 0.50 0.58");
    } else {
      slice.forEach((r, idx) => {
        const rowH = 26;
        const ry = headerY - (idx + 1) * rowH;
        const bg = idx % 2 === 0 ? "1 1 1" : "0.97 0.98 0.99";
        pBuf.push(`${bg} rg 0.89 0.91 0.94 RG 0.5 w ${M} ${ry} ${W - M * 2} ${rowH} re B`);

        const inh = getCoords(r, "INHERENT");
        const res = getCoords(r, "RESIDUAL");

        let rx = M + 6;
        drawText(pBuf, r.risk_code, rx, ry + 9, 8, true);
        rx += colDefs[0].w;
        drawText(pBuf, truncateText(r.title, 42), rx, ry + 9, 8, false);
        rx += colDefs[1].w;
        drawText(pBuf, truncateText(r.category || "Enterprise", 15), rx, ry + 9, 8, false);
        rx += colDefs[2].w;
        drawText(pBuf, truncateText(r.owner || "Unassigned", 22), rx, ry + 9, 8, false);
        rx += colDefs[3].w;
        drawText(pBuf, `${inh.score} (${inh.band})`, rx, ry + 9, 8, true, bandPdfColors(inh.score).text);
        rx += colDefs[4].w;
        drawText(pBuf, `${res.score} (${res.band})`, rx, ry + 9, 8, true, bandPdfColors(res.score).text);
        rx += colDefs[5].w;
        drawText(pBuf, r.treatment, rx, ry + 9, 8, false);
        rx += colDefs[6].w;
        drawText(pBuf, r.status, rx, ry + 9, 8, true);
      });
    }

    drawText(pBuf, "Enterprise GRC 360 - Enterprise Risk Management", M, 20, 8, false, "0.52 0.57 0.64");
    pages.push(pBuf.join("\n"));
  }

  // Stamp consistent Page X of Y footers across all pages
  const totalPages = pages.length;
  for (let i = 0; i < totalPages; i++) {
    pages[i] += `\nBT /F1 8 Tf 0.52 0.57 0.64 rg ${(W - M - 60).toFixed(1)} 20.0 Td (Page ${i + 1} of ${totalPages}) Tj ET`;
  }

  // Assemble PDF objects
  const objects: string[] = [];
  const pageObjIds: number[] = [];
  const nextObjId = () => objects.length + 1;

  // 1: Catalog, 2: Pages, 3: Helvetica, 4: Helvetica-Bold
  objects.push(""); // placeholder 1
  objects.push(""); // placeholder 2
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
    `enterprise-risk-matrix-${dateStamp}.pdf`
  );
}
