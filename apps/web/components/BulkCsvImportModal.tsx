"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Upload, X } from "lucide-react";
import { downloadCsvFile } from "@/components/IfbCatalogChartsAndReport";

interface BulkCsvImportModalProps {
  open: boolean;
  apiBase: string;
  token: string;
  allowedModules: string[];
  onClose: () => void;
  onImported: () => void;
  onNotify?: (msg: string) => void;
}

interface ParsedRow {
  rowNum: number;
  module: string;
  title: string;
  description: string;
  priority: string;
  owner: string;
  dueDate: string;
  errors: string[];
}

const VALID_PRIORITIES = new Set(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);

function parseCsvText(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (ch === '"') {
      if (inQuotes && next === '"') {
        field += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      row.push(field.trim());
      field = "";
    } else if ((ch === "\n" || ch === "\r") && !inQuotes) {
      if (ch === "\r" && next === "\n") i++;
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}

export default function BulkCsvImportModal({
  open,
  apiBase,
  token,
  allowedModules,
  onClose,
  onImported,
  onNotify,
}: BulkCsvImportModalProps) {
  const [rawCsv, setRawCsv] = useState("");
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState<{ done: number; total: number; failed: number } | null>(null);
  const [inputMode, setInputMode] = useState<"file" | "paste">("file");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const parsedRows = useMemo<ParsedRow[]>(() => {
    if (!rawCsv.trim()) return [];
    const matrix = parseCsvText(rawCsv);
    if (matrix.length === 0) return [];
    const firstLower = matrix[0].map((c) => c.toLowerCase().replace(/[^a-z]/g, ""));
    const hasHeader = firstLower.includes("title") || firstLower.includes("module");
    const dataRows = hasHeader ? matrix.slice(1) : matrix;

    const colIdx = (names: string[], fallback: number) => {
      if (!hasHeader) return fallback;
      const idx = firstLower.findIndex((c) => names.includes(c));
      return idx >= 0 ? idx : -1;
    };
    const mIdx = colIdx(["module"], 0);
    const tIdx = colIdx(["title", "name", "item"], 1);
    const dIdx = colIdx(["description", "desc", "details"], 2);
    const pIdx = colIdx(["priority", "severity"], 3);
    const oIdx = colIdx(["owner", "assignee"], 4);
    const dueIdx = colIdx(["duedate", "due", "deadline"], 5);

    const allowedLower = new Set(allowedModules.map((m) => m.toLowerCase()));
    return dataRows.map((cells, i) => {
      const mod = mIdx >= 0 ? cells[mIdx] || "" : allowedModules[0] || "Internal Audit";
      const title = tIdx >= 0 ? cells[tIdx] || "" : "";
      const description = dIdx >= 0 ? cells[dIdx] || "" : "";
      const priority = (pIdx >= 0 ? cells[pIdx] || "MEDIUM" : "MEDIUM").toUpperCase();
      const owner = oIdx >= 0 ? cells[oIdx] || "" : "";
      const dueDate = dueIdx >= 0 ? cells[dueIdx] || "" : "";
      const errors: string[] = [];

      if (!title) errors.push("Title is required");
      if (!mod) errors.push("Module is required");
      else if (allowedModules.length > 0 && !allowedLower.has(mod.toLowerCase())) {
        errors.push("Module not permitted for your role");
      }
      if (!VALID_PRIORITIES.has(priority)) {
        errors.push(`Invalid priority "${priority}"`);
      }
      if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
        errors.push("Due date must be YYYY-MM-DD");
      }
      return {
        rowNum: i + (hasHeader ? 2 : 1),
        module: mod,
        title,
        description,
        priority,
        owner,
        dueDate,
        errors,
      };
    });
  }, [rawCsv, allowedModules]);

  if (!open) return null;

  const validRows = parsedRows.filter((r) => r.errors.length === 0);
  const invalidCount = parsedRows.length - validRows.length;

  const handleDownloadTemplate = () => {
    const sampleMod = allowedModules[0] || "Internal Audit";
    downloadCsvFile(
      "hijra-grc-work-items-template.csv",
      ["module", "title", "description", "priority", "owner", "dueDate"],
      [
        [
          sampleMod,
          "Verify privileged access review evidence",
          "Quarterly PAM sign-off for core banking databases",
          "HIGH",
          "IT Security Lead",
          "2027-01-31",
        ],
        [
          sampleMod,
          "Update NBE directive compliance matrix",
          "Map newly issued circular clauses to active controls",
          "MEDIUM",
          "Compliance Officer",
          "2027-02-15",
        ],
      ]
    );
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    setRawCsv(text);
    setImportProgress(null);
  };

  const handleCommitImport = async () => {
    if (validRows.length === 0) return;
    setImporting(true);
    let done = 0;
    let failed = 0;
    setImportProgress({ done: 0, total: validRows.length, failed: 0 });
    for (const row of validRows) {
      try {
        const res = await fetch(`${apiBase}/work-items`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            module: row.module,
            title: row.title,
            description: row.description,
            priority: row.priority,
            owner: row.owner || undefined,
            dueDate: row.dueDate || undefined,
            status: "OPEN",
          }),
        });
        if (!res.ok) failed++;
      } catch {
        failed++;
      }
      done++;
      setImportProgress({ done, total: validRows.length, failed });
    }
    setImporting(false);
    const succeeded = validRows.length - failed;
    onNotify?.(
      failed > 0
        ? `Imported ${succeeded} work items (${failed} failed).`
        : `Successfully imported ${succeeded} validated work items.`
    );
    if (succeeded > 0) {
      onImported();
      if (failed === 0) {
        setRawCsv("");
        onClose();
      }
    }
  };

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Bulk CSV Import"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="csv-modal">
        <div className="modal-top">
          <div>
            <div className="eyebrow">DATA OPERATIONS · VALIDATED IMPORT</div>
            <h2>Guided Bulk CSV Import</h2>
            <p>Upload or paste CSV rows, preview validation checks, and import valid items directly into the GRC register.</p>
          </div>
          <button type="button" className="iconbtn" onClick={onClose} aria-label="Close bulk import">
            <X size={18} />
          </button>
        </div>

        <div className="csv-toolbar">
          <div className="segmented-control">
            <button
              type="button"
              className={inputMode === "file" ? "seg-btn active" : "seg-btn"}
              onClick={() => setInputMode("file")}
            >
              Upload File
            </button>
            <button
              type="button"
              className={inputMode === "paste" ? "seg-btn active" : "seg-btn"}
              onClick={() => setInputMode("paste")}
            >
              Paste CSV
            </button>
          </div>
          <button type="button" className="secondary" onClick={handleDownloadTemplate}>
            <Download size={14} /> Download Template
          </button>
        </div>

        {inputMode === "file" ? (
          <label className="csv-dropzone">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => void handleFileChange(e.target.files?.[0])}
            />
            <Upload size={22} />
            <b>Click to select a CSV file</b>
            <small>Expected columns: module, title, description, priority, owner, dueDate (YYYY-MM-DD)</small>
          </label>
        ) : (
          <textarea
            className="csv-textarea"
            rows={5}
            placeholder="module,title,description,priority,owner,dueDate&#10;Internal Audit,Review firewall rules,Annual rulebase review,HIGH,CISO,2027-02-28"
            value={rawCsv}
            onChange={(e) => {
              setRawCsv(e.target.value);
              setImportProgress(null);
            }}
          />
        )}

        {parsedRows.length > 0 && (
          <>
            <div className="csv-stats tabular-nums">
              <span className="csv-stat total">
                <FileSpreadsheet size={13} /> {parsedRows.length} rows parsed
              </span>
              <span className="csv-stat ok">
                <CheckCircle2 size={13} /> {validRows.length} valid
              </span>
              {invalidCount > 0 && (
                <span className="csv-stat err">
                  <AlertCircle size={13} /> {invalidCount} need fixes
                </span>
              )}
            </div>

            <div className="csv-preview-wrap">
              <table className="csv-preview-table">
                <thead>
                  <tr>
                    <th>Row</th>
                    <th>Status</th>
                    <th>Module</th>
                    <th>Title</th>
                    <th>Priority</th>
                    <th>Due Date</th>
                    <th>Validation Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.slice(0, 50).map((row) => (
                    <tr key={row.rowNum} className={row.errors.length > 0 ? "is-invalid" : ""}>
                      <td className="tabular-nums">{row.rowNum}</td>
                      <td>
                        {row.errors.length === 0 ? (
                          <span className="status closed">Valid</span>
                        ) : (
                          <span className="priority critical">Invalid</span>
                        )}
                      </td>
                      <td>{row.module || "—"}</td>
                      <td>{row.title || "—"}</td>
                      <td>{row.priority || "—"}</td>
                      <td className="tabular-nums">{row.dueDate || "—"}</td>
                      <td className="csv-err-cell">
                        {row.errors.length === 0 ? "Ready to import" : row.errors.join(" · ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {importProgress && (
          <div className="csv-progress-bar">
            <div
              className="csv-progress-fill"
              style={{ width: `${Math.round((importProgress.done / Math.max(1, importProgress.total)) * 100)}%` }}
            />
            <span>
              Importing {importProgress.done} / {importProgress.total} ({importProgress.failed} failed)
            </span>
          </div>
        )}

        <div className="actions">
          <button type="button" className="secondary" onClick={onClose} disabled={importing}>
            Cancel
          </button>
          <button
            type="button"
            className="primary"
            disabled={importing || validRows.length === 0}
            onClick={() => void handleCommitImport()}
          >
            <Upload size={14} /> {importing ? "Importing..." : `Import ${validRows.length} Valid Row${validRows.length === 1 ? "" : "s"}`}
          </button>
        </div>
      </div>
    </div>
  );
}
