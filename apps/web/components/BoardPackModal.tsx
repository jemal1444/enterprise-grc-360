"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { AlertTriangle, CheckCircle2, FileDown, FileSpreadsheet, Printer, ShieldCheck, X } from "lucide-react";
import SlaBadge, { computeSlaCountdown } from "@/components/SlaBadge";
import { refreshClientSession } from "@/lib/client-session";
import { buildExecutiveSummaryPdfBytes, type ExecutivePdfSection } from "@/lib/executive-summary-pdf";
import { buildXlsxWorkbook, triggerDownload } from "@/lib/risk-export";

interface BoardPackPayload {
  generatedAt: string;
  asOfDate: string;
  summary: {
    totalRisks: number;
    criticalHighRisks: number;
    baselineControls: number;
    totalRiskWeight: number;
    weightedCoveragePct: number;
    traceabilityLinks: number;
    openFindings: number;
    nbeReadinessPct: number;
    nbeGapsCount: number;
    shariahRulingsCount: number;
    purificationPendingEtb: number;
    purificationTotalEtb: number;
    pendingApprovals: number;
    overdueSlaCount: number;
  };
  domainScores: Array<{
    code: string;
    name: string;
    controlCount: number;
    totalRiskWeight: number;
    approvedRiskWeight: number;
    avgRiskWeight: number;
    weightedCoveragePct: number;
  }>;
  topRisks: Array<{
    risk_code: string;
    title: string;
    category: string;
    owner: string;
    status: string;
    treatment: string;
    inherentScore: number;
    residualScore: number;
    linkedControlsCount: number;
    linkedControlWeightTotal: number;
    remediationTarget: string;
  }>;
  openFindings: Array<{
    finding_code: string;
    title: string;
    severity: string;
    status: string;
    owner: string;
    dueDate: string;
  }>;
  nbeGaps: Array<{
    clause_ref: string;
    directive_name: string;
    category: string;
    compliance_status: string;
    gap_classification: string;
    attestation_status: string;
  }>;
  shariahSummary: Array<{
    ruling_code: string;
    title: string;
    contract_type: string;
    aaoifi_ref: string;
    status: string;
    effective_date: string;
  }>;
  pendingApprovals: Array<{
    entity_type: string;
    entity_code: string;
    entity_title: string;
    action_summary: string;
    maker_username: string;
    due_date: string;
  }>;
  cyberLandscapeSummary?: {
    totalCapabilities: number;
    overallCoveragePct: number;
    overallMaturity: number;
    implementedCount: number;
    atRiskCount: number;
    pillars: Array<{
      id: string;
      name: string;
      count: number;
      avgCoveragePct: number;
      avgMaturity: number;
      atRiskCount: number;
    }>;
    priorityGaps: Array<{
      code: string;
      name: string;
      subdomain: string;
      status: string;
      coveragePct: number;
      owner: string;
      targetDate: string;
    }>;
  };
  itGrcSummary?: {
    criticalVulnsOpen: number;
    socAlertsActive: number;
    overdueFirewallRules: number;
    bcpOverdueCount: number;
    avgFrameworkCompliancePct: number;
    avgUptimePct: number;
  };
}

interface BoardPackModalProps {
  open: boolean;
  onClose: () => void;
  apiBase: string;
  accessToken: string;
  onNotify?: (msg: string) => void;
}

interface BoardEvidenceRow {
  id: number;
  reqCode: string;
  controlCode: string;
  title: string;
  framework: string;
  owner: string;
  dueDate: string;
  status: string;
}

interface BoardPackSections {
  domains: boolean;
  risks: boolean;
  workload: boolean;
  findings: boolean;
  evidence: boolean;
  nbeShariah: boolean;
  cyberIt: boolean;
  approvals: boolean;
}

const BOARD_SECTIONS_STORAGE_KEY = "grc_board_pack_sections_v1";
const DEFAULT_BOARD_SECTIONS: BoardPackSections = {
  domains: true,
  risks: true,
  workload: true,
  findings: true,
  evidence: true,
  nbeShariah: true,
  cyberIt: true,
  approvals: true,
};

export default function BoardPackModal({
  open,
  onClose,
  apiBase,
  accessToken,
  onNotify,
}: BoardPackModalProps) {
  const [data, setData] = useState<BoardPackPayload | null>(null);
  const [evidenceItems, setEvidenceItems] = useState<BoardEvidenceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [sections, setSections] = useState<BoardPackSections>(() => {
    if (typeof window === "undefined") return DEFAULT_BOARD_SECTIONS;
    try {
      const saved = window.localStorage.getItem(BOARD_SECTIONS_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_BOARD_SECTIONS, ...JSON.parse(saved) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_BOARD_SECTIONS;
  });

  const updateSections = (next: BoardPackSections) => {
    setSections(next);
    try {
      window.localStorage.setItem(BOARD_SECTIONS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const loadPack = useCallback(async () => {
    setLoading(true);
    try {
      const fetchAll = (bearer: string) =>
        Promise.all([
          fetch(`${apiBase}/board-pack`, {
            headers: bearer ? { Authorization: `Bearer ${bearer}` } : {},
          }),
          fetch(`${apiBase}/it-grc/evidence-requests`, {
            headers: bearer ? { Authorization: `Bearer ${bearer}` } : {},
          }),
        ]);
      let [res, evRes] = await fetchAll(accessToken);
      if (res.status === 401 || evRes.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          [res, evRes] = await fetchAll(refreshed.accessToken);
        }
      }
      if (res.ok) {
        setData((await res.json()) as BoardPackPayload);
      }
      if (evRes.ok) {
        const evJson = await evRes.json().catch(() => null);
        setEvidenceItems(Array.isArray(evJson?.items) ? evJson.items : []);
      }
    } finally {
      setLoading(false);
    }
  }, [apiBase, accessToken]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      void loadPack();
    }, 0);
    return () => clearTimeout(t);
  }, [open, loadPack]);

  const ownerWorkloadRows = useMemo(() => {
    if (!data) return [];
    const map = new Map<string, { owner: string; risks: number; findings: number; overdue: number }>();
    for (const r of data.topRisks) {
      const owner = r.owner || "Unassigned";
      const cur = map.get(owner) ?? { owner, risks: 0, findings: 0, overdue: 0 };
      cur.risks += 1;
      if (computeSlaCountdown(r.remediationTarget, r.status).tone === "overdue") cur.overdue += 1;
      map.set(owner, cur);
    }
    for (const f of data.openFindings) {
      const owner = f.owner || "Unassigned";
      const cur = map.get(owner) ?? { owner, risks: 0, findings: 0, overdue: 0 };
      cur.findings += 1;
      if (computeSlaCountdown(f.dueDate, f.status).tone === "overdue") cur.overdue += 1;
      map.set(owner, cur);
    }
    return Array.from(map.values())
      .sort((a, b) => b.overdue - a.overdue || b.risks + b.findings - (a.risks + a.findings))
      .slice(0, 8);
  }, [data]);

  const evidenceStats = useMemo(() => {
    const total = evidenceItems.length;
    const accepted = evidenceItems.filter((e) => String(e.status).toUpperCase() === "ACCEPTED").length;
    const overdue = evidenceItems.filter((e) => {
      const st = String(e.status).toUpperCase();
      if (st === "ACCEPTED") return false;
      return st === "OVERDUE" || st === "REJECTED" || computeSlaCountdown(e.dueDate, st === "SUBMITTED" ? "IN_PROGRESS" : "OPEN").tone === "overdue";
    }).length;
    const expiring = evidenceItems.filter((e) => {
      const st = String(e.status).toUpperCase();
      if (st === "ACCEPTED" || st === "OVERDUE" || st === "REJECTED") return false;
      const sla = computeSlaCountdown(e.dueDate, st === "SUBMITTED" ? "IN_PROGRESS" : "OPEN");
      return sla.daysDiff !== null && sla.daysDiff >= 0 && sla.daysDiff <= 14;
    }).length;
    return {
      total,
      accepted,
      overdue,
      expiring,
      readinessPct: total > 0 ? Math.round((accepted / total) * 100) : 0,
    };
  }, [evidenceItems]);

  const selectedSectionCount = Object.values(sections).filter(Boolean).length;

  const handleExportExcel = () => {
    if (!data) return;
    const s = data.summary;
    const sheets: Parameters<typeof buildXlsxWorkbook>[0] = [
      {
        name: "Executive KPIs",
        colWidths: [34, 20, 44],
        rows: [
          [{ value: "Enterprise GRC 360 — Custom Board Pack", style: 2 }, "", ""],
          [{ value: "Metric", style: 1 }, { value: "Value", style: 1 }, { value: "Context", style: 1 }],
          ["As of Date", data.asOfDate, "Snapshot timestamp: " + data.generatedAt],
          ["Included Sections", `${selectedSectionCount} of 8`, "Customized via Board Pack section toggles"],
          ["Total Enterprise Risks", s.totalRisks, `${s.criticalHighRisks} Critical/High residual (>=12)`],
          ["Baseline Controls", s.baselineControls, `Total Risk Weight: ${s.totalRiskWeight}`],
          ["Weighted Control Coverage (%)", `${s.weightedCoveragePct}%`, "Approved framework-mapped risk weight"],
          ["Evidence Readiness (%)", `${evidenceStats.readinessPct}%`, `${evidenceStats.overdue} overdue · ${evidenceStats.expiring} expiring <=14d`],
          ["Open Audit Findings", s.openFindings, "Unverified/open assurance findings"],
          ["NBE Readiness (%)", `${s.nbeReadinessPct}%`, `${s.nbeGapsCount} non-compliant/partial gaps`],
          ["Shariah Rulings Tracked", s.shariahRulingsCount, `Pending purification ETB ${s.purificationPendingEtb.toLocaleString()}`],
          ["Pending Maker/Checker Approvals", s.pendingApprovals, "Awaiting independent Checker sign-off"],
          ["Overdue SLA Items", s.overdueSlaCount, "Across follow-ups, work items & approvals"],
        ],
      },
    ];

    if (sections.domains) {
      sheets.push({
        name: "Domain Risk Scores",
        colWidths: [10, 34, 14, 18, 18, 16, 18],
        rows: [
          [
            { value: "Code", style: 1 },
            { value: "Domain", style: 1 },
            { value: "Controls", style: 1 },
            { value: "Total Risk Wt", style: 1 },
            { value: "Approved Wt", style: 1 },
            { value: "Avg Wt (1-10)", style: 1 },
            { value: "Weighted Cov %", style: 1 },
          ],
          ...data.domainScores.map((d) => [
            d.code,
            d.name,
            d.controlCount,
            d.totalRiskWeight,
            d.approvedRiskWeight,
            d.avgRiskWeight,
            d.weightedCoveragePct,
          ]),
        ],
      });
    }

    if (sections.risks) {
      sheets.push({
        name: "Top Risks & Controls",
        colWidths: [14, 38, 16, 20, 14, 14, 14, 16, 18, 16],
        rows: [
          [
            { value: "Code", style: 1 },
            { value: "Risk Title", style: 1 },
            { value: "Category", style: 1 },
            { value: "Owner", style: 1 },
            { value: "Status", style: 1 },
            { value: "Inherent", style: 1 },
            { value: "Residual", style: 1 },
            { value: "Linked Ctrls", style: 1 },
            { value: "Mitigating Wt", style: 1 },
            { value: "Target Date", style: 1 },
          ],
          ...data.topRisks.map((r) => [
            r.risk_code,
            r.title,
            r.category,
            r.owner,
            r.status,
            r.inherentScore,
            r.residualScore,
            r.linkedControlsCount,
            r.linkedControlWeightTotal,
            r.remediationTarget,
          ]),
        ],
      });
    }

    if (sections.workload) {
      sheets.push({
        name: "Owner Workload",
        colWidths: [28, 14, 14, 14, 16],
        rows: [
          [
            { value: "Owner", style: 1 },
            { value: "Top Risks", style: 1 },
            { value: "Findings", style: 1 },
            { value: "Total Load", style: 1 },
            { value: "Overdue SLA", style: 1 },
          ],
          ...ownerWorkloadRows.map((o) => [
            o.owner,
            o.risks,
            o.findings,
            o.risks + o.findings,
            o.overdue,
          ]),
        ],
      });
    }

    if (sections.findings) {
      sheets.push({
        name: "Open Audit Findings",
        colWidths: [16, 44, 14, 14, 22, 16],
        rows: [
          [
            { value: "Code", style: 1 },
            { value: "Finding Title", style: 1 },
            { value: "Severity", style: 1 },
            { value: "Status", style: 1 },
            { value: "Owner", style: 1 },
            { value: "Due Date", style: 1 },
          ],
          ...data.openFindings.map((f) => [
            f.finding_code,
            f.title,
            f.severity,
            f.status,
            f.owner,
            f.dueDate,
          ]),
        ],
      });
    }

    if (sections.evidence) {
      sheets.push({
        name: "Evidence Vault",
        colWidths: [16, 16, 36, 20, 22, 14, 14],
        rows: [
          [
            { value: "Req Code", style: 1 },
            { value: "Control", style: 1 },
            { value: "Title", style: 1 },
            { value: "Framework", style: 1 },
            { value: "Owner", style: 1 },
            { value: "Due Date", style: 1 },
            { value: "Status", style: 1 },
          ],
          ...evidenceItems.map((e) => [
            e.reqCode,
            e.controlCode,
            e.title,
            e.framework,
            e.owner,
            e.dueDate,
            e.status,
          ]),
        ],
      });
    }

    if (sections.nbeShariah) {
      sheets.push({
        name: "NBE Gaps",
        colWidths: [16, 34, 20, 20, 16, 16],
        rows: [
          [
            { value: "Clause", style: 1 },
            { value: "Directive", style: 1 },
            { value: "Category", style: 1 },
            { value: "Status", style: 1 },
            { value: "Gap Severity", style: 1 },
            { value: "Attestation", style: 1 },
          ],
          ...data.nbeGaps.map((g) => [
            g.clause_ref,
            g.directive_name,
            g.category,
            g.compliance_status,
            g.gap_classification,
            g.attestation_status,
          ]),
        ],
      });
    }

    if (sections.approvals || sections.nbeShariah) {
      sheets.push({
        name: "Shariah & Approvals",
        colWidths: [16, 38, 18, 18, 16, 16],
        rows: [
          [
            { value: "Ref Code", style: 1 },
            { value: "Title / Action", style: 1 },
            { value: "Type", style: 1 },
            { value: "Standard / Maker", style: 1 },
            { value: "Status", style: 1 },
            { value: "Date", style: 1 },
          ],
          ...(sections.nbeShariah
            ? data.shariahSummary.map((sh) => [
                sh.ruling_code,
                sh.title,
                `Shariah (${sh.contract_type})`,
                sh.aaoifi_ref,
                sh.status,
                sh.effective_date,
              ])
            : []),
          ...(sections.approvals
            ? data.pendingApprovals.map((ap) => [
                ap.entity_code,
                ap.action_summary,
                `Approval (${ap.entity_type})`,
                ap.maker_username,
                "PENDING",
                ap.due_date,
              ])
            : []),
        ],
      });
    }

    const bytes = buildXlsxWorkbook(sheets);
    triggerDownload(
      new Blob([bytes.buffer as ArrayBuffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
      `enterprise-grc-board-pack-${data.asOfDate}.xlsx`
    );
    onNotify?.(`Custom Board Pack exported (${sheets.length} sheet${sheets.length === 1 ? "" : "s"}).`);
  };

  const handleExportExecutivePdf = () => {
    if (!data) return;
    const s = data.summary;
    const pdfSections: ExecutivePdfSection[] = [];

    pdfSections.push({
      title: "Executive Summary Snapshot",
      accent: "blue",
      lines: [
        `Baseline Controls: ${s.baselineControls} (total risk weight ${s.totalRiskWeight}; weighted coverage ${s.weightedCoveragePct}%).`,
        `Enterprise Risks: ${s.totalRisks} total with ${s.criticalHighRisks} Critical/High residual risks (>=12).`,
        `Regulatory Readiness: NBE readiness at ${s.nbeReadinessPct}% (${s.nbeGapsCount} gap item(s) tracked).`,
        `Assurance & Evidence: ${s.openFindings} open audit finding(s), ${evidenceStats.readinessPct}% evidence readiness (${evidenceStats.overdue} overdue, ${evidenceStats.expiring} expiring <=14d).`,
        `Governance Queue: ${s.pendingApprovals} pending Maker/Checker approval(s) and ${s.overdueSlaCount} overdue SLA item(s).`,
      ],
    });

    if (sections.domains && data.domainScores.length > 0) {
      pdfSections.push({
        title: `Weighted Control Scoring by Domain (${data.domainScores.length})`,
        accent: "emerald",
        lines: data.domainScores.map(
          (d) =>
            `${d.code} - ${d.name}: ${d.controlCount} ctrl(s), ${d.approvedRiskWeight}/${d.totalRiskWeight} approved wt (${d.weightedCoveragePct}% coverage)`
        ),
      });
    }

    if (sections.risks && data.topRisks.length > 0) {
      pdfSections.push({
        title: `Top Enterprise Risks (${Math.min(10, data.topRisks.length)})`,
        accent: "red",
        lines: data.topRisks.slice(0, 10).map(
          (r) =>
            `[${r.risk_code}] ${r.title} | Residual ${r.residualScore} (Inherent ${r.inherentScore}) | Owner: ${r.owner} | Ctrls: ${r.linkedControlsCount} | Target: ${r.remediationTarget}`
        ),
      });
    }

    if (sections.workload && ownerWorkloadRows.length > 0) {
      pdfSections.push({
        title: "Owner Workload & SLA Concentration",
        accent: "amber",
        lines: ownerWorkloadRows.map(
          (o) =>
            `${o.owner}: ${o.risks} risk(s), ${o.findings} finding(s), ${o.overdue} overdue SLA item(s)`
        ),
      });
    }

    if (sections.findings && data.openFindings.length > 0) {
      pdfSections.push({
        title: `Open Audit Findings (${data.openFindings.length})`,
        accent: "red",
        lines: data.openFindings.slice(0, 12).map(
          (f) => `[${f.finding_code}] ${f.title} | ${f.severity} | ${f.status} | Owner: ${f.owner} | Due: ${f.dueDate}`
        ),
      });
    }

    if (sections.evidence && evidenceItems.length > 0) {
      pdfSections.push({
        title: `Evidence Readiness & Expiry Vault (${evidenceStats.readinessPct}% verified)`,
        accent: "emerald",
        lines: evidenceItems.slice(0, 10).map(
          (e) => `[${e.reqCode}] ${e.controlCode} - ${e.title} | ${e.status} | Owner: ${e.owner} | Due: ${e.dueDate}`
        ),
      });
    }

    if (sections.nbeShariah) {
      pdfSections.push({
        title: `NBE Regulatory Gaps (${data.nbeGaps.length}) & Shariah Oversight`,
        accent: "blue",
        lines: [
          `NBE Overall Readiness: ${s.nbeReadinessPct}% | SSB Rulings Tracked: ${s.shariahRulingsCount} | Pending Purification: ETB ${s.purificationPendingEtb.toLocaleString()}.`,
          ...data.nbeGaps.slice(0, 6).map(
            (g) => `[${g.clause_ref}] ${g.directive_name} (${g.category}) - ${g.compliance_status} / ${g.gap_classification}`
          ),
          ...data.shariahSummary.slice(0, 4).map(
            (sh) => `[${sh.ruling_code}] ${sh.title} (${sh.contract_type}) - ${sh.status}`
          ),
        ],
      });
    }

    if (sections.cyberIt && data.cyberLandscapeSummary) {
      const cy = data.cyberLandscapeSummary;
      const it = data.itGrcSummary;
      pdfSections.push({
        title: "Cybersecurity Landscape 2027 & Technology IT GRC 360",
        accent: "blue",
        lines: [
          `Cyber Readiness: ${cy.overallCoveragePct}% | Avg Maturity: ${cy.overallMaturity}/5 | Implemented: ${cy.implementedCount}/${cy.totalCapabilities} | At-Risk: ${cy.atRiskCount}.`,
          `IT GRC 360: Avg Framework Compliance ${it?.avgFrameworkCompliancePct ?? 0}% | Open High/Crit Vulns: ${it?.criticalVulnsOpen ?? 0} | Active SOC Alerts: ${it?.socAlertsActive ?? 0} | Uptime: ${it?.avgUptimePct ?? 99.9}%.`,
          ...cy.pillars.map(
            (p) => `${p.name}: ${p.avgCoveragePct}% avg coverage, maturity ${p.avgMaturity}/5 (${p.atRiskCount} at risk)`
          ),
        ],
      });
    }

    if (sections.approvals && data.pendingApprovals.length > 0) {
      pdfSections.push({
        title: `Pending Maker/Checker Approvals (${data.pendingApprovals.length})`,
        accent: "amber",
        lines: data.pendingApprovals.slice(0, 10).map(
          (a) => `[${a.entity_code}] ${a.entity_type} - ${a.action_summary} | Maker: ${a.maker_username} | Due: ${a.due_date}`
        ),
      });
    }

    const pdfBytes = buildExecutiveSummaryPdfBytes({
      brandTitle: "Hijra Bank Technology GRC",
      reportTitle: "Executive Summary Board Report",
      asOfDate: data.asOfDate,
      generatedAt: data.generatedAt,
      selectedSectionsLabel: `${selectedSectionCount} of 8 sections included`,
      kpis: [
        { label: "Total Risks (High/Crit)", value: `${s.totalRisks} (${s.criticalHighRisks})`, sublabel: "Residual score >= 12" },
        { label: "Weighted Coverage", value: `${s.weightedCoveragePct}%`, sublabel: `${s.baselineControls} baseline controls` },
        { label: "NBE Readiness", value: `${s.nbeReadinessPct}%`, sublabel: `${s.nbeGapsCount} gap(s) open` },
        { label: "Overdue SLA Items", value: String(s.overdueSlaCount), sublabel: `${s.pendingApprovals} pending approvals` },
      ],
      sections: pdfSections,
    });

    triggerDownload(
      new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" }),
      `hijra-bank-executive-summary-${data.asOfDate}.pdf`
    );
    onNotify?.("Executive Summary PDF exported.");
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="board-pack-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="cat-report-backdrop"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.5)",
            backdropFilter: "blur(3px)",
            zIndex: 92,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Unified Executive Board Pack"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
            className="cat-report-sheet"
            style={{
              width: "100%",
              maxWidth: 920,
              maxHeight: "90vh",
              background: "#fff",
              borderRadius: 14,
              border: "1px solid #cbd5e1",
              boxShadow: "0 24px 64px rgba(15, 23, 42, 0.25)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {/* Header */}
            <div
              className="cat-report-actions"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                padding: "14px 18px",
                borderBottom: "1px solid #e2e8f0",
                background: "#182e4b",
                color: "#fff",
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <ShieldCheck size={20} />
                <div>
                  <h2 style={{ margin: 0, fontSize: 15, color: "#fff" }}>
                    Executive GRC Board Pack
                  </h2>
                  <small style={{ color: "#cbd5e1" }}>
                    Unified cross-module PDF briefing &amp; 6-sheet Excel workbook
                  </small>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={handleExportExecutivePdf}
                  disabled={!data}
                  title="Download an instant formatted Executive Summary PDF"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 11.5,
                    fontWeight: 700,
                    padding: "6px 12px",
                    borderRadius: 7,
                    border: "1px solid rgba(167,243,208,0.5)",
                    background: "linear-gradient(135deg,#0a4dc2,#059669)",
                    color: "#fff",
                    cursor: "pointer",
                  }}
                >
                  <FileDown size={14} /> Executive PDF
                </button>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  disabled={!data}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 11.5,
                    fontWeight: 700,
                    padding: "6px 12px",
                    borderRadius: 7,
                    border: "1px solid rgba(255,255,255,0.28)",
                    background: "rgba(255,255,255,0.14)",
                    color: "#fff",
                    cursor: "pointer",
                  }}
                >
                  <FileSpreadsheet size={14} /> Export .xlsx ({Math.max(1, selectedSectionCount)} {selectedSectionCount === 1 ? "Section" : "Sections"})
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  disabled={!data}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 11.5,
                    fontWeight: 700,
                    padding: "6px 12px",
                    borderRadius: 7,
                    border: "none",
                    background: "#16a34a",
                    color: "#fff",
                    cursor: "pointer",
                  }}
                >
                  <Printer size={14} /> Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Board Pack"
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "#fff",
                    cursor: "pointer",
                    padding: 4,
                  }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Section toggles + Quick presets */}
            <div
              className="cat-report-actions bp-builder-bar"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                padding: "10px 18px",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                fontSize: 11.5,
              }}
            >
              <div className="bp-preset-bar">
                <span className="bp-count-pill tabular-nums">{selectedSectionCount} / 8 sections included</span>
                <div className="bp-preset-btns">
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => updateSections({ ...DEFAULT_BOARD_SECTIONS })}
                  >
                    All Sections
                  </button>
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() =>
                      updateSections({
                        domains: false,
                        risks: true,
                        workload: true,
                        findings: false,
                        evidence: true,
                        nbeShariah: false,
                        cyberIt: true,
                        approvals: false,
                      })
                    }
                  >
                    Executive Brief
                  </button>
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() =>
                      updateSections({
                        domains: true,
                        risks: false,
                        workload: true,
                        findings: true,
                        evidence: true,
                        nbeShariah: true,
                        cyberIt: false,
                        approvals: true,
                      })
                    }
                  >
                    Audit Focus
                  </button>
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() =>
                      updateSections({
                        domains: false,
                        risks: false,
                        workload: false,
                        findings: false,
                        evidence: false,
                        nbeShariah: false,
                        cyberIt: false,
                        approvals: false,
                      })
                    }
                  >
                    Clear
                  </button>
                </div>
              </div>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                {(
                  [
                    ["domains", "Domain Weights"],
                    ["risks", "Top Risks"],
                    ["workload", "Owner Workload"],
                    ["findings", "Open Findings"],
                    ["evidence", "Evidence Vault"],
                    ["nbeShariah", "NBE & Shariah"],
                    ["cyberIt", "Cyber & IT GRC 360"],
                    ["approvals", "Pending Approvals"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} style={{ display: "inline-flex", alignItems: "center", gap: 5, cursor: "pointer", color: "#334155", fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={sections[key]}
                      onChange={(e) => updateSections({ ...sections, [key]: e.target.checked })}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            {/* Preview body */}
            <div style={{ flex: 1, overflowY: "auto", padding: 18, display: "grid", gap: 16 }}>
              {loading || !data ? (
                <div className="muted" style={{ textAlign: "center", padding: 36 }}>
                  Compiling executive board pack...
                </div>
              ) : (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 10 }}>
                    {[
                      ["Risks (High/Crit)", `${data.summary.totalRisks} (${data.summary.criticalHighRisks})`, "#b91c1c"],
                      ["Weighted Coverage", `${data.summary.weightedCoveragePct}%`, "#0f766e"],
                      ["NBE Readiness", `${data.summary.nbeReadinessPct}%`, "#1d4ed8"],
                      ["Overdue SLA Items", String(data.summary.overdueSlaCount), "#d97706"],
                    ].map(([lbl, val, color]) => (
                      <div key={lbl} style={{ border: "1px solid #e2e8f0", borderRadius: 9, padding: "10px 12px", background: "#f8fafc" }}>
                        <small style={{ color: "#64748b", fontSize: 10, fontWeight: 700, textTransform: "uppercase" }}>{lbl}</small>
                        <div className="tabular-nums" style={{ fontSize: 20, fontWeight: 800, color, marginTop: 2 }}>{val}</div>
                      </div>
                    ))}
                  </div>

                  {sections.domains && (
                    <div>
                      <h3 style={{ margin: "0 0 8px", fontSize: 13, color: "#182e4b" }}>Weighted Control Scoring by Domain</h3>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11.5 }}>
                        <thead>
                          <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                            <th style={{ padding: "6px 8px" }}>Code</th>
                            <th style={{ padding: "6px 8px" }}>Domain</th>
                            <th style={{ padding: "6px 8px" }}>Ctrls</th>
                            <th style={{ padding: "6px 8px" }}>Total Wt</th>
                            <th style={{ padding: "6px 8px" }}>Approved Wt</th>
                            <th style={{ padding: "6px 8px" }}>Weighted Cov.</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.domainScores.map((d) => (
                            <tr key={d.code} style={{ borderBottom: "1px solid #edf1f6" }} className="tabular-nums">
                              <td style={{ padding: "5px 8px", fontWeight: 700 }}>{d.code}</td>
                              <td style={{ padding: "5px 8px" }}>{d.name}</td>
                              <td style={{ padding: "5px 8px" }}>{d.controlCount}</td>
                              <td style={{ padding: "5px 8px" }}>{d.totalRiskWeight}</td>
                              <td style={{ padding: "5px 8px" }}>{d.approvedRiskWeight}</td>
                              <td style={{ padding: "5px 8px", fontWeight: 700, color: "#0f766e" }}>{d.weightedCoveragePct}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {sections.risks && (
                    <div>
                      <h3 style={{ margin: "0 0 8px", fontSize: 13, color: "#182e4b" }}>Top Risks &amp; Mitigating Control Weight</h3>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11.5 }}>
                        <thead>
                          <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                            <th style={{ padding: "6px 8px" }}>Code</th>
                            <th style={{ padding: "6px 8px" }}>Risk Title</th>
                            <th style={{ padding: "6px 8px" }}>Residual</th>
                            <th style={{ padding: "6px 8px" }}>Linked Ctrls</th>
                            <th style={{ padding: "6px 8px" }}>Mitigating Wt</th>
                            <th style={{ padding: "6px 8px" }}>Target</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.topRisks.slice(0, 8).map((r) => (
                            <tr key={r.risk_code} style={{ borderBottom: "1px solid #edf1f6" }} className="tabular-nums">
                              <td style={{ padding: "5px 8px", fontFamily: "monospace", fontWeight: 700 }}>{r.risk_code}</td>
                              <td style={{ padding: "5px 8px" }}>{r.title}</td>
                              <td style={{ padding: "5px 8px", fontWeight: 700, color: r.residualScore >= 12 ? "#b91c1c" : "#182e4b" }}>{r.residualScore}</td>
                              <td style={{ padding: "5px 8px" }}>{r.linkedControlsCount}</td>
                              <td style={{ padding: "5px 8px", color: "#0f766e", fontWeight: 700 }}>{r.linkedControlWeightTotal}</td>
                              <td style={{ padding: "5px 8px" }}>{r.remediationTarget}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {sections.workload && (
                    <div>
                      <h3 style={{ margin: "0 0 8px", fontSize: 13, color: "#182e4b" }}>
                        Owner Workload &amp; SLA Concentration
                      </h3>
                      {ownerWorkloadRows.length === 0 ? (
                        <div className="bp-empty">No assigned owner workload items for this snapshot.</div>
                      ) : (
                        <div style={{ display: "grid", gap: 6 }}>
                          {ownerWorkloadRows.map((o) => {
                            const maxLoad = Math.max(
                              1,
                              ...ownerWorkloadRows.map((row) => row.risks + row.findings)
                            );
                            const total = o.risks + o.findings;
                            return (
                              <div key={o.owner} className="bp-workload-row tabular-nums">
                                <span className="bp-owner-name">{o.owner}</span>
                                <div className="bp-bar-track">
                                  <i
                                    className={o.overdue > 0 ? "bp-bar-fill warn" : "bp-bar-fill"}
                                    style={{ width: `${Math.round((total / maxLoad) * 100)}%` }}
                                  />
                                </div>
                                <span className="bp-load-meta">
                                  {o.risks} risk{o.risks === 1 ? "" : "s"} · {o.findings} finding{o.findings === 1 ? "" : "s"}
                                </span>
                                {o.overdue > 0 ? (
                                  <span className="ev-status-pill overdue">
                                    <AlertTriangle size={10} /> {o.overdue} overdue
                                  </span>
                                ) : (
                                  <span className="ev-status-pill verified">
                                    <CheckCircle2 size={10} /> On track
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {sections.findings && (
                    <div>
                      <h3 style={{ margin: "0 0 8px", fontSize: 13, color: "#182e4b" }}>Open Audit Findings ({data.openFindings.length})</h3>
                      {data.openFindings.length === 0 ? (
                        <div className="bp-empty">All audit findings are currently verified and closed.</div>
                      ) : (
                        <div style={{ display: "grid", gap: 6 }}>
                          {data.openFindings.map((f) => (
                            <div key={f.finding_code} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "6px 10px", border: "1px solid #e2e8f0", borderRadius: 7, fontSize: 11.5 }}>
                              <span><b>{f.finding_code}</b> — {f.title}</span>
                              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#64748b", flexShrink: 0 }}>
                                {f.severity} · {f.owner}
                                <SlaBadge dueDate={f.dueDate} status={f.status} />
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {sections.evidence && (
                    <div>
                      <h3 style={{ margin: "0 0 8px", fontSize: 13, color: "#182e4b" }}>
                        Evidence Readiness &amp; Expiry Snapshot ({evidenceStats.readinessPct}% verified)
                      </h3>
                      {evidenceItems.length === 0 ? (
                        <div className="bp-empty">No quarterly control evidence requests logged yet.</div>
                      ) : (
                        <>
                          <div className="owe-status-bar" style={{ marginBottom: 8 }}>
                            <i className="seg-closed" style={{ width: `${evidenceStats.readinessPct}%` }} />
                            <i className="seg-soon" style={{ width: `${evidenceStats.total ? Math.round((evidenceStats.expiring / evidenceStats.total) * 100) : 0}%` }} />
                            <i className="seg-overdue" style={{ width: `${evidenceStats.total ? Math.round((evidenceStats.overdue / evidenceStats.total) * 100) : 0}%` }} />
                          </div>
                          <div style={{ display: "grid", gap: 5 }}>
                            {evidenceItems.slice(0, 6).map((e) => (
                              <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, fontSize: 11.5, padding: "5px 9px", border: "1px solid #e2e8f0", borderRadius: 6 }}>
                                <span><b>{e.reqCode}</b> ({e.controlCode}) — {e.title}</span>
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 7, flexShrink: 0 }}>
                                  <small style={{ color: "#64748b" }}>{e.owner}</small>
                                  <SlaBadge
                                    dueDate={e.dueDate}
                                    status={e.status === "ACCEPTED" ? "VERIFIED" : e.status === "SUBMITTED" ? "IN_PROGRESS" : "OPEN"}
                                  />
                                </span>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {sections.nbeShariah && (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 10 }}>
                        <b style={{ fontSize: 12, color: "#182e4b" }}>NBE Regulatory Gaps ({data.nbeGaps.length})</b>
                        <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                          Overall readiness: <b>{data.summary.nbeReadinessPct}%</b>
                        </div>
                        {data.nbeGaps.slice(0, 5).map((g) => (
                          <div key={g.clause_ref} style={{ fontSize: 11, marginTop: 5 }}>
                            <b>{g.clause_ref}</b> · {g.directive_name} ({g.compliance_status})
                          </div>
                        ))}
                      </div>
                      <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 10 }}>
                        <b style={{ fontSize: 12, color: "#182e4b" }}>Shariah Oversight Summary</b>
                        <div className="muted tabular-nums" style={{ fontSize: 11, marginTop: 4 }}>
                          <b>{data.summary.shariahRulingsCount}</b> SSB rulings · Pending purification: <b>ETB {data.summary.purificationPendingEtb.toLocaleString()}</b>
                        </div>
                        {data.shariahSummary.slice(0, 5).map((sh) => (
                          <div key={sh.ruling_code} style={{ fontSize: 11, marginTop: 5 }}>
                            <b>{sh.ruling_code}</b> · {sh.title} ({sh.status})
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {sections.cyberIt && data.cyberLandscapeSummary && (
                    <div style={{ display: "grid", gap: 10 }}>
                      <h3 style={{ margin: 0, fontSize: 13, color: "#182e4b" }}>
                        Cybersecurity Landscape 2027 &amp; Technology IT GRC 360
                      </h3>
                      <div
                        className="tabular-nums"
                        style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8 }}
                      >
                        <div style={{ border: "1px solid #fde68a", background: "#fffbeb", borderRadius: 8, padding: "8px 10px" }}>
                          <small style={{ color: "#92400e", fontSize: 9.5, fontWeight: 700, textTransform: "uppercase" }}>Cyber Readiness</small>
                          <div style={{ fontSize: 17, fontWeight: 800, color: "#b45309" }}>{data.cyberLandscapeSummary.overallCoveragePct}%</div>
                          <span style={{ fontSize: 10, color: "#78350f" }}>Maturity {data.cyberLandscapeSummary.overallMaturity} / 5</span>
                        </div>
                        <div style={{ border: "1px solid #fecaca", background: "#fef2f2", borderRadius: 8, padding: "8px 10px" }}>
                          <small style={{ color: "#991b1b", fontSize: 9.5, fontWeight: 700, textTransform: "uppercase" }}>At-Risk Capabilities</small>
                          <div style={{ fontSize: 17, fontWeight: 800, color: "#b91c1c" }}>{data.cyberLandscapeSummary.atRiskCount}</div>
                          <span style={{ fontSize: 10, color: "#7f1d1d" }}>{data.cyberLandscapeSummary.implementedCount}/{data.cyberLandscapeSummary.totalCapabilities} implemented</span>
                        </div>
                        <div style={{ border: "1px solid #bfdbfe", background: "#eff6ff", borderRadius: 8, padding: "8px 10px" }}>
                          <small style={{ color: "#1e3a8a", fontSize: 9.5, fontWeight: 700, textTransform: "uppercase" }}>IT Framework Avg</small>
                          <div style={{ fontSize: 17, fontWeight: 800, color: "#1d4ed8" }}>{data.itGrcSummary?.avgFrameworkCompliancePct ?? 0}%</div>
                          <span style={{ fontSize: 10, color: "#1e40af" }}>{data.itGrcSummary?.criticalVulnsOpen ?? 0} high/crit vulns</span>
                        </div>
                        <div style={{ border: "1px solid #bbf7d0", background: "#f0fdf4", borderRadius: 8, padding: "8px 10px" }}>
                          <small style={{ color: "#166534", fontSize: 9.5, fontWeight: 700, textTransform: "uppercase" }}>Resilience Uptime</small>
                          <div style={{ fontSize: 17, fontWeight: 800, color: "#15803d" }}>{data.itGrcSummary?.avgUptimePct ?? 99.9}%</div>
                          <span style={{ fontSize: 10, color: "#14532d" }}>{data.itGrcSummary?.socAlertsActive ?? 0} active SOC alerts</span>
                        </div>
                      </div>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11.5 }}>
                        <thead>
                          <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                            <th style={{ padding: "5px 8px" }}>Pillar</th>
                            <th style={{ padding: "5px 8px" }}>Capabilities</th>
                            <th style={{ padding: "5px 8px" }}>Avg Coverage</th>
                            <th style={{ padding: "5px 8px" }}>Avg Maturity</th>
                            <th style={{ padding: "5px 8px" }}>At Risk</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.cyberLandscapeSummary.pillars.map((p) => (
                            <tr key={p.id} style={{ borderBottom: "1px solid #edf1f6" }} className="tabular-nums">
                              <td style={{ padding: "5px 8px", fontWeight: 700 }}>{p.name}</td>
                              <td style={{ padding: "5px 8px" }}>{p.count}</td>
                              <td style={{ padding: "5px 8px", color: "#0f766e", fontWeight: 700 }}>{p.avgCoveragePct}%</td>
                              <td style={{ padding: "5px 8px" }}>{p.avgMaturity} / 5</td>
                              <td style={{ padding: "5px 8px", color: p.atRiskCount > 0 ? "#b91c1c" : "#475569", fontWeight: 700 }}>{p.atRiskCount}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {sections.approvals && data.pendingApprovals.length > 0 && (
                    <div>
                      <h3 style={{ margin: "0 0 8px", fontSize: 13, color: "#182e4b" }}>Pending Maker/Checker Approvals ({data.pendingApprovals.length})</h3>
                      <div style={{ display: "grid", gap: 5 }}>
                        {data.pendingApprovals.map((a, idx) => (
                          <div key={`${a.entity_code}-${idx}`} style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, padding: "5px 9px", border: "1px solid #fde68a", background: "#fffbeb", borderRadius: 6 }}>
                            <span><b>{a.entity_code}</b> ({a.entity_type}) — {a.action_summary}</span>
                            <span style={{ color: "#92400e" }}>Maker: {a.maker_username} · Due {a.due_date}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
