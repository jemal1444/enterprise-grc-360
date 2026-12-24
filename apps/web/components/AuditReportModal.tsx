"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Link2,
  ListChecks,
  Printer,
  RefreshCw,
  X,
} from "lucide-react";
import {
  AI_CONTROL_META,
  AI_IS_AUDIT_CHECKLIST_ITEMS,
  AI_IS_AUDIT_DOSSIER,
  AI_IS_AUDIT_FINDINGS,
} from "@/lib/is-audit-ai-seed";
import {
  exportAiAuditReportPdf,
  exportAiIntroObjectivesPdf,
  type AiAuditReportExportContext,
} from "@/lib/ai-audit-export";
import { refreshClientSession } from "@/lib/client-session";

const MODAL_EASE = [0.16, 1, 0.3, 1] as const;

const MODAL_BLOCK_MOTION = {
  initial: { opacity: 0, y: 10, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -6, scale: 0.985 },
  transition: { duration: 0.24, ease: MODAL_EASE },
};

const MODAL_HEADER_MOTION = {
  initial: { opacity: 0, y: 7, scale: 0.975 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { duration: 0.22, ease: MODAL_EASE },
};

const MODAL_CARD_MOTION = (idx: number) => ({
  initial: { opacity: 0, y: 9, scale: 0.965 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: {
    duration: 0.24,
    delay: Math.min(idx * 0.04, 0.2),
    ease: MODAL_EASE,
  },
});

export interface ReportChecklistItem {
  id: number;
  itemRef: string;
  question: string;
  expectedEvidence: string;
  result: string;
  auditorComment: string;
  testedBy: string;
  testedAt: string;
}

export interface ReportChecklist {
  id: number;
  name: string;
  sourceFilename: string;
  engagementCode: string;
  engagementTitle: string;
  reviewedBy: string;
  completedAt: string;
  itemCount: number;
  testedCount: number;
  passCount: number;
  failCount: number;
  naCount: number;
  passRate: number;
  items: ReportChecklistItem[];
}

export interface ReportFinding {
  id: number;
  findingCode: string;
  title: string;
  description: string;
  severity: string;
  rootCause: string;
  recommendation: string;
  criteria?: string;
  threat?: string;
  vulnerability?: string;
  impact?: string;
  engagementCode: string;
  status: string;
  owner: string;
  createdAt: string;
}

export interface ReportFollowUp {
  id: number;
  actionCode: string | null;
  actionTitle: string;
  actionOwner: string;
  dueDate: string | null;
  status: string;
  verificationStatus: string;
  managementResponse: string | null;
}

export interface AuditReportPayload {
  generatedAt: string;
  generatedBy: string;
  organization: string;
  metrics: {
    completedChecklists: number;
    itemsTested: number;
    itemsPassed: number;
    itemsFailed: number;
    passRate: number;
    totalFindings: number;
    openFindings: number;
    highOrCriticalFindings: number;
  };
  completedChecklists: ReportChecklist[];
  findings: ReportFinding[];
  followUps: ReportFollowUp[];
}

interface AuditReportModalProps {
  apiBase: string;
  token: string;
  open: boolean;
  onClose: () => void;
  onNotify: (message: string) => void;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function csvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  return iso.slice(0, 10);
}

function downloadBlob(content: string, mimeType: string, filename: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AuditReportModal({
  apiBase,
  token,
  open,
  onClose,
  onNotify,
}: AuditReportModalProps) {
  const [report, setReport] = useState<AuditReportPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedChecklistId, setSelectedChecklistId] = useState<string>("ALL");
  const [findingStatusFilter, setFindingStatusFilter] = useState<string>("ALL");
  const [findingSeverityFilter, setFindingSeverityFilter] = useState<string>("ALL");
  const [includeItemDetails, setIncludeItemDetails] = useState(true);
  const [includeFollowUps, setIncludeFollowUps] = useState(true);
  const [includeAiAuditContext, setIncludeAiAuditContext] = useState(true);
  const [boardSubmission, setBoardSubmission] = useState(true);
  const [boardCycle, setBoardCycle] = useState("Q4 2026 Board Audit & Risk Committee");

  const loadReport = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const fetchSummary = (bearer: string) =>
        fetch(`${apiBase}/audit/reports/summary`, {
          headers: { Authorization: `Bearer ${bearer}` },
        });
      let res = await fetchSummary(token);
      if (res.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          res = await fetchSummary(refreshed.accessToken);
        }
      }
      if (!res.ok) {
        throw new Error("Could not load audit summary report data.");
      }
      const raw = (await res.json()) as Partial<AuditReportPayload> | null;
      const completedChecklists = Array.isArray(raw?.completedChecklists)
        ? raw.completedChecklists.map((c) => ({
            ...c,
            items: Array.isArray(c.items) ? c.items : [],
          }))
        : [];
      const findings = Array.isArray(raw?.findings) ? raw.findings : [];
      const followUps = Array.isArray(raw?.followUps) ? raw.followUps : [];
      const metrics = raw?.metrics ?? {
        completedChecklists: completedChecklists.length,
        itemsTested: 0,
        itemsPassed: 0,
        itemsFailed: 0,
        passRate: 0,
        totalFindings: findings.length,
        openFindings: findings.filter(
          (f) => !["CLOSED", "VERIFIED"].includes((f.status || "OPEN").toUpperCase())
        ).length,
        highOrCriticalFindings: findings.filter((f) =>
          ["CRITICAL", "HIGH"].includes((f.severity || "").toUpperCase())
        ).length,
      };
      setReport({
        generatedAt: raw?.generatedAt || new Date().toISOString(),
        generatedBy: raw?.generatedBy || "Internal Audit",
        organization: raw?.organization || "Hijra Bank · GRC Workspace",
        metrics,
        completedChecklists,
        findings,
        followUps,
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => {
      void loadReport();
    }, 0);
    return () => clearTimeout(id);
  }, [open, loadReport]);

  const filteredChecklists = useMemo(() => {
    if (!report) return [];
    if (selectedChecklistId === "ALL") return report.completedChecklists;
    return report.completedChecklists.filter((c) => String(c.id) === selectedChecklistId);
  }, [report, selectedChecklistId]);

  const selectedEngagementCode = useMemo(() => {
    if (selectedChecklistId === "ALL" || !report) return null;
    return (
      report.completedChecklists.find((c) => String(c.id) === selectedChecklistId)?.engagementCode ||
      null
    );
  }, [report, selectedChecklistId]);

  const filteredFindings = useMemo(() => {
    if (!report) return [];
    return report.findings.filter((f) => {
      if (selectedEngagementCode && f.engagementCode !== selectedEngagementCode) {
        return false;
      }
      const st = (f.status || "OPEN").toUpperCase();
      const sev = (f.severity || "MEDIUM").toUpperCase();
      if (findingStatusFilter === "OPEN" && ["CLOSED", "VERIFIED"].includes(st)) {
        return false;
      }
      if (findingStatusFilter === "CLOSED" && !["CLOSED", "VERIFIED"].includes(st)) {
        return false;
      }
      if (findingSeverityFilter === "PRIORITY" && !["CRITICAL", "HIGH"].includes(sev)) {
        return false;
      }
      if (findingSeverityFilter === "STANDARD" && ["CRITICAL", "HIGH"].includes(sev)) {
        return false;
      }
      return true;
    });
  }, [report, selectedEngagementCode, findingStatusFilter, findingSeverityFilter]);

  const scopedMetrics = useMemo(() => {
    const tested = filteredChecklists.reduce((s, c) => s + (c.testedCount ?? 0), 0);
    const passed = filteredChecklists.reduce((s, c) => s + (c.passCount ?? 0), 0);
    const failed = filteredChecklists.reduce((s, c) => s + (c.failCount ?? 0), 0);
    const openCount = filteredFindings.filter(
      (f) => !["CLOSED", "VERIFIED"].includes((f.status || "OPEN").toUpperCase())
    ).length;
    return {
      completedChecklists: filteredChecklists.length,
      itemsTested: tested,
      itemsPassed: passed,
      itemsFailed: failed,
      passRate: tested > 0 ? Math.round((passed / tested) * 100) : 0,
      findingsCount: filteredFindings.length,
      openFindings: openCount,
    };
  }, [filteredChecklists, filteredFindings]);

  const aiChecklistAvailable = useMemo(
    () =>
      report?.completedChecklists.find(
        (c) => c.engagementCode === AI_IS_AUDIT_DOSSIER.assessmentCode
      ) || null,
    [report]
  );

  const aiChecklistInReport = useMemo(
    () =>
      filteredChecklists.find((c) => c.engagementCode === AI_IS_AUDIT_DOSSIER.assessmentCode) ||
      null,
    [filteredChecklists]
  );

  const aiControlMap = useMemo(() => {
    const map = new Map<string, string>();
    const source = aiChecklistInReport || aiChecklistAvailable;
    if (source) {
      for (const item of source.items) {
        map.set(item.itemRef, item.result);
      }
    }
    return map;
  }, [aiChecklistInReport, aiChecklistAvailable]);

  const showAiAuditSections = Boolean((aiChecklistInReport || includeAiAuditContext) && includeAiAuditContext);
  const isAiFocused = selectedEngagementCode === AI_IS_AUDIT_DOSSIER.assessmentCode;

  const aiFindingsMerged = useMemo(() => {
    const byCode = new Map((report?.findings || []).map((f) => [f.findingCode, f]));
    return AI_IS_AUDIT_FINDINGS.map((seed) => ({
      seed,
      live: byCode.get(seed.findingCode) || null,
    }));
  }, [report]);

  if (!open) return null;

  const dateStamp = (report?.generatedAt || new Date().toISOString()).slice(0, 10);

  function exportHtml() {
    if (!report) return;
    const checklistRows = filteredChecklists
      .map(
        (c) => `
      <div class="section-block">
        <div class="checklist-header">
          <div>
            <h3>${escapeHtml(c.name)}</h3>
            <p class="meta">${escapeHtml(c.engagementCode)} · ${escapeHtml(c.engagementTitle)} · Reviewed by ${escapeHtml(c.reviewedBy)} · Completed ${escapeHtml(formatDateShort(c.completedAt))}</p>
          </div>
          <div class="score-box">${c.passRate}% Pass (${c.passCount}/${c.testedCount})</div>
        </div>
        ${
          includeItemDetails
            ? `<table>
          <thead><tr><th>Ref</th><th>Audit Control Question</th><th>Result</th><th>Auditor Observation</th><th>Tested By</th></tr></thead>
          <tbody>
            ${c.items
              .map(
                (i) => `<tr>
              <td class="mono">${escapeHtml(i.itemRef)}</td>
              <td><strong>${escapeHtml(i.question)}</strong>${i.expectedEvidence ? `<br><span class="muted">Evidence: ${escapeHtml(i.expectedEvidence)}</span>` : ""}</td>
              <td><span class="tag ${escapeHtml(i.result.toLowerCase())}">${escapeHtml(i.result)}</span></td>
              <td>${escapeHtml(i.auditorComment || "—")}</td>
              <td>${escapeHtml(i.testedBy)}</td>
            </tr>`
              )
              .join("")}
          </tbody>
        </table>`
            : ""
        }
      </div>`
      )
      .join("");

    const findingRows = filteredFindings
      .map(
        (f) => `<tr>
      <td class="mono">${escapeHtml(f.findingCode)}</td>
      <td><strong>${escapeHtml(f.title)}</strong>${f.description ? `<br><span class="muted">${escapeHtml(f.description)}</span>` : ""}${f.criteria ? `<br><span class="muted"><strong>Criteria:</strong> ${escapeHtml(f.criteria)}</span>` : ""}${f.threat ? `<br><span class="muted"><strong>Threat:</strong> ${escapeHtml(f.threat)}</span>` : ""}${f.vulnerability ? `<br><span class="muted"><strong>Vulnerability:</strong> ${escapeHtml(f.vulnerability)}</span>` : ""}${f.impact ? `<br><span class="muted"><strong>Impact:</strong> ${escapeHtml(f.impact)}</span>` : ""}</td>
      <td><span class="tag ${escapeHtml(f.severity.toLowerCase())}">${escapeHtml(f.severity)}</span></td>
      <td>${escapeHtml(f.status.replace(/_/g, " "))}</td>
      <td>${escapeHtml(f.owner)}</td>
      <td>${escapeHtml(f.rootCause || "—")}</td>
      <td>${escapeHtml(f.recommendation || "—")}</td>
    </tr>`
      )
      .join("");

    const aiOverviewAndObjectivesHtml = showAiAuditSections
      ? `<section class="ai-pack-section">
      <h2>${escapeHtml(AI_IS_AUDIT_DOSSIER.title)} — Preliminary IS Audit Report (${escapeHtml(AI_IS_AUDIT_DOSSIER.assessmentCode)})</h2>
      <p class="meta">${escapeHtml(AI_IS_AUDIT_DOSSIER.subtitle)} · ${escapeHtml(AI_IS_AUDIT_DOSSIER.auditTeam)} · Methodology: ${escapeHtml(AI_IS_AUDIT_DOSSIER.methodology)} (${escapeHtml(AI_IS_AUDIT_DOSSIER.assessmentPeriod)})</p>
      <div class="overview-two-col" style="margin-top:10px;">
        <div class="overview-card">
          <h3>Executive Background</h3>
          ${AI_IS_AUDIT_DOSSIER.sectionOverview.executiveBackground.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
        </div>
        <div class="overview-card">
          <h3>RBIA Methodology &amp; Assurance Criteria</h3>
          ${AI_IS_AUDIT_DOSSIER.sectionOverview.methodologySummary.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
        </div>
      </div>
      <h3 style="margin: 14px 0 8px;">Scope Coverage Pillars (Control Areas AI-01 to AI-12)</h3>
      <div class="overview-four-col">
        ${AI_IS_AUDIT_DOSSIER.sectionOverview.scopeHighlights
          .map(
            (s) => `<div class="overview-card">
            <strong>${escapeHtml(s.pillar)}</strong> <span class="mono">${escapeHtml(s.areas)}</span>
            <p style="margin-top:6px;">${escapeHtml(s.summary)}</p>
          </div>`
          )
          .join("")}
      </div>

      <h2>I. Introduction</h2>
      ${AI_IS_AUDIT_DOSSIER.introduction.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}

      <h2>II. Objective of the IS Audit Assessment &amp; Detailed Objectives Checklist</h2>
      <p>${escapeHtml(AI_IS_AUDIT_DOSSIER.objectiveIntro)}</p>
      <ol>${AI_IS_AUDIT_DOSSIER.objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}</ol>
      <table>
        <thead><tr><th>Target ID</th><th>Pillar</th><th>Audit Objective &amp; Expected Target Outcome</th><th>Benchmark Reference</th><th>Linked Controls &amp; Status</th></tr></thead>
        <tbody>
          ${AI_IS_AUDIT_DOSSIER.objectiveTargets
            .map((t) => {
              const ctlSummary = t.linkedControlRefs
                .map((r) => `${r}: ${aiControlMap.get(r) || "PENDING"}`)
                .join(" | ");
              return `<tr>
                <td class="mono">${escapeHtml(t.id)}</td>
                <td><strong>${escapeHtml(t.pillarLabel)}</strong></td>
                <td><strong>${escapeHtml(t.targetArea)}</strong><br>${escapeHtml(t.statement)}<br><span class="muted"><strong>Target Outcome:</strong> ${escapeHtml(t.expectedOutcome)}</span></td>
                <td>${escapeHtml(t.benchmarkRef)}</td>
                <td class="mono">${escapeHtml(ctlSummary)}</td>
              </tr>`;
            })
            .join("")}
        </tbody>
      </table>

      <h2>III. Scope of the Assessment (12 Auditable AI Control Areas)</h2>
      <p>${escapeHtml(AI_IS_AUDIT_DOSSIER.scopeIntro)}</p>
      <div class="overview-four-col">
        ${AI_IS_AUDIT_DOSSIER.scopeAreas
          .map(
            (area) => `<div class="overview-card">
            <span class="mono">${escapeHtml(area.code)}</span> <strong>${escapeHtml(area.title)}</strong>
            <p>${escapeHtml(area.description)}</p>
          </div>`
          )
          .join("")}
      </div>

      <h2>IV. Executive Summary – Preliminary IS Audit Report</h2>
      ${AI_IS_AUDIT_DOSSIER.executiveSummaryIntro.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
      <h3 style="margin: 12px 0 6px;">Key Preliminary Assessment Gaps Identified (${AI_IS_AUDIT_DOSSIER.executiveKeyGaps.length})</h3>
      <ul>
        ${AI_IS_AUDIT_DOSSIER.executiveKeyGaps.map((g) => `<li>${escapeHtml(g)}</li>`).join("")}
      </ul>
      <p class="muted" style="margin-top:8px;"><strong>Acknowledgement:</strong> ${escapeHtml(AI_IS_AUDIT_DOSSIER.acknowledgement)}</p>

      <h2>IV-B. ISO/IEC 42001 &amp; NBE Regulatory Compliance Mapping → Findings Table (${aiFindingsMerged.length})</h2>
      <table>
        <thead><tr><th>Code &amp; Scope</th><th>AI Audit Finding</th><th>ISO/IEC 42001:2023 Clauses</th><th>NBE Regulatory Requirements</th><th>ISO 27001 / Controls</th><th>Risk</th></tr></thead>
        <tbody>
          ${aiFindingsMerged
            .map(({ seed, live }) => {
              const sev = (live?.severity || seed.severity).toUpperCase();
              return `<tr>
                <td class="mono">${escapeHtml(seed.findingCode)}<br><span class="muted">Scope ${escapeHtml(seed.scopeAreaCode)}</span></td>
                <td>${escapeHtml(seed.findingStatement)}</td>
                <td>${seed.iso42001Clauses.map((c) => escapeHtml(c)).join("<br>")}</td>
                <td>${seed.nbeRequirements.map((r) => escapeHtml(r)).join("<br>")}</td>
                <td>${seed.iso27001Refs.map((r) => escapeHtml(r)).join(", ")}<br><span class="mono">${escapeHtml(seed.linkedControlRefs.join(", "))}</span></td>
                <td><span class="tag ${escapeHtml(sev.toLowerCase())}">${escapeHtml(sev)}</span></td>
              </tr>`;
            })
            .join("")}
        </tbody>
      </table>

      <h2>V. AI Assessment Recommendation &amp; Management CAPA Roadmap Table (${aiFindingsMerged.length} Actions)</h2>
      <table>
        <thead><tr><th>Code &amp; Risk</th><th>Audit Recommendation</th><th>Management Response</th><th>CAPA Action Plan</th><th>Owner</th><th>Target Due</th><th>Status</th></tr></thead>
        <tbody>
          ${aiFindingsMerged
            .map(({ seed, live }) => {
              const sev = (live?.severity || seed.severity).toUpperCase();
              const status = (live?.status || "OPEN").replace(/_/g, " ");
              return `<tr>
                <td class="mono">${escapeHtml(seed.findingCode)}<br><span class="tag ${escapeHtml(sev.toLowerCase())}">${escapeHtml(sev)}</span></td>
                <td>${escapeHtml(live?.recommendation || seed.recommendation)}</td>
                <td>${escapeHtml(seed.managementResponse)}</td>
                <td>${escapeHtml(seed.actionPlan)}</td>
                <td>${escapeHtml(live?.owner || seed.owner)}</td>
                <td class="mono">${escapeHtml(seed.dueDate)}</td>
                <td>${escapeHtml(status)}</td>
              </tr>`;
            })
            .join("")}
        </tbody>
      </table>
    </section>`
      : "";

    const followUpSection =
      includeFollowUps && report.followUps.length
        ? `<section>
      <h2>3. Remediation Follow-Up Actions</h2>
      <table>
        <thead><tr><th>Code</th><th>Remediation Action</th><th>Owner</th><th>Due Date</th><th>Status</th><th>Verification</th></tr></thead>
        <tbody>
          ${report.followUps
            .map(
              (u) => `<tr>
            <td class="mono">${escapeHtml(u.actionCode || `FUP-${u.id}`)}</td>
            <td><strong>${escapeHtml(u.actionTitle)}</strong>${u.managementResponse ? `<br><span class="muted">Response: ${escapeHtml(u.managementResponse)}</span>` : ""}</td>
            <td>${escapeHtml(u.actionOwner)}</td>
            <td>${escapeHtml(u.dueDate || "—")}</td>
            <td>${escapeHtml(u.status.replace(/_/g, " "))}</td>
            <td>${escapeHtml(u.verificationStatus)}</td>
          </tr>`
            )
            .join("")}
        </tbody>
      </table>
    </section>`
        : "";

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${isAiFocused ? "AI-Usage-Awareness-Readiness-IS-Audit-Report" : "Audit-Checklist-Findings-Summary-Report"} - ${escapeHtml(dateStamp)}</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #18243a; margin: 0; padding: 36px; background: #f5f7fb; font-size: 12px; line-height: 1.5; }
  .sheet { max-width: 1040px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 36px; }
  .report-head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #182e4b; padding-bottom: 18px; margin-bottom: 22px; }
  .eyebrow { font-size: 10px; font-weight: 700; letter-spacing: 1.4px; color: #c46834; text-transform: uppercase; }
  h1 { margin: 6px 0 4px; font-size: 24px; color: #182e4b; }
  h2 { font-size: 15px; color: #182e4b; margin: 26px 0 12px; border-bottom: 1px solid #e8edf3; padding-bottom: 6px; }
  h3 { font-size: 13px; margin: 0; color: #26384e; }
  .meta { color: #68788c; font-size: 11px; margin: 4px 0 0; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
  .kpi { border: 1px solid #e8edf3; border-radius: 8px; padding: 12px 14px; background: #fafbfd; }
  .kpi small { display: block; font-size: 10px; color: #78859a; }
  .kpi strong { display: block; font-size: 22px; color: #18243a; margin-top: 4px; font-variant-numeric: tabular-nums; }
  .overview-two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .overview-four-col { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
  .overview-card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; background: #fafbfd; }
  .overview-card p { margin: 6px 0 0; font-size: 11px; color: #334155; }
  .section-block { margin-bottom: 20px; }
  .checklist-header { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 8px; }
  .score-box { font-weight: 700; font-size: 12px; color: #249d91; font-variant-numeric: tabular-nums; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 11px; }
  th { text-align: left; background: #f5f7fb; color: #5f7085; font-size: 10px; text-transform: uppercase; letter-spacing: 0.6px; padding: 9px 10px; border-bottom: 1px solid #e2e8f0; }
  td { padding: 9px 10px; border-bottom: 1px solid #eff2f6; vertical-align: top; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; white-space: nowrap; }
  .muted { color: #78859a; font-size: 10px; }
  .tag { display: inline-block; padding: 2px 7px; border-radius: 4px; font-size: 10px; font-weight: 700; }
  .tag.pass { background: #e6f6ef; color: #248a66; }
  .tag.fail, .tag.critical { background: #ffeaeb; color: #c9404f; }
  .tag.high { background: #fff0e3; color: #c46d2b; }
  .tag.medium { background: #edf3ff; color: #4070ad; }
  .tag.low { background: #e8f6ef; color: #2f8a67; }
  footer { margin-top: 28px; padding-top: 12px; border-top: 1px solid #e8edf3; font-size: 10px; color: #8491a2; display: flex; justify-content: space-between; }
  @media print { body { background: #fff; padding: 0; } .sheet { border: 0; padding: 0; } }
</style>
</head>
<body>
<div class="sheet">
  <div class="report-head">
    <div>
      <div class="eyebrow">Enterprise GRC 360 · Assurance Report</div>
      <h1>${isAiFocused ? escapeHtml(AI_IS_AUDIT_DOSSIER.title) : "Audit Checklist &amp; Findings Summary Report"}</h1>
      <p class="meta">${escapeHtml(report.organization)} · Prepared by ${escapeHtml(report.generatedBy)}</p>
    </div>
    <div class="meta">Generated: ${escapeHtml(dateStamp)}</div>
  </div>
  <div class="kpis">
    <div class="kpi"><small>Completed Checklists</small><strong>${scopedMetrics.completedChecklists}</strong></div>
    <div class="kpi"><small>Controls Tested</small><strong>${scopedMetrics.itemsTested}</strong></div>
    <div class="kpi"><small>Control Pass Rate</small><strong>${scopedMetrics.passRate}%</strong></div>
    <div class="kpi"><small>Audit Findings (${scopedMetrics.openFindings} open)</small><strong>${scopedMetrics.findingsCount}</strong></div>
  </div>
  ${aiOverviewAndObjectivesHtml}
  <section>
    <h2>1. Completed Audit Checklists</h2>
    ${checklistRows || '<p class="meta">No completed checklists in the selected scope.</p>'}
  </section>
  <section>
    <h2>2. Audit Findings &amp; Management Recommendations</h2>
    ${
      filteredFindings.length
        ? `<table>
      <thead><tr><th>Code</th><th>Finding</th><th>Severity</th><th>Status</th><th>Owner</th><th>Root Cause</th><th>Recommendation</th></tr></thead>
      <tbody>${findingRows}</tbody>
    </table>`
        : '<p class="meta">No audit findings match the selected filter.</p>'
    }
  </section>
  ${followUpSection}
  <footer>
    <span>Enterprise GRC 360 · Internal Audit &amp; Assurance</span>
    <span>Confidential — Internal Governance Use</span>
  </footer>
</div>
</body>
</html>`;

    downloadBlob(html, "text/html;charset=utf-8", `audit-summary-report-${dateStamp}.html`);
    onNotify("Formatted HTML summary report exported");
  }

  function exportMarkdown() {
    if (!report) return;
    const lines: string[] = [
      `# ${isAiFocused ? AI_IS_AUDIT_DOSSIER.title : "Audit Checklist & Findings Summary Report"}`,
      "",
      `- **Organization:** ${report.organization}`,
      `- **Prepared By:** ${report.generatedBy}`,
      `- **Generated:** ${dateStamp}`,
      "",
      "## Summary Metrics",
      "",
      `| Metric | Value |`,
      `| --- | --- |`,
      `| Completed Checklists | ${scopedMetrics.completedChecklists} |`,
      `| Checklist Items Tested | ${scopedMetrics.itemsTested} |`,
      `| Control Pass Rate | ${scopedMetrics.passRate}% (${scopedMetrics.itemsPassed} passed / ${scopedMetrics.itemsFailed} failed) |`,
      `| Audit Findings | ${scopedMetrics.findingsCount} (${scopedMetrics.openFindings} open) |`,
      "",
    ];

    if (showAiAuditSections) {
      lines.push(
        `## ${AI_IS_AUDIT_DOSSIER.title} (${AI_IS_AUDIT_DOSSIER.assessmentCode}) — Overview`,
        "",
        "### Executive Background",
        ...AI_IS_AUDIT_DOSSIER.sectionOverview.executiveBackground.map((p) => `- ${p}`),
        "",
        "### RBIA Methodology & Benchmarks",
        ...AI_IS_AUDIT_DOSSIER.sectionOverview.methodologySummary.map((p) => `- ${p}`),
        "",
        "### Scope Coverage Pillars (AI-01 to AI-12)",
        ...AI_IS_AUDIT_DOSSIER.sectionOverview.scopeHighlights.map(
          (s) => `- **${s.pillar}** (${s.areas}): ${s.summary}`
        ),
        "",
        "## I. Introduction",
        "",
        ...AI_IS_AUDIT_DOSSIER.introduction.flatMap((p) => [p, ""]),
        "## II. Objective of the IS Audit Assessment & Detailed Objectives Checklist",
        "",
        AI_IS_AUDIT_DOSSIER.objectiveIntro,
        "",
        ...AI_IS_AUDIT_DOSSIER.objectives.map((o, idx) => `${idx + 1}. ${o}`),
        "",
        "| Target | Pillar | Objective & Target Outcome | Benchmark | Controls |",
        "| --- | --- | --- | --- | --- |",
        ...AI_IS_AUDIT_DOSSIER.objectiveTargets.map((t) => {
          const ctl = t.linkedControlRefs
            .map((r) => `${r}: ${aiControlMap.get(r) || "PENDING"}`)
            .join(", ");
          return `| ${t.id} | ${t.pillarLabel} | **${t.targetArea}**: ${t.statement.replace(/\|/g, "\\|")} *(Outcome: ${t.expectedOutcome.replace(/\|/g, "\\|")})* | ${t.benchmarkRef.replace(/\|/g, "\\|")} | ${ctl} |`;
        }),
        "",
        "## III. Scope of the Assessment (12 Auditable AI Control Areas)",
        "",
        AI_IS_AUDIT_DOSSIER.scopeIntro,
        "",
        ...AI_IS_AUDIT_DOSSIER.scopeAreas.map(
          (area) => `- **${area.code} — ${area.title}:** ${area.description}`
        ),
        "",
        "## IV. Executive Summary – Preliminary IS Audit Report",
        "",
        ...AI_IS_AUDIT_DOSSIER.executiveSummaryIntro.flatMap((p) => [p, ""]),
        `### Key Preliminary Assessment Gaps Identified (${AI_IS_AUDIT_DOSSIER.executiveKeyGaps.length})`,
        ...AI_IS_AUDIT_DOSSIER.executiveKeyGaps.map((gap, i) => `${i + 1}. ${gap}`),
        "",
        `_${AI_IS_AUDIT_DOSSIER.acknowledgement}_`,
        "",
        "## IV-B. ISO/IEC 42001 & NBE Regulatory Compliance Mapping",
        "",
        "| Code | Scope | Finding | ISO/IEC 42001:2023 Clauses | NBE Regulatory Requirements | ISO 27001 / Controls | Risk |",
        "| --- | --- | --- | --- | --- | --- | --- |",
        ...aiFindingsMerged.map(({ seed, live }) => {
          const sev = (live?.severity || seed.severity).toUpperCase();
          return `| ${seed.findingCode} | ${seed.scopeAreaCode} | ${seed.findingStatement.replace(/\|/g, "\\|")} | ${seed.iso42001Clauses.join("; ").replace(/\|/g, "\\|")} | ${seed.nbeRequirements.join("; ").replace(/\|/g, "\\|")} | ${seed.iso27001Refs.join(", ")} (${seed.linkedControlRefs.join(", ")}) | ${sev} |`;
        }),
        "",
        "## V. AI Assessment Recommendation & Management CAPA Roadmap Table",
        "",
        "| Code | Risk | Recommendation | Management Response | CAPA Action Plan | Owner | Due Date | Status |",
        "| --- | --- | --- | --- | --- | --- | --- | --- |",
        ...aiFindingsMerged.map(({ seed, live }) => {
          const sev = (live?.severity || seed.severity).toUpperCase();
          const status = (live?.status || "OPEN").replace(/_/g, " ");
          return `| ${seed.findingCode} | ${sev} | ${(live?.recommendation || seed.recommendation).replace(/\|/g, "\\|")} | ${seed.managementResponse.replace(/\|/g, "\\|")} | ${seed.actionPlan.replace(/\|/g, "\\|")} | ${(live?.owner || seed.owner).replace(/\|/g, "\\|")} | ${seed.dueDate} | ${status} |`;
        }),
        ""
      );
    }

    lines.push("## 1. Completed Audit Checklists", "");

    if (!filteredChecklists.length) {
      lines.push("_No completed checklists in the selected scope._", "");
    } else {
      for (const c of filteredChecklists) {
        lines.push(
          `### ${c.name}`,
          `Engagement: \`${c.engagementCode}\` (${c.engagementTitle}) · Reviewed by: ${c.reviewedBy} · Completed: ${formatDateShort(c.completedAt)} · Pass Rate: **${c.passRate}%** (${c.passCount}/${c.testedCount})`,
          ""
        );
        if (includeItemDetails) {
          lines.push("| Ref | Question | Result | Observation | Tested By |");
          lines.push("| --- | --- | --- | --- | --- |");
          for (const item of c.items) {
            lines.push(
              `| ${item.itemRef} | ${item.question.replace(/\|/g, "\\|")} | ${item.result} | ${(item.auditorComment || "—").replace(/\|/g, "\\|")} | ${item.testedBy} |`
            );
          }
          lines.push("");
        }
      }
    }

    lines.push("## 2. Audit Findings & Recommendations", "");
    if (!filteredFindings.length) {
      lines.push("_No audit findings match the selected filter._", "");
    } else {
      lines.push("| Code | Title | Severity | Status | Owner | Root Cause | Recommendation |");
      lines.push("| --- | --- | --- | --- | --- | --- | --- |");
      for (const f of filteredFindings) {
        lines.push(
          `| ${f.findingCode} | ${f.title.replace(/\|/g, "\\|")} | ${f.severity} | ${f.status} | ${f.owner} | ${(f.rootCause || "—").replace(/\|/g, "\\|")} | ${(f.recommendation || "—").replace(/\|/g, "\\|")} |`
        );
      }
      lines.push("");
    }

    if (includeFollowUps && report.followUps.length) {
      lines.push("## 3. Remediation Follow-Ups", "");
      lines.push("| Code | Action | Owner | Due Date | Status | Verification |");
      lines.push("| --- | --- | --- | --- | --- | --- |");
      for (const u of report.followUps) {
        lines.push(
          `| ${u.actionCode || `FUP-${u.id}`} | ${u.actionTitle.replace(/\|/g, "\\|")} | ${u.actionOwner} | ${u.dueDate || "—"} | ${u.status} | ${u.verificationStatus} |`
        );
      }
      lines.push("");
    }

    downloadBlob(
      lines.join("\n"),
      "text/markdown;charset=utf-8",
      `audit-summary-report-${dateStamp}.md`
    );
    onNotify("Markdown summary report exported");
  }

  function exportCsv() {
    if (!report) return;
    const rows: string[][] = [
      [
        "Section",
        "Reference",
        "Parent / Engagement",
        "Title / Question",
        "Severity / Result",
        "Status",
        "Owner / Tested By",
        "Date",
        "Details / Recommendation",
      ],
    ];

    for (const c of filteredChecklists) {
      if (includeItemDetails && c.items.length) {
        for (const item of c.items) {
          rows.push([
            "CHECKLIST_ITEM",
            item.itemRef,
            `${c.name} (${c.engagementCode})`,
            item.question,
            item.result,
            c.passRate + "% checklist pass",
            item.testedBy,
            formatDateShort(item.testedAt),
            item.auditorComment,
          ]);
        }
      } else {
        rows.push([
          "COMPLETED_CHECKLIST",
          `CHK-${c.id}`,
          c.engagementCode,
          c.name,
          `${c.passRate}% PASS`,
          "COMPLETED",
          c.reviewedBy,
          formatDateShort(c.completedAt),
          `${c.passCount} passed, ${c.failCount} failed of ${c.testedCount} tested`,
        ]);
      }
    }

    for (const f of filteredFindings) {
      rows.push([
        "FINDING",
        f.findingCode,
        f.engagementCode,
        f.title,
        f.severity,
        f.status,
        f.owner,
        formatDateShort(f.createdAt),
        [f.rootCause, f.recommendation].filter(Boolean).join(" | "),
      ]);
    }

    if (includeFollowUps) {
      for (const u of report.followUps) {
        rows.push([
          "FOLLOW_UP",
          u.actionCode || `FUP-${u.id}`,
          "REMEDIATION",
          u.actionTitle,
          u.verificationStatus,
          u.status,
          u.actionOwner,
          u.dueDate || "",
          u.managementResponse || "",
        ]);
      }
    }

    const csv = rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
    downloadBlob(csv, "text/csv;charset=utf-8", `audit-summary-report-${dateStamp}.csv`);
    onNotify("CSV audit summary exported");
  }

  function exportBoardPdf() {
    if (typeof window === "undefined" || !report) return;
    if (!boardSubmission) {
      setBoardSubmission(true);
    }
    const previousTitle = document.title;
    document.title = `Board-Audit-Summary-Report-${dateStamp}`;
    document.body.classList.add("printing-board-report");

    const restore = () => {
      document.title = previousTitle;
      document.body.classList.remove("printing-board-report");
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
        setTimeout(restore, 1500);
      });
    });
    onNotify("Formal board PDF print dialog opened — select 'Save as PDF' to export");
  }

  function buildAiReportContext(findingFilterLabel = "All 10 Preliminary Findings"): AiAuditReportExportContext {
    const checklistSource = aiChecklistInReport || aiChecklistAvailable;
    const itemByRef = new Map((checklistSource?.items || []).map((i) => [i.itemRef, i]));
    const controls = AI_IS_AUDIT_CHECKLIST_ITEMS.map((seedItem) => {
      const liveItem = itemByRef.get(seedItem.itemRef);
      const meta = AI_CONTROL_META[seedItem.itemRef];
      return {
        itemRef: seedItem.itemRef,
        scopeCode: meta?.scopeCode || "AI",
        scopeLabel: meta?.scopeLabel || "AI Control",
        isoRef: meta?.isoRef || "ISO/IEC 42001:2023",
        question: seedItem.question,
        expectedEvidence: seedItem.expectedEvidence,
        result: liveItem?.result || seedItem.result,
        auditorComment: liveItem?.auditorComment || seedItem.auditorComment,
        testedBy: liveItem?.testedBy || "IS Audit Team",
      };
    });
    const pass = controls.filter((c) => c.result === "PASS").length;
    const fail = controls.filter((c) => c.result === "FAIL").length;
    const na = controls.filter((c) => c.result === "N/A").length;
    const pending = controls.filter((c) => c.result === "PENDING").length;
    const applicable = pass + fail;
    const complianceRate = applicable > 0 ? Math.round((pass / applicable) * 100) : 0;
    const evaluatedPct = Math.round(((pass + fail + na) / Math.max(1, controls.length)) * 100);

    return {
      assessmentCode: AI_IS_AUDIT_DOSSIER.assessmentCode,
      title: AI_IS_AUDIT_DOSSIER.title,
      subtitle: AI_IS_AUDIT_DOSSIER.subtitle,
      editionLabel: "Preliminary IS Audit Report",
      preparedBy: report?.generatedBy || AI_IS_AUDIT_DOSSIER.auditTeam,
      audience: boardCycle.trim() || "Executive Management & Board Audit Committee",
      assessmentPeriod: AI_IS_AUDIT_DOSSIER.assessmentPeriod,
      auditeeUnits: AI_IS_AUDIT_DOSSIER.auditeeUnits,
      methodology: AI_IS_AUDIT_DOSSIER.methodology,
      engagementStatus: "REPORTING",
      overallRating: "NEEDS IMPROVEMENT",
      generatedAt: `${dateStamp} UTC`,
      findingFilterLabel,
      executiveBackground: AI_IS_AUDIT_DOSSIER.sectionOverview.executiveBackground,
      methodologySummary: AI_IS_AUDIT_DOSSIER.sectionOverview.methodologySummary,
      introduction: AI_IS_AUDIT_DOSSIER.introduction,
      executiveSummaryIntro: AI_IS_AUDIT_DOSSIER.executiveSummaryIntro,
      executiveKeyGaps: AI_IS_AUDIT_DOSSIER.executiveKeyGaps,
      acknowledgement: AI_IS_AUDIT_DOSSIER.acknowledgement,
      standards: AI_IS_AUDIT_DOSSIER.standards,
      scopeIntro: AI_IS_AUDIT_DOSSIER.scopeIntro,
      scopeHighlights: AI_IS_AUDIT_DOSSIER.sectionOverview.scopeHighlights,
      scopeAreas: AI_IS_AUDIT_DOSSIER.scopeAreas,
      objectiveIntro: AI_IS_AUDIT_DOSSIER.objectiveIntro,
      objectives: AI_IS_AUDIT_DOSSIER.objectives,
      objectiveTargets: AI_IS_AUDIT_DOSSIER.objectiveTargets.map((t) => ({
        id: t.id,
        pillarLabel: t.pillarLabel,
        targetArea: t.targetArea,
        statement: t.statement,
        benchmarkRef: t.benchmarkRef,
        expectedOutcome: t.expectedOutcome,
        linkedControlsSummary: t.linkedControlRefs
          .map((ref) => `${ref}: ${aiControlMap.get(ref) || "PENDING"}`)
          .join(" | "),
      })),
      findings: aiFindingsMerged.map(({ seed, live }) => ({
        no: seed.no,
        findingCode: seed.findingCode,
        title: live?.title || seed.title,
        findingStatement: seed.findingStatement,
        criteria: seed.criteria,
        scopeAreaCode: seed.scopeAreaCode,
        iso42001Clauses: seed.iso42001Clauses,
        nbeRequirements: seed.nbeRequirements,
        iso27001Refs: seed.iso27001Refs,
        linkedControlRefs: seed.linkedControlRefs,
        threat: seed.threat,
        vulnerability: seed.vulnerability,
        impact: seed.impact,
        severity: (live?.severity || seed.severity).toUpperCase(),
        recommendation: live?.recommendation || seed.recommendation,
        managementResponse: seed.managementResponse,
        actionPlan: seed.actionPlan,
        owner: live?.owner || seed.owner,
        dueDate: seed.dueDate,
        status: (live?.status || "OPEN").replaceAll("_", " "),
      })),
      controls,
      checklistStats: {
        total: controls.length,
        pass,
        fail,
        na,
        pending,
        complianceRate,
        evaluatedPct,
      },
    };
  }

  function exportAiPreliminaryReportPdf() {
    exportAiAuditReportPdf(
      buildAiReportContext("All 10 Preliminary Findings"),
      dateStamp,
      `${AI_IS_AUDIT_DOSSIER.assessmentCode}-preliminary-is-audit-report-${dateStamp}.pdf`
    );
    onNotify("AI Usage, Awareness & Readiness Preliminary IS Audit Report PDF downloaded");
  }

  function exportAiIntroObjectivesOnlyPdf() {
    exportAiIntroObjectivesPdf(
      buildAiReportContext("Sections I & II — Introduction & Objectives"),
      dateStamp,
      `${AI_IS_AUDIT_DOSSIER.assessmentCode}-introduction-objectives-${dateStamp}.pdf`
    );
    onNotify("Introduction & Objectives PDF downloaded (Sections I & II)");
  }

  return (
    <div className="overlay report-overlay" role="dialog" aria-modal="true" aria-labelledby="report-modal-title">
      <div className="report-modal">
        <div className="report-modal-head no-print">
          <div>
            <div className="eyebrow">AUDIT ASSURANCE REPORTING</div>
            <h2 id="report-modal-title">Export completed audit checklists &amp; findings</h2>
            <p>Review the formatted summary report below and download it in your preferred format.</p>
          </div>
          <div className="report-head-actions">
            <button type="button" className="iconbtn" title="Refresh report data" onClick={loadReport} disabled={loading}>
              <RefreshCw size={16} />
            </button>
            <button type="button" className="iconbtn" title="Close" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="report-controls no-print">
          <label className="report-field">
            <span>Checklist scope</span>
            <select
              value={selectedChecklistId}
              onChange={(e) => setSelectedChecklistId(e.target.value)}
            >
              <option value="ALL">
                All completed checklists ({report?.completedChecklists.length ?? 0})
              </option>
              {report?.completedChecklists.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name} ({c.passCount}/{c.testedCount} pass)
                </option>
              ))}
            </select>
          </label>

          <label className="report-field">
            <span>Findings status</span>
            <select
              value={findingStatusFilter}
              onChange={(e) => setFindingStatusFilter(e.target.value)}
            >
              <option value="ALL">All statuses</option>
              <option value="OPEN">Open &amp; in progress</option>
              <option value="CLOSED">Closed &amp; verified</option>
            </select>
          </label>

          <label className="report-field">
            <span>Findings severity</span>
            <select
              value={findingSeverityFilter}
              onChange={(e) => setFindingSeverityFilter(e.target.value)}
            >
              <option value="ALL">All severities</option>
              <option value="PRIORITY">Critical &amp; high only</option>
              <option value="STANDARD">Medium &amp; low only</option>
            </select>
          </label>

          <div className="report-toggles">
            <label className="report-check">
              <input
                type="checkbox"
                checked={includeItemDetails}
                onChange={(e) => setIncludeItemDetails(e.target.checked)}
              />
              <span>Include checklist item results</span>
            </label>
            <label className="report-check">
              <input
                type="checkbox"
                checked={includeFollowUps}
                onChange={(e) => setIncludeFollowUps(e.target.checked)}
              />
              <span>Include remediation follow-ups</span>
            </label>
            <label className="report-check">
              <input
                type="checkbox"
                checked={includeAiAuditContext}
                onChange={(e) => setIncludeAiAuditContext(e.target.checked)}
              />
              <span>Embed full AI IS Audit preliminary report (Overview, I–IV)</span>
            </label>
          </div>
        </div>

        <div className="report-board-bar no-print">
          <label className="report-check">
            <input
              type="checkbox"
              checked={boardSubmission}
              onChange={(e) => setBoardSubmission(e.target.checked)}
            />
            <span>Formal board submission formatting (committee header &amp; sign-off block)</span>
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            {aiChecklistAvailable && (
              <button
                type="button"
                className="mini-btn"
                onClick={() => {
                  if (isAiFocused) {
                    setSelectedChecklistId("ALL");
                  } else {
                    setSelectedChecklistId(String(aiChecklistAvailable.id));
                    setFindingStatusFilter("ALL");
                    setFindingSeverityFilter("ALL");
                    setIncludeAiAuditContext(true);
                  }
                }}
              >
                {isAiFocused
                  ? "Show All Completed Audits"
                  : "Scope to AI IS Audit Preliminary Report"}
              </button>
            )}
            {boardSubmission && (
              <input
                type="text"
                className="report-board-input"
                aria-label="Board submission cycle label"
                value={boardCycle}
                onChange={(e) => setBoardCycle(e.target.value)}
                placeholder="e.g., Q4 2026 Board Audit & Risk Committee"
              />
            )}
          </div>
        </div>

        <div className="report-preview-scroll">
          {loading ? (
            <div className="report-state">
              <RefreshCw size={22} />
              <b>Preparing audit summary report...</b>
              <small>Aggregating completed checklists, test results, and findings.</small>
            </div>
          ) : error ? (
            <div className="report-state">
              <AlertTriangle size={22} />
              <b>Unable to generate report</b>
              <small>{error}</small>
              <button type="button" className="secondary" onClick={loadReport}>
                Retry
              </button>
            </div>
          ) : report ? (
            <article className="report-sheet" id="printable-audit-report">
              <div className="report-sheet-banner">
                <div>
                  <span className="report-kicker">
                    Enterprise GRC 360 · {boardSubmission ? "Formal Board Submission" : "Internal Audit Summary"}
                  </span>
                  <h3>
                    {isAiFocused
                      ? AI_IS_AUDIT_DOSSIER.title
                      : "Audit Checklist & Findings Summary Report"}
                  </h3>
                  <p>
                    {report.organization} · Prepared by {report.generatedBy}
                    {isAiFocused ? ` · ${AI_IS_AUDIT_DOSSIER.subtitle}` : ""}
                  </p>
                </div>
                <div className="report-date tabular-nums">
                  Generated {formatDateShort(report.generatedAt)}
                </div>
              </div>

              {boardSubmission && (
                <div className="report-board-banner">
                  <div>
                    <small>Governance Forum</small>
                    <b>{boardCycle.trim() || "Board Audit & Risk Committee"}</b>
                  </div>
                  <div>
                    <small>Document Classification</small>
                    <b>Confidential · Board Assurance Pack</b>
                  </div>
                  <div>
                    <small>Assurance Scope</small>
                    <b className="tabular-nums">
                      {scopedMetrics.completedChecklists} checklists · {scopedMetrics.openFindings} open findings
                    </b>
                  </div>
                </div>
              )}

              <div className="report-kpi-row">
                <div className="report-kpi">
                  <small>Completed checklists</small>
                  <strong className="tabular-nums">{scopedMetrics.completedChecklists}</strong>
                </div>
                <div className="report-kpi">
                  <small>Controls tested</small>
                  <strong className="tabular-nums">{scopedMetrics.itemsTested}</strong>
                </div>
                <div className="report-kpi">
                  <small>Control pass rate</small>
                  <strong className="tabular-nums">{scopedMetrics.passRate}%</strong>
                </div>
                <div className="report-kpi">
                  <small>Audit findings</small>
                  <strong className="tabular-nums">
                    {scopedMetrics.findingsCount}{" "}
                    <span>({scopedMetrics.openFindings} open)</span>
                  </strong>
                </div>
              </div>

              <MotionConfig reducedMotion="user">
              <AnimatePresence initial={false}>
              {showAiAuditSections && (
                <motion.div key="modal-ai-sections" {...MODAL_BLOCK_MOTION}>
                  <motion.section {...MODAL_BLOCK_MOTION} className="report-block">
                    <motion.div {...MODAL_HEADER_MOTION} className="report-block-head">
                      <Compass size={16} />
                      <h4>AI Usage, Awareness &amp; Readiness IS Audit — Section Overview</h4>
                    </motion.div>
                    <div className="ia-overview-grid">
                      <motion.div
                        {...MODAL_CARD_MOTION(0)}
                        whileHover={{ y: -2, scale: 1.005 }}
                        className="ia-overview-card"
                      >
                        <div className="ia-overview-card-head">
                          <b>1. Executive Background</b>
                        </div>
                        <div className="ia-overview-copy">
                          {AI_IS_AUDIT_DOSSIER.sectionOverview.executiveBackground.map((p, i) => (
                            <p key={i}>{p}</p>
                          ))}
                        </div>
                      </motion.div>
                      <motion.div
                        {...MODAL_CARD_MOTION(1)}
                        whileHover={{ y: -2, scale: 1.005 }}
                        className="ia-overview-card"
                      >
                        <div className="ia-overview-card-head">
                          <b>2. RBIA Methodology &amp; Assurance Criteria</b>
                        </div>
                        <div className="ia-overview-copy">
                          {AI_IS_AUDIT_DOSSIER.sectionOverview.methodologySummary.map((p, i) => (
                            <p key={i}>{p}</p>
                          ))}
                        </div>
                      </motion.div>
                    </div>
                    <div className="ia-overview-scope-block" style={{ marginTop: 10 }}>
                      <div className="ia-overview-scope-head">
                        <b>3. Scope Coverage Pillars (Control Areas AI-01 to AI-12)</b>
                      </div>
                      <div className="ia-overview-pillars">
                        {AI_IS_AUDIT_DOSSIER.sectionOverview.scopeHighlights.map((item, idx) => (
                          <motion.div
                            {...MODAL_CARD_MOTION(idx)}
                            whileHover={{ y: -2, scale: 1.01 }}
                            className="ia-overview-pillar"
                            key={item.pillar}
                          >
                            <div className="ia-overview-pillar-top">
                              <b>{item.pillar}</b>
                              <span className="ia-code">{item.areas}</span>
                            </div>
                            <p>{item.summary}</p>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  </motion.section>

                  <motion.section {...MODAL_BLOCK_MOTION} className="report-block">
                    <motion.div
                      {...MODAL_HEADER_MOTION}
                      className="report-block-head"
                      style={{ justifyContent: "space-between", flexWrap: "wrap" }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <FileText size={16} />
                        <h4>I. Introduction — {AI_IS_AUDIT_DOSSIER.title}</h4>
                      </div>
                      <button
                        type="button"
                        className="mini-btn no-print ia-intro-obj-pdf-btn"
                        onClick={exportAiIntroObjectivesOnlyPdf}
                      >
                        <Download size={12} /> Export Intro &amp; Objectives PDF
                      </button>
                    </motion.div>
                    <div className="ia-prose-stack">
                      {AI_IS_AUDIT_DOSSIER.introduction.map((para, idx) => (
                        <p key={idx}>{para}</p>
                      ))}
                    </div>
                  </motion.section>

                  <motion.section {...MODAL_BLOCK_MOTION} className="report-block">
                    <motion.div {...MODAL_HEADER_MOTION} className="report-block-head">
                      <ListChecks size={16} />
                      <h4>
                        II. Objective &amp; Detailed Objectives Checklist (Compliance, Governance &amp; Employee Awareness Targets)
                      </h4>
                    </motion.div>
                    <p className="ia-section-lead" style={{ marginBottom: 10 }}>
                      {AI_IS_AUDIT_DOSSIER.objectiveIntro}
                    </p>
                    <ol className="ia-obj-verbatim-list" style={{ marginBottom: 12 }}>
                      {AI_IS_AUDIT_DOSSIER.objectives.map((objText, idx) => (
                        <li key={idx}>
                          <span className="ia-code tabular-nums">
                            OBJ-{String(idx + 1).padStart(2, "0")}
                          </span>
                          <span>{objText}</span>
                        </li>
                      ))}
                    </ol>
                    <div className="report-table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>TARGET</th>
                            <th>PILLAR</th>
                            <th>OBJECTIVE &amp; TARGET OUTCOME</th>
                            <th>BENCHMARK</th>
                            <th>LINKED CONTROLS</th>
                          </tr>
                        </thead>
                        <tbody>
                          {AI_IS_AUDIT_DOSSIER.objectiveTargets.map((target) => (
                            <tr key={target.id}>
                              <td className="mono-cell">{target.id}</td>
                              <td>
                                <span className={`ia-pillar-tag ${target.pillar.toLowerCase()}`}>
                                  {target.pillarLabel}
                                </span>
                              </td>
                              <td>
                                <b>{target.targetArea}</b>
                                <small>
                                  {target.statement} — Target: {target.expectedOutcome}
                                </small>
                              </td>
                              <td>{target.benchmarkRef}</td>
                              <td>
                                {target.linkedControlRefs.map((ref) => {
                                  const res = aiControlMap.get(ref) || "PENDING";
                                  return (
                                    <div key={ref} className="ia-obj-ctl-chip" style={{ marginBottom: 4 }}>
                                      <span className="ia-code">{ref}</span>
                                      <span
                                        className={`result-tag ${res.toLowerCase().replace("/", "")}`}
                                      >
                                        {res}
                                      </span>
                                    </div>
                                  );
                                })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </motion.section>

                  <motion.section {...MODAL_BLOCK_MOTION} className="report-block">
                    <motion.div {...MODAL_HEADER_MOTION} className="report-block-head">
                      <Compass size={16} />
                      <h4>III. Scope of the Assessment (12 Auditable AI Control Areas)</h4>
                    </motion.div>
                    <p className="ia-section-lead" style={{ marginBottom: 10 }}>
                      {AI_IS_AUDIT_DOSSIER.scopeIntro}
                    </p>
                    <div className="ia-scope-grid">
                      {AI_IS_AUDIT_DOSSIER.scopeAreas.map((area, idx) => (
                        <motion.div
                          {...MODAL_CARD_MOTION(idx)}
                          whileHover={{ y: -2, scale: 1.008 }}
                          className="ia-scope-card"
                          key={area.code}
                        >
                          <div className="ia-scope-head">
                            <span className="ia-code">{area.code}</span>
                            <b>{area.title}</b>
                          </div>
                          <p>{area.description}</p>
                        </motion.div>
                      ))}
                    </div>
                  </motion.section>

                  <section className="report-block">
                    <div className="report-block-head">
                      <AlertTriangle size={16} />
                      <h4>IV. Executive Summary – Preliminary IS Audit Report</h4>
                    </div>
                    <div className="ia-prose-stack" style={{ marginBottom: 10 }}>
                      {AI_IS_AUDIT_DOSSIER.executiveSummaryIntro.map((para, idx) => (
                        <p key={idx}>{para}</p>
                      ))}
                    </div>
                    <div className="ia-gap-box">
                      <div className="ia-gap-box-title">
                        <AlertTriangle size={14} />
                        <b>
                          Key Preliminary Assessment Gaps Identified (
                          {AI_IS_AUDIT_DOSSIER.executiveKeyGaps.length})
                        </b>
                      </div>
                      <ul className="ia-gap-list">
                        {AI_IS_AUDIT_DOSSIER.executiveKeyGaps.map((gap, idx) => (
                          <li key={idx}>
                            <span className="ia-code tabular-nums">#{idx + 1}</span>
                            <span>{gap}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="ia-ack-note" style={{ marginTop: 10 }}>
                      <CheckCircle2 size={14} />
                      <span>{AI_IS_AUDIT_DOSSIER.acknowledgement}</span>
                    </div>
                  </section>

                  <section className="report-block">
                    <div className="report-block-head">
                      <Link2 size={16} />
                      <h4>
                        IV-B. ISO/IEC 42001 &amp; NBE Regulatory Compliance Mapping → Findings Table (
                        {aiFindingsMerged.length})
                      </h4>
                    </div>
                    <div className="report-table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>CODE &amp; SCOPE</th>
                            <th>AI IS AUDIT FINDING</th>
                            <th>ISO/IEC 42001:2023 CLAUSES</th>
                            <th>NBE REGULATORY MANDATES</th>
                            <th>ISO 27001 &amp; CONTROLS</th>
                            <th>RISK</th>
                          </tr>
                        </thead>
                        <tbody>
                          {aiFindingsMerged.map(({ seed, live }) => {
                            const sev = (live?.severity || seed.severity).toUpperCase();
                            return (
                              <tr key={seed.findingCode}>
                                <td className="mono-cell">
                                  <div>{seed.findingCode}</div>
                                  <small>Scope {seed.scopeAreaCode}</small>
                                </td>
                                <td>
                                  <b>{seed.findingStatement}</b>
                                </td>
                                <td>{seed.iso42001Clauses.join(" · ")}</td>
                                <td>{seed.nbeRequirements.join(" · ")}</td>
                                <td>
                                  <div>{seed.iso27001Refs.join(", ")}</div>
                                  <small>{seed.linkedControlRefs.join(", ")}</small>
                                </td>
                                <td>
                                  <span className={`priority ${sev.toLowerCase()}`}>{sev}</span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <motion.section {...MODAL_BLOCK_MOTION} className="report-block">
                    <motion.div {...MODAL_HEADER_MOTION} className="report-block-head">
                      <CheckCircle2 size={16} />
                      <h4>
                        V. AI Assessment Recommendation &amp; Management CAPA Roadmap Table (
                        {aiFindingsMerged.length} Actions)
                      </h4>
                    </motion.div>
                    <div className="report-table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>CODE &amp; RISK</th>
                            <th>AUDIT RECOMMENDATION</th>
                            <th>MANAGEMENT RESPONSE</th>
                            <th>CAPA ACTION PLAN</th>
                            <th>OWNER</th>
                            <th>TARGET DUE</th>
                            <th>STATUS</th>
                          </tr>
                        </thead>
                        <tbody>
                          {aiFindingsMerged.map(({ seed, live }) => {
                            const sev = (live?.severity || seed.severity).toUpperCase();
                            const status = (live?.status || "OPEN").replaceAll("_", " ");
                            return (
                              <tr key={seed.findingCode}>
                                <td className="mono-cell">
                                  <div>{seed.findingCode}</div>
                                  <span className={`priority ${sev.toLowerCase()}`}>{sev}</span>
                                </td>
                                <td>{live?.recommendation || seed.recommendation}</td>
                                <td>{seed.managementResponse}</td>
                                <td>{seed.actionPlan}</td>
                                <td>{live?.owner || seed.owner}</td>
                                <td className="tabular-nums">{seed.dueDate}</td>
                                <td>
                                  <span
                                    className={`status ${(live?.status || "OPEN").toLowerCase()}`}
                                  >
                                    {status}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </motion.section>
                </motion.div>
              )}
              </AnimatePresence>
              </MotionConfig>

              <section className="report-block">
                <div className="report-block-head">
                  <ClipboardCheck size={16} />
                  <h4>1. Completed Audit Checklists</h4>
                </div>
                {!filteredChecklists.length ? (
                  <p className="muted">
                    No completed audit checklists available yet. Mark an imported checklist as completed in Internal Audit to include it here.
                  </p>
                ) : (
                  filteredChecklists.map((c) => (
                    <div className="report-checklist-card" key={c.id}>
                      <div className="report-checklist-top">
                        <div>
                          <b>{c.name}</b>
                          <small>
                            {c.engagementCode} · {c.engagementTitle} · Reviewed by {c.reviewedBy} · Completed {formatDateShort(c.completedAt)}
                          </small>
                        </div>
                        <div className="report-pass-metric tabular-nums">
                          <CheckCircle2 size={14} />
                          <span>
                            {c.passRate}% pass ({c.passCount}/{c.testedCount})
                          </span>
                        </div>
                      </div>

                      {includeItemDetails && c.items.length > 0 && (
                        <div className="report-table-wrap">
                          <table>
                            <thead>
                              <tr>
                                <th>REF</th>
                                <th>CONTROL QUESTION</th>
                                <th>RESULT</th>
                                <th>AUDITOR OBSERVATION</th>
                                <th>TESTED BY</th>
                              </tr>
                            </thead>
                            <tbody>
                              {c.items.map((item) => (
                                <tr key={item.id}>
                                  <td className="mono-cell">{item.itemRef}</td>
                                  <td>
                                    <b>{item.question}</b>
                                    {item.expectedEvidence && (
                                      <small>Expected evidence: {item.expectedEvidence}</small>
                                    )}
                                  </td>
                                  <td>
                                    <span
                                      className={`result-tag ${item.result.toLowerCase().replace("/", "")}`}
                                    >
                                      {item.result}
                                    </span>
                                  </td>
                                  <td>{item.auditorComment || "—"}</td>
                                  <td>{item.testedBy}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </section>

              <section className="report-block">
                <div className="report-block-head">
                  <AlertTriangle size={16} />
                  <h4>2. Audit Findings &amp; Recommendations</h4>
                </div>
                {!filteredFindings.length ? (
                  <p className="muted">No audit findings match the selected filters.</p>
                ) : (
                  <div className="report-table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>CODE</th>
                          <th>FINDING</th>
                          <th>SEVERITY</th>
                          <th>STATUS</th>
                          <th>OWNER</th>
                          <th>RECOMMENDATION</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredFindings.map((f) => (
                          <tr key={f.id}>
                            <td className="mono-cell">{f.findingCode}</td>
                            <td>
                              <b>{f.title}</b>
                              {f.description && <small>{f.description}</small>}
                              {f.criteria && <small>Criteria: {f.criteria}</small>}
                            </td>
                            <td>
                              <span className={`priority ${f.severity.toLowerCase()}`}>
                                {f.severity}
                              </span>
                            </td>
                            <td>
                              <span className={`status ${f.status.toLowerCase()}`}>
                                {f.status.replaceAll("_", " ")}
                              </span>
                            </td>
                            <td>{f.owner}</td>
                            <td>{f.recommendation || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {includeFollowUps && (
                <section className="report-block">
                  <div className="report-block-head">
                    <FileText size={16} />
                    <h4>3. Remediation Follow-Up Actions</h4>
                  </div>
                  {!report.followUps.length ? (
                    <p className="muted">No remediation follow-up actions recorded.</p>
                  ) : (
                    <div className="report-table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>CODE</th>
                            <th>REMEDIATION ACTION</th>
                            <th>OWNER</th>
                            <th>DUE DATE</th>
                            <th>STATUS</th>
                            <th>VERIFICATION</th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.followUps.map((u) => (
                            <tr key={u.id}>
                              <td className="mono-cell">{u.actionCode || `FUP-${u.id}`}</td>
                              <td>
                                <b>{u.actionTitle}</b>
                                {u.managementResponse && (
                                  <small>Response: {u.managementResponse}</small>
                                )}
                              </td>
                              <td>{u.actionOwner}</td>
                              <td className="tabular-nums">{u.dueDate || "—"}</td>
                              <td>
                                <span className={`status ${u.status.toLowerCase()}`}>
                                  {u.status.replaceAll("_", " ")}
                                </span>
                              </td>
                              <td>{u.verificationStatus}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}
              {boardSubmission && (
                <section className="report-signoff-grid" aria-label="Formal board submission sign-off">
                  <div className="report-signoff-box">
                    <small>Prepared By · Internal Audit</small>
                    <b>{report.generatedBy}</b>
                    <div className="report-signoff-line">Signature &amp; Date: _______________________</div>
                  </div>
                  <div className="report-signoff-box">
                    <small>Reviewed By · Chief Audit Executive</small>
                    <b>Internal Audit Assurance Lead</b>
                    <div className="report-signoff-line">Signature &amp; Date: _______________________</div>
                  </div>
                  <div className="report-signoff-box">
                    <small>Tabled For · Governance Approval</small>
                    <b>{boardCycle.trim() || "Board Audit & Risk Committee"}</b>
                    <div className="report-signoff-line">Chair Endorsement: _____________________</div>
                  </div>
                </section>
              )}
            </article>
          ) : null}
        </div>

        <div className="report-modal-foot no-print">
          <button type="button" className="secondary" onClick={onClose}>
            Close
          </button>
          <div className="report-export-actions">
            <button type="button" className="secondary" onClick={exportCsv} disabled={!report}>
              <FileSpreadsheet size={15} /> Export CSV
            </button>
            <button type="button" className="secondary" onClick={exportMarkdown} disabled={!report}>
              <FileText size={15} /> Export Markdown
            </button>
            <button type="button" className="secondary" onClick={exportHtml} disabled={!report}>
              <FileCode2 size={15} /> Export HTML <Download size={14} />
            </button>
            <button
              type="button"
              className="secondary ia-intro-obj-pdf-btn"
              onClick={exportAiIntroObjectivesOnlyPdf}
              disabled={!report}
            >
              <Download size={15} /> Intro &amp; Objectives PDF
            </button>
            <button
              type="button"
              className="primary ia-prelim-pdf-btn"
              onClick={exportAiPreliminaryReportPdf}
              disabled={!report}
            >
              <Download size={15} /> Export AI Preliminary Report PDF
            </button>
            <button type="button" className="primary" onClick={exportBoardPdf} disabled={!report}>
              <Printer size={15} /> Export Board PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
