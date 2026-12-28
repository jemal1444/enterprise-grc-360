"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  Download,
  FileText,
  Paperclip,
  Printer,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import { downloadCsvFile } from "@/components/IfbCatalogChartsAndReport";
import type { ItGrcStoreState } from "@/lib/it-grc-data";

export interface ItGrcSharedRiskRow {
  id: number;
  risk_code: string;
  title: string;
  category: string;
  owner: string;
  status: string;
  inherent_likelihood?: number;
  inherent_impact?: number;
  residual_likelihood?: number;
  residual_impact?: number;
}

export interface ItGrcReportSummary {
  itRisksCount: number;
  totalEnterpriseRisks: number;
  controlCompliancePct: number;
  openFindingsCount: number;
  overdueCapaCount: number;
  criticalVulnsOpen: number;
  socAlertsActive: number;
  overdueFirewallRules: number;
  eolAssetsCount: number;
  spofCount: number;
  avgFrameworkCompliancePct: number;
  changeSuccessRate: number;
  avgUptimePct: number;
  evidenceCount: number;
  pendingApprovalsCount: number;
  sharedControlsCount: number;
}

export interface ItGrcSnapshotData {
  asOfDate: string;
  summary: ItGrcReportSummary;
  itGrc: ItGrcStoreState;
  shared: {
    itRisks: ItGrcSharedRiskRow[];
    findings: Array<Record<string, unknown>>;
    changeRequests: Array<Record<string, unknown>>;
    incidents: Array<Record<string, unknown>>;
    vendors: Array<Record<string, unknown>>;
    policies: Array<Record<string, unknown>>;
    evidenceCount: number;
  };
}

function fmtVal(val: unknown): string {
  if (val === null || val === undefined || val === "") return "—";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  return String(val);
}

function computeQuarterlyComparison(data: ItGrcSnapshotData) {
  const drCertified = data.itGrc.bcpDrPlans.filter((p) => p.status === "CERTIFIED").length;
  const drTotal = data.itGrc.bcpDrPlans.length;
  const drPct = drTotal > 0 ? Math.round((drCertified / drTotal) * 100) : 0;
  const rows: {
    metric: string;
    q3: number | null;
    q4: number;
    unit: string;
    higherIsBetter: boolean;
  }[] = [
    {
      metric: "Control Effectiveness (%)",
      q3: null,
      q4: data.summary.controlCompliancePct,
      unit: "%",
      higherIsBetter: true,
    },
    {
      metric: "Framework Compliance Avg (%)",
      q3: null,
      q4: data.summary.avgFrameworkCompliancePct,
      unit: "%",
      higherIsBetter: true,
    },
    {
      metric: "Open Critical / High CVEs",
      q3: null,
      q4: data.summary.criticalVulnsOpen,
      unit: "",
      higherIsBetter: false,
    },
    {
      metric: "DR Plan Certification Rate (%)",
      q3: null,
      q4: drPct,
      unit: "%",
      higherIsBetter: true,
    },
    {
      metric: "CAB Change Success Rate (%)",
      q3: null,
      q4: data.summary.changeSuccessRate,
      unit: "%",
      higherIsBetter: true,
    },
    {
      metric: "Average System Uptime (%)",
      q3: null,
      q4: data.summary.avgUptimePct,
      unit: "%",
      higherIsBetter: true,
    },
  ];
  return rows.map((r) => {
    const delta = r.q3 === null ? null : Number((r.q4 - r.q3).toFixed(2));
    const improved = delta === null ? true : r.higherIsBetter ? delta >= 0 : delta <= 0;
    return { ...r, delta, improved };
  });
}

function buildExecutiveNarrative(data: ItGrcSnapshotData): string {
  const mandatoryCodes = ["NBE-IT", "INSA", "SWIFT-CSP", "PCI-DSS"];
  const mandatoryFws = data.itGrc.itFrameworks.filter((f) => mandatoryCodes.includes(f.code));
  const lowestMandatory = [...mandatoryFws].sort((a, b) => a.compliancePct - b.compliancePct)[0];
  const overdueVulns = data.itGrc.vulnerabilities.filter((v) => v.status === "OVERDUE").length;
  const drCertified = data.itGrc.bcpDrPlans.filter((p) => p.status === "CERTIFIED").length;
  const drTotal = data.itGrc.bcpDrPlans.length;
  const shariahPending = data.shared.changeRequests.filter(
    (c) =>
      Boolean(c.shariah_impact_required) &&
      ["PENDING", "REFERRED"].includes(String(c.shariah_clearance || "").toUpperCase())
  ).length;
  const iamExceptions = data.itGrc.iamAccessReviews.filter(
    (r) => r.status === "OVERDUE" || r.status === "OPEN_EXCEPTION"
  ).length;

  const focusClause = lowestMandatory
    ? `Priority regulatory uplift remains ${lowestMandatory.name} (${lowestMandatory.compliancePct}%).`
    : "All core regulatory baselines are actively tracked.";

  return `As of ${data.asOfDate}, Hijra Bank's Technology & IT GRC 360 posture reflects ${data.summary.avgFrameworkCompliancePct}% average compliance across all ${data.itGrc.itFrameworks.length} frameworks and ${data.summary.controlCompliancePct}% operating effectiveness on tested controls. ${focusClause} Currently ${data.summary.itRisksCount} IT risks, ${data.summary.overdueCapaCount} overdue remediation items, ${data.summary.criticalVulnsOpen} open critical/high CVEs (${overdueVulns} overdue SLA), and ${iamExceptions} IAM/SoD exceptions require management tracking. ${drCertified} of ${drTotal} critical DR plans hold certified failover status with ${data.summary.avgUptimePct}% average uptime across monitored core platforms. ${shariahPending} IFB technology change request(s) currently await Shariah Supervisory Board referral clearance (tracked purely for governance handoff).`;
}

// ---------------------------------------------------------------------------
// 1. RFC CREATE & CAB DECISION MODAL
// ---------------------------------------------------------------------------
interface ItGrcRfcModalProps {
  open: boolean;
  target: Record<string, unknown> | null;
  onClose: () => void;
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>;
  onSaved: (msg: string) => Promise<void> | void;
}

export function ItGrcRfcModal({
  open,
  target,
  onClose,
  apiFetch,
  onSaved,
}: ItGrcRfcModalProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState({
    rfcCode: "RFC-2026-NEW",
    title: "",
    changeType: "NORMAL",
    systemTier: "IFB Core Banking",
    riskScore: 10,
    securityClearance: "PENDING",
    cabStatus: "CAB_REVIEW",
    owner: "IT Change Manager",
    targetDate: "2027-01-15",
    rollbackPlan: "",
    pirNotes: "",
    shariahImpactRequired: false,
  });

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      setError("");
      if (target) {
        setDraft({
          rfcCode: String(target.rfc_code || ""),
          title: String(target.title || ""),
          changeType: String(target.change_type || "NORMAL"),
          systemTier: String(target.system_tier || "IFB Core Banking"),
          riskScore: Number(target.risk_score ?? 10),
          securityClearance: String(target.security_clearance || "PENDING"),
          cabStatus: String(target.cab_status || "CAB_REVIEW"),
          owner: String(target.owner || ""),
          targetDate: String(target.target_date || ""),
          rollbackPlan: String(target.rollback_plan || ""),
          pirNotes: String(target.pir_notes || ""),
          shariahImpactRequired: Boolean(target.shariah_impact_required),
        });
      } else {
        const rnd = String(Math.floor(100 + Math.random() * 899));
        setDraft({
          rfcCode: `RFC-2026-${rnd}`,
          title: "",
          changeType: "NORMAL",
          systemTier: "IFB Core Banking",
          riskScore: 10,
          securityClearance: "PENDING",
          cabStatus: "CAB_REVIEW",
          owner: "IT Change Manager",
          targetDate: "2027-01-20",
          rollbackPlan: "Automated snapshot & DB rollback within 30 minutes.",
          pirNotes: "",
          shariahImpactRequired: false,
        });
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [open, target]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!draft.title.trim()) {
      setError("Change title is required.");
      return;
    }
    if (!target && !draft.rfcCode.trim()) {
      setError("RFC code is required.");
      return;
    }
    setSaving(true);
    try {
      const res = target
        ? await apiFetch(`/changes/${Number(target.id)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(draft),
          })
        : await apiFetch("/changes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...draft,
              shariahClearance: draft.shariahImpactRequired ? "PENDING" : "NOT_REQUIRED",
            }),
          });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.message || "Unable to save RFC — verify role permissions and fields.");
        return;
      }
      onClose();
      await onSaved(
        target
          ? `CAB decision updated for ${draft.rfcCode}.`
          : `Created new RFC ${draft.rfcCode}.`
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.48)",
        zIndex: 96,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 660,
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#fff",
          borderRadius: 12,
          padding: 18,
          display: "grid",
          gap: 12,
          boxShadow: "0 20px 50px rgba(15,23,42,0.24)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, color: "#0f766e", letterSpacing: "0.06em" }}>
              {target ? "CHANGE ADVISORY BOARD DECISION" : "NEW REQUEST FOR CHANGE"}
            </div>
            <h3 style={{ margin: "2px 0 0", fontSize: 15 }}>
              {target ? `${draft.rfcCode} — CAB Review` : "Create Technology Change Request (RFC)"}
            </h3>
          </div>
          <button type="button" className="iconbtn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 }}>
          <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
            <span>RFC Code *</span>
            <input
              type="text"
              required
              disabled={Boolean(target)}
              value={draft.rfcCode}
              onChange={(e) => setDraft((p) => ({ ...p, rfcCode: e.target.value.toUpperCase() }))}
            />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
            <span>Change Type</span>
            <select
              value={draft.changeType}
              onChange={(e) => setDraft((p) => ({ ...p, changeType: e.target.value }))}
            >
              <option value="STANDARD">STANDARD</option>
              <option value="NORMAL">NORMAL</option>
              <option value="EMERGENCY">EMERGENCY</option>
            </select>
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
            <span>System Tier</span>
            <select
              value={draft.systemTier}
              onChange={(e) => setDraft((p) => ({ ...p, systemTier: e.target.value }))}
            >
              <option value="IFB Core Banking">IFB Core Banking</option>
              <option value="Digital Channels & API">Digital Channels &amp; API</option>
              <option value="Payment Switch / SWIFT">Payment Switch / SWIFT</option>
              <option value="Infrastructure & Firewall">Infrastructure &amp; Firewall</option>
              <option value="Database & Storage">Database &amp; Storage</option>
              <option value="IAM & Security Tooling">IAM &amp; Security Tooling</option>
            </select>
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
            <span>Risk Score (1–25)</span>
            <input
              type="number"
              min={1}
              max={25}
              value={draft.riskScore}
              onChange={(e) => setDraft((p) => ({ ...p, riskScore: Number(e.target.value) }))}
            />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
            <span>Security Gate Clearance</span>
            <select
              value={draft.securityClearance}
              onChange={(e) => setDraft((p) => ({ ...p, securityClearance: e.target.value }))}
            >
              <option value="PENDING">PENDING</option>
              <option value="APPROVED">APPROVED</option>
              <option value="CONDITIONAL">CONDITIONAL</option>
              <option value="REJECTED">REJECTED</option>
            </select>
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
            <span>CAB Decision Status</span>
            <select
              value={draft.cabStatus}
              onChange={(e) => setDraft((p) => ({ ...p, cabStatus: e.target.value }))}
            >
              <option value="CAB_REVIEW">CAB_REVIEW</option>
              <option value="APPROVED">APPROVED</option>
              <option value="DEPLOYED">DEPLOYED</option>
              <option value="REJECTED">REJECTED</option>
              <option value="ROLLED_BACK">ROLLED_BACK</option>
            </select>
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
            <span>Change Owner</span>
            <input
              type="text"
              value={draft.owner}
              onChange={(e) => setDraft((p) => ({ ...p, owner: e.target.value }))}
            />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
            <span>Target Window Date</span>
            <input
              type="date"
              value={draft.targetDate}
              onChange={(e) => setDraft((p) => ({ ...p, targetDate: e.target.value }))}
            />
          </label>
        </div>

        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
          <span>Change Title *</span>
          <input
            type="text"
            required
            placeholder="Describe the release, patch, or configuration change"
            value={draft.title}
            onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
          />
        </label>

        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
          <span>Rollback Plan</span>
          <textarea
            rows={2}
            value={draft.rollbackPlan}
            onChange={(e) => setDraft((p) => ({ ...p, rollbackPlan: e.target.value }))}
          />
        </label>

        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
          <span>Post-Implementation Review (PIR) Notes</span>
          <textarea
            rows={2}
            placeholder="Validation checks, downtime observed, or follow-up actions"
            value={draft.pirNotes}
            onChange={(e) => setDraft((p) => ({ ...p, pirNotes: e.target.value }))}
          />
        </label>

        {!target && (
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, fontWeight: 600, color: "#78350f", background: "#fffbeb", border: "1px solid #fde68a", padding: "8px 10px", borderRadius: 8 }}>
            <input
              type="checkbox"
              checked={draft.shariahImpactRequired}
              onChange={(e) => setDraft((p) => ({ ...p, shariahImpactRequired: e.target.checked }))}
              style={{ width: 16, height: 16 }}
            />
            Requires IFB Shariah-Impact Referral (tracks referral handoff only — does not issue rulings)
          </label>
        )}

        {error && (
          <div style={{ color: "#991b1b", background: "#fef2f2", border: "1px solid #fecaca", padding: "8px 10px", borderRadius: 7, fontSize: 11.5 }}>
            {error}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 6, borderTop: "1px solid #e2e8f0" }}>
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary" disabled={saving}>
            {saving ? "Saving..." : target ? "Save CAB Decision" : "Create RFC"}
          </button>
        </div>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. EVIDENCE ATTACHMENT MODAL
// ---------------------------------------------------------------------------
interface EvidenceRow {
  id: number;
  original_filename: string;
  byte_size: number;
  sha256: string;
  classification: string;
  version_label: string;
  uploaded_by: string;
  uploaded_at: string;
}

interface ItGrcEvidenceModalProps {
  target: {
    entityType: string;
    entityId: number;
    code: string;
    title: string;
  } | null;
  apiBase: string;
  canEdit: boolean;
  onClose: () => void;
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>;
  onUploaded: () => Promise<void> | void;
  onNotify: (msg: string) => void;
}

export function ItGrcEvidenceModal({
  target,
  apiBase: _apiBase,
  canEdit,
  onClose,
  apiFetch,
  onUploaded,
  onNotify,
}: ItGrcEvidenceModalProps) {
  void _apiBase;
  const [files, setFiles] = useState<EvidenceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [classification, setClassification] = useState("CONFIDENTIAL");
  const [versionLabel, setVersionLabel] = useState("v1.0");

  const loadFiles = useCallback(async () => {
    if (!target) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        entityType: target.entityType,
        entityId: String(target.entityId),
      });
      const res = await apiFetch(`/evidence?${qs.toString()}`);
      if (res.ok) {
        const list = (await res.json()) as EvidenceRow[];
        setFiles(Array.isArray(list) ? list : []);
      }
    } finally {
      setLoading(false);
    }
  }, [target, apiFetch]);

  useEffect(() => {
    if (!target) return;
    const timer = setTimeout(() => {
      setSelectedFile(null);
      void loadFiles();
    }, 0);
    return () => clearTimeout(timer);
  }, [target, loadFiles]);

  if (!target) return null;

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      onNotify("Select a file to upload.");
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", selectedFile);
      form.append("entityType", target.entityType);
      form.append("entityId", String(target.entityId));
      form.append("classification", classification);
      form.append("versionLabel", versionLabel || "v1.0");
      const res = await apiFetch("/evidence", { method: "POST", body: form });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        onNotify(err?.message || "Evidence upload failed — verify file size and permissions.");
        return;
      }
      setSelectedFile(null);
      onNotify(`Attached evidence to ${target.code}.`);
      await loadFiles();
      await onUploaded();
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (file: EvidenceRow) => {
    try {
      const res = await apiFetch(`/evidence/${file.id}/download`);
      if (!res.ok) {
        onNotify(`Failed to download ${file.original_filename} (HTTP ${res.status}).`);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.original_filename || `evidence-${file.id}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      onNotify(`Unable to download ${file.original_filename}.`);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.48)",
        zIndex: 96,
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
          maxWidth: 660,
          maxHeight: "88vh",
          overflowY: "auto",
          background: "#fff",
          borderRadius: 12,
          padding: 18,
          display: "grid",
          gap: 12,
          boxShadow: "0 20px 50px rgba(15,23,42,0.24)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, color: "#0f766e", letterSpacing: "0.06em", display: "flex", alignItems: "center", gap: 4 }}>
              <Paperclip size={12} /> SHA-256 VERIFIED EVIDENCE VAULT
            </div>
            <h3 style={{ margin: "2px 0 0", fontSize: 15 }}>
              {target.code} — {target.title}
            </h3>
            <small className="muted">Entity scope: {target.entityType} #{target.entityId}</small>
          </div>
          <button type="button" className="iconbtn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {canEdit && (
          <form
            onSubmit={handleUpload}
            style={{
              border: "1px solid #cbd5e1",
              borderRadius: 9,
              padding: 12,
              background: "#f8fafc",
              display: "grid",
              gap: 10,
            }}
          >
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 8 }}>
              <label style={{ display: "grid", gap: 3, fontSize: 11, fontWeight: 600, color: "#334155" }}>
                <span>Select File (max 10 MB)</span>
                <input
                  type="file"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
              </label>
              <label style={{ display: "grid", gap: 3, fontSize: 11, fontWeight: 600, color: "#334155" }}>
                <span>Classification</span>
                <select value={classification} onChange={(e) => setClassification(e.target.value)}>
                  <option value="INTERNAL">INTERNAL</option>
                  <option value="CONFIDENTIAL">CONFIDENTIAL</option>
                  <option value="RESTRICTED">RESTRICTED</option>
                </select>
              </label>
              <label style={{ display: "grid", gap: 3, fontSize: 11, fontWeight: 600, color: "#334155" }}>
                <span>Version</span>
                <input
                  type="text"
                  value={versionLabel}
                  onChange={(e) => setVersionLabel(e.target.value)}
                />
              </label>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="submit" className="primary" disabled={uploading || !selectedFile}>
                <Upload size={14} /> {uploading ? "Uploading..." : "Attach Evidence"}
              </button>
            </div>
          </form>
        )}

        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>FILE</th>
                <th>VER / CLASS</th>
                <th>SHA-256</th>
                <th>UPLOADED BY</th>
                <th>DOWNLOAD</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", padding: 18, color: "#64748b" }}>
                    Loading attached evidence...
                  </td>
                </tr>
              ) : files.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", padding: 18, color: "#64748b" }}>
                    No evidence attached yet for this record.
                  </td>
                </tr>
              ) : (
                files.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <b>{f.original_filename}</b>
                      <div style={{ fontSize: 10, color: "#64748b" }}>
                        {(f.byte_size / 1024).toFixed(1)} KB
                      </div>
                    </td>
                    <td>
                      <span className="mono-cell">{f.version_label}</span>
                      <div style={{ fontSize: 10, color: "#475569" }}>{f.classification}</div>
                    </td>
                    <td className="mono-cell" title={f.sha256}>
                      {f.sha256.slice(0, 12)}…
                    </td>
                    <td>
                      {f.uploaded_by}
                      <div style={{ fontSize: 10, color: "#64748b" }}>
                        {f.uploaded_at.slice(0, 10)}
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="mini-btn whitespace-nowrap"
                        onClick={() => void handleDownload(f)}
                      >
                        <Download size={12} /> Download
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. EXTENDED CHARTS (RTO vs RPO + Control Effectiveness)
// ---------------------------------------------------------------------------
export function ItGrcExtendedCharts({ data }: { data: ItGrcSnapshotData }) {
  const drRtoData = useMemo(
    () =>
      data.itGrc.bcpDrPlans.map((p) => ({
        name: p.planCode,
        target: p.rtoTargetHours,
        actual: p.rtoActualHours,
      })),
    [data.itGrc.bcpDrPlans]
  );

  const drRpoData = useMemo(
    () =>
      data.itGrc.bcpDrPlans.map((p) => ({
        name: p.planCode,
        target: p.rpoTargetMinutes,
        actual: p.rpoActualMinutes,
      })),
    [data.itGrc.bcpDrPlans]
  );

  const controlEffData = useMemo(() => {
    const counts = { EFFECTIVE: 0, PARTIAL: 0, INEFFECTIVE: 0 };
    for (const t of data.itGrc.controlTests) {
      const k = String(t.operatingEffectiveness || "").toUpperCase();
      if (k === "EFFECTIVE") counts.EFFECTIVE += 1;
      else if (k === "PARTIAL") counts.PARTIAL += 1;
      else if (k === "INEFFECTIVE") counts.INEFFECTIVE += 1;
    }
    return [
      { name: "EFFECTIVE", count: counts.EFFECTIVE, fill: "#0f766e" },
      { name: "PARTIAL", count: counts.PARTIAL, fill: "#d97706" },
      { name: "INEFFECTIVE", count: counts.INEFFECTIVE, fill: "#b91c1c" },
    ];
  }, [data.itGrc.controlTests]);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 14 }}>
      <div className="panel" style={{ padding: 14 }}>
        <b style={{ fontSize: 12.5, color: "#0f172a" }}>DR RTO Target vs Actual (Hours)</b>
        <div style={{ width: "100%", height: 220, marginTop: 8 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={drRtoData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 10.5 }} />
              <Bar dataKey="target" name="Target (h)" fill="#182e4b" radius={[3, 3, 0, 0]} />
              <Bar dataKey="actual" name="Actual (h)" fill="#0f766e" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel" style={{ padding: 14 }}>
        <b style={{ fontSize: 12.5, color: "#0f172a" }}>DR RPO Target vs Actual (Minutes)</b>
        <div style={{ width: "100%", height: 220, marginTop: 8 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={drRpoData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 10.5 }} />
              <Bar dataKey="target" name="Target (m)" fill="#1d4ed8" radius={[3, 3, 0, 0]} />
              <Bar dataKey="actual" name="Actual (m)" fill="#d97706" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel" style={{ padding: 14 }}>
        <b style={{ fontSize: 12.5, color: "#0f172a" }}>Control Operating Effectiveness</b>
        <div style={{ width: "100%", height: 220, marginTop: 8 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={controlEffData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="count" name="Controls" radius={[4, 4, 0, 0]}>
                {controlEffData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. FRAMEWORK-BY-FRAMEWORK GAP ANALYSIS TABLE
// ---------------------------------------------------------------------------
export function ItGrcFrameworkGapAnalysis({
  data,
  onNotify,
}: {
  data: ItGrcSnapshotData;
  onNotify: (msg: string) => void;
}) {
  const [tierFilter, setTierFilter] = useState("ALL");

  const gapRows = useMemo(() => {
    return [...data.itGrc.itFrameworks]
      .map((f) => {
        const gapPct = Math.max(0, 100 - f.compliancePct);
        const estOpenGaps = Math.max(0, Math.round((f.mappedControls * gapPct) / 100));
        const priority =
          gapPct >= 25 && f.legalStatus === "MANDATORY"
            ? "URGENT"
            : gapPct >= 20
            ? "HIGH"
            : gapPct >= 12
            ? "MONITOR"
            : "ON_TRACK";
        return { ...f, gapPct, estOpenGaps, priority };
      })
      .sort((a, b) => b.gapPct - a.gapPct);
  }, [data.itGrc.itFrameworks]);

  const filtered = tierFilter === "ALL" ? gapRows : gapRows.filter((r) => r.priority === tierFilter);

  const badgeColors = (priority: string) => {
    if (priority === "URGENT") return { bg: "#fef2f2", fg: "#991b1b", bd: "#fecaca" };
    if (priority === "HIGH") return { bg: "#fff7ed", fg: "#9a3412", bd: "#fed7aa" };
    if (priority === "MONITOR") return { bg: "#fffbeb", fg: "#92400e", bd: "#fde68a" };
    return { bg: "#f0fdf4", fg: "#166534", bd: "#bbf7d0" };
  };

  return (
    <div className="panel" style={{ display: "grid", gap: 12 }}>
      <div className="panel-head" style={{ flexWrap: "wrap", gap: 10 }}>
        <div>
          <h3>Framework-by-Framework Gap Analysis (All 15 Frameworks)</h3>
          <p>
            Ranked by gap to 100% readiness with legal applicability, estimated open control gaps,
            and remediation priority tier.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select
            className="ia-inline-select"
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
          >
            <option value="ALL">All Priority Tiers</option>
            <option value="URGENT">URGENT</option>
            <option value="HIGH">HIGH</option>
            <option value="MONITOR">MONITOR</option>
            <option value="ON_TRACK">ON TRACK</option>
          </select>
          <button
            type="button"
            className="secondary whitespace-nowrap"
            onClick={() => {
              downloadCsvFile(
                `hijra-framework-gap-analysis-${data.asOfDate}.csv`,
                ["Code", "Framework", "Legal Status", "Mapped Controls", "Compliance %", "Gap %", "Est. Open Gaps", "Priority", "Owner"],
                filtered.map((r) => [
                  r.code,
                  r.name,
                  r.legalStatus,
                  r.mappedControls,
                  r.compliancePct,
                  r.gapPct,
                  r.estOpenGaps,
                  r.priority,
                  r.owner,
                ])
              );
              onNotify("Framework Gap Analysis CSV exported.");
            }}
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>FRAMEWORK</th>
              <th>STATUS</th>
              <th>MAPPED</th>
              <th>COMPLIANCE</th>
              <th>GAP TO 100%</th>
              <th>EST. GAPS</th>
              <th>PRIORITY</th>
              <th>OWNER</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => {
              const st = badgeColors(r.priority);
              return (
                <tr key={r.code}>
                  <td>
                    <b>{r.name}</b>
                    <div className="mono-cell" style={{ fontSize: 10, color: "#64748b" }}>
                      {r.code} · {r.edition}
                    </div>
                  </td>
                  <td>{r.legalStatus}</td>
                  <td className="tabular-nums">{r.mappedControls}</td>
                  <td className="tabular-nums" style={{ minWidth: 110 }}>
                    <b>{r.compliancePct}%</b>
                    <div style={{ height: 5, borderRadius: 999, background: "#e2e8f0", marginTop: 3, overflow: "hidden" }}>
                      <div
                        style={{
                          width: `${r.compliancePct}%`,
                          height: "100%",
                          background: r.compliancePct >= 85 ? "#0f766e" : r.compliancePct >= 75 ? "#d97706" : "#b91c1c",
                        }}
                      />
                    </div>
                  </td>
                  <td className="tabular-nums" style={{ color: r.gapPct >= 20 ? "#b91c1c" : "#334155", fontWeight: 700 }}>
                    -{r.gapPct}%
                  </td>
                  <td className="tabular-nums">{r.estOpenGaps}</td>
                  <td>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: "2px 7px",
                        borderRadius: 5,
                        background: st.bg,
                        color: st.fg,
                        border: `1px solid ${st.bd}`,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {r.priority.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td>{r.owner}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. EXECUTIVE NARRATIVE & QUARTERLY COMPARISON CARD
// ---------------------------------------------------------------------------
export function ItGrcExecutiveNarrativeCard({ data }: { data: ItGrcSnapshotData }) {
  const narrative = useMemo(() => buildExecutiveNarrative(data), [data]);
  const qRows = useMemo(() => computeQuarterlyComparison(data), [data]);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 14 }}>
      <div className="panel" style={{ padding: 14, display: "grid", gap: 8, alignContent: "start" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <FileText size={16} color="#182e4b" />
          <b style={{ fontSize: 13, color: "#0f172a" }}>Executive Narrative Summary</b>
        </div>
        <p style={{ margin: 0, fontSize: 12, lineHeight: 1.6, color: "#334155" }}>{narrative}</p>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10.5, color: "#0f766e", marginTop: 4 }}>
          <ShieldCheck size={13} /> Auto-compiled from live Hijra Bank Technology GRC registers
        </div>
      </div>

      <div className="panel" style={{ padding: 14, display: "grid", gap: 8 }}>
        <b style={{ fontSize: 13, color: "#0f172a" }}>Quarterly Trend Comparison (Prior Baseline vs Live)</b>
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>KEY INDICATOR</th>
                <th>PRIOR BASELINE</th>
                <th>LIVE</th>
                <th>DELTA</th>
              </tr>
            </thead>
            <tbody>
              {qRows.map((r) => (
                <tr key={r.metric}>
                  <td>{r.metric}</td>
                  <td className="tabular-nums">
                    {r.q3 === null ? "—" : `${r.q3}${r.unit}`}
                  </td>
                  <td className="tabular-nums">
                    <b>
                      {r.q4}
                      {r.unit}
                    </b>
                  </td>
                  <td>
                    {r.delta === null ? (
                      <span style={{ fontSize: 10.5, color: "#64748b" }}>No baseline</span>
                    ) : (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 3,
                          fontSize: 10.5,
                          fontWeight: 700,
                          color: r.improved ? "#166534" : "#991b1b",
                        }}
                      >
                        {r.delta >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                        {r.delta >= 0 ? "+" : ""}
                        {r.delta}
                        {r.unit}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. ENRICHED PRINTABLE NBE / INSA & BOARD READINESS REPORT MODAL
// ---------------------------------------------------------------------------
export function ItGrcBoardReportModal({
  open,
  data,
  onClose,
  onPrint,
}: {
  open: boolean;
  data: ItGrcSnapshotData | null;
  onClose: () => void;
  onPrint: () => void;
}) {
  const topRisks = useMemo(() => {
    if (!data) return [];
    return [...data.shared.itRisks]
      .map((r) => ({
        ...r,
        score:
          (r.residual_likelihood ?? r.inherent_likelihood ?? 3) *
          (r.residual_impact ?? r.inherent_impact ?? 3),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }, [data]);

  const openCves = useMemo(() => {
    if (!data) return [];
    return data.itGrc.vulnerabilities
      .filter((v) => v.status !== "PATCHED")
      .sort((a, b) => b.cvss - a.cvss)
      .slice(0, 8);
  }, [data]);

  const narrative = useMemo(() => (data ? buildExecutiveNarrative(data) : ""), [data]);
  const qRows = useMemo(() => (data ? computeQuarterlyComparison(data) : []), [data]);

  if (!open || !data) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.52)",
        zIndex: 96,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        id="it-grc-board-report-sheet"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 960,
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#fff",
          borderRadius: 12,
          padding: 24,
          display: "grid",
          gap: 16,
          boxShadow: "0 24px 60px rgba(15,23,42,0.28)",
          color: "#0f172a",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, borderBottom: "2px solid #182e4b", paddingBottom: 12 }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, color: "#0f766e", letterSpacing: "0.08em" }}>
              HIJRA BANK · TECHNOLOGY &amp; IT GRC 360
            </div>
            <h2 style={{ margin: "2px 0 0", fontSize: 20 }}>
              NBE / INSA &amp; Board Technology Risk Readiness Report
            </h2>
            <small style={{ color: "#475569" }}>
              Generated as of {data.asOfDate} · Confidential — Board Risk &amp; IT Committee / CISO / CIO
            </small>
          </div>
          <div className="no-print" style={{ display: "flex", gap: 8 }}>
            <button type="button" className="primary" onClick={onPrint}>
              <Printer size={14} /> Print / Save PDF
            </button>
            <button type="button" className="iconbtn" onClick={onClose}>
              <X size={16} />
            </button>
          </div>
        </div>

        <div style={{ background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: 8, padding: 12 }}>
          <h4 style={{ margin: "0 0 4px", fontSize: 12.5, color: "#182e4b" }}>Executive Summary Narrative</h4>
          <p style={{ margin: 0, fontSize: 11.5, lineHeight: 1.55, color: "#334155" }}>{narrative}</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 10 }}>
          {[
            { label: "Open IT Risks", value: data.summary.itRisksCount },
            { label: "Control Effectiveness", value: `${data.summary.controlCompliancePct}%` },
            { label: "Avg Regulatory Readiness", value: `${data.summary.avgFrameworkCompliancePct}%` },
            { label: "Overdue CAPA / CVEs / DR", value: data.summary.overdueCapaCount },
          ].map((k) => (
            <div key={k.label} style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: "10px 12px", background: "#f8fafc" }}>
              <small style={{ fontSize: 10, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                {k.label}
              </small>
              <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: "#182e4b" }}>
                {k.value}
              </div>
            </div>
          ))}
        </div>

        <div>
          <h4 style={{ margin: "0 0 6px", fontSize: 13 }}>1. Quarterly Comparison (Prior Baseline vs Live)</h4>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>INDICATOR</th>
                  <th>PRIOR BASELINE</th>
                  <th>LIVE</th>
                  <th>DELTA</th>
                  <th>TREND</th>
                </tr>
              </thead>
              <tbody>
                {qRows.map((r) => (
                  <tr key={r.metric}>
                    <td><b>{r.metric}</b></td>
                    <td className="tabular-nums">{r.q3 === null ? "—" : `${r.q3}${r.unit}`}</td>
                    <td className="tabular-nums"><b>{r.q4}{r.unit}</b></td>
                    <td className="tabular-nums">{r.delta === null ? "—" : `${r.delta >= 0 ? "+" : ""}${r.delta}${r.unit}`}</td>
                    <td style={{ fontWeight: 700, color: r.delta === null ? "#64748b" : r.improved ? "#166534" : "#991b1b" }}>
                      {r.delta === null ? "BASELINE" : r.improved ? "IMPROVED" : "WATCH"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h4 style={{ margin: "0 0 6px", fontSize: 13 }}>2. Regulatory &amp; Mandatory Framework Readiness</h4>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>FRAMEWORK</th>
                  <th>EDITION</th>
                  <th>STATUS</th>
                  <th>MAPPED CONTROLS</th>
                  <th>READINESS</th>
                  <th>GAP</th>
                  <th>OWNER</th>
                </tr>
              </thead>
              <tbody>
                {data.itGrc.itFrameworks
                  .filter((f) => ["NBE-IT", "INSA", "SWIFT-CSP", "PCI-DSS", "ISO27001"].includes(f.code))
                  .map((f) => (
                    <tr key={f.code}>
                      <td><b>{f.name}</b></td>
                      <td className="mono-cell">{f.edition}</td>
                      <td>{f.legalStatus}</td>
                      <td className="tabular-nums">{f.mappedControls}</td>
                      <td className="tabular-nums"><b>{f.compliancePct}%</b></td>
                      <td className="tabular-nums">-{Math.max(0, 100 - f.compliancePct)}%</td>
                      <td>{f.owner}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h4 style={{ margin: "0 0 6px", fontSize: 13 }}>3. Top 5 High / Critical IT &amp; Technology Risks</h4>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>RISK CODE</th>
                  <th>TITLE</th>
                  <th>CATEGORY</th>
                  <th>RESIDUAL SCORE</th>
                  <th>OWNER</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {topRisks.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: 12, color: "#64748b" }}>
                      No IT risks registered.
                    </td>
                  </tr>
                ) : (
                  topRisks.map((r) => (
                    <tr key={r.id}>
                      <td className="mono-cell">{r.risk_code}</td>
                      <td><b>{r.title}</b></td>
                      <td>{r.category}</td>
                      <td className="tabular-nums"><b>{r.score} / 25</b></td>
                      <td>{r.owner}</td>
                      <td>{r.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h4 style={{ margin: "0 0 6px", fontSize: 13 }}>4. Open &amp; Overdue Vulnerabilities (CVEs)</h4>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>CVE ID</th>
                  <th>VULNERABILITY</th>
                  <th>ASSET</th>
                  <th>CVSS</th>
                  <th>SEVERITY</th>
                  <th>SLA DUE</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {openCves.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: 12, color: "#166534" }}>
                      All tracked CVEs are patched.
                    </td>
                  </tr>
                ) : (
                  openCves.map((v) => (
                    <tr key={v.id}>
                      <td className="mono-cell">{v.cveId}</td>
                      <td><b>{v.title}</b></td>
                      <td className="mono-cell">{v.assetName}</td>
                      <td className="tabular-nums">{v.cvss}</td>
                      <td>{v.severity}</td>
                      <td className="mono-cell">{v.slaDueDate}</td>
                      <td><b>{v.status}</b></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h4 style={{ margin: "0 0 6px", fontSize: 13 }}>5. Disaster Recovery Plan RTO / RPO Readiness</h4>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>PLAN ID</th>
                  <th>CRITICAL SERVICE</th>
                  <th>RTO TGT / ACT</th>
                  <th>RPO TGT / ACT</th>
                  <th>DR SITE</th>
                  <th>TEST RESULT</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {data.itGrc.bcpDrPlans.map((p) => (
                  <tr key={p.id}>
                    <td className="mono-cell">{p.planCode}</td>
                    <td><b>{p.serviceName}</b></td>
                    <td className="tabular-nums">{p.rtoTargetHours}h / {p.rtoActualHours}h</td>
                    <td className="tabular-nums">{p.rpoTargetMinutes}m / {p.rpoActualMinutes}m</td>
                    <td>{p.drSite}</td>
                    <td>{p.testResult}</td>
                    <td><b>{p.status}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
          <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 12 }}>
            <h4 style={{ margin: "0 0 6px", fontSize: 12.5 }}>6. ISO/IEC 27001 SoA &amp; IAM Summary</h4>
            <div style={{ display: "grid", gap: 4, fontSize: 11.5 }}>
              <div>Implemented: <b>{data.itGrc.ismsSoa.filter((x) => x.implementationStatus === "IMPLEMENTED").length}</b></div>
              <div>Partial / Remediation: <b>{data.itGrc.ismsSoa.filter((x) => x.implementationStatus === "PARTIAL").length}</b></div>
              <div>Planned: <b>{data.itGrc.ismsSoa.filter((x) => x.implementationStatus === "PLANNED").length}</b></div>
              <div>IAM/SoD Overdue or Exceptions: <b>{data.itGrc.iamAccessReviews.filter((r) => r.status === "OVERDUE" || r.status === "OPEN_EXCEPTION").length}</b></div>
            </div>
          </div>
          <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 12 }}>
            <h4 style={{ margin: "0 0 6px", fontSize: 12.5 }}>7. Vulnerability, Firewall &amp; Availability</h4>
            <div style={{ display: "grid", gap: 4, fontSize: 11.5 }}>
              <div>Critical/High Open CVEs: <b>{data.summary.criticalVulnsOpen}</b></div>
              <div>Overdue Firewall Rules: <b>{data.summary.overdueFirewallRules}</b></div>
              <div>DR Plans Certified: <b>{data.itGrc.bcpDrPlans.filter((p) => p.status === "CERTIFIED").length} / {data.itGrc.bcpDrPlans.length}</b></div>
              <div>Average Core System Uptime: <b>{data.summary.avgUptimePct}%</b> ({data.summary.spofCount} SPOF)</div>
            </div>
          </div>
        </div>

        <div style={{ border: "1px solid #fde68a", background: "#fffbeb", borderRadius: 8, padding: 12 }}>
          <h4 style={{ margin: "0 0 4px", fontSize: 12.5, color: "#78350f" }}>
            8. IFB Shariah-Impact Change Referrals Summary
          </h4>
          <div style={{ fontSize: 11.5, color: "#78350f" }}>
            Total RFCs tracked: <b>{data.shared.changeRequests.length}</b> · Requiring Shariah Referral:{" "}
            <b>{data.shared.changeRequests.filter((c) => Boolean(c.shariah_impact_required)).length}</b> · Pending / Referred:{" "}
            <b>
              {
                data.shared.changeRequests.filter((c) =>
                  ["PENDING", "REFERRED"].includes(String(c.shariah_clearance || "").toUpperCase())
                ).length
              }
            </b>{" "}
            · Cleared:{" "}
            <b>
              {
                data.shared.changeRequests.filter(
                  (c) => String(c.shariah_clearance || "").toUpperCase() === "CLEARED"
                ).length
              }
            </b>
            <div style={{ fontSize: 10.5, marginTop: 4 }}>
              Boundary Note: Technology GRC logs referral status only ({fmtVal(data.asOfDate)}).
              Shariah rulings remain exclusively with the Shariah Supervisory Board / authorized
              Shariah function.
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 16, paddingTop: 18, borderTop: "1px solid #cbd5e1", fontSize: 11 }}>
          <div>
            <div style={{ borderBottom: "1px solid #475569", height: 28 }} />
            <b style={{ display: "block", marginTop: 4 }}>Prepared By — CISO / IT Risk</b>
          </div>
          <div>
            <div style={{ borderBottom: "1px solid #475569", height: 28 }} />
            <b style={{ display: "block", marginTop: 4 }}>Reviewed By — Chief IS &amp; Tech Officer</b>
          </div>
          <div>
            <div style={{ borderBottom: "1px solid #475569", height: 28 }} />
            <b style={{ display: "block", marginTop: 4 }}>Acknowledged By — Board IT Risk Chair</b>
          </div>
        </div>
      </div>
    </div>
  );
}
