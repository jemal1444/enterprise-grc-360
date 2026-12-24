"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Download,
  FileCheck2,
  FileSpreadsheet,
  FolderOpen,
  Landmark,
  Plus,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { normalizeArrayPayload } from "@/lib/api-normalize";
import { refreshClientSession } from "@/lib/client-session";

export type NbeAuditView = "NBE Audit Checklist" | "NBE Follow-up Tracker";

interface NbeRequirement {
  id: number;
  clause_ref: string;
  directive_name: string;
  category: string;
  requirement_text: string;
  mapped_policy: string;
  mapped_control: string;
  applicability: "APPLICABLE" | "PARTIAL" | "NOT_APPLICABLE" | "UNASSESSED";
  compliance_status: "COMPLIANT" | "PARTIALLY_COMPLIANT" | "NON_COMPLIANT" | "UNASSESSED";
  gap_classification: "NONE" | "MINOR" | "MODERATE" | "MAJOR" | "CRITICAL";
  management_response: string;
  evidence_version: string;
  exam_request_ref: string;
  attestation_status: "PENDING" | "ATTESTED";
  updated_at: string;
}

interface NbeExamRequest {
  id: number;
  request_code: string;
  subject: string;
  examiner_ref: string;
  requested_date: string;
  due_date: string;
  owner: string;
  status: "OPEN" | "PREPARING" | "SUBMITTED" | "CLOSED";
  response_summary: string;
}

interface NbeSubmissionPack {
  id: number;
  pack_code: string;
  title: string;
  period: string;
  pack_type: "SUBMISSION_PACK" | "CORRESPONDENCE" | "PERIODIC_ATTESTATION";
  status: "DRAFT" | "READY" | "SUBMITTED" | "ATTESTED";
  submitted_by: string;
  submitted_at: string | null;
  notes: string;
}

interface NbeFollowUp {
  id: number;
  observation_ref: string;
  requirement_ref: string;
  title: string;
  action_owner: string;
  due_date: string;
  milestones: string;
  management_response: string;
  reminder_schedule: string;
  reminder_enabled: boolean;
  escalated: boolean;
  escalation_note: string;
  status: "OPEN" | "IN_PROGRESS" | "SUBMITTED_FOR_VERIFICATION" | "VERIFIED" | "REOPENED";
  verification_notes: string;
  verified_by: string | null;
  reopen_reason: string;
  updated_at: string;
}

interface EvidenceItem {
  id: number;
  entity_type: string;
  entity_id: number;
  original_filename: string;
  byte_size: number;
  version_label?: string;
  uploaded_by: string;
  uploaded_at: string;
}

interface Props {
  view: NbeAuditView;
  apiBase: string;
  token: string;
  username: string;
  onNotify: (message: string) => void;
  onRefreshParent: () => void;
  canEdit?: boolean;
}

function formatLabel(v: string): string {
  return v.replaceAll("_", " ");
}

export default function NbeAuditWorkspace({
  view,
  apiBase,
  token,
  username,
  onNotify,
  onRefreshParent,
  canEdit = true,
}: Props) {
  const [imported, setImported] = useState(false);
  const [filename, setFilename] = useState<string | null>(null);
  const [requirements, setRequirements] = useState<NbeRequirement[]>([]);
  const [examRequests, setExamRequests] = useState<NbeExamRequest[]>([]);
  const [submissions, setSubmissions] = useState<NbeSubmissionPack[]>([]);
  const [nbeFollowUps, setNbeFollowUps] = useState<NbeFollowUp[]>([]);
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);

  // Checklist sub-tabs and UI states
  const [checklistTab, setChecklistTab] = useState<"register" | "exams" | "submissions">("register");
  const [importing, setImporting] = useState(false);
  const [directiveName, setDirectiveName] = useState("NBE Banking Supervision Directive");
  const [selectedReqId, setSelectedReqId] = useState<number | null>(null);
  const [selectedReqIds, setSelectedReqIds] = useState<number[]>([]);
  const [bulkReqStatus, setBulkReqStatus] =
    useState<NbeRequirement["compliance_status"]>("COMPLIANT");
  const [bulkReqBusy, setBulkReqBusy] = useState(false);
  const [showAddReq, setShowAddReq] = useState(false);
  const [newClauseRef, setNewClauseRef] = useState("");
  const [newCategory, setNewCategory] = useState("IT & Operational Risk");
  const [newReqText, setNewReqText] = useState("");

  // Selected requirement mapping & response drafts
  const [policyDraft, setPolicyDraft] = useState("");
  const [controlDraft, setControlDraft] = useState("");
  const [appDraft, setAppDraft] = useState<NbeRequirement["applicability"]>("APPLICABLE");
  const [compDraft, setCompDraft] = useState<NbeRequirement["compliance_status"]>("UNASSESSED");
  const [gapDraft, setGapDraft] = useState<NbeRequirement["gap_classification"]>("NONE");
  const [respDraft, setRespDraft] = useState("");
  const [examRefDraft, setExamRefDraft] = useState("");
  const [versionDraft, setVersionDraft] = useState("v1.0");

  // Exam request form
  const [examSubject, setExamSubject] = useState("");
  const [examRef, setExamRef] = useState("");
  const [examDue, setExamDue] = useState("");
  const [examOwner, setExamOwner] = useState(username);

  // Submission pack form
  const [subTitle, setSubTitle] = useState("");
  const [subPeriod, setSubPeriod] = useState("Q4 2026");
  const [subType, setSubType] = useState<"SUBMISSION_PACK" | "CORRESPONDENCE" | "PERIODIC_ATTESTATION">(
    "SUBMISSION_PACK"
  );
  const [subNotes, setSubNotes] = useState("");

  // Follow-up Tracker state (10-step workflow)
  const [showNewFup, setShowNewFup] = useState(false);
  const [obsRef, setObsRef] = useState("");
  const [reqRef, setReqRef] = useState("");
  const [fupTitle, setFupTitle] = useState("");
  const [fupOwner, setFupOwner] = useState("");
  const [fupDue, setFupDue] = useState("");
  const [fupMilestones, setFupMilestones] = useState("");
  const [fupMgmtResp, setFupMgmtResp] = useState("");

  const [selectedFupId, setSelectedFupId] = useState<number | null>(null);
  const [editOwner, setEditOwner] = useState("");
  const [editDue, setEditDue] = useState("");
  const [editMilestones, setEditMilestones] = useState("");
  const [editMgmtResp, setEditMgmtResp] = useState("");
  const [editReminderSched, setEditReminderSched] = useState("Weekly");
  const [editEscalationNote, setEditEscalationNote] = useState("");
  const [editVerifyNote, setEditVerifyNote] = useState("");
  const [editReopenReason, setEditReopenReason] = useState("");

  const loadNbeData = useCallback(async () => {
    if (!token) return;
    const runFetch = (t: string) => {
      const headers = { Authorization: `Bearer ${t}` };
      return Promise.all([
        fetch(`${apiBase}/nbe/requirements`, { headers }),
        fetch(`${apiBase}/nbe/follow-ups`, { headers }),
        fetch(`${apiBase}/evidence?entityType=NBE_REQUIREMENT`, { headers }),
        fetch(`${apiBase}/evidence?entityType=NBE_FOLLOWUP`, { headers }),
      ]);
    };
    try {
      let [reqRes, fupRes, evReqRes, evFupRes] = await runFetch(token);
      if (reqRes.status === 401 || fupRes.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          [reqRes, fupRes, evReqRes, evFupRes] = await runFetch(refreshed.accessToken);
        }
      }
      if (reqRes.ok) {
        const d = await reqRes.json().catch(() => null);
        if (d && typeof d === "object") {
          setImported(Boolean(d.imported));
          setFilename(d.filename || null);
          setRequirements(normalizeArrayPayload<NbeRequirement>(d.requirements));
          setExamRequests(normalizeArrayPayload<NbeExamRequest>(d.examRequests));
          setSubmissions(normalizeArrayPayload<NbeSubmissionPack>(d.submissions));
        }
      }
      if (fupRes.ok) {
        setNbeFollowUps(normalizeArrayPayload<NbeFollowUp>(await fupRes.json().catch(() => [])));
      }
      const combinedEvidence: EvidenceItem[] = [];
      if (evReqRes.ok) {
        combinedEvidence.push(...normalizeArrayPayload<EvidenceItem>(await evReqRes.json().catch(() => [])));
      }
      if (evFupRes.ok) {
        combinedEvidence.push(...normalizeArrayPayload<EvidenceItem>(await evFupRes.json().catch(() => [])));
      }
      setEvidence(combinedEvidence);
    } catch {
      onNotify("Unable to load NBE Audit workspace");
    }
  }, [apiBase, token, onNotify]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadNbeData();
    }, 0);
    return () => clearTimeout(id);
  }, [loadNbeData]);

  const checklistMetrics = useMemo(() => {
    if (!imported || requirements.length === 0) {
      return null; // Keep blank until approved checklist is imported
    }
    const total = requirements.length;
    const compliant = requirements.filter((r) => r.compliance_status === "COMPLIANT").length;
    const gaps = requirements.filter((r) =>
      ["PARTIALLY_COMPLIANT", "NON_COMPLIANT"].includes(r.compliance_status)
    ).length;
    const mapped = requirements.filter((r) => Boolean(r.mapped_control || r.mapped_policy)).length;
    const attested = requirements.filter((r) => r.attestation_status === "ATTESTED").length;
    return { total, compliant, gaps, mapped, attested };
  }, [imported, requirements]);

  const selectedReq = useMemo(
    () => requirements.find((r) => r.id === selectedReqId) || null,
    [requirements, selectedReqId]
  );

  const selectedFup = useMemo(
    () => nbeFollowUps.find((f) => f.id === selectedFupId) || null,
    [nbeFollowUps, selectedFupId]
  );

  function selectRequirement(req: NbeRequirement) {
    setSelectedReqId(req.id);
    setPolicyDraft(req.mapped_policy || "");
    setControlDraft(req.mapped_control || "");
    setAppDraft(req.applicability);
    setCompDraft(req.compliance_status);
    setGapDraft(req.gap_classification);
    setRespDraft(req.management_response || "");
    setExamRefDraft(req.exam_request_ref || "");
    setVersionDraft(req.evidence_version || "v1.0");
  }

  function selectFollowUp(f: NbeFollowUp) {
    setSelectedFupId(f.id);
    setEditOwner(f.action_owner);
    setEditDue(f.due_date || "");
    setEditMilestones(f.milestones || "");
    setEditMgmtResp(f.management_response || "");
    setEditReminderSched(f.reminder_schedule || "Weekly");
    setEditEscalationNote(f.escalation_note || "");
    setEditVerifyNote(f.verification_notes || "");
    setEditReopenReason(f.reopen_reason || "");
  }

  async function importNbeChecklist(e: React.ChangeEvent<HTMLInputElement>) {
    if (!canEdit) {
      onNotify("View-only access: Cannot import NBE checklists.");
      e.target.value = "";
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    form.append("directiveName", directiveName);
    setImporting(true);
    try {
      const res = await fetch(`${apiBase}/nbe/requirements/import`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "NBE checklist import failed");
      onNotify(`Imported ${data.importedRows} NBE requirements from ${data.filename}`);
      await loadNbeData();
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  }

  function downloadSampleCsv() {
    const csv = [
      "Clause Ref,Requirement Description,Category,Mapped Policy,Mapped Control,Applicability,Compliance Status",
      '"NBE/IT/2025 Art. 4.1","Maintain an enterprise information security policy approved annually by the Board.","Information Security","Enterprise InfoSec Policy","","APPLICABLE","UNASSESSED"',
      '"NBE/IT/2025 Art. 7.3","Enforce multi-factor authentication for all privileged and remote administrative access.","Access Control","IAM Standard","CTL-IAM-01","APPLICABLE","UNASSESSED"',
      '"NBE/BCM/2024 Sec. 5.2","Conduct and document semi-annual core banking disaster recovery failover tests.","Business Continuity","BCP & DR Policy","","APPLICABLE","UNASSESSED"',
    ].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "nbe-audit-checklist-template.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify("Downloaded sample NBE checklist CSV template");
  }

  async function addManualRequirement(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) {
      onNotify("View-only access: Cannot modify NBE requirements.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/nbe/requirements`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          kind: "requirement",
          clauseRef: newClauseRef,
          category: newCategory,
          requirementText: newReqText,
          directiveName,
        }),
      });
      if (!res.ok) throw new Error("Failed to add regulatory requirement");
      setNewClauseRef("");
      setNewReqText("");
      setShowAddReq(false);
      onNotify("NBE requirement added to register");
      await loadNbeData();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function saveRequirementAssessment(id: number, extra?: Record<string, unknown>) {
    if (!canEdit) {
      onNotify("View-only access: Cannot modify NBE requirement assessments.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/nbe/requirements/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          mappedPolicy: policyDraft,
          mappedControl: controlDraft,
          applicability: appDraft,
          complianceStatus: compDraft,
          gapClassification: gapDraft,
          managementResponse: respDraft,
          examRequestRef: examRefDraft,
          evidenceVersion: versionDraft,
          ...extra,
        }),
      });
      if (!res.ok) throw new Error("Failed to save requirement assessment");
      onNotify("NBE clause mapping & assessment saved");
      await loadNbeData();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function uploadEvidence(entityType: string, entityId: number, versionLabel: string, e: React.ChangeEvent<HTMLInputElement>) {
    if (!canEdit) {
      onNotify("View-only access: Cannot upload regulatory evidence.");
      e.target.value = "";
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    form.append("entityType", entityType);
    form.append("entityId", String(entityId));
    form.append("versionLabel", versionLabel || "v1.0");
    form.append("classification", "REGULATORY_EVIDENCE");
    try {
      const res = await fetch(`${apiBase}/evidence`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      if (!res.ok) throw new Error("Evidence upload failed");
      onNotify(`Uploaded ${file.name} (${versionLabel || "v1.0"})`);
      await loadNbeData();
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      e.target.value = "";
    }
  }

  async function createExamRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) {
      onNotify("View-only access: Cannot modify NBE exam requests.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/nbe/requirements`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          kind: "examRequest",
          subject: examSubject,
          examinerRef: examRef || "NBE Supervision Team",
          dueDate: examDue,
          owner: examOwner || username,
        }),
      });
      if (!res.ok) throw new Error("Failed to log NBE examination request");
      setExamSubject("");
      setExamRef("");
      setExamDue("");
      onNotify("NBE examination request logged");
      await loadNbeData();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function updateExamStatus(id: number, status: string) {
    if (!canEdit) {
      onNotify("View-only access: Cannot modify NBE exam requests.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/nbe/requirements/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ kind: "examRequest", status }),
      });
      if (!res.ok) throw new Error("Failed to update examination request");
      await loadNbeData();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  function toggleReqSelection(id: number) {
    setSelectedReqIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleSelectAllReqs() {
    const visibleIds = requirements.map((r) => r.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedReqIds.includes(id));
    if (allSelected) {
      const visibleSet = new Set(visibleIds);
      setSelectedReqIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedReqIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }

  async function handleBulkReqStatusUpdate() {
    if (!canEdit || selectedReqIds.length === 0) return;
    setBulkReqBusy(true);
    try {
      let activeToken = token;
      let updatedCount = 0;
      for (const id of selectedReqIds) {
        const doPatch = (bearer: string) =>
          fetch(`${apiBase}/nbe/requirements/${id}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
            },
            body: JSON.stringify({ complianceStatus: bulkReqStatus }),
          });
        let res = await doPatch(activeToken);
        if (res.status === 401) {
          const refreshed = await refreshClientSession(apiBase);
          if (refreshed?.accessToken) {
            activeToken = refreshed.accessToken;
            res = await doPatch(activeToken);
          }
        }
        if (!res.ok) throw new Error(`Failed updating NBE clause #${id}`);
        updatedCount++;
      }
      setSelectedReqIds([]);
      onNotify(`Updated ${updatedCount} NBE clause${updatedCount === 1 ? "" : "s"} to ${formatLabel(bulkReqStatus)}`);
      await loadNbeData();
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setBulkReqBusy(false);
    }
  }

  async function handleRequestNbeApproval(reqItem: NbeRequirement) {
    try {
      const doPost = (bearer: string) =>
        fetch(`${apiBase}/approvals`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
          },
          body: JSON.stringify({
            entityType: "NBE_REQUIREMENT",
            entityId: reqItem.id,
            entityCode: reqItem.clause_ref,
            entityTitle: reqItem.requirement_text.slice(0, 120),
            actionSummary: `Approve compliance attestation for ${reqItem.clause_ref}`,
            proposedChange: `Set status to COMPLIANT & attest clause`,
            proposedPayload: { complianceStatus: "COMPLIANT", attestationStatus: "ATTESTED" },
          }),
        });
      let res = await doPost(token);
      if (res.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          res = await doPost(refreshed.accessToken);
        }
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || "Could not request clause approval");
      onNotify(`Submitted ${reqItem.clause_ref} to Maker/Checker Approvals Inbox`);
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function createSubmissionPack(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) {
      onNotify("View-only access: Cannot create NBE submission packs.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/nbe/requirements`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          kind: "submission",
          title: subTitle,
          period: subPeriod,
          packType: subType,
          notes: subNotes,
          status: subType === "PERIODIC_ATTESTATION" ? "ATTESTED" : "READY",
        }),
      });
      if (!res.ok) throw new Error("Failed to create submission pack");
      setSubTitle("");
      setSubNotes("");
      onNotify("Regulatory submission / attestation record saved");
      await loadNbeData();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function updateSubmissionStatus(id: number, status: string) {
    if (!canEdit) {
      onNotify("View-only access: Cannot update NBE submission packs.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/nbe/requirements/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ kind: "submission", status }),
      });
      if (!res.ok) throw new Error("Failed to update submission status");
      onNotify(`Submission marked ${status}`);
      await loadNbeData();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function createNbeFollowUp(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) {
      onNotify("View-only access: Cannot register NBE observations.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/nbe/follow-ups`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          observationRef: obsRef,
          requirementRef: reqRef,
          title: fupTitle,
          actionOwner: fupOwner,
          dueDate: fupDue,
          milestones: fupMilestones,
          managementResponse: fupMgmtResp,
        }),
      });
      if (!res.ok) throw new Error("Failed to register NBE observation");
      setObsRef("");
      setReqRef("");
      setFupTitle("");
      setFupOwner("");
      setFupDue("");
      setFupMilestones("");
      setFupMgmtResp("");
      setShowNewFup(false);
      onNotify("NBE audit observation registered for follow-up");
      await loadNbeData();
      onRefreshParent();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function patchNbeFollowUp(id: number, patch: Record<string, unknown>, message: string) {
    if (!canEdit) {
      onNotify("View-only access: Cannot modify NBE follow-ups.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/nbe/follow-ups/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error("Failed to update NBE follow-up");
      onNotify(message);
      await loadNbeData();
      onRefreshParent();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  return (
    <div className="ia-workspace">
      {!canEdit && (
        <div className="cat-notice" role="note" style={{ marginBottom: 12 }}>
          <ShieldAlert size={16} />
          <div>
            <b>View-Only Mode:</b>{" "}
            <span>
              You are viewing NBE Audit data in read-only mode. NBE checklists, assessments, and
              follow-up closures can only be edited by Internal Auditors and GRC Administrators.
            </span>
          </div>
        </div>
      )}
      {view === "NBE Audit Checklist" && (
        <>
          <div className="ia-header-bar">
            <div>
              <h2>NBE Audit Checklist System</h2>
              <p>
                Regulatory requirement register, Excel/CSV checklist import, clause-to-policy &amp; control mapping, applicability, gap analysis and regulatory attestation.
              </p>
            </div>
            <div className="ia-header-actions">
              <button type="button" className="secondary" onClick={downloadSampleCsv}>
                <Download size={14} /> Sample CSV template
              </button>
              {canEdit && (
                <label className="primary ia-navy-btn" style={{ cursor: "pointer" }}>
                  <UploadCloud size={15} /> {importing ? "Importing..." : "Import NBE checklist (.xlsx/.csv)"}
                  <input
                    type="file"
                    accept=".xlsx,.csv"
                    hidden
                    onChange={importNbeChecklist}
                    disabled={importing}
                  />
                </label>
              )}
            </div>
          </div>

          <div className="stats">
            <div className="stat ia-kpi">
              <div className="stat-main">
                <small>NBE requirements</small>
                <strong className="tabular-nums">
                  {checklistMetrics ? checklistMetrics.total : "—"}
                </strong>
                <em>{imported ? filename || "Approved checklist" : "Blank until checklist imported"}</em>
              </div>
              <span className="stat-icon blue ia-kpi-icon">
                <Landmark />
              </span>
            </div>

            <div className="stat ia-kpi">
              <div className="stat-main">
                <small>Compliant clauses</small>
                <strong className="tabular-nums">
                  {checklistMetrics ? checklistMetrics.compliant : "—"}
                </strong>
                <em>{checklistMetrics ? `${checklistMetrics.mapped} mapped to policy/control` : "Awaiting checklist import"}</em>
              </div>
              <span className="stat-icon green ia-kpi-icon">
                <CheckCircle2 />
              </span>
            </div>

            <div className="stat ia-kpi">
              <div className="stat-main">
                <small>Compliance gaps</small>
                <strong className="tabular-nums">
                  {checklistMetrics ? checklistMetrics.gaps : "—"}
                </strong>
                <em>{checklistMetrics ? "Partial or non-compliant clauses" : "Awaiting checklist import"}</em>
              </div>
              <span className="stat-icon amber ia-kpi-icon">
                <AlertTriangle />
              </span>
            </div>

            <div className="stat ia-kpi">
              <div className="stat-main">
                <small>Attested clauses</small>
                <strong className="tabular-nums">
                  {checklistMetrics ? checklistMetrics.attested : "—"}
                </strong>
                <em>{checklistMetrics ? `${examRequests.length} exam requests tracked` : "Awaiting checklist import"}</em>
              </div>
              <span className="stat-icon violet ia-kpi-icon">
                <FileCheck2 />
              </span>
            </div>
          </div>

          <div className="ia-filter-row">
            <div className="segmented-control">
              <button
                type="button"
                className={checklistTab === "register" ? "seg-btn active" : "seg-btn"}
                onClick={() => setChecklistTab("register")}
              >
                Requirement Register &amp; Mapping
              </button>
              <button
                type="button"
                className={checklistTab === "exams" ? "seg-btn active" : "seg-btn"}
                onClick={() => setChecklistTab("exams")}
              >
                NBE Examination Requests ({examRequests.length})
              </button>
              <button
                type="button"
                className={checklistTab === "submissions" ? "seg-btn active" : "seg-btn"}
                onClick={() => setChecklistTab("submissions")}
              >
                Submission Packs &amp; Attestation ({submissions.length})
              </button>
            </div>
            {checklistTab === "register" && (
              <button
                type="button"
                className="secondary"
                onClick={() => setShowAddReq((v) => !v)}
              >
                <Plus size={14} /> {showAddReq ? "Cancel" : "Add requirement manually"}
              </button>
            )}
          </div>

          {checklistTab === "register" && (
            <>
              {showAddReq && (
                <form className="panel ia-form-card" onSubmit={addManualRequirement}>
                  <h3>Register NBE regulatory requirement</h3>
                  <div className="ia-form-grid">
                    <label>
                      Clause Reference
                      <input
                        required
                        value={newClauseRef}
                        onChange={(e) => setNewClauseRef(e.target.value)}
                        placeholder="e.g., NBE/IT/2025 Art. 4.1"
                      />
                    </label>
                    <label>
                      Category
                      <input
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        placeholder="e.g., Access Control"
                      />
                    </label>
                    <label>
                      Directive Name
                      <input
                        value={directiveName}
                        onChange={(e) => setDirectiveName(e.target.value)}
                      />
                    </label>
                  </div>
                  <label style={{ display: "block", marginTop: 8 }}>
                    <span className="ia-field-lbl">Requirement Text</span>
                    <input
                      required
                      value={newReqText}
                      onChange={(e) => setNewReqText(e.target.value)}
                      placeholder="Enter NBE directive requirement statement..."
                    />
                  </label>
                  <div className="ia-form-actions">
                    <button type="submit" className="primary">
                      Add requirement
                    </button>
                  </div>
                </form>
              )}

              {!imported || requirements.length === 0 ? (
                <div className="panel nbe-blank-state">
                  <FileSpreadsheet size={34} />
                  <h3>NBE Checklist awaiting approved import</h3>
                  <p>
                    Per regulatory governance policy, NBE checklist figures remain blank until the bank&apos;s approved NBE checklist workbook (.xlsx or .csv) is imported.
                  </p>
                  <div className="nbe-blank-actions">
                    <button type="button" className="secondary" onClick={downloadSampleCsv}>
                      <Download size={14} /> Download CSV template
                    </button>
                    <label className="primary" style={{ cursor: "pointer" }}>
                      <UploadCloud size={15} /> Import approved NBE checklist
                      <input
                        type="file"
                        accept=".xlsx,.csv"
                        hidden
                        onChange={importNbeChecklist}
                        disabled={importing}
                      />
                    </label>
                  </div>
                </div>
              ) : (
                <>
                  {canEdit && selectedReqIds.length > 0 && (
                    <div
                      role="region"
                      aria-label="Bulk NBE requirement compliance update toolbar"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        flexWrap: "wrap",
                        padding: "10px 12px",
                        marginBottom: 10,
                        borderRadius: 9,
                        background: "#eef6ff",
                        border: "1px solid #93c5fd",
                      }}
                    >
                      <span className="tabular-nums" style={{ fontSize: 12, fontWeight: 700, color: "#182e4b" }}>
                        {selectedReqIds.length} clause{selectedReqIds.length === 1 ? "" : "s"} selected
                      </span>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <select
                          aria-label="Bulk NBE compliance status"
                          className="ia-inline-select"
                          value={bulkReqStatus}
                          onChange={(e) =>
                            setBulkReqStatus(e.target.value as NbeRequirement["compliance_status"])
                          }
                        >
                          <option value="COMPLIANT">COMPLIANT</option>
                          <option value="PARTIALLY_COMPLIANT">PARTIALLY COMPLIANT</option>
                          <option value="NON_COMPLIANT">NON COMPLIANT</option>
                          <option value="UNASSESSED">UNASSESSED</option>
                        </select>
                        <button
                          type="button"
                          className="primary"
                          disabled={bulkReqBusy}
                          onClick={() => void handleBulkReqStatusUpdate()}
                          style={{ fontSize: 11.5, padding: "5px 11px" }}
                        >
                          <CheckCircle2 size={13} /> {bulkReqBusy ? "Updating..." : "Apply Status"}
                        </button>
                        <button
                          type="button"
                          className="secondary"
                          disabled={bulkReqBusy}
                          onClick={() => setSelectedReqIds([])}
                          style={{ fontSize: 11.5, padding: "5px 10px" }}
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="tablewrap">
                    <table>
                      <thead>
                        <tr>
                          {canEdit && (
                            <th style={{ width: 32 }}>
                              <input
                                type="checkbox"
                                aria-label="Select all visible NBE clauses"
                                checked={
                                  requirements.length > 0 &&
                                  requirements.every((r) => selectedReqIds.includes(r.id))
                                }
                                onChange={toggleSelectAllReqs}
                              />
                            </th>
                          )}
                          <th>CLAUSE REF</th>
                          <th>REQUIREMENT</th>
                          <th>POLICY / CONTROL MAPPING</th>
                          <th>APPLICABILITY</th>
                          <th>COMPLIANCE &amp; GAP</th>
                          <th>ATTESTATION</th>
                          <th>ACTION</th>
                        </tr>
                      </thead>
                      <tbody>
                        {requirements.map((r) => {
                          const isReqSelected = selectedReqIds.includes(r.id);
                          return (
                          <tr
                            key={r.id}
                            style={isReqSelected ? { background: "#f0f7ff" } : undefined}
                          >
                            {canEdit && (
                              <td>
                                <input
                                  type="checkbox"
                                  aria-label={`Select NBE clause ${r.clause_ref}`}
                                  checked={isReqSelected}
                                  onChange={() => toggleReqSelection(r.id)}
                                />
                              </td>
                            )}
                            <td className="mono-cell">{r.clause_ref}</td>
                            <td>
                              <b>{r.requirement_text}</b>
                              <small style={{ display: "block", color: "#78859a", marginTop: 3 }}>
                                {r.category} · {r.directive_name}
                              </small>
                            </td>
                            <td>
                              <div>Policy: {r.mapped_policy || "Unmapped"}</div>
                              <small>Control: {r.mapped_control || "Unmapped"}</small>
                            </td>
                            <td>{formatLabel(r.applicability)}</td>
                            <td>
                              <span
                                className={`status ${
                                  r.compliance_status === "COMPLIANT"
                                    ? "closed"
                                    : r.compliance_status === "NON_COMPLIANT"
                                      ? "open"
                                      : "in_progress"
                                }`}
                              >
                                {formatLabel(r.compliance_status)}
                              </span>
                              {r.gap_classification !== "NONE" && (
                                <small style={{ display: "block", marginTop: 3 }}>
                                  Gap: {r.gap_classification}
                                </small>
                              )}
                            </td>
                            <td>
                              <span
                                className={`status ${
                                  r.attestation_status === "ATTESTED" ? "closed" : "open"
                                }`}
                              >
                                {r.attestation_status}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                                <button
                                  type="button"
                                  className="mini-btn"
                                  onClick={() => selectRequirement(r)}
                                >
                                  Assess &amp; Map
                                </button>
                                {canEdit && r.attestation_status !== "ATTESTED" && (
                                  <button
                                    type="button"
                                    className="mini-btn"
                                    onClick={() => void handleRequestNbeApproval(r)}
                                  >
                                    <ShieldCheck size={11} /> Request Approval
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {selectedReq && (
                    <div className="panel ia-detail-drawer">
                      <div className="panel-head">
                        <div>
                          <h3>
                            {selectedReq.clause_ref} · Clause Assessment &amp; Mapping
                          </h3>
                          <p>{selectedReq.requirement_text}</p>
                        </div>
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => setSelectedReqId(null)}
                        >
                          Close
                        </button>
                      </div>

                      <div className="ia-form-grid" style={{ marginTop: 12 }}>
                        <label>
                          Clause-to-Policy Mapping
                          <input
                            value={policyDraft}
                            onChange={(e) => setPolicyDraft(e.target.value)}
                            placeholder="e.g., Enterprise Information Security Policy v3"
                          />
                        </label>
                        <label>
                          Clause-to-Control Mapping
                          <input
                            value={controlDraft}
                            onChange={(e) => setControlDraft(e.target.value)}
                            placeholder="e.g., CTL-IAM-01"
                          />
                        </label>
                        <label>
                          Applicability Assessment
                          <select
                            value={appDraft}
                            onChange={(e) =>
                              setAppDraft(e.target.value as NbeRequirement["applicability"])
                            }
                          >
                            <option value="APPLICABLE">APPLICABLE</option>
                            <option value="PARTIAL">PARTIAL</option>
                            <option value="NOT_APPLICABLE">NOT APPLICABLE</option>
                            <option value="UNASSESSED">UNASSESSED</option>
                          </select>
                        </label>
                        <label>
                          Compliance Status
                          <select
                            value={compDraft}
                            onChange={(e) =>
                              setCompDraft(e.target.value as NbeRequirement["compliance_status"])
                            }
                          >
                            <option value="COMPLIANT">COMPLIANT</option>
                            <option value="PARTIALLY_COMPLIANT">PARTIALLY COMPLIANT</option>
                            <option value="NON_COMPLIANT">NON COMPLIANT</option>
                            <option value="UNASSESSED">UNASSESSED</option>
                          </select>
                        </label>
                        <label>
                          Gap Classification
                          <select
                            value={gapDraft}
                            onChange={(e) =>
                              setGapDraft(e.target.value as NbeRequirement["gap_classification"])
                            }
                          >
                            <option value="NONE">NONE</option>
                            <option value="MINOR">MINOR</option>
                            <option value="MODERATE">MODERATE</option>
                            <option value="MAJOR">MAJOR</option>
                            <option value="CRITICAL">CRITICAL</option>
                          </select>
                        </label>
                        <label>
                          Exam Request Ref &amp; Evidence Version
                          <div className="ops-inline">
                            <input
                              value={examRefDraft}
                              onChange={(e) => setExamRefDraft(e.target.value)}
                              placeholder="NBE-EX-01"
                            />
                            <input
                              value={versionDraft}
                              onChange={(e) => setVersionDraft(e.target.value)}
                              placeholder="v1.0"
                            />
                          </div>
                        </label>
                      </div>

                      <div style={{ marginTop: 10 }}>
                        <label className="ia-field-lbl">Management Response</label>
                        <textarea
                          rows={2}
                          value={respDraft}
                          onChange={(e) => setRespDraft(e.target.value)}
                          placeholder="Record management response and compensating controls..."
                        />
                      </div>

                      <div className="ia-wp-evidence" style={{ marginTop: 10 }}>
                        <label className="mini-btn" style={{ cursor: "pointer" }}>
                          <UploadCloud size={12} /> Upload evidence ({versionDraft || "v1.0"})
                          <input
                            type="file"
                            hidden
                            onChange={(e) =>
                              uploadEvidence("NBE_REQUIREMENT", selectedReq.id, versionDraft, e)
                            }
                          />
                        </label>
                        {evidence
                          .filter(
                            (ev) =>
                              ev.entity_type === "NBE_REQUIREMENT" &&
                              ev.entity_id === selectedReq.id
                          )
                          .map((ev) => (
                            <span key={ev.id} className="ia-file-tag">
                              <FolderOpen size={12} /> {ev.original_filename} ({ev.version_label || "v1.0"})
                            </span>
                          ))}
                      </div>

                      <div className="ia-detail-actions">
                        <button
                          type="button"
                          className="primary"
                          onClick={() => saveRequirementAssessment(selectedReq.id)}
                        >
                          Save assessment &amp; mapping
                        </button>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() =>
                            saveRequirementAssessment(selectedReq.id, {
                              attestationStatus:
                                selectedReq.attestation_status === "ATTESTED"
                                  ? "PENDING"
                                  : "ATTESTED",
                            })
                          }
                        >
                          <CheckCircle2 size={14} />{" "}
                          {selectedReq.attestation_status === "ATTESTED"
                            ? "Revoke attestation"
                            : "Attest clause compliance"}
                        </button>
                        {(selectedReq.compliance_status === "NON_COMPLIANT" ||
                          selectedReq.compliance_status === "PARTIALLY_COMPLIANT") && (
                          <button
                            type="button"
                            className="secondary"
                            style={{ color: "#b91c1c", borderColor: "#fca5a5" }}
                            onClick={async () => {
                              try {
                                const res = await fetch(`${apiBase}/remediation/escalate`, {
                                  method: "POST",
                                  headers: {
                                    "Content-Type": "application/json",
                                    Authorization: `Bearer ${token}`,
                                  },
                                  body: JSON.stringify({
                                    sourceType: "NBE_GAP",
                                    sourceId: selectedReq.id,
                                  }),
                                });
                                const payload = (await res.json().catch(() => ({}))) as {
                                  finding?: { finding_code?: string };
                                  alreadyExists?: boolean;
                                  message?: string;
                                };
                                if (res.ok) {
                                  onNotify(
                                    payload.alreadyExists
                                      ? `Finding ${payload.finding?.finding_code || ""} already tracks this gap.`
                                      : `Escalated to ${payload.finding?.finding_code || "Audit Finding"} + Work Item + Approval.`
                                  );
                                } else {
                                  onNotify(payload.message || "Unable to escalate NBE gap.");
                                }
                              } catch {
                                onNotify("Network error while escalating NBE gap.");
                              }
                            }}
                          >
                            Escalate to Finding
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {checklistTab === "exams" && (
            <div className="ia-two-col" style={{ alignItems: "start" }}>
              <form className="panel ia-form-card" onSubmit={createExamRequest}>
                <h3>Log NBE Examination Request</h3>
                <label>
                  Subject / Document Requested
                  <input
                    required
                    value={examSubject}
                    onChange={(e) => setExamSubject(e.target.value)}
                    placeholder="e.g., Core banking DR test evidence package"
                  />
                </label>
                <div className="ia-form-grid">
                  <label>
                    Examiner Reference
                    <input
                      value={examRef}
                      onChange={(e) => setExamRef(e.target.value)}
                      placeholder="NBE Supervision Letter #..."
                    />
                  </label>
                  <label>
                    Response Due Date
                    <input type="date" value={examDue} onChange={(e) => setExamDue(e.target.value)} />
                  </label>
                  <label>
                    Coordinator
                    <input value={examOwner} onChange={(e) => setExamOwner(e.target.value)} />
                  </label>
                </div>
                <div className="ia-form-actions">
                  <button type="submit" className="primary">
                    <Plus size={14} /> Register exam request
                  </button>
                </div>
              </form>

              <div className="panel">
                <div className="panel-head">
                  <div>
                    <h3>NBE Examination Request Tracker</h3>
                    <p>Supervision inquiries, document requests and submission status</p>
                  </div>
                </div>
                <div className="checklist-rows">
                  {examRequests.map((req) => (
                    <div className="checklist-item-row" key={req.id}>
                      <div>
                        <b>
                          {req.request_code} · {req.subject}
                        </b>
                        <small>
                          {req.examiner_ref} · Owner: {req.owner} · Due: {req.due_date || "TBD"}
                        </small>
                      </div>
                      <select
                        className="ia-inline-select"
                        value={req.status}
                        onChange={(e) => updateExamStatus(req.id, e.target.value)}
                      >
                        <option value="OPEN">OPEN</option>
                        <option value="PREPARING">PREPARING</option>
                        <option value="SUBMITTED">SUBMITTED</option>
                        <option value="CLOSED">CLOSED</option>
                      </select>
                    </div>
                  ))}
                  {!examRequests.length && (
                    <p className="muted">No NBE examination requests logged yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {checklistTab === "submissions" && (
            <div className="ia-two-col" style={{ alignItems: "start" }}>
              <form className="panel ia-form-card" onSubmit={createSubmissionPack}>
                <h3>Create Regulatory Submission Pack / Attestation</h3>
                <label>
                  Title
                  <input
                    required
                    value={subTitle}
                    onChange={(e) => setSubTitle(e.target.value)}
                    placeholder="e.g., Q4 NBE IT Risk Compliance Submission Pack"
                  />
                </label>
                <div className="ia-form-grid">
                  <label>
                    Record Type
                    <select
                      value={subType}
                      onChange={(e) =>
                        setSubType(
                          e.target.value as
                            | "SUBMISSION_PACK"
                            | "CORRESPONDENCE"
                            | "PERIODIC_ATTESTATION"
                        )
                      }
                    >
                      <option value="SUBMISSION_PACK">Regulatory Submission Pack</option>
                      <option value="CORRESPONDENCE">NBE Correspondence Log</option>
                      <option value="PERIODIC_ATTESTATION">Periodic Attestation</option>
                    </select>
                  </label>
                  <label>
                    Reporting Period
                    <input value={subPeriod} onChange={(e) => setSubPeriod(e.target.value)} />
                  </label>
                </div>
                <label>
                  Summary / Attestation Statement
                  <input
                    value={subNotes}
                    onChange={(e) => setSubNotes(e.target.value)}
                    placeholder="Reference enclosures, sign-off officer and transmittal reference"
                  />
                </label>
                <div className="ia-form-actions">
                  <button type="submit" className="primary">
                    <Send size={14} /> Save regulatory record
                  </button>
                </div>
              </form>

              <div className="panel">
                <div className="panel-head">
                  <div>
                    <h3>Submission Packs, Correspondence &amp; Attestations</h3>
                    <p>Official NBE transmittals and periodic governance sign-offs</p>
                  </div>
                </div>
                <div className="checklist-rows">
                  {submissions.map((s) => (
                    <div className="checklist-item-row" key={s.id}>
                      <div>
                        <b>
                          {s.pack_code} · {s.title}
                        </b>
                        <small>
                          {formatLabel(s.pack_type)} · {s.period} · By {s.submitted_by}
                        </small>
                      </div>
                      <select
                        className="ia-inline-select"
                        value={s.status}
                        onChange={(e) => updateSubmissionStatus(s.id, e.target.value)}
                      >
                        <option value="DRAFT">DRAFT</option>
                        <option value="READY">READY</option>
                        <option value="SUBMITTED">SUBMITTED</option>
                        <option value="ATTESTED">ATTESTED</option>
                      </select>
                    </div>
                  ))}
                  {!submissions.length && (
                    <p className="muted">No regulatory submission packs or attestations recorded yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {view === "NBE Follow-up Tracker" && (
        <>
          <div className="ia-header-bar">
            <div>
              <h2>NBE Follow-up Tracker</h2>
              <p>
                End-to-end 10-step NBE audit observation remediation, reminders, escalation, verification and closure governance.
              </p>
            </div>
            <div className="ia-header-actions">
              <button
                type="button"
                className="primary ia-navy-btn"
                onClick={() => setShowNewFup((v) => !v)}
              >
                <Plus size={15} /> {showNewFup ? "Hide registration form" : "Register NBE observation"}
              </button>
            </div>
          </div>

          <div className="stats">
            <div className="stat ia-kpi">
              <div className="stat-main">
                <small>Tracked NBE actions</small>
                <strong className="tabular-nums">{nbeFollowUps.length}</strong>
                <em>Registered NBE observations</em>
              </div>
              <span className="stat-icon blue ia-kpi-icon">
                <ClipboardCheck />
              </span>
            </div>
            <div className="stat ia-kpi">
              <div className="stat-main">
                <small>Pending verification</small>
                <strong className="tabular-nums">
                  {nbeFollowUps.filter((f) => f.status === "SUBMITTED_FOR_VERIFICATION").length}
                </strong>
                <em>Ready for independent sign-off</em>
              </div>
              <span className="stat-icon amber ia-kpi-icon">
                <Clock3 />
              </span>
            </div>
            <div className="stat ia-kpi">
              <div className="stat-main">
                <small>Escalated actions</small>
                <strong className="tabular-nums">
                  {nbeFollowUps.filter((f) => f.escalated).length}
                </strong>
                <em>Overdue or requiring intervention</em>
              </div>
              <span className="stat-icon ia-rose ia-kpi-icon">
                <ShieldAlert />
              </span>
            </div>
            <div className="stat ia-kpi">
              <div className="stat-main">
                <small>Independently verified</small>
                <strong className="tabular-nums">
                  {nbeFollowUps.filter((f) => f.status === "VERIFIED").length}
                </strong>
                <em>Validated closures</em>
              </div>
              <span className="stat-icon green ia-kpi-icon">
                <CheckCircle2 />
              </span>
            </div>
          </div>

          {showNewFup && (
            <form className="panel ia-form-card" onSubmit={createNbeFollowUp}>
              <h3>1. Register NBE Audit Observation &amp; Requirement</h3>
              <div className="ia-form-grid">
                <label>
                  Observation Ref
                  <input
                    value={obsRef}
                    onChange={(e) => setObsRef(e.target.value)}
                    placeholder="NBE-OBS-2026-03"
                  />
                </label>
                <label>
                  NBE Directive / Clause Ref
                  <input
                    value={reqRef}
                    onChange={(e) => setReqRef(e.target.value)}
                    placeholder="NBE/IT/2025 Art. 9"
                  />
                </label>
                <label>
                  Accountable Action Owner
                  <input
                    required
                    value={fupOwner}
                    onChange={(e) => setFupOwner(e.target.value)}
                    placeholder="e.g., Head of IT Security"
                  />
                </label>
                <label>
                  Remediation Deadline
                  <input type="date" value={fupDue} onChange={(e) => setFupDue(e.target.value)} />
                </label>
              </div>
              <label style={{ display: "block", marginTop: 8 }}>
                <span className="ia-field-lbl">Observation &amp; Remediation Requirement</span>
                <input
                  required
                  value={fupTitle}
                  onChange={(e) => setFupTitle(e.target.value)}
                  placeholder="Describe NBE audit observation and required corrective action"
                />
              </label>
              <div className="ia-detail-grid" style={{ marginTop: 8 }}>
                <div>
                  <label className="ia-field-lbl">Milestones</label>
                  <textarea
                    rows={2}
                    value={fupMilestones}
                    onChange={(e) => setFupMilestones(e.target.value)}
                    placeholder="Key remediation checkpoints and target dates"
                  />
                </div>
                <div>
                  <label className="ia-field-lbl">Initial Management Response</label>
                  <textarea
                    rows={2}
                    value={fupMgmtResp}
                    onChange={(e) => setFupMgmtResp(e.target.value)}
                    placeholder="Management commitment and initial response"
                  />
                </div>
              </div>
              <div className="ia-form-actions">
                <button type="submit" className="primary">
                  Register NBE follow-up
                </button>
              </div>
            </form>
          )}

          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>OBS REF</th>
                  <th>OBSERVATION &amp; REQUIREMENT</th>
                  <th>OWNER</th>
                  <th>DEADLINE</th>
                  <th>REMINDERS</th>
                  <th>STATUS</th>
                  <th>WORKFLOW</th>
                </tr>
              </thead>
              <tbody>
                {nbeFollowUps.map((f) => (
                  <tr key={f.id}>
                    <td className="mono-cell">
                      {f.observation_ref}
                      {f.escalated && <span className="ia-overdue-flag">ESCALATED</span>}
                    </td>
                    <td>
                      <b>{f.title}</b>
                      <small style={{ display: "block", color: "#78859a", marginTop: 3 }}>
                        Clause: {f.requirement_ref}
                      </small>
                    </td>
                    <td>{f.action_owner}</td>
                    <td className="tabular-nums">{f.due_date || "Not set"}</td>
                    <td>
                      <span className="ia-reminder-text">
                        <Bell size={12} /> {f.reminder_enabled ? f.reminder_schedule : "Paused"}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`status ${
                          f.status === "VERIFIED"
                            ? "closed"
                            : f.status === "REOPENED" || f.status === "OPEN"
                              ? "open"
                              : "in_progress"
                        }`}
                      >
                        {formatLabel(f.status)}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => selectFollowUp(f)}
                      >
                        Manage 10-Step Workflow
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selectedFup && (
            <div className="panel ia-detail-drawer">
              <div className="panel-head">
                <div>
                  <h3>
                    {selectedFup.observation_ref} · {selectedFup.title}
                  </h3>
                  <p>
                    Assign owner, milestones, management response, evidence, reminders, escalation, verification &amp; closure
                  </p>
                </div>
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => setSelectedFupId(null)}
                >
                  Close panel
                </button>
              </div>

              <div className="ia-form-grid" style={{ marginTop: 12 }}>
                <label>
                  2. Accountable Action Owner
                  <input value={editOwner} onChange={(e) => setEditOwner(e.target.value)} />
                </label>
                <label>
                  3. Remediation Deadline
                  <input type="date" value={editDue} onChange={(e) => setEditDue(e.target.value)} />
                </label>
                <label>
                  6. Reminder Schedule
                  <select
                    value={editReminderSched}
                    onChange={(e) => setEditReminderSched(e.target.value)}
                  >
                    <option value="Daily">Daily</option>
                    <option value="Weekly on Mondays">Weekly on Mondays</option>
                    <option value="Bi-weekly">Bi-weekly</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </label>
              </div>

              <div className="ia-detail-grid" style={{ marginTop: 8 }}>
                <div>
                  <label className="ia-field-lbl">3. Remediation Milestones</label>
                  <textarea
                    rows={3}
                    value={editMilestones}
                    onChange={(e) => setEditMilestones(e.target.value)}
                  />
                </div>
                <div>
                  <label className="ia-field-lbl">4. Management Response</label>
                  <textarea
                    rows={3}
                    value={editMgmtResp}
                    onChange={(e) => setEditMgmtResp(e.target.value)}
                  />
                </div>
              </div>

              <div className="ia-wp-evidence" style={{ marginTop: 10 }}>
                <label className="mini-btn" style={{ cursor: "pointer" }}>
                  <UploadCloud size={12} /> 5. Attach supporting evidence
                  <input
                    type="file"
                    hidden
                    onChange={(e) => uploadEvidence("NBE_FOLLOWUP", selectedFup.id, "v1.0", e)}
                  />
                </label>
                {evidence
                  .filter(
                    (ev) => ev.entity_type === "NBE_FOLLOWUP" && ev.entity_id === selectedFup.id
                  )
                  .map((ev) => (
                    <span key={ev.id} className="ia-file-tag">
                      <FolderOpen size={12} /> {ev.original_filename}
                    </span>
                  ))}
              </div>

              <div className="ia-detail-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    patchNbeFollowUp(
                      selectedFup.id,
                      {
                        actionOwner: editOwner,
                        dueDate: editDue,
                        milestones: editMilestones,
                        managementResponse: editMgmtResp,
                        reminderSchedule: editReminderSched,
                        reminderEnabled: true,
                        status:
                          selectedFup.status === "OPEN" ? "IN_PROGRESS" : selectedFup.status,
                      },
                      "Owner, milestones, response & reminders saved"
                    )
                  }
                >
                  Save owner, plan &amp; reminders
                </button>

                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    patchNbeFollowUp(
                      selectedFup.id,
                      {
                        escalated: !selectedFup.escalated,
                        escalationNote: editEscalationNote || "Escalated to Executive Committee",
                      },
                      selectedFup.escalated ? "Escalation cleared" : "7. Overdue action escalated"
                    )
                  }
                >
                  <ShieldAlert size={14} />{" "}
                  {selectedFup.escalated ? "Clear escalation" : "7. Escalate overdue action"}
                </button>

                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    patchNbeFollowUp(
                      selectedFup.id,
                      { status: "SUBMITTED_FOR_VERIFICATION" },
                      "8. Submitted completed action for independent verification"
                    )
                  }
                >
                  8. Submit for verification
                </button>

                <button
                  type="button"
                  className="primary"
                  onClick={() =>
                    patchNbeFollowUp(
                      selectedFup.id,
                      {
                        status: "VERIFIED",
                        verificationNotes:
                          editVerifyNote || "Independently validated remediation evidence.",
                      },
                      "9. Closure independently validated"
                    )
                  }
                >
                  <CheckCircle2 size={14} /> 9. Validate closure
                </button>
              </div>

              <div className="ia-detail-grid" style={{ marginTop: 12 }}>
                <input
                  placeholder="Verification notes for closure validation..."
                  value={editVerifyNote}
                  onChange={(e) => setEditVerifyNote(e.target.value)}
                />
                <div className="ia-comment-row" style={{ marginTop: 0 }}>
                  <input
                    placeholder="10. Reopen reason if remediation is ineffective..."
                    value={editReopenReason}
                    onChange={(e) => setEditReopenReason(e.target.value)}
                  />
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() =>
                      patchNbeFollowUp(
                        selectedFup.id,
                        { status: "REOPENED", reopenReason: editReopenReason },
                        "10. Remediation reopened for corrective rework"
                      )
                    }
                  >
                    <RotateCcw size={12} /> Reopen
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
