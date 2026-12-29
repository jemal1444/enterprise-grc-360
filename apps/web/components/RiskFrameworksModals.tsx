"use client";

import React, { useState } from "react";
import { X, AlertTriangle, Check } from "lucide-react";
import {
  computeRiskRatingLabel,
  type IecTechniqueRef,
  type RequirementStatus,
  type RiskFrameworkRequirement,
} from "@/lib/risk-frameworks-data";

export type RfCollectionKey =
  | "appetiteStatements"
  | "techniqueAssessments"
  | "cosoObjectives"
  | "iso27005Risks"
  | "biaRecords"
  | "aiRiskRecords"
  | "iso37000Charter"
  | "iso37301Obligations";

interface ReqAssessModalProps {
  requirement: RiskFrameworkRequirement | null;
  canEdit: boolean;
  onClose: () => void;
  onSave: (id: string, payload: Record<string, unknown>) => Promise<void>;
}

const REQ_STATUS_OPTIONS: { value: RequirementStatus; label: string }[] = [
  { value: "NOT_STARTED", label: "Not Started" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "PARTIAL", label: "Partially Implemented" },
  { value: "IMPLEMENTED", label: "Implemented" },
  { value: "GAP", label: "Gap Identified" },
  { value: "NOT_APPLICABLE", label: "Not Applicable" },
];

export function RequirementAssessModal({
  requirement,
  canEdit,
  onClose,
  onSave,
}: ReqAssessModalProps) {
  const [status, setStatus] = useState<RequirementStatus>(requirement?.status ?? "NOT_STARTED");
  const [maturityLevel, setMaturityLevel] = useState(requirement?.maturityLevel ?? 0);
  const [owner, setOwner] = useState(requirement?.owner || "");
  const [targetDate, setTargetDate] = useState(requirement?.targetDate || "");
  const [evidenceRef, setEvidenceRef] = useState(requirement?.evidenceRef || "");
  const [reviewerName, setReviewerName] = useState(requirement?.reviewerName || "");
  const [notes, setNotes] = useState(requirement?.notes || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!requirement) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    setError("");
    try {
      await onSave(requirement.id, {
        status,
        maturityLevel,
        owner,
        targetDate,
        evidenceRef,
        reviewerName,
        notes,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save assessment.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Assess requirement"
      onClick={onClose}
      className="rf-modal-backdrop"
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="rf-modal"
      >
        <div className="rf-modal-head">
          <div>
            <div className="rf-meta">
              <span>{requirement.section}</span>
              <span aria-hidden="true"> · </span>
              <span className="rf-mono">{requirement.clauseRef}</span>
            </div>
            <h3>{requirement.title}</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close modal" className="rf-icon-btn">
            <X size={16} />
          </button>
        </div>

        <div className="rf-modal-body">
          <p className="rf-sub" style={{ margin: 0 }}>{requirement.description}</p>
          <div className="rf-note-box">
            <strong>Expected evidence: </strong>
            {requirement.expectedEvidence}
          </div>

          {error && (
            <div className="rf-error">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <AlertTriangle size={14} /> {error}
              </span>
            </div>
          )}

          <div className="rf-form-grid">
            <label className="rf-field">
              Implementation status
              <select
                value={status}
                disabled={!canEdit}
                onChange={(e) => setStatus(e.target.value as RequirementStatus)}
              >
                {REQ_STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </label>

            <label className="rf-field">
              Maturity level (0–5)
              <select
                value={maturityLevel}
                disabled={!canEdit}
                className="tabular-nums"
                onChange={(e) => setMaturityLevel(Number(e.target.value) as 0 | 1 | 2 | 3 | 4 | 5)}
              >
                <option value={0}>0 — Not Assessed</option>
                <option value={1}>1 — Initial / Ad-hoc</option>
                <option value={2}>2 — Repeatable</option>
                <option value={3}>3 — Defined</option>
                <option value={4}>4 — Managed &amp; Measured</option>
                <option value={5}>5 — Optimizing</option>
              </select>
            </label>

            <label className="rf-field">
              Accountable owner
              <input type="text" disabled={!canEdit} value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="e.g. Chief Risk Officer" />
            </label>

            <label className="rf-field">
              Target remediation date
              <input type="date" disabled={!canEdit} value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
            </label>

            <label className="rf-field">
              Evidence reference
              <input type="text" disabled={!canEdit} value={evidenceRef} onChange={(e) => setEvidenceRef(e.target.value)} placeholder="Document ID, policy ref, or link" />
            </label>

            <label className="rf-field">
              Independent reviewer
              <input type="text" disabled={!canEdit} value={reviewerName} onChange={(e) => setReviewerName(e.target.value)} placeholder="e.g. Head of Internal Audit" />
            </label>
          </div>

          <label className="rf-field">
            Assessment notes &amp; remediation actions
            <textarea
              rows={3}
              disabled={!canEdit}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Document current design, operating gaps, or audit commentary..."
            />
          </label>
        </div>

        <div className="rf-modal-foot">
          <button type="button" onClick={onClose} className="secondary">
            Cancel
          </button>
          {canEdit && (
            <button type="submit" disabled={saving} className="primary rf-btn-navy">
              <Check size={13} /> {saving ? "Saving..." : "Save Assessment"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

interface RecordFormModalProps {
  open: boolean;
  collection: RfCollectionKey;
  editing: Record<string, unknown> | null;
  techniques: IecTechniqueRef[];
  presetTechnique?: IecTechniqueRef | null;
  onClose: () => void;
  onSave: (
    collection: RfCollectionKey,
    data: Record<string, unknown>,
    id?: number
  ) => Promise<void>;
}

const COLLECTION_TITLE: Record<RfCollectionKey, string> = {
  appetiteStatements: "Risk Appetite Statement (ISO 31000)",
  techniqueAssessments: "Applied Risk Assessment (IEC 31010)",
  cosoObjectives: "Strategic Objective & Risk Link (COSO ERM)",
  iso27005Risks: "Asset-Threat-Vulnerability Risk (ISO/IEC 27005)",
  biaRecords: "Business Impact Analysis Entry (ISO 22301)",
  aiRiskRecords: "AI System Risk Profile (NIST AI RMF)",
  iso37000Charter: "Governance Charter & Mandate (ISO 37000)",
  iso37301Obligations: "Compliance Obligation & KCI (ISO 37301)",
};

function defaultDraft(
  collection: RfCollectionKey,
  presetTechnique?: IecTechniqueRef | null
): Record<string, unknown> {
  if (collection === "appetiteStatements") {
    return { domain: "", statement: "", metricName: "", toleranceLimit: "", escalationTrigger: "", currentStatus: "UNDER_REVIEW", owner: "", boardApprovalDate: "" };
  }
  if (collection === "techniqueAssessments") {
    return { refCode: "", techniqueCode: presetTechnique?.code || "B-20", techniqueName: presetTechnique?.name || "Consequence / Probability Matrix", targetScope: "", phase: presetTechnique?.phases[0] || "ANALYZE", facilitator: "", assessmentDate: new Date().toISOString().slice(0, 10), findingsCount: 0, linkedRiskCode: "", summary: "", status: "PLANNED" };
  }
  if (collection === "cosoObjectives") {
    return { objCode: "", strategicObjective: "", cosoComponent: "2. Strategy & Objective-Setting", kpiTarget: "", keyRisk: "", toleranceBand: "", alignmentStatus: "NOT_ASSESSED", owner: "", reviewDate: "" };
  }
  if (collection === "iso27005Risks") {
    return { refCode: "", assetName: "", assetCriticality: "HIGH", threatScenario: "", vulnerability: "", existingControls: "", inherentLikelihood: 3, inherentImpact: 4, treatmentOption: "MODIFY", residualLikelihood: 2, residualImpact: 3, owner: "", dueDate: "", acceptanceStatus: "DRAFT" };
  }
  if (collection === "biaRecords") {
    return { refCode: "", processName: "", businessUnit: "", tier: "TIER_1", mtpdHours: 4, rtoHours: 2, rpoMinutes: 15, impact2h: "HIGH", impact24h: "SEVERE", impact72h: "SEVERE", recoveryStrategy: "", dependencies: "", lastTestDate: "", testOutcome: "NOT_TESTED", owner: "" };
  }
  if (collection === "iso37000Charter") {
    return { refCode: "", principleRef: "P1", bodyOrRole: "", charterItem: "", decisionRights: "", kpiMetric: "", status: "DRAFT", owner: "", approvalDate: "" };
  }
  if (collection === "iso37301Obligations") {
    return { refCode: "", sourceType: "REGULATOR", obligationTitle: "", authority: "", kciMetric: "", controlRef: "", complianceStatus: "NOT_ASSESSED", owner: "", nextReviewDate: "" };
  }
  return { refCode: "", systemName: "", businessUnit: "", vendorOrModel: "", riskTier: "LIMITED", rmfStage: "MAP", dataResidency: "PENDING", humanOversight: "HUMAN_IN_LOOP", biasStatus: "NOT_TESTED", explainabilityStatus: "NOT_ASSESSED", owner: "", nextReviewDate: "", status: "PILOT" };
}

export function RegisterRecordModal({
  open,
  collection,
  editing,
  techniques,
  presetTechnique,
  onClose,
  onSave,
}: RecordFormModalProps) {
  const [draft, setDraft] = useState<Record<string, unknown>>(() =>
    editing ? { ...editing } : defaultDraft(collection, presetTechnique)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const setField = (k: string, v: unknown) => setDraft((prev) => ({ ...prev, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await onSave(collection, draft, editing ? Number(editing.id) : undefined);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save record.");
    } finally {
      setSaving(false);
    }
  };

  const inhScore = Number(draft.inherentLikelihood || 1) * Number(draft.inherentImpact || 1);
  const resScore = Number(draft.residualLikelihood || 1) * Number(draft.residualImpact || 1);
  const rtoBreach = collection === "biaRecords" && Number(draft.rtoHours || 0) > Number(draft.mtpdHours || 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={COLLECTION_TITLE[collection]}
      onClick={onClose}
      className="rf-modal-backdrop"
    >
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="rf-modal">
        <div className="rf-modal-head">
          <h3>{editing ? "Edit " : "Add "}{COLLECTION_TITLE[collection]}</h3>
          <button type="button" onClick={onClose} aria-label="Close modal" className="rf-icon-btn">
            <X size={16} />
          </button>
        </div>

        <div className="rf-modal-body">
          {error && (
            <div className="rf-error">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <AlertTriangle size={14} /> {error}
              </span>
            </div>
          )}

          {collection === "appetiteStatements" && (
            <div className="rf-form-grid">
              <label className="rf-field">
                Risk domain *
                <input required value={String(draft.domain || "")} onChange={(e) => setField("domain", e.target.value)} placeholder="e.g. Cyber & Information Security" />
              </label>
              <label className="rf-field">
                Status
                <select value={String(draft.currentStatus || "UNDER_REVIEW")} onChange={(e) => setField("currentStatus", e.target.value)}>
                  <option value="UNDER_REVIEW">Under Review</option>
                  <option value="WITHIN_APPETITE">Within Appetite</option>
                  <option value="NEAR_LIMIT">Near Limit</option>
                  <option value="BREACHED">Breached</option>
                </select>
              </label>
              <label className="rf-field rf-span2">
                Appetite statement *
                <textarea required rows={2} value={String(draft.statement || "")} onChange={(e) => setField("statement", e.target.value)} placeholder="Qualitative Board-approved statement defining acceptable risk exposure" />
              </label>
              <label className="rf-field">
                Key metric / KRI
                <input value={String(draft.metricName || "")} onChange={(e) => setField("metricName", e.target.value)} placeholder="e.g. Critical CVE patch SLA %" />
              </label>
              <label className="rf-field">
                Quantitative tolerance limit
                <input value={String(draft.toleranceLimit || "")} onChange={(e) => setField("toleranceLimit", e.target.value)} placeholder="e.g. <= 15 days (99%)" />
              </label>
              <label className="rf-field rf-span2">
                Escalation trigger
                <input value={String(draft.escalationTrigger || "")} onChange={(e) => setField("escalationTrigger", e.target.value)} placeholder="e.g. Immediate escalation to Board Risk Committee upon breach" />
              </label>
              <label className="rf-field">
                Owner
                <input value={String(draft.owner || "")} onChange={(e) => setField("owner", e.target.value)} placeholder="e.g. Chief Risk Officer" />
              </label>
              <label className="rf-field">
                Board approval date
                <input type="date" value={String(draft.boardApprovalDate || "")} onChange={(e) => setField("boardApprovalDate", e.target.value)} />
              </label>
            </div>
          )}

          {collection === "techniqueAssessments" && (
            <div className="rf-form-grid">
              <label className="rf-field">
                IEC 31010 technique *
                <select
                  value={String(draft.techniqueCode || "B-20")}
                  onChange={(e) => {
                    const found = techniques.find((t) => t.code === e.target.value);
                    setField("techniqueCode", e.target.value);
                    if (found) setField("techniqueName", found.name);
                  }}
                >
                  {techniques.map((t) => (
                    <option key={t.code} value={t.code}>{t.code} — {t.name}</option>
                  ))}
                </select>
              </label>
              <label className="rf-field">
                Assessment phase
                <select value={String(draft.phase || "ANALYZE")} onChange={(e) => setField("phase", e.target.value)}>
                  <option value="IDENTIFY">Identify</option>
                  <option value="ANALYZE">Analyze</option>
                  <option value="EVALUATE">Evaluate</option>
                </select>
              </label>
              <label className="rf-field rf-span2">
                Target system / banking process *
                <input required value={String(draft.targetScope || "")} onChange={(e) => setField("targetScope", e.target.value)} placeholder="e.g. Core Banking T24 EOD Settlement Batch" />
              </label>
              <label className="rf-field">
                Facilitator / analyst
                <input value={String(draft.facilitator || "")} onChange={(e) => setField("facilitator", e.target.value)} />
              </label>
              <label className="rf-field">
                Assessment date
                <input type="date" value={String(draft.assessmentDate || "")} onChange={(e) => setField("assessmentDate", e.target.value)} />
              </label>
              <label className="rf-field">
                Findings / scenarios logged
                <input type="number" min={0} className="tabular-nums" value={String(draft.findingsCount ?? 0)} onChange={(e) => setField("findingsCount", Number(e.target.value))} />
              </label>
              <label className="rf-field">
                Linked Risk Code
                <input value={String(draft.linkedRiskCode || "")} onChange={(e) => setField("linkedRiskCode", e.target.value)} placeholder="e.g. RSK-012" />
              </label>
              <label className="rf-field">
                Status
                <select value={String(draft.status || "PLANNED")} onChange={(e) => setField("status", e.target.value)}>
                  <option value="PLANNED">Planned</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="REVIEWED">Independently Reviewed</option>
                </select>
              </label>
              <label className="rf-field">
                Reference code (optional)
                <input value={String(draft.refCode || "")} onChange={(e) => setField("refCode", e.target.value)} placeholder="Auto-generated if blank" />
              </label>
              <label className="rf-field rf-span2">
                Key conclusions &amp; assumptions
                <textarea rows={2} value={String(draft.summary || "")} onChange={(e) => setField("summary", e.target.value)} />
              </label>
            </div>
          )}

          {collection === "cosoObjectives" && (
            <div className="rf-form-grid">
              <label className="rf-field rf-span2">
                Strategic objective *
                <input required value={String(draft.strategicObjective || "")} onChange={(e) => setField("strategicObjective", e.target.value)} placeholder="e.g. Grow digital IFB deposit share by 25% with 99.95% availability" />
              </label>
              <label className="rf-field">
                COSO ERM component
                <select value={String(draft.cosoComponent || "2. Strategy & Objective-Setting")} onChange={(e) => setField("cosoComponent", e.target.value)}>
                  <option value="1. Governance & Culture">1. Governance &amp; Culture</option>
                  <option value="2. Strategy & Objective-Setting">2. Strategy &amp; Objective-Setting</option>
                  <option value="3. Performance">3. Performance</option>
                  <option value="4. Review & Revision">4. Review &amp; Revision</option>
                  <option value="5. Info, Comm. & Reporting">5. Info, Comm. &amp; Reporting</option>
                </select>
              </label>
              <label className="rf-field">
                Alignment status
                <select value={String(draft.alignmentStatus || "NOT_ASSESSED")} onChange={(e) => setField("alignmentStatus", e.target.value)}>
                  <option value="NOT_ASSESSED">Not Assessed</option>
                  <option value="ON_TRACK">On Track</option>
                  <option value="AT_RISK">At Risk</option>
                  <option value="OFF_TRACK">Off Track</option>
                </select>
              </label>
              <label className="rf-field">
                KPI target
                <input value={String(draft.kpiTarget || "")} onChange={(e) => setField("kpiTarget", e.target.value)} placeholder="e.g. 99.95% mobile uptime" />
              </label>
              <label className="rf-field">
                Tolerance band
                <input value={String(draft.toleranceBand || "")} onChange={(e) => setField("toleranceBand", e.target.value)} placeholder="e.g. 99.80% – 99.99%" />
              </label>
              <label className="rf-field rf-span2">
                Primary strategic risk *
                <input required value={String(draft.keyRisk || "")} onChange={(e) => setField("keyRisk", e.target.value)} placeholder="e.g. Partner API outage or peak-hour latency saturation" />
              </label>
              <label className="rf-field">
                Executive owner
                <input value={String(draft.owner || "")} onChange={(e) => setField("owner", e.target.value)} />
              </label>
              <label className="rf-field">
                Next review date
                <input type="date" value={String(draft.reviewDate || "")} onChange={(e) => setField("reviewDate", e.target.value)} />
              </label>
            </div>
          )}

          {collection === "iso27005Risks" && (
            <div className="rf-form-grid">
              <label className="rf-field">
                Information asset *
                <input required value={String(draft.assetName || "")} onChange={(e) => setField("assetName", e.target.value)} placeholder="e.g. Core Banking Oracle Cluster" />
              </label>
              <label className="rf-field">
                Asset criticality
                <select value={String(draft.assetCriticality || "HIGH")} onChange={(e) => setField("assetCriticality", e.target.value)}>
                  <option value="CRITICAL">Critical</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>
              </label>
              <label className="rf-field rf-span2">
                Threat scenario *
                <input required value={String(draft.threatScenario || "")} onChange={(e) => setField("threatScenario", e.target.value)} placeholder="e.g. Unauthorized privileged credential abuse" />
              </label>
              <label className="rf-field">
                Vulnerability
                <input value={String(draft.vulnerability || "")} onChange={(e) => setField("vulnerability", e.target.value)} />
              </label>
              <label className="rf-field">
                Existing controls
                <input value={String(draft.existingControls || "")} onChange={(e) => setField("existingControls", e.target.value)} />
              </label>
              <label className="rf-field">
                Inherent Likelihood (1–5)
                <input type="number" min={1} max={5} className="tabular-nums" value={String(draft.inherentLikelihood ?? 3)} onChange={(e) => setField("inherentLikelihood", Number(e.target.value))} />
              </label>
              <label className="rf-field">
                Inherent Impact (1–5)
                <input type="number" min={1} max={5} className="tabular-nums" value={String(draft.inherentImpact ?? 4)} onChange={(e) => setField("inherentImpact", Number(e.target.value))} />
              </label>
              <label className="rf-field">
                Residual Likelihood (1–5)
                <input type="number" min={1} max={5} className="tabular-nums" value={String(draft.residualLikelihood ?? 2)} onChange={(e) => setField("residualLikelihood", Number(e.target.value))} />
              </label>
              <label className="rf-field">
                Residual Impact (1–5)
                <input type="number" min={1} max={5} className="tabular-nums" value={String(draft.residualImpact ?? 3)} onChange={(e) => setField("residualImpact", Number(e.target.value))} />
              </label>
              <div className="rf-score-strip rf-span2 tabular-nums">
                <span>Inherent: <strong>{inhScore}</strong> ({computeRiskRatingLabel(inhScore)})</span>
                <span>Residual: <strong>{resScore}</strong> ({computeRiskRatingLabel(resScore)})</span>
              </div>
              <label className="rf-field">
                Treatment option
                <select value={String(draft.treatmentOption || "MODIFY")} onChange={(e) => setField("treatmentOption", e.target.value)}>
                  <option value="MODIFY">Modify (Mitigate)</option>
                  <option value="RETAIN">Retain (Accept)</option>
                  <option value="AVOID">Avoid</option>
                  <option value="SHARE">Share (Transfer)</option>
                </select>
              </label>
              <label className="rf-field">
                Acceptance status
                <select value={String(draft.acceptanceStatus || "DRAFT")} onChange={(e) => setField("acceptanceStatus", e.target.value)}>
                  <option value="DRAFT">Draft</option>
                  <option value="MITIGATING">Mitigating</option>
                  <option value="PENDING_ACCEPTANCE">Pending Acceptance</option>
                  <option value="ACCEPTED">Accepted</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </label>
              <label className="rf-field">
                Risk owner
                <input value={String(draft.owner || "")} onChange={(e) => setField("owner", e.target.value)} />
              </label>
              <label className="rf-field">
                Target date
                <input type="date" value={String(draft.dueDate || "")} onChange={(e) => setField("dueDate", e.target.value)} />
              </label>
            </div>
          )}

          {collection === "biaRecords" && (
            <div className="rf-form-grid">
              <label className="rf-field rf-span2">
                Banking process / critical service *
                <input required value={String(draft.processName || "")} onChange={(e) => setField("processName", e.target.value)} placeholder="e.g. IFB Core Banking & Clearing Settlement" />
              </label>
              <label className="rf-field">
                Business unit
                <input value={String(draft.businessUnit || "")} onChange={(e) => setField("businessUnit", e.target.value)} />
              </label>
              <label className="rf-field">
                Criticality tier
                <select value={String(draft.tier || "TIER_1")} onChange={(e) => setField("tier", e.target.value)}>
                  <option value="TIER_1">Tier 1 — Mission Critical</option>
                  <option value="TIER_2">Tier 2 — Business Critical</option>
                  <option value="TIER_3">Tier 3 — Essential</option>
                </select>
              </label>
              <label className="rf-field">
                MTPD / MAO (hours)
                <input type="number" step="0.5" min={0.5} className="tabular-nums" value={String(draft.mtpdHours ?? 4)} onChange={(e) => setField("mtpdHours", Number(e.target.value))} />
              </label>
              <label className="rf-field">
                RTO (hours)
                <input type="number" step="0.25" min={0.25} className="tabular-nums" value={String(draft.rtoHours ?? 2)} onChange={(e) => setField("rtoHours", Number(e.target.value))} />
              </label>
              <label className="rf-field">
                RPO (minutes)
                <input type="number" min={0} className="tabular-nums" value={String(draft.rpoMinutes ?? 15)} onChange={(e) => setField("rpoMinutes", Number(e.target.value))} />
              </label>
              <label className="rf-field">
                Last test outcome
                <select value={String(draft.testOutcome || "NOT_TESTED")} onChange={(e) => setField("testOutcome", e.target.value)}>
                  <option value="NOT_TESTED">Not Tested</option>
                  <option value="PASS">Pass</option>
                  <option value="PASS_WITH_GAPS">Pass with Gaps</option>
                  <option value="FAIL">Fail</option>
                </select>
              </label>
              {rtoBreach && (
                <div className="rf-warn rf-span2">
                  <AlertTriangle size={14} /> RTO ({String(draft.rtoHours)}h) exceeds MTPD ({String(draft.mtpdHours)}h). ISO 22301 requires RTO &le; MTPD.
                </div>
              )}
              <div className="rf-form-grid3 rf-span2">
                {(["impact2h", "impact24h", "impact72h"] as const).map((field, idx) => (
                  <label key={field} className="rf-field">
                    Impact @ {idx === 0 ? "2h" : idx === 1 ? "24h" : "72h"}
                    <select value={String(draft[field] || "HIGH")} onChange={(e) => setField(field, e.target.value)}>
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="SEVERE">Severe</option>
                    </select>
                  </label>
                ))}
              </div>
              <label className="rf-field rf-span2">
                Recovery strategy
                <input value={String(draft.recoveryStrategy || "")} onChange={(e) => setField("recoveryStrategy", e.target.value)} placeholder="e.g. Active-passive failover to DR site" />
              </label>
              <label className="rf-field">
                Upstream dependencies
                <input value={String(draft.dependencies || "")} onChange={(e) => setField("dependencies", e.target.value)} placeholder="Power, fiber, Oracle DB, EthSwitch" />
              </label>
              <label className="rf-field">
                Owner
                <input value={String(draft.owner || "")} onChange={(e) => setField("owner", e.target.value)} />
              </label>
              <label className="rf-field">
                Last test date
                <input type="date" value={String(draft.lastTestDate || "")} onChange={(e) => setField("lastTestDate", e.target.value)} />
              </label>
            </div>
          )}

          {collection === "aiRiskRecords" && (
            <div className="rf-form-grid">
              <label className="rf-field rf-span2">
                AI system / use case *
                <input required value={String(draft.systemName || "")} onChange={(e) => setField("systemName", e.target.value)} placeholder="e.g. Transaction Fraud Anomaly Model" />
              </label>
              <label className="rf-field">
                Business unit
                <input value={String(draft.businessUnit || "")} onChange={(e) => setField("businessUnit", e.target.value)} />
              </label>
              <label className="rf-field">
                Vendor / model family
                <input value={String(draft.vendorOrModel || "")} onChange={(e) => setField("vendorOrModel", e.target.value)} />
              </label>
              <label className="rf-field">
                Risk tier
                <select value={String(draft.riskTier || "LIMITED")} onChange={(e) => setField("riskTier", e.target.value)}>
                  <option value="MINIMAL">Minimal</option>
                  <option value="LIMITED">Limited</option>
                  <option value="HIGH">High</option>
                  <option value="UNACCEPTABLE">Unacceptable / Prohibited</option>
                </select>
              </label>
              <label className="rf-field">
                NIST AI RMF stage
                <select value={String(draft.rmfStage || "MAP")} onChange={(e) => setField("rmfStage", e.target.value)}>
                  <option value="GOVERN">GOVERN</option>
                  <option value="MAP">MAP</option>
                  <option value="MEASURE">MEASURE</option>
                  <option value="MANAGE">MANAGE</option>
                </select>
              </label>
              <label className="rf-field">
                Data residency (NBE)
                <select value={String(draft.dataResidency || "PENDING")} onChange={(e) => setField("dataResidency", e.target.value)}>
                  <option value="PENDING">Pending Review</option>
                  <option value="ON_PREM_ET">On-Prem (Ethiopia)</option>
                  <option value="APPROVED_HYBRID">Approved Hybrid</option>
                  <option value="CROSS_BORDER_REVIEW">Cross-Border Review</option>
                </select>
              </label>
              <label className="rf-field">
                Human oversight mode
                <select value={String(draft.humanOversight || "HUMAN_IN_LOOP")} onChange={(e) => setField("humanOversight", e.target.value)}>
                  <option value="HUMAN_IN_LOOP">Human-in-the-Loop</option>
                  <option value="HUMAN_ON_LOOP">Human-on-the-Loop</option>
                  <option value="HUMAN_IN_COMMAND">Human-in-Command</option>
                  <option value="NONE">None (Autonomous)</option>
                </select>
              </label>
              <label className="rf-field">
                Bias / fairness test
                <select value={String(draft.biasStatus || "NOT_TESTED")} onChange={(e) => setField("biasStatus", e.target.value)}>
                  <option value="NOT_TESTED">Not Tested</option>
                  <option value="TESTING">Testing</option>
                  <option value="VERIFIED">Verified</option>
                  <option value="ISSUE_FOUND">Issue Found</option>
                </select>
              </label>
              <label className="rf-field">
                Explainability status
                <select value={String(draft.explainabilityStatus || "NOT_ASSESSED")} onChange={(e) => setField("explainabilityStatus", e.target.value)}>
                  <option value="NOT_ASSESSED">Not Assessed</option>
                  <option value="DOCUMENTED">Documented</option>
                  <option value="PARTIAL">Partial</option>
                  <option value="OPAQUE">Opaque</option>
                </select>
              </label>
              <label className="rf-field">
                Owner
                <input value={String(draft.owner || "")} onChange={(e) => setField("owner", e.target.value)} />
              </label>
              <label className="rf-field">
                Lifecycle status
                <select value={String(draft.status || "PILOT")} onChange={(e) => setField("status", e.target.value)}>
                  <option value="PILOT">Pilot</option>
                  <option value="ACTIVE">Active</option>
                  <option value="RESTRICTED">Restricted</option>
                  <option value="RETIRED">Retired</option>
                </select>
              </label>
              <label className="rf-field">
                Next review date
                <input type="date" value={String(draft.nextReviewDate || "")} onChange={(e) => setField("nextReviewDate", e.target.value)} />
              </label>
            </div>
          )}

          {collection === "iso37000Charter" && (
            <div className="rf-form-grid">
              <label className="rf-field">
                Ref code
                <input value={String(draft.refCode || "")} onChange={(e) => setField("refCode", e.target.value)} placeholder="Auto (e.g., GOV-001)" />
              </label>
              <label className="rf-field">
                ISO 37000 principle
                <select value={String(draft.principleRef || "P1")} onChange={(e) => setField("principleRef", e.target.value)}>
                  {["P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8", "P9", "P10", "P11"].map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </label>
              <label className="rf-field rf-span2">
                Charter item / governance mandate *
                <input required value={String(draft.charterItem || "")} onChange={(e) => setField("charterItem", e.target.value)} placeholder="e.g., Board Risk Committee Oversight Mandate" />
              </label>
              <label className="rf-field">
                Committee / body / role
                <input value={String(draft.bodyOrRole || "")} onChange={(e) => setField("bodyOrRole", e.target.value)} placeholder="e.g., Board Risk & IT Committee" />
              </label>
              <label className="rf-field">
                Status
                <select value={String(draft.status || "DRAFT")} onChange={(e) => setField("status", e.target.value)}>
                  <option value="DRAFT">Draft</option>
                  <option value="UNDER_REVIEW">Under Review</option>
                  <option value="ACTIVE">Active / Approved</option>
                  <option value="GAP">Gap Identified</option>
                </select>
              </label>
              <label className="rf-field rf-span2">
                Decision rights / authority scope
                <textarea rows={2} value={String(draft.decisionRights || "")} onChange={(e) => setField("decisionRights", e.target.value)} />
              </label>
              <label className="rf-field">
                Strategic KPI metric
                <input value={String(draft.kpiMetric || "")} onChange={(e) => setField("kpiMetric", e.target.value)} placeholder="e.g., 100% quarterly charter reviews" />
              </label>
              <label className="rf-field">
                Owner
                <input value={String(draft.owner || "")} onChange={(e) => setField("owner", e.target.value)} />
              </label>
              <label className="rf-field">
                Approval date
                <input type="date" value={String(draft.approvalDate || "")} onChange={(e) => setField("approvalDate", e.target.value)} />
              </label>
            </div>
          )}

          {collection === "iso37301Obligations" && (
            <div className="rf-form-grid">
              <label className="rf-field">
                Ref code
                <input value={String(draft.refCode || "")} onChange={(e) => setField("refCode", e.target.value)} placeholder="Auto (e.g., CMS-001)" />
              </label>
              <label className="rf-field">
                Source type
                <select value={String(draft.sourceType || "REGULATOR")} onChange={(e) => setField("sourceType", e.target.value)}>
                  <option value="REGULATOR">Regulator Directive</option>
                  <option value="LAW">Law / Proclamation</option>
                  <option value="CONTRACT">Contract / SLA</option>
                  <option value="POLICY">Internal Policy</option>
                  <option value="SHARIAH">Shariah Ruling</option>
                </select>
              </label>
              <label className="rf-field rf-span2">
                Obligation title *
                <input required value={String(draft.obligationTitle || "")} onChange={(e) => setField("obligationTitle", e.target.value)} placeholder="e.g., NBE Cyber Security Incident Notification Window" />
              </label>
              <label className="rf-field">
                Issuing authority
                <input value={String(draft.authority || "")} onChange={(e) => setField("authority", e.target.value)} placeholder="e.g., NBE / INSA / PCI SSC" />
              </label>
              <label className="rf-field">
                Compliance status
                <select value={String(draft.complianceStatus || "NOT_ASSESSED")} onChange={(e) => setField("complianceStatus", e.target.value)}>
                  <option value="NOT_ASSESSED">Not Assessed</option>
                  <option value="COMPLIANT">Compliant</option>
                  <option value="PARTIAL">Partial</option>
                  <option value="NON_COMPLIANT">Non-Compliant</option>
                </select>
              </label>
              <label className="rf-field">
                Linked KCI metric
                <input value={String(draft.kciMetric || "")} onChange={(e) => setField("kciMetric", e.target.value)} placeholder="e.g., KCI-04 Patch SLA %" />
              </label>
              <label className="rf-field">
                Control reference
                <input value={String(draft.controlRef || "")} onChange={(e) => setField("controlRef", e.target.value)} placeholder="e.g., CTRL-CYB-012" />
              </label>
              <label className="rf-field">
                Owner
                <input value={String(draft.owner || "")} onChange={(e) => setField("owner", e.target.value)} />
              </label>
              <label className="rf-field">
                Next review date
                <input type="date" value={String(draft.nextReviewDate || "")} onChange={(e) => setField("nextReviewDate", e.target.value)} />
              </label>
            </div>
          )}
        </div>

        <div className="rf-modal-foot">
          <button type="button" onClick={onClose} className="secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="primary rf-btn-navy">
            <Check size={13} /> {saving ? "Saving..." : editing ? "Update Record" : "Create Record"}
          </button>
        </div>
      </form>
    </div>
  );
}
