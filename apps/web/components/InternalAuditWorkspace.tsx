"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock3,
  Download,
  FileCheck2,
  FileText,
  FolderOpen,
  Globe2,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  UploadCloud,
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import AuditCalendarWidget from "./AuditCalendarWidget";

export type InternalAuditView =
  | "Audit Dashboard"
  | "Audit Plan & Universe"
  | "Fieldwork & Checklists"
  | "Findings Register";

interface DashboardPayload {
  auditsCompleted: number;
  auditsPlanned: number;
  auditsInProgress: number;
  auditsPending: number;
  openFindingsCount: number;
  highRiskFindingsCount: number;
  actionsOverdueCount: number;
  overdueBreakdown: { findings: number; actions: number };
  overallRating: {
    summary: string;
    counts: {
      SATISFACTORY: number;
      NEEDS_IMPROVEMENT: number;
      UNSATISFACTORY: number;
      UNRATED: number;
    };
  };
  planProgress: {
    total: number;
    completed: number;
    inProgress: number;
    pending: number;
    completionPct: number;
  };
  findingsByRating: {
    CRITICAL: number;
    HIGH: number;
    MEDIUM: number;
    LOW: number;
  };
  findingsAging: {
    d0_30: number;
    d31_60: number;
    d61_90: number;
    d90_plus: number;
  };
  auditUniverse: {
    totalEntities: number;
    highRiskEntities: number;
    coveragePct: number;
  };
  recentActivity: AuditEngagement[];
  upcomingAudits: AuditEngagement[];
  priorityQueue: Array<{
    id: string;
    kind: "FINDING" | "FOLLOW_UP";
    ref: string;
    title: string;
    owner: string;
    priority: string;
    dueDate: string;
    status: string;
    overdue: boolean;
  }>;
}

interface AuditEngagement {
  id: number;
  audit_code: string;
  title: string;
  audit_type: string | null;
  entity_name: string | null;
  risk_rating: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  scope: string | null;
  objectives: string | null;
  audit_program: string | null;
  lead_auditor: string | null;
  start_date: string | null;
  end_date: string | null;
  status: string;
  overall_rating: "SATISFACTORY" | "NEEDS_IMPROVEMENT" | "UNSATISFACTORY" | "UNRATED";
  updated_at: string;
}

interface UniverseEntity {
  id: number;
  entity_code: string;
  name: string;
  business_unit: string;
  risk_rating: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  inherent_score: number;
  last_audit_date: string | null;
  audit_frequency: string;
  coverage_status: "COVERED" | "IN_PROGRESS" | "DUE" | "UNAUDITED";
  owner: string;
}

interface WorkingPaper {
  id: number;
  engagement_id: number;
  wp_code: string;
  title: string;
  procedure_type: "WALKTHROUGH" | "SAMPLING" | "CONTROL_TEST" | "SUBSTANTIVE";
  sample_size: string | null;
  testing_summary: string;
  reviewer_notes: string | null;
  status: "DRAFT" | "IN_REVIEW" | "APPROVED";
  prepared_by: string;
  reviewed_by: string | null;
  updated_at: string;
}

interface ChecklistItem {
  id: number;
  template_id: number;
  item_ref: string | null;
  question: string;
  expected_evidence: string | null;
  result: "PASS" | "FAIL" | "N/A" | "PENDING";
  auditor_comment: string | null;
  tested_by: string | null;
}

interface ChecklistTemplate {
  id: number;
  name: string;
  source_filename: string;
  status: string;
  engagement_id: number | null;
  item_count: number;
  pass_count: number;
  fail_count: number;
  tested_count: number;
  reviewed_by?: string | null;
  items?: ChecklistItem[];
}

interface FindingItem {
  id: number;
  finding_code: string;
  title: string;
  description: string | null;
  severity: string;
  root_cause: string | null;
  recommendation: string | null;
  engagement_id: number | null;
  status: string;
  owner: string | null;
  created_at: string;
  due_date: string | null;
  management_response: string | null;
  action_plan: string | null;
  escalated: boolean;
  verification_status: string;
  verified_by: string | null;
  reopen_reason: string | null;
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

interface FollowUpItem {
  id: number;
  actionCode: string | null;
  actionTitle: string;
  actionOwner: string;
  dueDate: string | null;
  status: string;
}

interface Props {
  view: InternalAuditView;
  apiBase: string;
  token: string;
  username: string;
  onNavigate: (view: string) => void;
  onOpenReport: () => void;
  onNotify: (message: string) => void;
  onRefreshParent: () => void;
  canEdit?: boolean;
}

const emptySubscribe = () => () => {};

function computeAgeDays(iso: string): number {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return 0;
  return Math.max(0, Math.floor((Date.now() - ms) / (24 * 60 * 60 * 1000)));
}

function formatLabel(val: string | null | undefined): string {
  if (!val) return "—";
  return val.replaceAll("_", " ");
}

export default function InternalAuditWorkspace({
  view,
  apiBase,
  token,
  username,
  onNavigate,
  onOpenReport,
  onNotify,
  onRefreshParent,
  canEdit = true,
}: Props) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [engagements, setEngagements] = useState<AuditEngagement[]>([]);
  const [universe, setUniverse] = useState<UniverseEntity[]>([]);
  const [workingPapers, setWorkingPapers] = useState<WorkingPaper[]>([]);
  const [checklists, setChecklists] = useState<ChecklistTemplate[]>([]);
  const [findings, setFindings] = useState<FindingItem[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpItem[]>([]);
  const [evidenceList, setEvidenceList] = useState<EvidenceItem[]>([]);

  // Modal & form states
  const [newAuditOpen, setNewAuditOpen] = useState(false);
  const [auditCode, setAuditCode] = useState("");
  const [auditTitle, setAuditTitle] = useState("");
  const [auditEntity, setAuditEntity] = useState("");
  const [auditType, setAuditType] = useState("IT Audit");
  const [auditRisk, setAuditRisk] = useState<"CRITICAL" | "HIGH" | "MEDIUM" | "LOW">("HIGH");
  const [auditLead, setAuditLead] = useState(username || "Internal Audit");
  const [auditStart, setAuditStart] = useState("");
  const [auditEnd, setAuditEnd] = useState("");
  const [auditScope, setAuditScope] = useState("");
  const [auditObjectives, setAuditObjectives] = useState("");
  const [auditProgram, setAuditProgram] = useState("");

  // Universe form
  const [showUniverseForm, setShowUniverseForm] = useState(false);
  const [uniName, setUniName] = useState("");
  const [uniUnit, setUniUnit] = useState("");
  const [uniRisk, setUniRisk] = useState<"CRITICAL" | "HIGH" | "MEDIUM" | "LOW">("HIGH");
  const [uniOwner, setUniOwner] = useState("");
  const [uniFreq, setUniFreq] = useState("Annual");

  // Fieldwork state
  const [selectedEngagementId, setSelectedEngagementId] = useState<number>(1);
  const [selectedChecklistId, setSelectedChecklistId] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [wpTitle, setWpTitle] = useState("");
  const [wpType, setWpType] = useState<"WALKTHROUGH" | "SAMPLING" | "CONTROL_TEST" | "SUBSTANTIVE">("WALKTHROUGH");
  const [wpSample, setWpSample] = useState("");
  const [wpSummary, setWpSummary] = useState("");
  const [reviewerNoteDrafts, setReviewerNoteDrafts] = useState<Record<number, string>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<number, string>>({});

  // Findings Register state
  const [showFindingForm, setShowFindingForm] = useState(false);
  const [fndCode, setFndCode] = useState("");
  const [fndTitle, setFndTitle] = useState("");
  const [fndSeverity, setFndSeverity] = useState("HIGH");
  const [fndOwner, setFndOwner] = useState("");
  const [fndRootCause, setFndRootCause] = useState("");
  const [fndRec, setFndRec] = useState("");
  const [fndDue, setFndDue] = useState("");
  const [selectedFindingId, setSelectedFindingId] = useState<number | null>(null);
  const [mgmtResponseDraft, setMgmtResponseDraft] = useState("");
  const [actionPlanDraft, setActionPlanDraft] = useState("");
  const [reopenReasonDraft, setReopenReasonDraft] = useState("");
  const [findingFilter, setFindingFilter] = useState("ALL");

  const loadAll = useCallback(async () => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    try {
      const [dRes, eRes, uRes, wRes, cRes, fRes, fuRes, evRes] = await Promise.all([
        fetch(`${apiBase}/audit/dashboard`, { headers }),
        fetch(`${apiBase}/audit/engagements`, { headers }),
        fetch(`${apiBase}/audit/universe`, { headers }),
        fetch(`${apiBase}/audit/working-papers`, { headers }),
        fetch(`${apiBase}/checklists/templates`, { headers }),
        fetch(`${apiBase}/findings`, { headers }),
        fetch(`${apiBase}/follow-ups`, { headers }),
        fetch(`${apiBase}/evidence?entityType=WORKING_PAPER`, { headers }),
      ]);
      if (dRes.ok) setDashboard(await dRes.json());
      if (eRes.ok) {
        const list = (await eRes.json()) as AuditEngagement[];
        setEngagements(list);
        if (list.length > 0 && !list.some((x) => x.id === selectedEngagementId)) {
          setSelectedEngagementId(list[0].id);
        }
      }
      if (uRes.ok) setUniverse(await uRes.json());
      if (wRes.ok) setWorkingPapers(await wRes.json());
      if (cRes.ok) {
        const tmpls = (await cRes.json()) as ChecklistTemplate[];
        setChecklists(tmpls);
        if (tmpls.length > 0 && selectedChecklistId === null) {
          setSelectedChecklistId(tmpls[0].id);
        }
      }
      if (fRes.ok) setFindings(await fRes.json());
      if (fuRes.ok) setFollowUps(await fuRes.json());
      if (evRes.ok) setEvidenceList(await evRes.json());
    } catch {
      onNotify("Unable to load Internal Audit workspace data");
    }
  }, [apiBase, token, selectedEngagementId, selectedChecklistId, onNotify]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(id);
  }, [loadAll]);

  const ratingChartData = useMemo(() => {
    if (!dashboard) return [];
    const r = dashboard.findingsByRating;
    return [
      { key: "CRITICAL", label: "Critical", value: r.CRITICAL, color: "#d34b59" },
      { key: "HIGH", label: "High", value: r.HIGH, color: "#e27b36" },
      { key: "MEDIUM", label: "Medium", value: r.MEDIUM, color: "#eab308" },
      { key: "LOW", label: "Low", value: r.LOW, color: "#25a47e" },
    ];
  }, [dashboard]);

  const agingMax = useMemo(() => {
    if (!dashboard) return 1;
    const a = dashboard.findingsAging;
    return Math.max(1, a.d0_30, a.d31_60, a.d61_90, a.d90_plus);
  }, [dashboard]);

  const activeChecklist = useMemo(
    () => checklists.find((c) => c.id === selectedChecklistId) || checklists[0] || null,
    [checklists, selectedChecklistId]
  );

  const selectedFinding = useMemo(
    () => findings.find((f) => f.id === selectedFindingId) || null,
    [findings, selectedFindingId]
  );

  const filteredFindings = useMemo(() => {
    return findings.filter((f) => {
      if (findingFilter === "OPEN") return !["VERIFIED", "CLOSED"].includes(f.status.toUpperCase());
      if (findingFilter === "HIGH_RISK") return ["CRITICAL", "HIGH"].includes(f.severity.toUpperCase());
      if (findingFilter === "VERIFIED") return ["VERIFIED", "CLOSED"].includes(f.status.toUpperCase());
      return true;
    });
  }, [findings, findingFilter]);

  async function createEngagement(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) {
      onNotify("View-only access: Cannot modify Internal Audit records.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/audit/engagements`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          auditCode: auditCode || `AUD-2027-${Math.floor(10 + Math.random() * 89)}`,
          title: auditTitle,
          entityName: auditEntity || auditTitle,
          auditType,
          riskRating: auditRisk,
          leadAuditor: auditLead,
          startDate: auditStart || null,
          endDate: auditEnd || null,
          scope: auditScope,
          objectives: auditObjectives,
          auditProgram,
          status: "PLANNED",
        }),
      });
      if (!res.ok) throw new Error("Could not create audit engagement");
      setNewAuditOpen(false);
      setAuditCode("");
      setAuditTitle("");
      setAuditEntity("");
      setAuditScope("");
      setAuditObjectives("");
      setAuditProgram("");
      onNotify("Audit engagement added to annual plan");
      await loadAll();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function updateEngagement(id: number, patch: Record<string, unknown>) {
    if (!canEdit) {
      onNotify("View-only access: Cannot modify Internal Audit records.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/audit/engagements/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error("Failed to update engagement");
      onNotify("Audit engagement updated");
      await loadAll();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function createUniverseEntity(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) {
      onNotify("View-only access: Cannot modify Internal Audit records.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/audit/universe`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: uniName,
          businessUnit: uniUnit,
          riskRating: uniRisk,
          owner: uniOwner || username,
          auditFrequency: uniFreq,
          inherentScore: uniRisk === "CRITICAL" ? 21 : uniRisk === "HIGH" ? 16 : uniRisk === "MEDIUM" ? 10 : 5,
        }),
      });
      if (!res.ok) throw new Error("Failed to add audit universe entity");
      setUniName("");
      setUniUnit("");
      setUniOwner("");
      setShowUniverseForm(false);
      onNotify("Entity added to Audit Universe");
      await loadAll();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function updateUniverseCoverage(id: number, coverageStatus: string) {
    if (!canEdit) {
      onNotify("View-only access: Cannot modify Internal Audit records.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/audit/universe/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ coverageStatus }),
      });
      if (!res.ok) throw new Error("Failed to update coverage");
      await loadAll();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function uploadAuditChecklist(e: React.ChangeEvent<HTMLInputElement>) {
    if (!canEdit) {
      onNotify("View-only access: Cannot import checklists.");
      e.target.value = "";
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    form.append("name", file.name.replace(/\.(xlsx|csv)$/i, ""));
    form.append("engagementId", String(selectedEngagementId));
    setUploading(true);
    try {
      const res = await fetch(`${apiBase}/checklists/import`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Checklist import failed");
      onNotify(`Imported ${data.importedRows} checklist items (${data.rejectedRows} rejected)`);
      setSelectedChecklistId(data.templateId);
      await loadAll();
      onRefreshParent();
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function updateChecklistItem(itemId: number, result?: string) {
    if (!canEdit) {
      onNotify("View-only access: Cannot update checklist items.");
      return;
    }
    try {
      const body: Record<string, unknown> = {};
      if (result) body.result = result;
      if (commentDrafts[itemId] !== undefined) body.auditorComment = commentDrafts[itemId];
      const res = await fetch(`${apiBase}/checklists/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Could not update test result");
      onNotify("Checklist test result saved");
      await loadAll();
      onRefreshParent();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function completeChecklist(id: number) {
    if (!canEdit) {
      onNotify("View-only access: Cannot complete checklists.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/checklists/templates/${id}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reviewedBy: username }),
      });
      if (!res.ok) throw new Error("Could not complete checklist");
      onNotify("Checklist marked completed and ready for summary report export");
      await loadAll();
      onRefreshParent();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function createWorkingPaper(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) {
      onNotify("View-only access: Cannot create working papers.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/audit/working-papers`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          engagementId: selectedEngagementId,
          title: wpTitle,
          procedureType: wpType,
          sampleSize: wpSample,
          testingSummary: wpSummary,
        }),
      });
      if (!res.ok) throw new Error("Failed to create working paper");
      setWpTitle("");
      setWpSample("");
      setWpSummary("");
      onNotify("Working paper recorded");
      await loadAll();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function updateWorkingPaper(id: number, status: string) {
    if (!canEdit) {
      onNotify("View-only access: Cannot modify working papers.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/audit/working-papers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          status,
          reviewerNotes: reviewerNoteDrafts[id],
        }),
      });
      if (!res.ok) throw new Error("Failed to update working paper");
      onNotify("Working paper updated");
      await loadAll();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function uploadWorkingPaperEvidence(wpId: number, e: React.ChangeEvent<HTMLInputElement>) {
    if (!canEdit) {
      onNotify("View-only access: Cannot upload evidence.");
      e.target.value = "";
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    form.append("entityType", "WORKING_PAPER");
    form.append("entityId", String(wpId));
    form.append("classification", "AUDIT_EVIDENCE");
    try {
      const res = await fetch(`${apiBase}/evidence`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      if (!res.ok) throw new Error("Evidence upload failed");
      onNotify(`Attached ${file.name} to working paper`);
      await loadAll();
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      e.target.value = "";
    }
  }

  async function createFinding(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) {
      onNotify("View-only access: Cannot create audit findings.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/findings`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          findingCode: fndCode || `FND-2026-${Math.floor(10 + Math.random() * 89)}`,
          title: fndTitle,
          severity: fndSeverity,
          owner: fndOwner || "Unassigned",
          rootCause: fndRootCause,
          recommendation: fndRec,
          dueDate: fndDue || null,
          engagementId: selectedEngagementId,
        }),
      });
      if (!res.ok) throw new Error("Could not register finding");
      setShowFindingForm(false);
      setFndCode("");
      setFndTitle("");
      setFndOwner("");
      setFndRootCause("");
      setFndRec("");
      setFndDue("");
      onNotify("Audit finding registered");
      await loadAll();
      onRefreshParent();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function updateFinding(id: number, patch: Record<string, unknown>, message: string) {
    if (!canEdit) {
      onNotify("View-only access: Cannot update audit findings.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/findings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error("Failed to update finding");
      onNotify(message);
      await loadAll();
      onRefreshParent();
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  function openFindingDetail(f: FindingItem) {
    setSelectedFindingId(f.id);
    setMgmtResponseDraft(f.management_response || "");
    setActionPlanDraft(f.action_plan || "");
    setReopenReasonDraft(f.reopen_reason || "");
  }

  return (
    <div className="ia-workspace">
      {!canEdit && (
        <div className="cat-notice" role="note" style={{ marginBottom: 12 }}>
          <ShieldAlert size={16} />
          <div>
            <b>View-Only Mode:</b>{" "}
            <span>
              You are viewing Internal Audit data in read-only mode. Audit plans, checklists, working
              papers, and findings can only be edited by Internal Auditors and GRC Administrators.
            </span>
          </div>
        </div>
      )}
      {view === "Audit Dashboard" && (
        <>
          <div className="ia-header-bar">
            <div>
              <h2>Internal Audit Dashboard</h2>
              <p>Internal audit plan execution, findings exposure, aging and remediation oversight.</p>
            </div>
            <div className="ia-header-actions">
              <button type="button" className="secondary" onClick={onOpenReport}>
                <Download size={15} /> Export summary report
              </button>
              {canEdit && (
                <button type="button" className="primary ia-navy-btn" onClick={() => setNewAuditOpen(true)}>
                  <Plus size={15} /> New Audit
                </button>
              )}
            </div>
          </div>

          <div className="stats">
            <div className="stat ia-kpi">
              <div className="stat-main">
                <small>Audits completed</small>
                <strong className="tabular-nums">
                  {dashboard?.auditsCompleted ?? 0} / {dashboard?.auditsPlanned ?? 0}
                </strong>
                <em>
                  {dashboard?.auditsInProgress ?? 0} in progress · {dashboard?.auditsPending ?? 0} planned
                </em>
              </div>
              <span className="stat-icon blue ia-kpi-icon">
                <ClipboardList />
              </span>
            </div>

            <div className="stat ia-kpi">
              <div className="stat-main">
                <small>Open findings</small>
                <strong className="tabular-nums">{dashboard?.openFindingsCount ?? 0}</strong>
                <em>
                  {dashboard?.findingsByRating.CRITICAL ?? 0} critical,{" "}
                  {dashboard?.findingsByRating.HIGH ?? 0} high
                </em>
              </div>
              <span className="stat-icon ia-rose ia-kpi-icon">
                <AlertTriangle />
              </span>
            </div>

            <div className="stat ia-kpi">
              <div className="stat-main">
                <small>High-risk findings</small>
                <strong className="tabular-nums">{dashboard?.highRiskFindingsCount ?? 0}</strong>
                <em>Priority findings requiring treatment</em>
              </div>
              <span className="stat-icon amber ia-kpi-icon">
                <ShieldAlert />
              </span>
            </div>

            <div className="stat ia-kpi">
              <div className="stat-main">
                <small>Actions overdue</small>
                <strong className="tabular-nums">{dashboard?.actionsOverdueCount ?? 0}</strong>
                <em>
                  {dashboard?.overdueBreakdown.findings ?? 0} findings,{" "}
                  {dashboard?.overdueBreakdown.actions ?? 0} actions
                </em>
              </div>
              <span className="stat-icon violet ia-kpi-icon">
                <Clock3 />
              </span>
            </div>
          </div>

          <div className="ia-three-col">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Audit plan progress</h3>
                  <p>Completed, in-progress and pending</p>
                </div>
                <span className="ia-cycle-tag">2026 / 2027</span>
              </div>
              <div className="health-body">
                <div
                  className="donut ia-plan-donut"
                  style={
                    {
                      "--progress": `${dashboard?.planProgress.completionPct ?? 0}%`,
                    } as React.CSSProperties
                  }
                >
                  <div>
                    <strong className="tabular-nums">
                      {dashboard?.planProgress.completionPct ?? 0}%
                    </strong>
                    <small>Completed</small>
                  </div>
                </div>
                <div className="legend">
                  <div className="legend-row">
                    <i style={{ background: "#4c91d7" }} />
                    <span>Planned</span>
                    <b className="tabular-nums">{dashboard?.planProgress.pending ?? 0}</b>
                  </div>
                  <div className="legend-row">
                    <i style={{ background: "#25a47e" }} />
                    <span>Completed</span>
                    <b className="tabular-nums">{dashboard?.planProgress.completed ?? 0}</b>
                  </div>
                  <div className="legend-row">
                    <i style={{ background: "#e27b36" }} />
                    <span>In Progress</span>
                    <b className="tabular-nums">{dashboard?.planProgress.inProgress ?? 0}</b>
                  </div>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Findings by risk rating</h3>
                  <p>Critical, High, Medium and Low</p>
                </div>
                <span className="panel-icon orange">
                  <BarChart3 size={16} />
                </span>
              </div>
              <div className="ia-rating-body">
                <div className="ia-donut-wrap">
                  {isClient ? (
                    <ResponsiveContainer width="100%" height={150}>
                      <PieChart>
                        <Pie
                          data={ratingChartData.filter((d) => d.value > 0)}
                          dataKey="value"
                          nameKey="label"
                          cx="50%"
                          cy="50%"
                          innerRadius={40}
                          outerRadius={62}
                          paddingAngle={2}
                        >
                          {ratingChartData
                            .filter((d) => d.value > 0)
                            .map((entry) => (
                              <Cell key={entry.key} fill={entry.color} stroke="#fff" strokeWidth={2} />
                            ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="ia-chart-placeholder" />
                  )}
                  <div className="ia-donut-center tabular-nums">
                    <strong>{dashboard?.openFindingsCount ?? 0}</strong>
                    <small>Open</small>
                  </div>
                </div>
                <div className="legend">
                  {ratingChartData.map((d) => (
                    <div className="legend-row" key={d.key}>
                      <i style={{ background: d.color }} />
                      <span>{d.label}</span>
                      <b className="tabular-nums">{d.value}</b>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Audit Universe</h3>
                  <p>Risk-assessed entity coverage</p>
                </div>
                <button
                  type="button"
                  className="ia-link-btn"
                  onClick={() => onNavigate("Audit Plan & Universe")}
                >
                  View All
                </button>
              </div>
              <div className="ia-universe-stats">
                <div className="ia-uni-row">
                  <span>Total Entities</span>
                  <strong className="tabular-nums">{dashboard?.auditUniverse.totalEntities ?? 0}</strong>
                </div>
                <div className="ia-uni-row">
                  <span>High / Critical Risk</span>
                  <strong className="tabular-nums ia-accent-num">
                    {dashboard?.auditUniverse.highRiskEntities ?? 0}
                  </strong>
                </div>
                <div className="panel-foot" style={{ marginTop: 10 }}>
                  <span>Audit Coverage</span>
                  <b className="tabular-nums">{dashboard?.auditUniverse.coveragePct ?? 0}%</b>
                </div>
                <div className="progress">
                  <i style={{ width: `${dashboard?.auditUniverse.coveragePct ?? 0}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div className="ia-two-col">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Findings aging</h3>
                  <p>Open findings distribution by days elapsed</p>
                </div>
                <span className="panel-icon">
                  <Clock3 size={16} />
                </span>
              </div>
              <div className="ia-aging-bars">
                {[
                  { label: "0–30 days", val: dashboard?.findingsAging.d0_30 ?? 0, color: "#25a47e" },
                  { label: "31–60 days", val: dashboard?.findingsAging.d31_60 ?? 0, color: "#4385d5" },
                  { label: "61–90 days", val: dashboard?.findingsAging.d61_90 ?? 0, color: "#e27b36" },
                  { label: "Over 90 days", val: dashboard?.findingsAging.d90_plus ?? 0, color: "#d34b59" },
                ].map((b) => (
                  <div className="ia-aging-row" key={b.label}>
                    <span>{b.label}</span>
                    <div>
                      <i
                        style={{
                          width: `${Math.round((b.val / agingMax) * 100)}%`,
                          background: b.color,
                        }}
                      />
                    </div>
                    <b className="tabular-nums">{b.val}</b>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Overall audit rating</h3>
                  <p>Engagement rating summary across assurance plan</p>
                </div>
                <span className="panel-icon teal">
                  <Award size={16} />
                </span>
              </div>
              <div className="ia-rating-summary">
                <div className="ia-rating-headline">
                  <small>Composite Opinion</small>
                  <strong>{formatLabel(dashboard?.overallRating.summary)}</strong>
                </div>
                <div className="ia-rating-grid">
                  <div className="ia-rating-cell good">
                    <small>Satisfactory</small>
                    <b className="tabular-nums">{dashboard?.overallRating.counts.SATISFACTORY ?? 0}</b>
                  </div>
                  <div className="ia-rating-cell warn">
                    <small>Needs Improvement</small>
                    <b className="tabular-nums">
                      {dashboard?.overallRating.counts.NEEDS_IMPROVEMENT ?? 0}
                    </b>
                  </div>
                  <div className="ia-rating-cell bad">
                    <small>Unsatisfactory</small>
                    <b className="tabular-nums">
                      {dashboard?.overallRating.counts.UNSATISFACTORY ?? 0}
                    </b>
                  </div>
                </div>
                <div className="ia-score-breakdown">
                  {(() => {
                    const counts = dashboard?.overallRating.counts;
                    const total = Math.max(
                      1,
                      (counts?.SATISFACTORY ?? 0) +
                        (counts?.NEEDS_IMPROVEMENT ?? 0) +
                        (counts?.UNSATISFACTORY ?? 0) +
                        (counts?.UNRATED ?? 0)
                    );
                    return [
                      { label: "Satisfactory", val: counts?.SATISFACTORY ?? 0, color: "#25a47e" },
                      {
                        label: "Needs Improv.",
                        val: counts?.NEEDS_IMPROVEMENT ?? 0,
                        color: "#e27b36",
                      },
                      {
                        label: "Unsatisfactory",
                        val: counts?.UNSATISFACTORY ?? 0,
                        color: "#d34b59",
                      },
                    ].map((row) => {
                      const pct = dashboard ? Math.round((row.val / total) * 100) : 0;
                      return (
                        <div className="ia-score-row" key={row.label}>
                          <span>{row.label}</span>
                          <div className="ia-score-bar">
                            <i style={{ width: `${pct}%`, background: row.color }} />
                          </div>
                          <b className="tabular-nums">{pct}%</b>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          </div>

          <AuditCalendarWidget
            engagements={engagements}
            findings={findings}
            followUps={followUps}
            onNavigate={onNavigate}
          />

          <div className="ia-two-col">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Recent Audit Activity</h3>
                  <p>Latest engagement updates and fieldwork status</p>
                </div>
                <button
                  type="button"
                  className="ia-link-btn"
                  onClick={() => onNavigate("Fieldwork & Checklists")}
                >
                  View All
                </button>
              </div>
              <div className="ia-mini-table-wrap">
                <table className="ia-mini-table">
                  <thead>
                    <tr>
                      <th>AUDIT</th>
                      <th>ENTITY</th>
                      <th>STATUS</th>
                      <th>LEAD</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(dashboard?.recentActivity || []).map((a) => (
                      <tr key={a.id}>
                        <td>
                          <span className="ia-code">{a.audit_code}</span>
                          <b>{a.title}</b>
                        </td>
                        <td>{a.entity_name || "Enterprise"}</td>
                        <td>
                          <span className={`status ${a.status.toLowerCase()}`}>
                            {formatLabel(a.status)}
                          </span>
                        </td>
                        <td>{a.lead_auditor || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Upcoming Audits</h3>
                  <p>Scheduled risk-based engagements in annual plan</p>
                </div>
                <button
                  type="button"
                  className="ia-link-btn"
                  onClick={() => onNavigate("Audit Plan & Universe")}
                >
                  View Plan
                </button>
              </div>
              <div className="ia-mini-table-wrap">
                <table className="ia-mini-table">
                  <thead>
                    <tr>
                      <th>AUDIT</th>
                      <th>RISK</th>
                      <th>START DATE</th>
                      <th>LEAD</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(dashboard?.upcomingAudits || []).map((a) => (
                      <tr key={a.id}>
                        <td>
                          <b>{a.title}</b>
                          <span className="ia-sub">{a.entity_name || a.audit_code}</span>
                        </td>
                        <td>
                          <span className={`priority ${a.risk_rating.toLowerCase()}`}>
                            {a.risk_rating}
                          </span>
                        </td>
                        <td className="tabular-nums">{a.start_date || "TBD"}</td>
                        <td>{a.lead_auditor || "—"}</td>
                      </tr>
                    ))}
                    {!(dashboard?.upcomingAudits || []).length && (
                      <tr>
                        <td colSpan={4} className="muted">
                          No upcoming planned audits.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="panel ia-priority-panel">
            <div className="panel-head">
              <div>
                <h3>Priority work queue</h3>
                <p>Findings and remediation actions requiring immediate attention</p>
              </div>
              <button
                type="button"
                className="ia-link-btn"
                onClick={() => onNavigate("Findings Register")}
              >
                Open Findings Register <ChevronRight size={14} />
              </button>
            </div>
            <div className="ia-mini-table-wrap">
              <table className="ia-mini-table">
                <thead>
                  <tr>
                    <th>REF</th>
                    <th>ITEM</th>
                    <th>OWNER</th>
                    <th>PRIORITY</th>
                    <th>DUE DATE</th>
                    <th>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {(dashboard?.priorityQueue || []).map((q) => (
                    <tr key={q.id}>
                      <td className="mono-cell">{q.ref}</td>
                      <td>
                        <b>{q.title}</b>
                      </td>
                      <td>{q.owner}</td>
                      <td>
                        <span className={`priority ${q.priority.toLowerCase()}`}>{q.priority}</span>
                      </td>
                      <td className="tabular-nums">
                        {q.dueDate} {q.overdue && <span className="ia-overdue-flag">OVERDUE</span>}
                      </td>
                      <td>
                        <span className={`status ${q.status.toLowerCase()}`}>
                          {formatLabel(q.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {view === "Audit Plan & Universe" && (
        <>
          <div className="ia-header-bar">
            <div>
              <h2>Audit Plan &amp; Universe</h2>
              <p>Risk-based annual audit planning, auditable entities, engagement scope, objectives and programs.</p>
            </div>
            <div className="ia-header-actions">
              <button type="button" className="secondary" onClick={() => setShowUniverseForm((v) => !v)}>
                <Globe2 size={15} /> {showUniverseForm ? "Hide entity form" : "Add universe entity"}
              </button>
              <button type="button" className="primary ia-navy-btn" onClick={() => setNewAuditOpen(true)}>
                <Plus size={15} /> Plan new engagement
              </button>
            </div>
          </div>

          {showUniverseForm && (
            <form className="panel ia-form-card" onSubmit={createUniverseEntity}>
              <h3>Register auditable entity in Audit Universe</h3>
              <div className="ia-form-grid">
                <label>
                  Entity / Process Name
                  <input
                    required
                    value={uniName}
                    onChange={(e) => setUniName(e.target.value)}
                    placeholder="e.g., Card Issuing & Settlement"
                  />
                </label>
                <label>
                  Business Unit
                  <input
                    required
                    value={uniUnit}
                    onChange={(e) => setUniUnit(e.target.value)}
                    placeholder="e.g., Payment Operations"
                  />
                </label>
                <label>
                  Risk Tier
                  <select
                    value={uniRisk}
                    onChange={(e) =>
                      setUniRisk(e.target.value as "CRITICAL" | "HIGH" | "MEDIUM" | "LOW")
                    }
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </label>
                <label>
                  Frequency
                  <select value={uniFreq} onChange={(e) => setUniFreq(e.target.value)}>
                    <option value="Annual">Annual</option>
                    <option value="18 Months">18 Months</option>
                    <option value="Biennial">Biennial</option>
                  </select>
                </label>
                <label>
                  Executive Owner
                  <input
                    value={uniOwner}
                    onChange={(e) => setUniOwner(e.target.value)}
                    placeholder="e.g., Head of Payments"
                  />
                </label>
              </div>
              <div className="ia-form-actions">
                <button type="submit" className="primary">
                  Save entity
                </button>
              </div>
            </form>
          )}

          <div className="panel" style={{ marginBottom: 18 }}>
            <div className="panel-head">
              <div>
                <h3>Audit Universe ({universe.length} entities)</h3>
                <p>Risk-ranked auditable units and assurance cycle coverage</p>
              </div>
            </div>
            <div className="tablewrap" style={{ border: 0, boxShadow: "none", marginTop: 10 }}>
              <table>
                <thead>
                  <tr>
                    <th>CODE</th>
                    <th>AUDITABLE ENTITY</th>
                    <th>BUSINESS UNIT</th>
                    <th>RISK TIER</th>
                    <th>SCORE</th>
                    <th>LAST AUDIT</th>
                    <th>CYCLE</th>
                    <th>COVERAGE</th>
                    <th>OWNER</th>
                  </tr>
                </thead>
                <tbody>
                  {universe.map((u) => (
                    <tr key={u.id}>
                      <td className="mono-cell">{u.entity_code}</td>
                      <td>
                        <b>{u.name}</b>
                      </td>
                      <td>{u.business_unit}</td>
                      <td>
                        <span className={`priority ${u.risk_rating.toLowerCase()}`}>
                          {u.risk_rating}
                        </span>
                      </td>
                      <td className="tabular-nums">{u.inherent_score} / 25</td>
                      <td className="tabular-nums">{u.last_audit_date || "Never"}</td>
                      <td>{u.audit_frequency}</td>
                      <td>
                        <select
                          className="ia-inline-select"
                          value={u.coverage_status}
                          onChange={(e) => updateUniverseCoverage(u.id, e.target.value)}
                        >
                          <option value="COVERED">COVERED</option>
                          <option value="IN_PROGRESS">IN PROGRESS</option>
                          <option value="DUE">DUE</option>
                          <option value="UNAUDITED">UNAUDITED</option>
                        </select>
                      </td>
                      <td>{u.owner}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <div>
                <h3>Annual Audit Plan &amp; Engagement Programs ({engagements.length})</h3>
                <p>Manage engagement scope, audit objectives, programs, workflow status and ratings</p>
              </div>
            </div>
            <div className="ia-engagement-list">
              {engagements.map((eng) => (
                <div className="ia-engagement-card" key={eng.id}>
                  <div className="ia-engagement-top">
                    <div>
                      <span className="ia-code">{eng.audit_code}</span>
                      <b>{eng.title}</b>
                      <small>
                        {eng.audit_type || "Internal Audit"} · Entity: {eng.entity_name || "Enterprise"} · Lead:{" "}
                        {eng.lead_auditor || "—"} · {eng.start_date || "TBD"} to {eng.end_date || "TBD"}
                      </small>
                    </div>
                    <div className="ia-engagement-controls">
                      <span className={`priority ${eng.risk_rating.toLowerCase()}`}>
                        {eng.risk_rating}
                      </span>
                      <select
                        className="ia-inline-select"
                        value={eng.status}
                        onChange={(e) => updateEngagement(eng.id, { status: e.target.value })}
                      >
                        <option value="PLANNED">PLANNED</option>
                        <option value="IN_PROGRESS">IN PROGRESS</option>
                        <option value="FIELDWORK">FIELDWORK</option>
                        <option value="REPORTING">REPORTING</option>
                        <option value="COMPLETED">COMPLETED</option>
                      </select>
                      <select
                        className="ia-inline-select"
                        value={eng.overall_rating}
                        onChange={(e) =>
                          updateEngagement(eng.id, { overallRating: e.target.value })
                        }
                      >
                        <option value="UNRATED">UNRATED</option>
                        <option value="SATISFACTORY">SATISFACTORY</option>
                        <option value="NEEDS_IMPROVEMENT">NEEDS IMPROVEMENT</option>
                        <option value="UNSATISFACTORY">UNSATISFACTORY</option>
                      </select>
                    </div>
                  </div>
                  <div className="ia-engagement-meta">
                    <div>
                      <span>Scope</span>
                      <p>{eng.scope || "Scope not specified yet."}</p>
                    </div>
                    <div>
                      <span>Objectives</span>
                      <p>{eng.objectives || "Objectives not specified yet."}</p>
                    </div>
                    <div>
                      <span>Audit Program</span>
                      <p style={{ whiteSpace: "pre-line" }}>
                        {eng.audit_program || "Standard walkthrough & control testing program."}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {view === "Fieldwork & Checklists" && (
        <>
          <div className="ia-header-bar">
            <div>
              <h2>Fieldwork &amp; Checklists</h2>
              <p>Walkthroughs, sampling, checklist testing, evidence requests, working papers and reviewer notes.</p>
            </div>
            <div className="ia-header-actions">
              <select
                className="ia-engagement-picker"
                value={selectedEngagementId}
                onChange={(e) => setSelectedEngagementId(Number(e.target.value))}
              >
                {engagements.map((eng) => (
                  <option key={eng.id} value={eng.id}>
                    {eng.audit_code} · {eng.title}
                  </option>
                ))}
              </select>
              <button type="button" className="secondary" onClick={onOpenReport}>
                <Download size={15} /> Export summary report
              </button>
            </div>
          </div>

          <div className="ia-two-col" style={{ alignItems: "start" }}>
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Audit Checklists</h3>
                  <p>Import .xlsx / .csv programs, test controls and mark completion</p>
                </div>
                <label className="mini-upload-btn">
                  <UploadCloud size={14} /> {uploading ? "Importing..." : "Import .xlsx / .csv"}
                  <input
                    type="file"
                    accept=".xlsx,.csv"
                    onChange={uploadAuditChecklist}
                    disabled={uploading}
                  />
                </label>
              </div>

              <div className="ia-checklist-tabs">
                {checklists.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={
                      activeChecklist?.id === c.id ? "ia-tab-btn active" : "ia-tab-btn"
                    }
                    onClick={() => setSelectedChecklistId(c.id)}
                  >
                    <span>{c.name}</span>
                    <small className="tabular-nums">
                      {c.pass_count}/{c.item_count} · {c.status}
                    </small>
                  </button>
                ))}
              </div>

              {activeChecklist ? (
                <div className="ia-checklist-detail">
                  <div className="ia-checklist-bar">
                    <div>
                      <b>{activeChecklist.name}</b>
                      <small>
                        File: {activeChecklist.source_filename} · {activeChecklist.tested_count}/
                        {activeChecklist.item_count} tested ({activeChecklist.pass_count} pass,{" "}
                        {activeChecklist.fail_count} fail)
                      </small>
                    </div>
                    {activeChecklist.status === "COMPLETED" ? (
                      <span className="status closed">COMPLETED</span>
                    ) : (
                      <button
                        type="button"
                        className="primary"
                        onClick={() => completeChecklist(activeChecklist.id)}
                      >
                        <CheckCircle2 size={14} /> Complete checklist
                      </button>
                    )}
                  </div>

                  <div className="ia-test-items">
                    {(activeChecklist.items || []).map((item) => (
                      <div className="ia-test-item" key={item.id}>
                        <div className="ia-test-top">
                          <div>
                            <span className="ia-code">{item.item_ref || `CHK-${item.id}`}</span>
                            <b>{item.question}</b>
                            {item.expected_evidence && (
                              <small>Expected evidence: {item.expected_evidence}</small>
                            )}
                          </div>
                          <div className="ia-result-pills">
                            {(["PASS", "FAIL", "N/A"] as const).map((r) => (
                              <button
                                key={r}
                                type="button"
                                className={`ia-res-btn ${r.toLowerCase().replace("/", "")} ${
                                  item.result === r ? "selected" : ""
                                }`}
                                onClick={() => updateChecklistItem(item.id, r)}
                              >
                                {r}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="ia-comment-row">
                          <input
                            placeholder="Auditor observation or test sample notes..."
                            value={
                              commentDrafts[item.id] !== undefined
                                ? commentDrafts[item.id]
                                : item.auditor_comment || ""
                            }
                            onChange={(e) =>
                              setCommentDrafts((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            className="mini-btn"
                            onClick={() => updateChecklistItem(item.id)}
                          >
                            Save note
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="muted">Upload a checklist workbook to begin testing.</p>
              )}
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Working Papers &amp; Evidence Requests</h3>
                  <p>Walkthroughs, sampling logs, reviewer sign-off and attached files</p>
                </div>
                <span className="panel-icon">
                  <FileCheck2 size={16} />
                </span>
              </div>

              <form className="ia-wp-form" onSubmit={createWorkingPaper}>
                <div className="ia-form-grid">
                  <input
                    required
                    placeholder="Working paper title (e.g., Credit file sampling)"
                    value={wpTitle}
                    onChange={(e) => setWpTitle(e.target.value)}
                  />
                  <select
                    value={wpType}
                    onChange={(e) =>
                      setWpType(
                        e.target.value as "WALKTHROUGH" | "SAMPLING" | "CONTROL_TEST" | "SUBSTANTIVE"
                      )
                    }
                  >
                    <option value="WALKTHROUGH">Walkthrough</option>
                    <option value="SAMPLING">Sampling</option>
                    <option value="CONTROL_TEST">Control Test</option>
                    <option value="SUBSTANTIVE">Substantive Test</option>
                  </select>
                  <input
                    placeholder="Sample size (e.g., 25 of 120)"
                    value={wpSample}
                    onChange={(e) => setWpSample(e.target.value)}
                  />
                </div>
                <textarea
                  required
                  rows={2}
                  placeholder="Testing procedure, walkthrough notes and conclusion..."
                  value={wpSummary}
                  onChange={(e) => setWpSummary(e.target.value)}
                />
                <button type="submit" className="primary">
                  <Plus size={14} /> Add working paper
                </button>
              </form>

              <div className="ia-wp-list">
                {workingPapers
                  .filter((w) => w.engagement_id === selectedEngagementId)
                  .map((wp) => {
                    const wpEvidence = evidenceList.filter((ev) => ev.entity_id === wp.id);
                    return (
                      <div className="ia-wp-card" key={wp.id}>
                        <div className="ia-wp-top">
                          <div>
                            <span className="ia-code">{wp.wp_code}</span>
                            <b>{wp.title}</b>
                            <small>
                              {formatLabel(wp.procedure_type)} · Sample: {wp.sample_size || "N/A"} ·
                              Prepared by {wp.prepared_by}
                            </small>
                          </div>
                          <span className={`status ${wp.status.toLowerCase()}`}>
                            {formatLabel(wp.status)}
                          </span>
                        </div>
                        <p className="ia-wp-summary">{wp.testing_summary}</p>
                        <div className="ia-wp-evidence">
                          <label className="mini-btn" style={{ cursor: "pointer" }}>
                            <UploadCloud size={12} /> Attach evidence
                            <input
                              type="file"
                              hidden
                              onChange={(e) => uploadWorkingPaperEvidence(wp.id, e)}
                            />
                          </label>
                          {wpEvidence.map((ev) => (
                            <span key={ev.id} className="ia-file-tag">
                              <FolderOpen size={12} /> {ev.original_filename}
                            </span>
                          ))}
                        </div>
                        <div className="ia-comment-row">
                          <input
                            placeholder="Reviewer note..."
                            value={
                              reviewerNoteDrafts[wp.id] !== undefined
                                ? reviewerNoteDrafts[wp.id]
                                : wp.reviewer_notes || ""
                            }
                            onChange={(e) =>
                              setReviewerNoteDrafts((prev) => ({
                                ...prev,
                                [wp.id]: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            className="mini-btn"
                            onClick={() => updateWorkingPaper(wp.id, "IN_REVIEW")}
                          >
                            Save review note
                          </button>
                          {wp.status !== "APPROVED" && (
                            <button
                              type="button"
                              className="mini-btn"
                              onClick={() => updateWorkingPaper(wp.id, "APPROVED")}
                            >
                              Approve
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </>
      )}

      {view === "Findings Register" && (
        <>
          <div className="ia-header-bar">
            <div>
              <h2>Findings Register &amp; CAPA</h2>
              <p>Root-cause analysis, management responses, remediation tracking, escalation and closure verification.</p>
            </div>
            <div className="ia-header-actions">
              <button type="button" className="secondary" onClick={onOpenReport}>
                <Download size={15} /> Export findings report
              </button>
              <button
                type="button"
                className="primary ia-navy-btn"
                onClick={() => setShowFindingForm((v) => !v)}
              >
                <Plus size={15} /> {showFindingForm ? "Hide form" : "Log finding"}
              </button>
            </div>
          </div>

          {showFindingForm && (
            <form className="panel ia-form-card" onSubmit={createFinding}>
              <h3>Register new audit finding</h3>
              <div className="ia-form-grid">
                <label>
                  Finding Code
                  <input
                    value={fndCode}
                    onChange={(e) => setFndCode(e.target.value)}
                    placeholder="FND-2026-06"
                  />
                </label>
                <label>
                  Title
                  <input
                    required
                    value={fndTitle}
                    onChange={(e) => setFndTitle(e.target.value)}
                    placeholder="Concise observation title"
                  />
                </label>
                <label>
                  Risk Rating
                  <select value={fndSeverity} onChange={(e) => setFndSeverity(e.target.value)}>
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </label>
                <label>
                  Action Owner
                  <input
                    required
                    value={fndOwner}
                    onChange={(e) => setFndOwner(e.target.value)}
                    placeholder="Responsible team or manager"
                  />
                </label>
                <label>
                  Target Due Date
                  <input type="date" value={fndDue} onChange={(e) => setFndDue(e.target.value)} />
                </label>
                <label>
                  Root Cause
                  <input
                    value={fndRootCause}
                    onChange={(e) => setFndRootCause(e.target.value)}
                    placeholder="Underlying process or control gap"
                  />
                </label>
              </div>
              <label style={{ display: "block", marginTop: 8 }}>
                <span className="ia-field-lbl">Recommendation / CAPA Guidance</span>
                <input
                  value={fndRec}
                  onChange={(e) => setFndRec(e.target.value)}
                  placeholder="Recommended corrective action"
                />
              </label>
              <div className="ia-form-actions">
                <button type="submit" className="primary">
                  Save finding
                </button>
              </div>
            </form>
          )}

          <div className="ia-filter-row">
            <div className="segmented-control">
              {[
                { key: "ALL", label: `All (${findings.length})` },
                {
                  key: "OPEN",
                  label: `Open (${findings.filter((f) => !["VERIFIED", "CLOSED"].includes(f.status)).length})`,
                },
                {
                  key: "HIGH_RISK",
                  label: `Critical & High (${findings.filter((f) => ["CRITICAL", "HIGH"].includes(f.severity)).length})`,
                },
                {
                  key: "VERIFIED",
                  label: `Verified Closed (${findings.filter((f) => ["VERIFIED", "CLOSED"].includes(f.status)).length})`,
                },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={findingFilter === tab.key ? "seg-btn active" : "seg-btn"}
                  onClick={() => setFindingFilter(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button type="button" className="secondary" onClick={loadAll}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>CODE</th>
                  <th>FINDING &amp; ROOT CAUSE</th>
                  <th>RATING</th>
                  <th>AGING</th>
                  <th>OWNER / DUE</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredFindings.map((f) => {
                  const ageDays = computeAgeDays(f.created_at);
                  return (
                    <tr key={f.id}>
                      <td className="mono-cell">
                        {f.finding_code}
                        {f.escalated && <span className="ia-overdue-flag">ESCALATED</span>}
                      </td>
                      <td>
                        <b>{f.title}</b>
                        <small style={{ display: "block", color: "#78859a", marginTop: 3 }}>
                          Root cause: {f.root_cause || "Pending RCA"}
                        </small>
                      </td>
                      <td>
                        <span className={`priority ${f.severity.toLowerCase()}`}>{f.severity}</span>
                      </td>
                      <td className="tabular-nums">{ageDays} days</td>
                      <td>
                        <div>{f.owner || "Unassigned"}</div>
                        <small className="tabular-nums">{f.due_date || "No due date"}</small>
                      </td>
                      <td>
                        <span className={`status ${f.status.toLowerCase()}`}>
                          {formatLabel(f.status)}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => openFindingDetail(f)}
                        >
                          Manage &amp; Verify
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {selectedFinding && (
            <div className="panel ia-detail-drawer">
              <div className="panel-head">
                <div>
                  <h3>
                    {selectedFinding.finding_code} · {selectedFinding.title}
                  </h3>
                  <p>
                    CAPA management response, overdue escalation, and independent closure verification
                  </p>
                </div>
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => setSelectedFindingId(null)}
                >
                  Close panel
                </button>
              </div>
              <div className="ia-detail-grid">
                <div>
                  <label className="ia-field-lbl">Management Response</label>
                  <textarea
                    rows={3}
                    value={mgmtResponseDraft}
                    onChange={(e) => setMgmtResponseDraft(e.target.value)}
                    placeholder="Record management response..."
                  />
                </div>
                <div>
                  <label className="ia-field-lbl">Corrective &amp; Preventive Action Plan (CAPA)</label>
                  <textarea
                    rows={3}
                    value={actionPlanDraft}
                    onChange={(e) => setActionPlanDraft(e.target.value)}
                    placeholder="Define corrective milestones..."
                  />
                </div>
              </div>
              <div className="ia-detail-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    updateFinding(
                      selectedFinding.id,
                      {
                        managementResponse: mgmtResponseDraft,
                        actionPlan: actionPlanDraft,
                      },
                      "Management response and CAPA saved"
                    )
                  }
                >
                  <FileText size={14} /> Save response &amp; CAPA
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    updateFinding(
                      selectedFinding.id,
                      { escalated: !selectedFinding.escalated },
                      selectedFinding.escalated ? "Escalation cleared" : "Finding escalated"
                    )
                  }
                >
                  <ShieldAlert size={14} />{" "}
                  {selectedFinding.escalated ? "Clear escalation" : "Escalate overdue"}
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    updateFinding(
                      selectedFinding.id,
                      { status: "SUBMITTED_FOR_VERIFICATION" },
                      "Submitted for independent audit verification"
                    )
                  }
                >
                  Submit for verification
                </button>
                <button
                  type="button"
                  className="primary"
                  onClick={() =>
                    updateFinding(
                      selectedFinding.id,
                      { status: "VERIFIED" },
                      "Finding independently verified and closed"
                    )
                  }
                >
                  <CheckCircle2 size={14} /> Verify closure
                </button>
              </div>
              <div className="ia-comment-row" style={{ marginTop: 12 }}>
                <input
                  placeholder="Reason if reopening ineffective remediation..."
                  value={reopenReasonDraft}
                  onChange={(e) => setReopenReasonDraft(e.target.value)}
                />
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() =>
                    updateFinding(
                      selectedFinding.id,
                      { status: "REOPENED", reopenReason: reopenReasonDraft },
                      "Finding reopened due to ineffective remediation"
                    )
                  }
                >
                  <RotateCcw size={12} /> Reopen
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {newAuditOpen && (
        <div className="overlay">
          <form className="modal ia-wide-modal" onSubmit={createEngagement}>
            <div className="modal-top">
              <div>
                <div className="eyebrow">INTERNAL AUDIT PLANNING</div>
                <h2>New audit engagement</h2>
                <p>Define scope, objectives, auditable entity and risk rating.</p>
              </div>
              <button type="button" className="iconbtn" onClick={() => setNewAuditOpen(false)}>
                ×
              </button>
            </div>
            <div className="ia-modal-cols">
              <label>
                Audit Code
                <input
                  value={auditCode}
                  onChange={(e) => setAuditCode(e.target.value)}
                  placeholder="AUD-2027-03"
                />
              </label>
              <label>
                Engagement Title
                <input
                  required
                  value={auditTitle}
                  onChange={(e) => setAuditTitle(e.target.value)}
                  placeholder="e.g., Treasury FX Operations Audit"
                />
              </label>
              <label>
                Auditable Entity
                <input
                  value={auditEntity}
                  onChange={(e) => setAuditEntity(e.target.value)}
                  placeholder="e.g., Treasury Operations"
                />
              </label>
              <label>
                Audit Type
                <select value={auditType} onChange={(e) => setAuditType(e.target.value)}>
                  <option>IT Audit</option>
                  <option>Operational Audit</option>
                  <option>Financial &amp; Compliance Audit</option>
                  <option>Cyber &amp; IT Audit</option>
                </select>
              </label>
              <label>
                Risk Rating
                <select
                  value={auditRisk}
                  onChange={(e) =>
                    setAuditRisk(e.target.value as "CRITICAL" | "HIGH" | "MEDIUM" | "LOW")
                  }
                >
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="HIGH">HIGH</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="LOW">LOW</option>
                </select>
              </label>
              <label>
                Lead Auditor
                <input value={auditLead} onChange={(e) => setAuditLead(e.target.value)} />
              </label>
              <label>
                Start Date
                <input
                  type="date"
                  value={auditStart}
                  onChange={(e) => setAuditStart(e.target.value)}
                />
              </label>
              <label>
                End Date
                <input type="date" value={auditEnd} onChange={(e) => setAuditEnd(e.target.value)} />
              </label>
            </div>
            <label>
              Scope &amp; Objectives
              <input
                value={auditScope}
                onChange={(e) => setAuditScope(e.target.value)}
                placeholder="Key systems, processes and assurance objectives"
              />
            </label>
            <label>
              Audit Program Summary
              <input
                value={auditProgram}
                onChange={(e) => setAuditProgram(e.target.value)}
                placeholder="Walkthroughs, sampling criteria and test steps"
              />
            </label>
            <div className="actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setNewAuditOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" className="primary">
                Create audit engagement
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
