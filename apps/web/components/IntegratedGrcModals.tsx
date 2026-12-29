"use client";

import React, { useState } from "react";
import { AlertTriangle, Check, X } from "lucide-react";
import type { IntegratedCollectionKey, RaciCode } from "@/lib/integrated-grc-data";

interface Props {
  collection: IntegratedCollectionKey;
  editing: Record<string, unknown> | null;
  onClose: () => void;
  onSave: (
    collection: IntegratedCollectionKey,
    data: Record<string, unknown>,
    id?: number
  ) => Promise<void>;
}

const TITLES: Record<IntegratedCollectionKey, string> = {
  regulatoryChanges: "Regulatory Circular / Change",
  speakUpCases: "Confidential Speak-Up / Concern Case",
  assuranceMaps: "Combined Assurance (3 Lines) Entry",
  raciDecisions: "Bank-Wide Decision Right (RACI & DoA)",
  lossEvents: "Operational Loss / Near-Miss Event",
};

const RACI_OPTIONS: RaciCode[] = ["R", "A", "C", "I", "-"];

function defaultDraft(collection: IntegratedCollectionKey): Record<string, unknown> {
  const today = new Date().toISOString().slice(0, 10);
  if (collection === "regulatoryChanges") {
    return {
      refCode: "",
      regulator: "NBE",
      circularNumber: "",
      title: "",
      summary: "",
      issuedDate: today,
      effectiveDeadline: "",
      impactLevel: "HIGH",
      affectedSystems: "",
      linkedControlRef: "",
      owner: "",
      status: "NEW",
    };
  }
  if (collection === "speakUpCases") {
    return {
      caseCode: "",
      category: "ETHICS",
      channel: "ANONYMOUS_PORTAL",
      anonymous: true,
      reporterRef: "Anonymous",
      severity: "MEDIUM",
      summary: "",
      nonRetaliationFlag: true,
      investigator: "",
      stage: "RECEIVED",
      receivedDate: today,
      targetCloseDate: "",
      resolutionSummary: "",
    };
  }
  if (collection === "assuranceMaps") {
    return {
      refCode: "",
      domainOrSystem: "",
      criticality: "HIGH",
      linkedRef: "",
      line1Owner: "",
      line1Status: "NOT_TESTED",
      line2Owner: "",
      line2Status: "NOT_TESTED",
      line3Owner: "",
      line3Status: "NOT_TESTED",
      lastAuditDate: "",
      notes: "",
    };
  }
  if (collection === "raciDecisions") {
    return {
      refCode: "",
      domain: "IT Governance",
      decisionTitle: "",
      doaTier: "COMMITTEE",
      thresholdEtb: "",
      charterRef: "",
      boardRiskCommittee: "I",
      executiveMgmt: "A",
      firstLineItBiz: "R",
      secondLineRiskComp: "C",
      thirdLineAudit: "I",
      shariahLegal: "C",
      status: "DRAFT",
    };
  }
  return {
    refCode: "",
    eventType: "NEAR_MISS",
    riskCategory: "CYBER",
    description: "",
    eventDate: today,
    grossLossEtb: 0,
    recoveredEtb: 0,
    linkedRiskCode: "",
    rootCause: "",
    owner: "",
    status: "OPEN",
  };
}

export function IntegratedRecordModal({ collection, editing, onClose, onSave }: Props) {
  const [draft, setDraft] = useState<Record<string, unknown>>(() =>
    editing ? { ...editing } : defaultDraft(collection)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const setField = (k: string, v: unknown) => setDraft((prev) => ({ ...prev, [k]: v }));

  const accountableCount =
    collection === "raciDecisions"
      ? [
          draft.boardRiskCommittee,
          draft.executiveMgmt,
          draft.firstLineItBiz,
          draft.secondLineRiskComp,
          draft.thirdLineAudit,
          draft.shariahLegal,
        ].filter((v) => v === "A").length
      : 1;

  const gross = Number(draft.grossLossEtb || 0);
  const recovered = Number(draft.recoveredEtb || 0);
  const netLoss = Math.max(0, gross - recovered);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave(collection, draft, editing ? Number(editing.id) : undefined);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save record.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" onClick={onClose} className="rf-modal-backdrop">
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="rf-modal">
        <div className="rf-modal-head">
          <h3>{editing ? "Edit " : "Add "}{TITLES[collection]}</h3>
          <button type="button" onClick={onClose} aria-label="Close modal" className="rf-icon-btn">
            <X size={16} />
          </button>
        </div>

        <div className="rf-modal-body">
          {error && <div className="rf-error">{error}</div>}

          {collection === "regulatoryChanges" && (
            <div className="rf-form-grid">
              <label className="rf-field">
                Ref code
                <input value={String(draft.refCode || "")} onChange={(e) => setField("refCode", e.target.value)} placeholder="Auto (e.g., REG-001)" />
              </label>
              <label className="rf-field">
                Regulator / body
                <select value={String(draft.regulator || "NBE")} onChange={(e) => setField("regulator", e.target.value)}>
                  <option value="NBE">NBE</option>
                  <option value="INSA">INSA</option>
                  <option value="PCI_SSC">PCI SSC</option>
                  <option value="SWIFT">SWIFT</option>
                  <option value="MOF">MoF / Legal</option>
                  <option value="SHARIAH">Shariah Board</option>
                  <option value="INTERNAL">Internal Policy</option>
                </select>
              </label>
              <label className="rf-field">
                Circular / directive no.
                <input value={String(draft.circularNumber || "")} onChange={(e) => setField("circularNumber", e.target.value)} placeholder="e.g., SBB/85/2026" />
              </label>
              <label className="rf-field">
                Impact level
                <select value={String(draft.impactLevel || "HIGH")} onChange={(e) => setField("impactLevel", e.target.value)}>
                  <option value="CRITICAL">Critical</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>
              </label>
              <label className="rf-field rf-span2">
                Directive / change title *
                <input required value={String(draft.title || "")} onChange={(e) => setField("title", e.target.value)} placeholder="e.g., Updated Cyber Incident Reporting Thresholds" />
              </label>
              <label className="rf-field rf-span2">
                Summary &amp; required action
                <textarea rows={2} value={String(draft.summary || "")} onChange={(e) => setField("summary", e.target.value)} />
              </label>
              <label className="rf-field">
                Issued date
                <input type="date" value={String(draft.issuedDate || "")} onChange={(e) => setField("issuedDate", e.target.value)} />
              </label>
              <label className="rf-field">
                Effective deadline
                <input type="date" value={String(draft.effectiveDeadline || "")} onChange={(e) => setField("effectiveDeadline", e.target.value)} />
              </label>
              <label className="rf-field">
                Affected systems
                <input value={String(draft.affectedSystems || "")} onChange={(e) => setField("affectedSystems", e.target.value)} placeholder="e.g., Core Banking, API GW" />
              </label>
              <label className="rf-field">
                Linked control ref
                <input value={String(draft.linkedControlRef || "")} onChange={(e) => setField("linkedControlRef", e.target.value)} placeholder="e.g., CTRL-CYB-011" />
              </label>
              <label className="rf-field">
                Owner
                <input value={String(draft.owner || "")} onChange={(e) => setField("owner", e.target.value)} />
              </label>
              <label className="rf-field">
                Status
                <select value={String(draft.status || "NEW")} onChange={(e) => setField("status", e.target.value)}>
                  <option value="NEW">New</option>
                  <option value="IMPACT_REVIEW">Impact Review</option>
                  <option value="IMPLEMENTING">Implementing</option>
                  <option value="COMPLIANT">Compliant</option>
                  <option value="OVERDUE">Overdue</option>
                  <option value="NOT_APPLICABLE">Not Applicable</option>
                </select>
              </label>
            </div>
          )}

          {collection === "speakUpCases" && (
            <div className="rf-form-grid">
              <label className="rf-field">
                Case code
                <input value={String(draft.caseCode || "")} onChange={(e) => setField("caseCode", e.target.value)} placeholder="Auto (e.g., SPK-001)" />
              </label>
              <label className="rf-field">
                Category
                <select value={String(draft.category || "ETHICS")} onChange={(e) => setField("category", e.target.value)}>
                  <option value="ETHICS">Ethics &amp; Conduct</option>
                  <option value="FRAUD">Fraud / Irregularity</option>
                  <option value="CYBER_BREACH">Cyber / Data Breach</option>
                  <option value="COMPLIANCE">Compliance Violation</option>
                  <option value="CONFLICT_OF_INTEREST">Conflict of Interest</option>
                  <option value="SHARIAH">Shariah Concern</option>
                  <option value="HARASSMENT">Workplace Conduct</option>
                </select>
              </label>
              <label className="rf-field">
                Intake channel
                <select value={String(draft.channel || "ANONYMOUS_PORTAL")} onChange={(e) => setField("channel", e.target.value)}>
                  <option value="ANONYMOUS_PORTAL">Anonymous Portal</option>
                  <option value="HOTLINE">Confidential Hotline</option>
                  <option value="EMAIL">Dedicated Email</option>
                  <option value="IN_PERSON">In-Person Disclosure</option>
                  <option value="AUDIT_REFERRAL">Audit Referral</option>
                </select>
              </label>
              <label className="rf-field">
                Severity
                <select value={String(draft.severity || "MEDIUM")} onChange={(e) => setField("severity", e.target.value)}>
                  <option value="CRITICAL">Critical</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>
              </label>
              <label className="rf-field" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input
                  type="checkbox"
                  style={{ width: "auto", margin: 0 }}
                  checked={Boolean(draft.anonymous)}
                  onChange={(e) => {
                    setField("anonymous", e.target.checked);
                    if (e.target.checked) setField("reporterRef", "Anonymous");
                  }}
                />
                Anonymous reporter
              </label>
              <label className="rf-field" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input
                  type="checkbox"
                  style={{ width: "auto", margin: 0 }}
                  checked={draft.nonRetaliationFlag !== false}
                  onChange={(e) => setField("nonRetaliationFlag", e.target.checked)}
                />
                Non-retaliation protection active
              </label>
              {!draft.anonymous && (
                <label className="rf-field rf-span2">
                  Reporter reference (restricted)
                  <input value={String(draft.reporterRef || "")} onChange={(e) => setField("reporterRef", e.target.value)} />
                </label>
              )}
              <label className="rf-field rf-span2">
                Confidential concern summary *
                <textarea required rows={3} value={String(draft.summary || "")} onChange={(e) => setField("summary", e.target.value)} />
              </label>
              <label className="rf-field">
                Investigation stage
                <select value={String(draft.stage || "RECEIVED")} onChange={(e) => setField("stage", e.target.value)}>
                  <option value="RECEIVED">Received</option>
                  <option value="TRIAGED">Triaged</option>
                  <option value="INVESTIGATING">Investigating</option>
                  <option value="ACTION_REQUIRED">Action Required</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </label>
              <label className="rf-field">
                Assigned investigator
                <input value={String(draft.investigator || "")} onChange={(e) => setField("investigator", e.target.value)} placeholder="Independent Compliance / Audit" />
              </label>
              <label className="rf-field">
                Received date
                <input type="date" value={String(draft.receivedDate || "")} onChange={(e) => setField("receivedDate", e.target.value)} />
              </label>
              <label className="rf-field">
                Target closure date
                <input type="date" value={String(draft.targetCloseDate || "")} onChange={(e) => setField("targetCloseDate", e.target.value)} />
              </label>
              <label className="rf-field rf-span2">
                Outcome / corrective action summary
                <textarea rows={2} value={String(draft.resolutionSummary || "")} onChange={(e) => setField("resolutionSummary", e.target.value)} />
              </label>
            </div>
          )}

          {collection === "assuranceMaps" && (
            <div className="rf-form-grid">
              <label className="rf-field">
                Ref code
                <input value={String(draft.refCode || "")} onChange={(e) => setField("refCode", e.target.value)} placeholder="Auto (e.g., 3LD-001)" />
              </label>
              <label className="rf-field">
                Criticality
                <select value={String(draft.criticality || "HIGH")} onChange={(e) => setField("criticality", e.target.value)}>
                  <option value="CRITICAL">Critical</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>
              </label>
              <label className="rf-field rf-span2">
                Banking system / process / domain *
                <input required value={String(draft.domainOrSystem || "")} onChange={(e) => setField("domainOrSystem", e.target.value)} placeholder="e.g., Core Banking System (CBS)" />
              </label>
              <label className="rf-field">
                1st Line owner (Business / IT)
                <input value={String(draft.line1Owner || "")} onChange={(e) => setField("line1Owner", e.target.value)} />
              </label>
              <label className="rf-field">
                1st Line control status
                <select value={String(draft.line1Status || "NOT_TESTED")} onChange={(e) => setField("line1Status", e.target.value)}>
                  <option value="NOT_TESTED">Not Tested</option>
                  <option value="ASSURED">Assured</option>
                  <option value="PARTIAL">Partial</option>
                  <option value="GAP">Gap</option>
                </select>
              </label>
              <label className="rf-field">
                2nd Line owner (Risk / Compliance)
                <input value={String(draft.line2Owner || "")} onChange={(e) => setField("line2Owner", e.target.value)} />
              </label>
              <label className="rf-field">
                2nd Line oversight status
                <select value={String(draft.line2Status || "NOT_TESTED")} onChange={(e) => setField("line2Status", e.target.value)}>
                  <option value="NOT_TESTED">Not Tested</option>
                  <option value="ASSURED">Assured</option>
                  <option value="PARTIAL">Partial</option>
                  <option value="GAP">Gap</option>
                </select>
              </label>
              <label className="rf-field">
                3rd Line owner (Internal Audit)
                <input value={String(draft.line3Owner || "")} onChange={(e) => setField("line3Owner", e.target.value)} />
              </label>
              <label className="rf-field">
                3rd Line audit assurance
                <select value={String(draft.line3Status || "NOT_TESTED")} onChange={(e) => setField("line3Status", e.target.value)}>
                  <option value="NOT_TESTED">Not Tested</option>
                  <option value="ASSURED">Assured</option>
                  <option value="PARTIAL">Partial</option>
                  <option value="GAP">Gap</option>
                </select>
              </label>
              <label className="rf-field">
                Linked framework / risk ref
                <input value={String(draft.linkedRef || "")} onChange={(e) => setField("linkedRef", e.target.value)} placeholder="e.g., ISO 27005 / NBE" />
              </label>
              <label className="rf-field">
                Last 3rd-line audit date
                <input type="date" value={String(draft.lastAuditDate || "")} onChange={(e) => setField("lastAuditDate", e.target.value)} />
              </label>
              <label className="rf-field rf-span2">
                Assurance coordination notes
                <textarea rows={2} value={String(draft.notes || "")} onChange={(e) => setField("notes", e.target.value)} />
              </label>
            </div>
          )}

          {collection === "raciDecisions" && (
            <>
              <div className="rf-form-grid">
                <label className="rf-field">
                  Ref code
                  <input value={String(draft.refCode || "")} onChange={(e) => setField("refCode", e.target.value)} placeholder="Auto (e.g., DOA-001)" />
                </label>
                <label className="rf-field">
                  Domain
                  <input value={String(draft.domain || "")} onChange={(e) => setField("domain", e.target.value)} placeholder="e.g., IT Risk / Procurement / AI" />
                </label>
                <label className="rf-field rf-span2">
                  Decision / governance activity *
                  <input required value={String(draft.decisionTitle || "")} onChange={(e) => setField("decisionTitle", e.target.value)} placeholder="e.g., Approve Residual High/Critical Cyber Risk Acceptance" />
                </label>
                <label className="rf-field">
                  DoA tier
                  <select value={String(draft.doaTier || "COMMITTEE")} onChange={(e) => setField("doaTier", e.target.value)}>
                    <option value="BOARD">Board of Directors</option>
                    <option value="COMMITTEE">Board / Exec Committee</option>
                    <option value="EXECUTIVE">Executive Management</option>
                    <option value="DEPARTMENT">Department / Unit</option>
                  </select>
                </label>
                <label className="rf-field">
                  Status
                  <select value={String(draft.status || "DRAFT")} onChange={(e) => setField("status", e.target.value)}>
                    <option value="DRAFT">Draft</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                    <option value="APPROVED">Approved</option>
                  </select>
                </label>
                <label className="rf-field">
                  Authority threshold (ETB / scope)
                  <input value={String(draft.thresholdEtb || "")} onChange={(e) => setField("thresholdEtb", e.target.value)} placeholder="e.g., > 5M ETB or Critical Tier" />
                </label>
                <label className="rf-field">
                  Charter / policy reference
                  <input value={String(draft.charterRef || "")} onChange={(e) => setField("charterRef", e.target.value)} placeholder="e.g., GOV-CHARTER-01" />
                </label>
              </div>
              <div className="rf-form-grid3">
                {[
                  { key: "boardRiskCommittee", label: "Board Risk Comm." },
                  { key: "executiveMgmt", label: "Executive Mgmt" },
                  { key: "firstLineItBiz", label: "1st Line (IT/Biz)" },
                  { key: "secondLineRiskComp", label: "2nd Line (Risk/Comp)" },
                  { key: "thirdLineAudit", label: "3rd Line (Audit)" },
                  { key: "shariahLegal", label: "Shariah / Legal" },
                ].map((col) => (
                  <label key={col.key} className="rf-field">
                    {col.label}
                    <select value={String(draft[col.key] || "-")} onChange={(e) => setField(col.key, e.target.value)}>
                      {RACI_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              {accountableCount !== 1 && (
                <div className="rf-warn">
                  <AlertTriangle size={14} />
                  <span>
                    RACI governance rule: exactly <strong>one Accountable (A)</strong> owner is recommended (currently {accountableCount}).
                  </span>
                </div>
              )}
            </>
          )}

          {collection === "lossEvents" && (
            <>
              <div className="rf-form-grid">
                <label className="rf-field">
                  Ref code
                  <input value={String(draft.refCode || "")} onChange={(e) => setField("refCode", e.target.value)} placeholder="Auto (e.g., LSS-001)" />
                </label>
                <label className="rf-field">
                  Event type
                  <select value={String(draft.eventType || "NEAR_MISS")} onChange={(e) => setField("eventType", e.target.value)}>
                    <option value="ACTUAL_LOSS">Actual Loss</option>
                    <option value="NEAR_MISS">Near Miss</option>
                    <option value="REGULATORY_FINE">Regulatory Fine</option>
                    <option value="RECOVERY">Recovery</option>
                  </select>
                </label>
                <label className="rf-field">
                  Risk category
                  <select value={String(draft.riskCategory || "CYBER")} onChange={(e) => setField("riskCategory", e.target.value)}>
                    <option value="CYBER">Cyber / Security</option>
                    <option value="IT_OUTAGE">IT Outage / DR</option>
                    <option value="FRAUD">Fraud</option>
                    <option value="PROCESS">Execution / Process</option>
                    <option value="VENDOR">Third-Party Vendor</option>
                    <option value="COMPLIANCE">Compliance Breach</option>
                    <option value="SHARIAH">Shariah Non-Compliance</option>
                  </select>
                </label>
                <label className="rf-field">
                  Event date
                  <input type="date" value={String(draft.eventDate || "")} onChange={(e) => setField("eventDate", e.target.value)} />
                </label>
                <label className="rf-field rf-span2">
                  Event description *
                  <textarea required rows={2} value={String(draft.description || "")} onChange={(e) => setField("description", e.target.value)} />
                </label>
                <label className="rf-field">
                  Gross loss (ETB)
                  <input type="number" min={0} step="0.01" className="tabular-nums" value={gross} onChange={(e) => setField("grossLossEtb", Number(e.target.value))} />
                </label>
                <label className="rf-field">
                  Recovered (ETB)
                  <input type="number" min={0} step="0.01" className="tabular-nums" value={recovered} onChange={(e) => setField("recoveredEtb", Number(e.target.value))} />
                </label>
                <label className="rf-field">
                  Linked risk code
                  <input value={String(draft.linkedRiskCode || "")} onChange={(e) => setField("linkedRiskCode", e.target.value)} placeholder="e.g., RSK-001" />
                </label>
                <label className="rf-field">
                  Status
                  <select value={String(draft.status || "OPEN")} onChange={(e) => setField("status", e.target.value)}>
                    <option value="OPEN">Open</option>
                    <option value="INVESTIGATING">Investigating</option>
                    <option value="REMEDIATED">Remediated</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </label>
                <label className="rf-field">
                  Root cause
                  <input value={String(draft.rootCause || "")} onChange={(e) => setField("rootCause", e.target.value)} />
                </label>
                <label className="rf-field">
                  Owner
                  <input value={String(draft.owner || "")} onChange={(e) => setField("owner", e.target.value)} />
                </label>
              </div>
              <div className="rf-score-strip tabular-nums">
                <span>Calculated Net Loss</span>
                <strong>{netLoss.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</strong>
              </div>
            </>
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
