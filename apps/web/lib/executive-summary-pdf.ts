/**
 * Pure TypeScript PDF 1.4 generator for instant one-click Executive Summary PDF export.
 * Requires zero external packages and produces a crisp, standards-compliant multi-page PDF.
 */

export interface ExecutivePdfKpi {
  label: string;
  value: string;
  sublabel?: string;
}

export interface ExecutivePdfSection {
  title: string;
  lines: string[];
  accent?: "blue" | "emerald" | "amber" | "red";
}

export interface ExecutivePdfInput {
  brandTitle: string;
  reportTitle: string;
  asOfDate: string;
  generatedAt: string;
  selectedSectionsLabel: string;
  kpis: ExecutivePdfKpi[];
  sections: ExecutivePdfSection[];
}

function pdfEscape(input: string): string {
  // Strip non-WinAnsi/non-ASCII chars cleanly so Helvetica renders reliably in all PDF readers
  return String(input || "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, "*")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [""];
  const words = clean.split(" ");
  const out: string[] = [];
  let line = "";
  for (const w of words) {
    if (!line) {
      line = w;
    } else if (line.length + 1 + w.length <= maxChars) {
      line += " " + w;
    } else {
      out.push(line);
      line = w;
    }
  }
  if (line) out.push(line);
  return out;
}

function accentRgb(accent?: ExecutivePdfSection["accent"]): string {
  if (accent === "emerald") return "0.02 0.59 0.41";
  if (accent === "amber") return "0.85 0.47 0.02";
  if (accent === "red") return "0.73 0.11 0.11";
  return "0.04 0.30 0.76";
}

export function buildExecutiveSummaryPdfBytes(input: ExecutivePdfInput): Uint8Array {
  const PAGE_W = 595; // A4 pt
  const PAGE_H = 842;
  const MARGIN_X = 36;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;
  const FOOTER_Y = 30;

  const pageStreams: string[] = [];
  let cmds: string[] = [];
  let y = PAGE_H;

  const pushPage = () => {
    if (cmds.length > 0) pageStreams.push(cmds.join("\n"));
    cmds = [];
    y = PAGE_H - 42;
  };

  const drawText = (
    text: string,
    x: number,
    baselineY: number,
    size: number,
    font: "F1" | "F2" = "F1",
    rgb = "0.06 0.14 0.26"
  ) => {
    cmds.push(`BT /${font} ${size} Tf ${rgb} rg 1 0 0 1 ${x.toFixed(1)} ${baselineY.toFixed(1)} Tm (${pdfEscape(text)}) Tj ET`);
  };

  const drawRect = (x: number, bottomY: number, w: number, h: number, fillRgb: string, strokeRgb?: string) => {
    cmds.push("q");
    cmds.push(`${fillRgb} rg`);
    if (strokeRgb) {
      cmds.push(`${strokeRgb} RG 0.6 w`);
      cmds.push(`${x.toFixed(1)} ${bottomY.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re B`);
    } else {
      cmds.push(`${x.toFixed(1)} ${bottomY.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
    }
    cmds.push("Q");
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < FOOTER_Y + 26) {
      pushPage();
      // Subtle continuation header
      drawRect(MARGIN_X, PAGE_H - 34, CONTENT_W, 1.5, "0.04 0.30 0.76");
      drawText(`${input.brandTitle} - ${input.reportTitle} (continued)`, MARGIN_X, PAGE_H - 27, 8, "F2", "0.35 0.45 0.58");
      drawText(`As of ${input.asOfDate}`, PAGE_W - MARGIN_X - 75, PAGE_H - 27, 8, "F1", "0.35 0.45 0.58");
      y = PAGE_H - 52;
    }
  };

  // --- PAGE 1 HEADER BANNER ---
  const bannerH = 74;
  drawRect(0, PAGE_H - bannerH, PAGE_W, bannerH, "0.03 0.21 0.66");
  // Emerald right accent bar
  drawRect(PAGE_W - 140, PAGE_H - bannerH, 140, bannerH, "0.02 0.48 0.33");
  drawText(input.brandTitle.toUpperCase(), MARGIN_X, PAGE_H - 25, 9, "F2", "0.65 0.95 0.82");
  drawText(input.reportTitle, MARGIN_X, PAGE_H - 46, 17, "F2", "1 1 1");
  drawText(
    `As of ${input.asOfDate}  |  Generated ${input.generatedAt.slice(0, 16).replace("T", " ")} UTC  |  ${input.selectedSectionsLabel}`,
    MARGIN_X,
    PAGE_H - 63,
    8,
    "F1",
    "0.86 0.92 1"
  );

  y = PAGE_H - bannerH - 20;

  // --- EXECUTIVE KPI STRIP ---
  if (input.kpis.length > 0) {
    const gap = 8;
    const count = Math.min(4, input.kpis.length);
    const cardW = (CONTENT_W - gap * (count - 1)) / count;
    const cardH = 54;
    for (let i = 0; i < count; i++) {
      const k = input.kpis[i];
      const cx = MARGIN_X + i * (cardW + gap);
      drawRect(cx, y - cardH, cardW, cardH, "0.97 0.98 1", "0.84 0.89 0.95");
      drawRect(cx, y - 3, cardW, 3, i % 2 === 0 ? "0.04 0.30 0.76" : "0.02 0.59 0.41");
      drawText(k.label.toUpperCase().slice(0, 24), cx + 8, y - 16, 6.8, "F2", "0.32 0.40 0.50");
      drawText(k.value.slice(0, 16), cx + 8, y - 35, 14.5, "F2", "0.06 0.14 0.26");
      if (k.sublabel) {
        drawText(k.sublabel.slice(0, 26), cx + 8, y - 47, 6.8, "F1", "0.39 0.47 0.56");
      }
    }
    y -= cardH + 18;
  }

  // --- SECTIONS ---
  for (const sec of input.sections) {
    const wrappedLines: string[] = [];
    for (const raw of sec.lines) {
      wrappedLines.push(...wrapText(raw, 96));
    }
    const headerH = 22;
    const firstChunk = Math.min(wrappedLines.length, 3) * 12;
    ensureSpace(headerH + firstChunk + 12);

    // Section title bar
    const rgb = accentRgb(sec.accent);
    drawRect(MARGIN_X, y - 16, 3.5, 16, rgb);
    drawRect(MARGIN_X + 3.5, y - 16, CONTENT_W - 3.5, 16, "0.95 0.97 0.99");
    drawText(sec.title.slice(0, 82), MARGIN_X + 10, y - 11.5, 10, "F2", "0.06 0.14 0.26");
    y -= 26;

    if (wrappedLines.length === 0) {
      drawText("No records included for this section.", MARGIN_X + 10, y, 8.5, "F1", "0.45 0.52 0.60");
      y -= 16;
      continue;
    }

    for (const line of wrappedLines) {
      ensureSpace(14);
      drawText(line, MARGIN_X + 10, y, 8.5, "F1", "0.18 0.25 0.34");
      y -= 12.2;
    }
    y -= 10;
  }

  // Push final page
  pushPage();

  // Add footers with Page X of Y
  const totalPages = pageStreams.length;
  const finalizedStreams = pageStreams.map((stream, idx) => {
    const footer = [
      "q 0.84 0.88 0.93 RG 0.6 w",
      `${MARGIN_X} ${FOOTER_Y + 12} m ${PAGE_W - MARGIN_X} ${FOOTER_Y + 12} l S Q`,
      `BT /F1 7.2 Tf 0.42 0.49 0.58 rg 1 0 0 1 ${MARGIN_X} ${FOOTER_Y} Tm (${pdfEscape("CONFIDENTIAL - INTERNAL & BOARD GOVERNANCE USE ONLY")}) Tj ET`,
      `BT /F2 7.2 Tf 0.25 0.33 0.44 rg 1 0 0 1 ${PAGE_W - MARGIN_X - 52} ${FOOTER_Y} Tm (Page ${idx + 1} of ${totalPages}) Tj ET`,
    ].join("\n");
    return `${stream}\n${footer}`;
  });

  // --- ASSEMBLE PDF 1.4 OBJECTS ---
  const objects: string[] = [];
  const addObj = (body: string) => {
    objects.push(body);
    return objects.length;
  };

  const catalogId = addObj(""); // placeholder 1
  const pagesId = addObj(""); // placeholder 2
  const fontRegularId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const fontBoldId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");

  const pageIds: number[] = [];
  for (const content of finalizedStreams) {
    const contentLen = content.length;
    const contentId = addObj(`<< /Length ${contentLen} >>\nstream\n${content}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

  const encoder = new TextEncoder();
  const chunks: string[] = ["%PDF-1.4\n"];
  const offsets: number[] = [0];
  let byteOffset = chunks[0].length;

  for (let i = 0; i < objects.length; i++) {
    offsets.push(byteOffset);
    const entry = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    chunks.push(entry);
    byteOffset += entry.length;
  }

  const xrefOffset = byteOffset;
  chunks.push(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
  for (let i = 1; i <= objects.length; i++) {
    chunks.push(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  chunks.push(
    `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  return encoder.encode(chunks.join(""));
}
