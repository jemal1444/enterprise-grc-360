"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Download,
  FileSpreadsheet,
  GitBranch,
  History,
  Landmark,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Upload,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import { downloadCsvFile } from "@/components/IfbCatalogChartsAndReport";
import type { ItGrcSnapshotData } from "@/components/ItGrcModalsAndAnalytics";
import type { ItGrcRegisterConfig } from "@/components/it-grc-schemas";
import type {
  ItGrcAuditEvent,
  ItGrcCollectionKey,
  ItGrcViewKey,
  ItGrcWorkflowMeta,
  ItGrcWorkflowStage,
} from "@/lib/it-grc-data";
import { parseCsvText } from "@/lib/it-grc-xlsx";
import type { GrcRole } from "@/lib/grc-store";

// ---------------------------------------------------------------------------
// Shared stage badge helper
// ---------------------------------------------------------------------------
export function getWorkflowStageStyle(stage: ItGrcWorkflowStage | undefined): {
  label: string;
  bg: string;
  fg: string;
  bd: string;
} {
  switch (stage) {
    case "PENDING_REVIEW":
      return { label: "Pending Review", bg: "#eff6ff", fg: "#1d4ed8", bd: "#bfdbfe" };
    case "PENDING_APPROVAL":
      return { label: "Pending Approval", bg: "#fffbeb", fg: "#92400e", bd: "#fde68a" };
    case "APPROVED":
      return { label: "Approved", bg: "#f0fdf4", fg: "#166534", bd: "#bbf7d0" };
    case "RETURNED":
      return { label: "Returned", bg: "#fff7ed", fg: "#9a3412", bd: "#fed7aa" };
    case "REJECTED":
      return { label: "Rejected", bg: "#fef2f2", fg: "#991b1b", bd: "#fecaca" };
    default:
      return { label: "Draft", bg: "#f8fafc", fg: "#475569", bd: "#cbd5e1" };
  }
}

// ---------------------------------------------------------------------------
// 1. RECORD HISTORY & MAKER / REVIEWER / APPROVER WORKFLOW DRAWER
// ---------------------------------------------------------------------------
export interface RecordDrawerTarget {
  collection: ItGrcCollectionKey;
  recordId: number;
  code: string;
  title: string;
}

interface ItGrcRecordHistoryDrawerProps {
  target: RecordDrawerTarget | null;
  currentUsername: string;
  canEdit: boolean;
  onClose: () => void;
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>;
  onWorkflowChanged: () => Promise<void> | void;
  onNotify: (msg: string) => void;
}

export function ItGrcRecordHistoryDrawer({
  target,
  currentUsername,
  canEdit,
  onClose,
  apiFetch,
  onWorkflowChanged,
  onNotify,
}: ItGrcRecordHistoryDrawerProps) {
  const [workflow, setWorkflow] = useState<ItGrcWorkflowMeta | null>(null);
  const [events, setEvents] = useState<ItGrcAuditEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [comment, setComment] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const loadTrail = useCallback(async () => {
    if (!target) return;
    setLoading(true);
    setErrorMsg("");
    try {
      const qs = new URLSearchParams({
        collection: target.collection,
        recordId: String(target.recordId),
      });
      const res = await apiFetch(`/it-grc/audit-trail?${qs.toString()}`);
      if (res.ok) {
        const json = (await res.json()) as {
          workflow: ItGrcWorkflowMeta | null;
          events: ItGrcAuditEvent[];
        };
        setWorkflow(json.workflow);
        setEvents(Array.isArray(json.events) ? json.events : []);
      }
    } finally {
      setLoading(false);
    }
  }, [target, apiFetch]);

  useEffect(() => {
    if (!target) return;
    const t = setTimeout(() => {
      setComment("");
      setErrorMsg("");
      void loadTrail();
    }, 0);
    return () => clearTimeout(t);
  }, [target, loadTrail]);

  if (!target) return null;

  const stage: ItGrcWorkflowStage = workflow?.stage || "DRAFT";
  const stageStyle = getWorkflowStageStyle(stage);
  const me = currentUsername.trim().toLowerCase();
  const isMaker = Boolean(workflow?.makerUsername && workflow.makerUsername.toLowerCase() === me);
  const isReviewer = Boolean(
    workflow?.reviewerUsername && workflow.reviewerUsername.toLowerCase() === me
  );

  const runAction = async (action: "SUBMIT" | "REVIEW" | "RETURN" | "APPROVE" | "REJECT") => {
    setErrorMsg("");
    if ((action === "RETURN" || action === "REJECT") && comment.trim().length < 5) {
      setErrorMsg("Enter a written justification (at least 5 characters) before returning or rejecting.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch("/it-grc/workflow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collection: target.collection,
          recordId: target.recordId,
          action,
          comment: comment.trim(),
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMsg(body?.message || `Action failed (HTTP ${res.status}).`);
        return;
      }
      setComment("");
      onNotify(`${target.code} updated to ${String(body?.workflow?.stage || "").replaceAll("_", " ")}.`);
      await loadTrail();
      await onWorkflowChanged();
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    {
      label: "1. Maker",
      actor: workflow?.makerUsername || "Not submitted",
      role: workflow?.makerRole || "",
      time: workflow?.submittedAt,
      done: stage !== "DRAFT",
      active: stage === "DRAFT" || stage === "RETURNED" || stage === "REJECTED",
    },
    {
      label: "2. Reviewer",
      actor: workflow?.reviewerUsername || "Pending independent review",
      role: workflow?.reviewerRole || "",
      time: workflow?.reviewedAt,
      comment: workflow?.reviewerComment,
      done: stage === "PENDING_APPROVAL" || stage === "APPROVED",
      active: stage === "PENDING_REVIEW",
    },
    {
      label: "3. Approver",
      actor: workflow?.approverUsername || "Pending final sign-off",
      role: workflow?.approverRole || "",
      time: workflow?.approvedAt,
      comment: workflow?.approverComment,
      done: stage === "APPROVED",
      active: stage === "PENDING_APPROVAL",
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.45)",
        zIndex: 98,
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(520px, 100vw)",
          height: "100vh",
          background: "#fff",
          boxShadow: "-12px 0 36px rgba(15,23,42,0.2)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            padding: "16px 18px",
            borderBottom: "1px solid #e2e8f0",
            background: "linear-gradient(125deg, #0f172a 0%, #182e4b 100%)",
            color: "#fff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", opacity: 0.85, display: "flex", alignItems: "center", gap: 5 }}>
              <GitBranch size={12} /> MAKER / REVIEWER / APPROVER · AUDIT TRAIL
            </div>
            <h3 style={{ margin: "3px 0 2px", fontSize: 15.5, color: "#fff" }}>
              {target.code} — {target.title}
            </h3>
            <span
              style={{
                display: "inline-block",
                fontSize: 10,
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: 999,
                background: stageStyle.bg,
                color: stageStyle.fg,
                border: `1px solid ${stageStyle.bd}`,
                marginTop: 3,
              }}
            >
              {stageStyle.label}
            </span>
          </div>
          <button
            type="button"
            className="iconbtn"
            style={{ color: "#fff" }}
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "grid", gap: 16, alignContent: "start" }}>
          {/* 3-Step SoD Stepper */}
          <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, background: "#f8fafc", display: "grid", gap: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: 5 }}>
              <UserCheck size={14} color="#0f766e" /> Segregation of Duties (SoD) Approval Chain
            </div>
            <div style={{ display: "grid", gap: 8 }}>
              {steps.map((s) => (
                <div
                  key={s.label}
                  style={{
                    border: s.active ? "1px solid #2563eb" : s.done ? "1px solid #86efac" : "1px solid #e2e8f0",
                    background: s.done ? "#f0fdf4" : s.active ? "#eff6ff" : "#fff",
                    borderRadius: 8,
                    padding: "8px 10px",
                    display: "grid",
                    gap: 2,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <b style={{ fontSize: 11.5, color: "#0f172a" }}>{s.label}</b>
                    <span style={{ fontSize: 10, color: "#475569" }}>
                      {s.time ? s.time.slice(0, 16).replace("T", " ") : s.active ? "Active Step" : "Waiting"}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: "#334155" }}>
                    <b>{s.actor}</b>
                    {s.role ? ` (${s.role.replaceAll("_", " ")})` : ""}
                  </div>
                  {s.comment && (
                    <div style={{ fontSize: 10.5, color: "#475569", fontStyle: "italic", marginTop: 2 }}>
                      &ldquo;{s.comment}&rdquo;
                    </div>
                  )}
                </div>
              ))}
            </div>

            {errorMsg && (
              <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontSize: 11, padding: "7px 10px", borderRadius: 7 }}>
                {errorMsg}
              </div>
            )}

            {canEdit && (
              <div style={{ display: "grid", gap: 8, borderTop: "1px solid #e2e8f0", paddingTop: 10 }}>
                <textarea
                  rows={2}
                  placeholder="Optional note for submit/review/approve; required reason for return/reject..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  style={{ fontSize: 11.5 }}
                />

                {(stage === "DRAFT" || stage === "RETURNED" || stage === "REJECTED") && (
                  <button
                    type="button"
                    className="primary"
                    disabled={submitting}
                    onClick={() => void runAction("SUBMIT")}
                    style={{ fontSize: 11.5 }}
                  >
                    <CheckCircle2 size={13} /> {stage === "DRAFT" ? "Submit as Maker for Review" : "Re-submit as Maker"}
                  </button>
                )}

                {stage === "PENDING_REVIEW" && (
                  <>
                    {isMaker && (
                      <div style={{ fontSize: 10.5, color: "#92400e", background: "#fffbeb", border: "1px solid #fde68a", padding: "5px 8px", borderRadius: 6 }}>
                        SoD active: you submitted this record as Maker. A distinct Reviewer account must review it.
                      </div>
                    )}
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="primary"
                        disabled={submitting || isMaker}
                        onClick={() => void runAction("REVIEW")}
                        style={{ fontSize: 11.5 }}
                      >
                        <CheckCircle2 size={13} /> Pass Review &rarr; Approver
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        disabled={submitting || isMaker}
                        onClick={() => void runAction("RETURN")}
                        style={{ fontSize: 11.5, color: "#9a3412", borderColor: "#fed7aa" }}
                      >
                        <RotateCcw size={13} /> Return to Maker
                      </button>
                    </div>
                  </>
                )}

                {stage === "PENDING_APPROVAL" && (
                  <>
                    {(isMaker || isReviewer) && (
                      <div style={{ fontSize: 10.5, color: "#92400e", background: "#fffbeb", border: "1px solid #fde68a", padding: "5px 8px", borderRadius: 6 }}>
                        SoD active: you already acted as {isMaker ? "Maker" : "Reviewer"}. A distinct Approver must sign off.
                      </div>
                    )}
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="primary"
                        disabled={submitting || isMaker || isReviewer}
                        onClick={() => void runAction("APPROVE")}
                        style={{ fontSize: 11.5, background: "#0f766e" }}
                      >
                        <ShieldCheck size={13} /> Final Approve
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        disabled={submitting || isMaker || isReviewer}
                        onClick={() => void runAction("RETURN")}
                        style={{ fontSize: 11.5, color: "#9a3412", borderColor: "#fed7aa" }}
                      >
                        <RotateCcw size={13} /> Return
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        disabled={submitting || isMaker || isReviewer}
                        onClick={() => void runAction("REJECT")}
                        style={{ fontSize: 11.5, color: "#991b1b", borderColor: "#fecaca" }}
                      >
                        <XCircle size={13} /> Reject
                      </button>
                    </div>
                  </>
                )}

                {stage === "APPROVED" && (
                  <div style={{ fontSize: 11, color: "#166534", fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}>
                    <CheckCircle2 size={14} /> Fully approved through independent Maker &rarr; Reviewer &rarr; Approver sign-off.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Per-Record Change History Timeline */}
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: 5 }}>
              <History size={14} color="#182e4b" /> Change History Timeline ({events.length})
            </div>
            {loading ? (
              <div className="muted" style={{ fontSize: 11.5, padding: 12 }}>Loading timeline...</div>
            ) : events.length === 0 ? (
              <div style={{ fontSize: 11.5, color: "#64748b", padding: 14, border: "1px dashed #cbd5e1", borderRadius: 8, textAlign: "center" }}>
                No audit events recorded yet for {target.code}. Edits and workflow actions will appear here automatically.
              </div>
            ) : (
              <div style={{ display: "grid", gap: 8 }}>
                {events.map((evt) => (
                  <div
                    key={evt.id}
                    style={{
                      borderLeft: "3px solid #0f766e",
                      borderTop: "1px solid #e2e8f0",
                      borderRight: "1px solid #e2e8f0",
                      borderBottom: "1px solid #e2e8f0",
                      borderRadius: "0 8px 8px 0",
                      padding: "8px 11px",
                      background: "#fff",
                      display: "grid",
                      gap: 4,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 10, fontWeight: 800, color: "#0f766e", letterSpacing: "0.04em" }}>
                        {evt.action}
                      </span>
                      <span style={{ fontSize: 10, color: "#64748b" }} className="tabular-nums">
                        {evt.timestamp.slice(0, 16).replace("T", " ")} UTC
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: "#334155" }}>
                      <b>{evt.actor}</b>{" "}
                      <span className="muted">({evt.actorRole.replaceAll("_", " ")})</span>
                    </div>
                    {evt.comment && (
                      <div style={{ fontSize: 11, color: "#475569" }}>{evt.comment}</div>
                    )}
                    {evt.diffs.length > 0 && (
                      <div style={{ display: "grid", gap: 3, marginTop: 3, background: "#f8fafc", padding: 6, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                        {evt.diffs.map((d, idx) => (
                          <div key={idx} style={{ fontSize: 10.5, fontFamily: "ui-monospace, monospace", color: "#0f172a" }}>
                            <b>{d.field}:</b>{" "}
                            <span style={{ color: "#991b1b", textDecoration: "line-through" }}>{d.before}</span>{" "}
                            &rarr;{" "}
                            <span style={{ color: "#166534", fontWeight: 700 }}>{d.after}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. CSV IMPORT MODAL WITH PREVIEW & UPSERT SUPPORT
// ---------------------------------------------------------------------------
interface ItGrcCsvImportModalProps {
  open: boolean;
  config: ItGrcRegisterConfig | null;
  onClose: () => void;
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>;
  onImported: (msg: string) => Promise<void> | void;
}

export function ItGrcCsvImportModal({
  open,
  config,
  onClose,
  apiFetch,
  onImported,
}: ItGrcCsvImportModalProps) {
  const [parsedRows, setParsedRows] = useState<Array<Record<string, unknown>>>([]);
  const [rawCount, setRawCount] = useState(0);
  const [mode, setMode] = useState<"UPSERT" | "APPEND">("UPSERT");
  const [importing, setImporting] = useState(false);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open || !config) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErr("");
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const { headers, rows } = parseCsvText(text);
      if (headers.length === 0 || rows.length === 0) {
        setErr("CSV file appears empty or missing header row.");
        return;
      }

      // Match headers case-insensitively against field keys, field labels, or column labels
      const mapCol = (header: string): string | null => {
        const norm = header.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
        for (const f of config.fields) {
          if (f.key.toLowerCase().replace(/[^a-z0-9]/g, "") === norm) return f.key;
          if (f.label.toLowerCase().replace(/[^a-z0-9]/g, "") === norm) return f.key;
        }
        for (const c of config.columns) {
          if (c.key.toLowerCase().replace(/[^a-z0-9]/g, "") === norm) return c.key;
          if (c.label.toLowerCase().replace(/[^a-z0-9]/g, "") === norm) return c.key;
        }
        return null;
      };

      const colKeys = headers.map(mapCol);
      if (!colKeys.some(Boolean)) {
        setErr("No CSV headers matched this register. Download the template CSV for exact column names.");
        return;
      }

      const mapped = rows.slice(0, 500).map((vals) => {
        const obj: Record<string, unknown> = {};
        colKeys.forEach((key, idx) => {
          if (!key) return;
          const fieldDef = config.fields.find((f) => f.key === key);
          const rawVal = vals[idx] ?? "";
          if (fieldDef?.type === "number") {
            const n = Number(rawVal.replace(/,/g, ""));
            obj[key] = Number.isFinite(n) ? n : 0;
          } else if (fieldDef?.type === "boolean") {
            obj[key] = ["true", "yes", "1"].includes(rawVal.trim().toLowerCase());
          } else {
            obj[key] = rawVal;
          }
        });
        return obj;
      });
      setRawCount(rows.length);
      setParsedRows(mapped);
    } catch {
      setErr("Failed to parse CSV file.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const downloadTemplate = () => {
    downloadCsvFile(
      `template-${config.csvFilename}`,
      config.fields.map((f) => f.key),
      [
        config.fields.map((f) =>
          f.type === "select" && f.options?.[0]
            ? f.options[0]
            : f.type === "number"
              ? "1"
              : f.type === "boolean"
                ? "true"
                : f.type === "date"
                  ? "2027-01-31"
                  : `Sample ${f.label}`
        ),
      ]
    );
  };

  const handleSubmit = async () => {
    if (parsedRows.length === 0) return;
    setImporting(true);
    setErr("");
    try {
      const res = await apiFetch("/it-grc/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collection: config.collection, rows: parsedRows, mode }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setErr(body?.message || "CSV import failed.");
        return;
      }
      setParsedRows([]);
      setRawCount(0);
      await onImported(
        `Imported ${config.title}: ${body?.created ?? 0} created, ${body?.updated ?? 0} updated.`
      );
      onClose();
    } finally {
      setImporting(false);
    }
  };

  const previewCols = config.columns.slice(0, 5);

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.5)",
        zIndex: 97,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 720,
          maxHeight: "88vh",
          overflowY: "auto",
          background: "#fff",
          borderRadius: 12,
          padding: 18,
          display: "grid",
          gap: 12,
          boxShadow: "0 20px 50px rgba(15,23,42,0.25)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, color: "#0f766e", letterSpacing: "0.06em" }}>
              <FileSpreadsheet size={12} style={{ display: "inline", marginRight: 4 }} />
              BULK CSV IMPORT
            </div>
            <h3 style={{ margin: "2px 0 0", fontSize: 15.5 }}>{config.title}</h3>
          </div>
          <button type="button" className="iconbtn" onClick={onClose}><X size={16} /></button>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", background: "#f8fafc", padding: 12, borderRadius: 9, border: "1px solid #cbd5e1" }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={(e) => void handleFile(e)} style={{ fontSize: 11.5 }} />
            <select
              className="ia-inline-select"
              value={mode}
              onChange={(e) => setMode(e.target.value as "UPSERT" | "APPEND")}
            >
              <option value="UPSERT">Update matching codes &amp; append new</option>
              <option value="APPEND">Append all rows as new records</option>
            </select>
          </div>
          <button type="button" className="secondary" onClick={downloadTemplate} style={{ fontSize: 11 }}>
            <Download size={12} /> Template CSV
          </button>
        </div>

        {err && (
          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontSize: 11.5, padding: "8px 10px", borderRadius: 7 }}>
            {err}
          </div>
        )}

        {parsedRows.length > 0 && (
          <div style={{ display: "grid", gap: 8 }}>
            <div style={{ fontSize: 11.5, color: "#0f172a" }}>
              Previewing first <b>{Math.min(6, parsedRows.length)}</b> of <b>{parsedRows.length}</b> validated rows
              {rawCount > 500 ? " (capped at 500 per batch)." : "."}
            </div>
            <div className="tablewrap">
              <table style={{ fontSize: 11 }}>
                <thead>
                  <tr>{previewCols.map((c) => <th key={c.key}>{c.label}</th>)}</tr>
                </thead>
                <tbody>
                  {parsedRows.slice(0, 6).map((r, i) => (
                    <tr key={i}>
                      {previewCols.map((c) => (
                        <td key={c.key}>{String(r[c.key] ?? "—")}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 6, borderTop: "1px solid #e2e8f0" }}>
          <button type="button" className="secondary" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="primary"
            disabled={parsedRows.length === 0 || importing}
            onClick={() => void handleSubmit()}
          >
            <Upload size={13} /> {importing ? "Importing..." : `Import ${parsedRows.length} Rows`}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. DEDICATED PRINTABLE REGULATOR COMPLIANCE PACKS (NBE | INSA | SWIFT | PCI)
// ---------------------------------------------------------------------------
type RegulatorPackKey = "NBE" | "INSA" | "SWIFT" | "PCI";

interface ItGrcRegulatorPacksModalProps {
  open: boolean;
  data: ItGrcSnapshotData | null;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

const REGULATOR_PACK_META: Record<
  RegulatorPackKey,
  {
    code: string;
    title: string;
    subtitle: string;
    authority: string;
    frameworkCodes: string[];
    accent: string;
    mandate: string;
    signatories: string[];
  }
> = {
  NBE: {
    code: "NBE-IT-PACK",
    title: "National Bank of Ethiopia (NBE) IT & Cyber Pack",
    subtitle: "Banking IT Governance, Cybersecurity, Outsourcing, BCP/DR & Risk Management Directives",
    authority: "National Bank of Ethiopia — Banking Supervision Directorate",
    frameworkCodes: ["NBE-IT", "ISO22301", "ISO31000"],
    accent: "#182e4b",
    mandate: "Mandatory banking IT supervision attestation & periodic regulatory filing readiness.",
    signatories: ["Chief Information Officer (CIO)", "Chief Risk Officer (CRO)", "Chief Compliance Officer"],
  },
  INSA: {
    code: "INSA-CYBER-PACK",
    title: "INSA National Cybersecurity Assurance Pack",
    subtitle: "Critical Infrastructure Protection, Vulnerability Remediation, VAPT & SOC Assurance",
    authority: "Information Network Security Administration (INSA)",
    frameworkCodes: ["INSA", "ISO27001", "NIST-CSF"],
    accent: "#0f766e",
    mandate: "National cybersecurity compliance and critical financial infrastructure protection baseline.",
    signatories: ["Chief Information Security Officer (CISO)", "Head of SOC & SecOps", "Head of IT Infrastructure"],
  },
  SWIFT: {
    code: "SWIFT-CSP-PACK",
    title: "SWIFT Customer Security Programme (CSP) Pack",
    subtitle: "CSCF v2026 Mandatory & Advisory Controls, Zone Segmentation, MFA & Annual Attestation",
    authority: "SWIFT KYC-SA / Customer Security Programme",
    frameworkCodes: ["SWIFT-CSP", "CIS-V8"],
    accent: "#1d4ed8",
    mandate: "Mandatory annual independent assessment and attestation submission via SWIFT KYC-SA portal.",
    signatories: ["SWIFT Security Officer", "Head of Treasury Operations", "Head of Internal Audit"],
  },
  PCI: {
    code: "PCI-DSS-PACK",
    title: "PCI DSS v4.0.1 Payment Card & Switch Pack",
    subtitle: "Cardholder Data Environment, Switch Integrations, Encryption, Access Control & Logging",
    authority: "PCI Security Standards Council / Acquiring Switch Partners",
    frameworkCodes: ["PCI-DSS", "ISO27002"],
    accent: "#7c2d12",
    mandate: "Contractual compliance for ATM/POS acquiring, card switches, and digital payment gateways.",
    signatories: ["Head of Card & Switch Ops", "Chief Information Security Officer (CISO)", "Head of Compliance"],
  },
};

export function ItGrcRegulatorPacksModal({
  open,
  data,
  onClose,
  onNotify,
}: ItGrcRegulatorPacksModalProps) {
  const [activePack, setActivePack] = useState<RegulatorPackKey>("NBE");

  const packContent = useMemo(() => {
    if (!data) return null;
    const meta = REGULATOR_PACK_META[activePack];
    const frameworks = data.itGrc.itFrameworks.filter((f) => meta.frameworkCodes.includes(f.code));
    const avgScore = frameworks.length
      ? Math.round(frameworks.reduce((s, f) => s + f.compliancePct, 0) / frameworks.length)
      : 0;

    const gaps: Array<{ code: string; area: string; issue: string; status: string; owner: string }> =
      activePack === "NBE"
        ? [
            ...data.itGrc.bcpDrPlans
              .filter((d) => d.status !== "CERTIFIED")
              .map((d) => ({ code: d.planCode, area: "BCP / DR", issue: d.serviceName, status: d.status, owner: d.owner })),
            ...data.shared.findings
              .filter((f) => !["CLOSED", "VERIFIED"].includes(String(f.status).toUpperCase()))
              .slice(0, 6)
              .map((f) => ({
                code: String(f.finding_code ?? "FND"),
                area: "Audit Finding",
                issue: String(f.title ?? "Audit Finding"),
                status: String(f.status ?? "OPEN"),
                owner: String(f.owner ?? "Owner"),
              })),
          ]
        : activePack === "INSA"
          ? [
              ...data.itGrc.vulnerabilities
                .filter((v) => v.status !== "PATCHED")
                .map((v) => ({ code: v.cveId, area: `CVE (${v.severity})`, issue: `${v.assetName}: ${v.title}`, status: v.status, owner: v.owner })),
              ...data.itGrc.socAlerts
                .filter((a) => a.status !== "CLOSED")
                .map((a) => ({ code: a.alertId, area: "SOC Alert", issue: a.ruleName, status: a.status, owner: a.analyst })),
            ]
          : activePack === "SWIFT"
            ? [
                ...data.itGrc.networkRules
                  .filter((r) => r.zone === "SWIFT" || r.recertStatus !== "CERTIFIED")
                  .map((r) => ({ code: r.ruleId, area: `Zone ${r.zone}`, issue: `${r.source} -> ${r.destination} (${r.portProtocol})`, status: r.recertStatus, owner: r.owner })),
                ...data.itGrc.iamAccessReviews
                  .filter((i) => /swift|pam|mfa/i.test(i.systemName + " " + i.accessType))
                  .map((i) => ({ code: i.reviewCode, area: `IAM ${i.accessType}`, issue: i.userOrRole, status: i.status, owner: i.owner })),
              ]
            : [
                ...data.itGrc.digitalApis
                  .filter((a) => a.vaptStatus !== "PASSED" || a.channel === "PAYMENT_GATEWAY" || a.rateLimiting !== "ENFORCED")
                  .map((a) => ({ code: a.code, area: a.channel, issue: `${a.name} (${a.authStandard})`, status: a.vaptStatus, owner: a.owner })),
                ...data.itGrc.dcDbAssurance
                  .map((d) => ({ code: d.code, area: d.assetType, issue: `${d.name} (${d.encryptionStatus})`, status: d.pamReviewStatus, owner: d.owner })),
              ];

    return { meta, frameworks, avgScore, gaps };
  }, [data, activePack]);

  if (!open || !data || !packContent) return null;

  const { meta, frameworks, avgScore, gaps } = packContent;

  const exportPackCsv = () => {
    downloadCsvFile(
      `hijra-${meta.code.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Regulator", "Code", "Area", "Requirement / Gap", "Status", "Owner"],
      gaps.map((g) => [activePack, g.code, g.area, g.issue, g.status, g.owner])
    );
    onNotify(`Exported ${activePack} compliance annex CSV.`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="it-grc-report-backdrop"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.52)",
        zIndex: 99,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 960,
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#fff",
          borderRadius: 12,
          padding: 20,
          display: "grid",
          gap: 14,
          boxShadow: "0 24px 60px rgba(15,23,42,0.28)",
        }}
      >
        {/* Top bar + Tabs */}
        <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(["NBE", "INSA", "SWIFT", "PCI"] as RegulatorPackKey[]).map((key) => {
              const m = REGULATOR_PACK_META[key];
              const active = activePack === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActivePack(key)}
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: "6px 14px",
                    borderRadius: 8,
                    border: active ? `1px solid ${m.accent}` : "1px solid #cbd5e1",
                    background: active ? m.accent : "#fff",
                    color: active ? "#fff" : "#334155",
                    cursor: "pointer",
                  }}
                >
                  {key === "SWIFT" ? "SWIFT CSP" : key === "PCI" ? "PCI DSS" : key}
                </button>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="secondary" onClick={exportPackCsv} style={{ fontSize: 11.5 }}>
              <Download size={13} /> CSV Annex
            </button>
            <button type="button" className="primary" onClick={() => window.print()} style={{ fontSize: 11.5 }}>
              <Printer size={13} /> Print / PDF
            </button>
            <button type="button" className="iconbtn" onClick={onClose}><X size={16} /></button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="it-grc-print-sheet" style={{ display: "grid", gap: 14, border: "1px solid #cbd5e1", borderRadius: 10, padding: 20 }}>
          <div style={{ borderBottom: `3px solid ${meta.accent}`, paddingBottom: 12, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 800, color: meta.accent, letterSpacing: "0.08em", display: "flex", alignItems: "center", gap: 5 }}>
                <Landmark size={13} /> HIJRA BANK · {meta.authority}
              </div>
              <h2 style={{ margin: "4px 0 2px", fontSize: 19, color: "#0f172a" }}>{meta.title}</h2>
              <p style={{ margin: 0, fontSize: 11.5, color: "#475569" }}>{meta.subtitle}</p>
            </div>
            <div style={{ textAlign: "right", fontSize: 11, color: "#475569" }}>
              <div><b>Pack Ref:</b> {meta.code}</div>
              <div><b>As of:</b> {data.asOfDate}</div>
              <div><b>Classification:</b> Confidential — Regulatory</div>
            </div>
          </div>

          <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 10, fontSize: 11.5, color: "#334155" }}>
            <b>Mandate &amp; Scope:</b> {meta.mandate}
          </div>

          {/* KPI Strip */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
            <div style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: 12 }}>
              <small style={{ color: "#64748b", fontWeight: 700, fontSize: 10 }}>AVERAGE READINESS</small>
              <div className="tabular-nums" style={{ fontSize: 26, fontWeight: 800, color: avgScore >= 85 ? "#166534" : "#b45309" }}>{avgScore}%</div>
            </div>
            <div style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: 12 }}>
              <small style={{ color: "#64748b", fontWeight: 700, fontSize: 10 }}>MAPPED FRAMEWORKS</small>
              <div className="tabular-nums" style={{ fontSize: 26, fontWeight: 800, color: meta.accent }}>{frameworks.length}</div>
            </div>
            <div style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: 12 }}>
              <small style={{ color: "#64748b", fontWeight: 700, fontSize: 10 }}>ITEMS IN ANNEX</small>
              <div className="tabular-nums" style={{ fontSize: 26, fontWeight: 800, color: "#0f172a" }}>{gaps.length}</div>
            </div>
            <div style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: 12 }}>
              <small style={{ color: "#64748b", fontWeight: 700, fontSize: 10 }}>EVIDENCE VAULT</small>
              <div className="tabular-nums" style={{ fontSize: 26, fontWeight: 800, color: "#0f766e" }}>{data.summary.evidenceCount}</div>
            </div>
          </div>

          {/* Aligned Frameworks */}
          <div>
            <h4 style={{ margin: "0 0 6px", fontSize: 12.5, color: "#0f172a" }}>Aligned Standards &amp; Compliance Scores</h4>
            <div className="tablewrap">
              <table style={{ fontSize: 11.5 }}>
                <thead>
                  <tr><th>CODE</th><th>FRAMEWORK</th><th>EDITION</th><th>STATUS</th><th>CONTROLS</th><th>COMPLIANCE %</th><th>OWNER</th></tr>
                </thead>
                <tbody>
                  {frameworks.map((f) => (
                    <tr key={f.id}>
                      <td className="mono-cell"><b>{f.code}</b></td>
                      <td>{f.name}</td>
                      <td>{f.edition}</td>
                      <td>{f.legalStatus}</td>
                      <td className="tabular-nums">{f.mappedControls}</td>
                      <td className="tabular-nums"><b>{f.compliancePct}%</b></td>
                      <td>{f.owner}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Open Gaps & Controls Annex */}
          <div>
            <h4 style={{ margin: "0 0 6px", fontSize: 12.5, color: "#0f172a" }}>Open Gaps, Controls &amp; Remediation Annex ({gaps.length})</h4>
            <div className="tablewrap">
              <table style={{ fontSize: 11.5 }}>
                <thead>
                  <tr><th>REF</th><th>AREA</th><th>DESCRIPTION</th><th>STATUS</th><th>OWNER</th></tr>
                </thead>
                <tbody>
                  {gaps.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: "center", padding: 14, color: "#166534" }}>No open gaps recorded for this pack.</td></tr>
                  ) : (
                    gaps.map((g, idx) => (
                      <tr key={`${g.code}-${idx}`}>
                        <td className="mono-cell"><b>{g.code}</b></td>
                        <td>{g.area}</td>
                        <td>{g.issue}</td>
                        <td>{g.status.replaceAll("_", " ")}</td>
                        <td>{g.owner}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Signatory Attestation Block */}
          <div style={{ borderTop: "2px solid #e2e8f0", paddingTop: 12 }}>
            <h4 style={{ margin: "0 0 8px", fontSize: 12, color: "#0f172a" }}>Management Attestation &amp; Sign-Off</h4>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14 }}>
              {meta.signatories.map((sig) => (
                <div key={sig} style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: 12, display: "grid", gap: 22 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#0f172a" }}>{sig}</div>
                  <div style={{ borderTop: "1px solid #94a3b8", paddingTop: 4, fontSize: 10, color: "#64748b", display: "flex", justifyContent: "space-between" }}>
                    <span>Signature</span><span>Date: ____ / ____ / 202_</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. AUTOMATED SLA ALERT BELL & COPYABLE ESCALATION DIGEST
// ---------------------------------------------------------------------------
export interface SlaAlertPayload {
  asOfDate: string;
  counts: { total: number; overdue: number; dueSoon: number };
  alerts: Array<{
    id: string;
    severity: "OVERDUE" | "DUE_SOON";
    category: string;
    code: string;
    title: string;
    owner: string;
    dueDate: string;
    daysDelta: number;
    targetView: ItGrcViewKey;
    status: string;
  }>;
  digestEmailText: string;
}

export function ItGrcSlaAlertsBell({
  alerts,
  onNavigate,
  onNotify,
}: {
  alerts: SlaAlertPayload | null;
  onNavigate: (view: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [open, setOpen] = useState(false);

  const overdueCount = alerts?.counts.overdue ?? 0;
  const totalCount = alerts?.counts.total ?? 0;

  const copyDigest = async () => {
    if (!alerts?.digestEmailText) return;
    try {
      await navigator.clipboard.writeText(alerts.digestEmailText);
      onNotify("Copied SLA escalation digest email to clipboard.");
    } catch {
      onNotify("Could not access clipboard — check browser permissions.");
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        className="secondary"
        onClick={() => setOpen((o) => !o)}
        style={{
          fontSize: 11.5,
          background: overdueCount > 0 ? "rgba(220,38,38,0.85)" : "rgba(255,255,255,0.12)",
          color: "#fff",
          borderColor: overdueCount > 0 ? "#fca5a5" : "rgba(255,255,255,0.28)",
        }}
      >
        <Bell size={13} /> SLA Alerts ({totalCount})
      </button>

      {open && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 8px)",
            width: "min(410px, 90vw)",
            maxHeight: "70vh",
            background: "#fff",
            color: "#0f172a",
            borderRadius: 12,
            border: "1px solid #cbd5e1",
            boxShadow: "0 18px 40px rgba(15,23,42,0.24)",
            zIndex: 85,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <div style={{ padding: "12px 14px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, background: "#f8fafc" }}>
            <div>
              <b style={{ fontSize: 12.5 }}>Automated SLA &amp; Escalation Alerts</b>
              <div style={{ fontSize: 10.5, color: "#64748b" }}>
                <span style={{ color: "#b91c1c", fontWeight: 700 }}>{overdueCount} overdue</span> · {alerts?.counts.dueSoon ?? 0} due soon / pending sign-off
              </div>
            </div>
            <button type="button" className="iconbtn" onClick={() => setOpen(false)}><X size={15} /></button>
          </div>

          <div style={{ overflowY: "auto", maxHeight: 310, padding: 10, display: "grid", gap: 6 }}>
            {(alerts?.alerts || []).length === 0 ? (
              <div style={{ fontSize: 11.5, color: "#166534", textAlign: "center", padding: 16 }}>
                All tracked IT GRC obligations and SLAs are on track.
              </div>
            ) : (
              (alerts?.alerts || []).slice(0, 14).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onNavigate(a.targetView);
                  }}
                  style={{
                    textAlign: "left",
                    border: a.severity === "OVERDUE" ? "1px solid #fecaca" : "1px solid #fde68a",
                    background: a.severity === "OVERDUE" ? "#fef2f2" : "#fffbeb",
                    borderRadius: 8,
                    padding: "8px 10px",
                    cursor: "pointer",
                    display: "grid",
                    gap: 2,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                    <span className="mono-cell" style={{ fontSize: 10.5, fontWeight: 800, color: a.severity === "OVERDUE" ? "#991b1b" : "#92400e" }}>
                      {a.code} · {a.category}
                    </span>
                    <span style={{ fontSize: 9.5, fontWeight: 700, color: a.severity === "OVERDUE" ? "#b91c1c" : "#b45309" }}>
                      {a.severity === "OVERDUE" ? `${Math.abs(a.daysDelta)}d overdue` : a.daysDelta === 0 ? "Action now" : `${a.daysDelta}d left`}
                    </span>
                  </div>
                  <div style={{ fontSize: 11.5, fontWeight: 600, color: "#0f172a" }}>{a.title}</div>
                  <div style={{ fontSize: 10, color: "#475569" }}>Owner: {a.owner} · Target: {a.dueDate}</div>
                </button>
              ))
            )}
          </div>

          <div style={{ padding: "10px 12px", borderTop: "1px solid #e2e8f0", background: "#f8fafc", display: "flex", justifyContent: "space-between", gap: 8 }}>
            <button type="button" className="primary" style={{ fontSize: 11, width: "100%" }} onClick={() => void copyDigest()}>
              <ClipboardCopy size={12} /> Copy Escalation Digest Email
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. ROLE-TAILORED HOME DASHBOARD STRIP (FOR ALL 7 BANKING IT ROLES)
// ---------------------------------------------------------------------------
export function ItGrcRoleFocusStrip({
  role,
  data,
  alerts,
  onNavigate,
  onOpenRegulatorPacks,
}: {
  role: GrcRole;
  data: ItGrcSnapshotData;
  alerts: SlaAlertPayload | null;
  onNavigate: (view: string) => void;
  onOpenRegulatorPacks: () => void;
}) {
  const s = data.summary;
  const overdueAlerts = alerts?.counts.overdue ?? 0;
  const pendingWf = Object.values(data.itGrc.workflowStates || {}).filter(
    (w) => w.stage === "PENDING_REVIEW" || w.stage === "PENDING_APPROVAL"
  ).length;

  const configByRole: Record<
    GrcRole,
    {
      headline: string;
      summary: string;
      metrics: Array<{ label: string; value: string | number; target: ItGrcViewKey }>;
      actions: Array<{ label: string; target?: ItGrcViewKey; onClick?: () => void }>;
    }
  > = {
    GRC_ADMIN: {
      headline: "Administrator Governance & SoD Queue",
      summary: "Oversee approvals, active SLA breaches, framework readiness, and backup snapshots.",
      metrics: [
        { label: "Pending SoD Approvals", value: pendingWf, target: "IT GRC Dashboard" },
        { label: "Overdue SLA Alerts", value: overdueAlerts, target: "IT Audit & Remediation" },
        { label: "Evidence Items", value: s.evidenceCount, target: "IT Control Testing" },
      ],
      actions: [
        { label: "Open Regulator Packs", onClick: onOpenRegulatorPacks },
        { label: "Review Overdue CAPA", target: "IT Audit & Remediation" },
      ],
    },
    IT_RISK_MANAGER: {
      headline: "Technology Risk Manager Focus",
      summary: "Monitor high/critical risks, emerging tech exposure, DR RTO breaches, and RCSA ratings.",
      metrics: [
        { label: "Open IT Risks", value: s.itRisksCount, target: "IT Risk Register" },
        { label: "SPOF Flagged", value: s.spofCount, target: "Technology Resilience" },
        { label: "Pending SoD Reviews", value: pendingWf, target: "IT Risk Heatmap" },
      ],
      actions: [
        { label: "Open IT Risk Heatmap", target: "IT Risk Heatmap" },
        { label: "Inspect BCP & DR", target: "BCP & Disaster Recovery" },
      ],
    },
    IS_SECURITY_OFFICER: {
      headline: "CISO / Information Security Focus",
      summary: "Track critical CVEs, active SOC/SIEM detections, IAM/SoD conflicts, and ISO 27001 controls.",
      metrics: [
        { label: "Critical/High CVEs", value: s.criticalVulnsOpen, target: "Vulnerability & Patch" },
        { label: "Active SOC Alerts", value: s.socAlertsActive, target: "SOC & Security Assurance" },
        { label: "Overdue FW Rules", value: s.overdueFirewallRules, target: "Network, DMZ & Firewall" },
      ],
      actions: [
        { label: "Triage CVEs", target: "Vulnerability & Patch" },
        { label: "Review IAM & SoD", target: "IAM & Access Governance" },
      ],
    },
    COMPLIANCE_OFFICER: {
      headline: "Regulatory Compliance Focus",
      summary: "Maintain NBE, INSA, SWIFT CSP, and PCI DSS filing readiness and evidence packs.",
      metrics: [
        { label: "Avg Readiness", value: `${s.avgFrameworkCompliancePct}%`, target: "Tech Compliance Dashboard" },
        { label: "Overdue SLAs", value: overdueAlerts, target: "IT Audit & Remediation" },
        { label: "Control Pass Rate", value: `${s.controlCompliancePct}%`, target: "IT Control Testing" },
      ],
      actions: [
        { label: "Open NBE / INSA / SWIFT / PCI Packs", onClick: onOpenRegulatorPacks },
        { label: "Tech Compliance Matrix", target: "Tech Compliance Dashboard" },
      ],
    },
    IT_CONTROL_OWNER: {
      headline: "IT Control Owner Action Queue",
      summary: "Execute control tests, attach SHA-256 evidence, manage CAB RFCs, and submit for review.",
      metrics: [
        { label: "Pending Workflow", value: pendingWf, target: "IT Control Testing" },
        { label: "EOL Assets", value: s.eolAssetsCount, target: "IT Asset & CMDB" },
        { label: "Change Success", value: `${s.changeSuccessRate}%`, target: "Change & CAB Management" },
      ],
      actions: [
        { label: "Manage RFC & CAB", target: "Change & CAB Management" },
        { label: "Run Control Tests", target: "IT Control Testing" },
      ],
    },
    INTERNAL_AUDITOR: {
      headline: "Internal IS Audit Assurance Queue",
      summary: "Verify remediation evidence, review independent audit findings, and inspect SoD history.",
      metrics: [
        { label: "Open Findings", value: s.openFindingsCount, target: "IT Audit & Remediation" },
        { label: "Overdue CAPA", value: s.overdueCapaCount, target: "IT Audit & Remediation" },
        { label: "Evidence Files", value: s.evidenceCount, target: "IT Control Testing" },
      ],
      actions: [
        { label: "Audit Findings & CAPA", target: "IT Audit & Remediation" },
        { label: "Open Regulator Packs", onClick: onOpenRegulatorPacks },
      ],
    },
    EXECUTIVE_VIEWER: {
      headline: "Executive & Board Oversight View",
      summary: "Read-only summary of banking technology risk posture, uptime resilience, and regulatory packs.",
      metrics: [
        { label: "Avg Uptime", value: `${s.avgUptimePct}%`, target: "Technology Resilience" },
        { label: "Compliance Readiness", value: `${s.avgFrameworkCompliancePct}%`, target: "Tech Compliance Dashboard" },
        { label: "Overdue CAPA", value: s.overdueCapaCount, target: "IT Audit & Remediation" },
      ],
      actions: [
        { label: "Open Printable Regulator Packs", onClick: onOpenRegulatorPacks },
        { label: "Inspect IT Risk Heatmap", target: "IT Risk Heatmap" },
      ],
    },
  };

  const cfg = configByRole[role] || configByRole.EXECUTIVE_VIEWER;

  return (
    <div
      className="panel"
      style={{
        padding: 14,
        borderLeft: "4px solid #0f766e",
        background: "linear-gradient(120deg, #f0fdfa 0%, #ffffff 70%)",
        display: "grid",
        gap: 10,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 800, color: "#0f766e", letterSpacing: "0.06em", display: "flex", alignItems: "center", gap: 5 }}>
            <ShieldAlert size={12} /> TAILORED FOR YOUR ROLE: {role.replaceAll("_", " ")}
          </div>
          <h3 style={{ margin: "2px 0 0", fontSize: 14.5, color: "#0f172a" }}>{cfg.headline}</h3>
          <small className="muted">{cfg.summary}</small>
        </div>
        <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
          {cfg.actions.map((act) => (
            <button
              key={act.label}
              type="button"
              className="primary"
              style={{ fontSize: 11, padding: "5px 11px" }}
              onClick={() => {
                if (act.onClick) act.onClick();
                else if (act.target) onNavigate(act.target);
              }}
            >
              {act.label} <ArrowRight size={12} />
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8 }}>
        {cfg.metrics.map((m) => (
          <button
            key={m.label}
            type="button"
            onClick={() => onNavigate(m.target)}
            style={{
              textAlign: "left",
              background: "#fff",
              border: "1px solid #ccfbf1",
              borderRadius: 8,
              padding: "8px 11px",
              cursor: "pointer",
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
              {m.label}
            </div>
            <div className="tabular-nums" style={{ fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
              {m.value}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. OVERDUE SLA BANNER STRIP
// ---------------------------------------------------------------------------
export function ItGrcSlaBanner({
  alerts,
  onNavigate,
  onCopyDigest,
}: {
  alerts: SlaAlertPayload | null;
  onNavigate: (view: string) => void;
  onCopyDigest: () => void;
}) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed || !alerts || alerts.counts.overdue === 0) return null;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 10,
        padding: "9px 14px",
        borderRadius: 10,
        background: "#fef2f2",
        border: "1px solid #fecaca",
        color: "#7f1d1d",
        fontSize: 11.5,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <AlertTriangle size={16} color="#dc2626" />
        <span>
          <b>{alerts.counts.overdue} overdue SLA item{alerts.counts.overdue === 1 ? "" : "s"}</b> and{" "}
          <b>{alerts.counts.dueSoon}</b> due soon / pending SoD approval require attention.
        </span>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        <button
          type="button"
          className="mini-btn"
          style={{ background: "#fff", borderColor: "#fca5a5", color: "#991b1b" }}
          onClick={onCopyDigest}
        >
          <ClipboardCopy size={12} /> Copy Digest Email
        </button>
        <button
          type="button"
          className="mini-btn"
          style={{ background: "#991b1b", borderColor: "#991b1b", color: "#fff" }}
          onClick={() => onNavigate(alerts.alerts[0]?.targetView || "IT Audit & Remediation")}
        >
          <Clock size={12} /> Review First Overdue
        </button>
        <button
          type="button"
          className="iconbtn"
          aria-label="Dismiss alert banner"
          onClick={() => setDismissed(true)}
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
