"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  Lock,
  RefreshCw,
  Upload,
} from "lucide-react";

interface WorkspaceBackupPanelProps {
  apiBase: string;
  token: string;
  onNotify: (msg: string) => void;
  onRestored: () => void;
}

const COUNT_LABELS: Array<{ key: string; label: string }> = [
  { key: "risks", label: "Risks" },
  { key: "controls", label: "Controls" },
  { key: "findings", label: "Findings" },
  { key: "nbeFollowUps", label: "NBE Follow-Ups" },
  { key: "indicators", label: "KPI/KRI/KCI" },
  { key: "regulatoryChanges", label: "Circulars" },
  { key: "speakUpCases", label: "Speak-Up" },
  { key: "assuranceMaps", label: "3-Line Maps" },
  { key: "raciDecisions", label: "RACI Rights" },
  { key: "obligations", label: "Obligations" },
  { key: "policies", label: "Policies" },
  { key: "evidence", label: "Evidence" },
];

export default function WorkspaceBackupPanel({
  apiBase,
  token,
  onNotify,
  onRestored,
}: WorkspaceBackupPanelProps) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [exportPassphrase, setExportPassphrase] = useState("");
  const [exporting, setExporting] = useState(false);

  const [pendingSnapshot, setPendingSnapshot] = useState<Record<string, unknown> | null>(null);
  const [pendingFilename, setPendingFilename] = useState("");
  const [isEncryptedFile, setIsEncryptedFile] = useState(false);
  const [restorePassphrase, setRestorePassphrase] = useState("");
  const [confirmingRestore, setConfirmingRestore] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadSummary = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/admin/backup`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.counts && typeof data.counts === "object") {
        setCounts(data.counts);
      }
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadSummary();
    }, 0);
    return () => clearTimeout(id);
  }, [loadSummary]);

  async function handleExport() {
    setStatusMessage(null);
    if (exportPassphrase.trim() && exportPassphrase.trim().length < 8) {
      setStatusMessage({
        type: "err",
        text: "Encryption passphrase must be at least 8 characters (or leave blank for plain JSON).",
      });
      return;
    }

    setExporting(true);
    try {
      const res = await fetch(`${apiBase}/admin/backup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        credentials: "same-origin",
        body: JSON.stringify({
          action: "EXPORT",
          passphrase: exportPassphrase.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setStatusMessage({ type: "err", text: data?.message || "Failed to export backup." });
        return;
      }

      const blob = new Blob([JSON.stringify(data.payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = data.filename || "hijra-tech-grc-backup.json";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      const msg = data.encrypted
        ? `Encrypted AES-256-GCM snapshot downloaded (${data.filename}).`
        : `JSON snapshot downloaded (${data.filename}).`;
      setStatusMessage({ type: "ok", text: msg });
      onNotify(msg);
    } finally {
      setExporting(false);
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    setStatusMessage(null);
    setConfirmingRestore(false);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      const fmt = parsed?.format;
      if (fmt !== "hijra-grc-snapshot" && fmt !== "hijra-grc-snapshot-encrypted") {
        setPendingSnapshot(null);
        setStatusMessage({
          type: "err",
          text: "Selected file is not a recognized Hijra Bank Technology GRC snapshot.",
        });
        return;
      }
      setPendingSnapshot(parsed);
      setPendingFilename(file.name);
      setIsEncryptedFile(fmt === "hijra-grc-snapshot-encrypted");
      setRestorePassphrase("");
    } catch {
      setPendingSnapshot(null);
      setStatusMessage({
        type: "err",
        text: "Unable to parse JSON file. Ensure the backup file is intact.",
      });
    }
  }

  async function handleRestore() {
    if (!pendingSnapshot) return;
    if (isEncryptedFile && !restorePassphrase) {
      setStatusMessage({
        type: "err",
        text: "Enter the encryption passphrase used when creating this backup.",
      });
      return;
    }

    setRestoring(true);
    setStatusMessage(null);
    try {
      const res = await fetch(`${apiBase}/admin/backup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        credentials: "same-origin",
        body: JSON.stringify({
          action: "RESTORE",
          snapshot: pendingSnapshot,
          passphrase: restorePassphrase,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setStatusMessage({ type: "err", text: data?.message || "Restore failed." });
        return;
      }
      if (data.counts) setCounts(data.counts);
      setPendingSnapshot(null);
      setPendingFilename("");
      setRestorePassphrase("");
      setConfirmingRestore(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      const msg = `Restored ${data.restoredKeysCount} workspace sections. ${data.note || ""}`.trim();
      setStatusMessage({ type: "ok", text: msg });
      onNotify(msg);
      onRestored();
    } finally {
      setRestoring(false);
    }
  }

  return (
    <section className="panel wbp-panel" aria-label="Workspace Snapshot Backup and Restore">
      <div className="panel-head wbp-head">
        <div>
          <h3>
            <DatabaseBackup size={16} /> Local Snapshot Backup &amp; Restore
          </h3>
          <p>
            Export all workspace data to a local JSON snapshot (optionally encrypted with
            AES-256-GCM) to protect edits across server restarts. Active user accounts and live
            sessions are preserved on restore.
          </p>
        </div>
        <button
          type="button"
          className="iconbtn"
          title="Refresh snapshot counts"
          onClick={() => void loadSummary()}
          disabled={loading}
        >
          <RefreshCw size={14} className={loading ? "spin" : ""} />
        </button>
      </div>

      <div className="wbp-counts tabular-nums">
        {COUNT_LABELS.map((item) => (
          <div key={item.key} className="wbp-count-cell">
            <small>{item.label}</small>
            <b>{counts[item.key] ?? 0}</b>
          </div>
        ))}
      </div>

      <div className="wbp-grid">
        <div className="wbp-box">
          <h4>
            <Download size={14} /> Export Workspace Snapshot
          </h4>
          <p>
            Add an optional passphrase (8+ characters) to encrypt the snapshot with AES-256-GCM
            before downloading.
          </p>
          <label className="wbp-field">
            <span>
              <Lock size={12} /> Optional encryption passphrase
            </span>
            <input
              type="password"
              value={exportPassphrase}
              onChange={(e) => setExportPassphrase(e.target.value)}
              placeholder="Leave blank for plain JSON"
              autoComplete="new-password"
            />
          </label>
          <button
            type="button"
            className="primary wbp-btn"
            disabled={exporting}
            onClick={() => void handleExport()}
          >
            <Download size={14} />
            {exporting
              ? "Preparing snapshot..."
              : exportPassphrase.trim()
                ? "Download encrypted backup"
                : "Download JSON snapshot"}
          </button>
        </div>

        <div className="wbp-box">
          <h4>
            <Upload size={14} /> Restore From Snapshot
          </h4>
          <p>
            Select a previously exported Hijra Bank Technology GRC `.json` or `.enc.json` backup
            file to restore records.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleFileSelect(e)}
            className="wbp-file-input"
            aria-label="Choose snapshot backup file"
          />

          {pendingSnapshot && (
            <div className="wbp-pending">
              <div className="wbp-pending-meta">
                <b>{pendingFilename}</b>
                <span>{isEncryptedFile ? "Encrypted (AES-256-GCM)" : "Plain JSON Snapshot"}</span>
              </div>

              {isEncryptedFile && (
                <label className="wbp-field">
                  <span>
                    <Lock size={12} /> Decryption passphrase
                  </span>
                  <input
                    type="password"
                    value={restorePassphrase}
                    onChange={(e) => setRestorePassphrase(e.target.value)}
                    placeholder="Enter backup passphrase"
                    autoComplete="current-password"
                  />
                </label>
              )}

              {!confirmingRestore ? (
                <button
                  type="button"
                  className="secondary wbp-btn"
                  onClick={() => setConfirmingRestore(true)}
                >
                  Review &amp; restore snapshot
                </button>
              ) : (
                <div className="wbp-confirm-row">
                  <button
                    type="button"
                    className="primary wbp-btn"
                    disabled={restoring}
                    onClick={() => void handleRestore()}
                  >
                    {restoring ? "Restoring..." : "Confirm restore now"}
                  </button>
                  <button
                    type="button"
                    className="secondary wbp-btn"
                    disabled={restoring}
                    onClick={() => setConfirmingRestore(false)}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {statusMessage && (
        <div className={`wbp-status ${statusMessage.type}`} role="status">
          {statusMessage.type === "ok" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          <span>{statusMessage.text}</span>
        </div>
      )}
    </section>
  );
}
