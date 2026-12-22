"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileCheck2,
  Layers,
  Plus,
  RotateCcw,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { motion } from "motion/react";
import {
  AI_APPROVAL_GATES_SEED,
  AI_AUP_POLICY_META,
  AI_OVERSIGHT_BODIES_SEED,
  AI_PLATFORM_CLASSIFICATIONS_SEED,
  AI_RACI_MATRIX_SEED,
  AUP_ATTESTATION_UNITS_SEED,
  AUP_RULES_SEED,
  ETHICAL_AI_PRINCIPLES_SEED,
  type AiAccountabilityGate,
  type AiAupRule,
  type AiOversightBody,
  type AiPlatformClassification,
  type AiRaciRow,
  type AupAttestationUnit,
  type AupPlatformScope,
  type AupTier,
  type EthicalAiPrinciple,
  type PolicyRuleStatus,
} from "@/lib/ai-aup-governance-seed";

const EASE = [0.16, 1, 0.3, 1] as const;

type GovernanceTab = "OVERSIGHT" | "ETHICS" | "RACI" | "GATES";

interface AiGovernanceFrameworkDashboardProps {
  controlStatusByRef: Map<string, { result: string; comment: string }>;
  canEdit: boolean;
  onOpenAcceptableUse: () => void;
  onOpenClauseMapping: () => void;
  onJumpToFinding: (findingCode: string) => void;
  onNotify: (msg: string) => void;
}

export function AiGovernanceFrameworkDashboard({
  controlStatusByRef,
  canEdit,
  onOpenAcceptableUse,
  onOpenClauseMapping,
  onJumpToFinding,
  onNotify,
}: AiGovernanceFrameworkDashboardProps) {
  const [activeTab, setActiveTab] = useState<GovernanceTab>("OVERSIGHT");
  const [oversightBodies, setOversightBodies] =
    useState<AiOversightBody[]>(AI_OVERSIGHT_BODIES_SEED);
  const [principles, setPrinciples] = useState<EthicalAiPrinciple[]>(ETHICAL_AI_PRINCIPLES_SEED);
  const [raciRows, setRaciRows] = useState<AiRaciRow[]>(AI_RACI_MATRIX_SEED);
  const [gates, setGates] = useState<AiAccountabilityGate[]>(AI_APPROVAL_GATES_SEED);

  const metrics = useMemo(() => {
    const operationalBodies = oversightBodies.filter((b) => b.status === "OPERATIONAL").length;
    const enforcedPrinciples = principles.filter((p) => p.maturityStatus === "ENFORCED").length;
    const partialPrinciples = principles.filter((p) => p.maturityStatus === "PARTIAL").length;
    const assignedRaci = raciRows.filter((r) => r.assignmentStatus === "ASSIGNED").length;
    const operationalGates = gates.filter((g) => g.gateStatus === "PILOT" || g.gateStatus === "DESIGNED").length;
    return {
      operationalBodies,
      totalBodies: oversightBodies.length,
      enforcedPrinciples,
      partialPrinciples,
      totalPrinciples: principles.length,
      assignedRaci,
      totalRaci: raciRows.length,
      operationalGates,
      totalGates: gates.length,
    };
  }, [oversightBodies, principles, raciRows, gates]);

  function exportGovernanceCsv() {
    const escapeCsv = (val: string) => `"${val.replaceAll('"', '""')}"`;
    const headers = [
      "Category",
      "Identifier",
      "Title / Domain",
      "ISO/IEC 42001 Clause",
      "Status",
      "Accountable Owner / Chair",
      "Linked Finding",
    ];
    const lines = [
      headers.map(escapeCsv).join(","),
      ...oversightBodies.map((b) =>
        ["Oversight Body", b.id, b.name, b.isoClause, b.status, b.chair, b.linkedFinding]
          .map(escapeCsv)
          .join(",")
      ),
      ...principles.map((p) =>
        [
          "Ethical Principle",
          p.code,
          p.title,
          p.isoRef,
          p.maturityStatus,
          p.owner,
          p.linkedControls.join("; "),
        ]
          .map(escapeCsv)
          .join(",")
      ),
      ...raciRows.map((r) =>
        [
          "RACI Domain",
          r.id,
          r.domain,
          r.isoClause,
          r.assignmentStatus,
          "Cross-Functional RACI",
          r.linkedFinding,
        ]
          .map(escapeCsv)
          .join(",")
      ),
      ...gates.map((g) =>
        [
          "Approval Gate",
          g.gateCode,
          g.stageName,
          g.isoRef,
          g.gateStatus,
          g.approvers,
          g.linkedFindings.join("; "),
        ]
          .map(escapeCsv)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "iso-42001-ai-governance-framework-register.csv";
    link.click();
    URL.revokeObjectURL(url);
    onNotify("Exported ISO/IEC 42001 AI Governance Framework register (.csv)");
  }

  return (
    <div className="ia-is-dossier">
      <div className="ia-header-bar no-print">
        <div>
          <div className="eyebrow">ISO/IEC 42001:2023 · INTERNAL AUDIT GOVERNANCE TRACKING</div>
          <h2>AI Governance Framework Dashboard</h2>
          <p>
            Track enterprise AI oversight bodies, ethical AI principles, cross-functional RACI roles &amp;
            responsibilities, and pre-use accountability gates under ISO/IEC 42001 and NBE directives.
          </p>
        </div>
        <div className="ia-header-actions">
          <button type="button" className="secondary" onClick={onOpenAcceptableUse}>
            <FileCheck2 size={15} /> Acceptable-Use Policy
          </button>
          <button type="button" className="secondary" onClick={onOpenClauseMapping}>
            <Layers size={15} /> ISO 42001 Clause Mapping
          </button>
          <button type="button" className="primary ia-navy-btn" onClick={exportGovernanceCsv}>
            <Download size={15} /> Export Framework CSV
          </button>
        </div>
      </div>

      <div className="ia-iso-kpi-strip">
        <div className="ia-iso-kpi-cell">
          <span>Oversight Committees Operational</span>
          <b className="tabular-nums">
            {metrics.operationalBodies} / {metrics.totalBodies}
          </b>
          <small>ISO/IEC 42001 Cl. 5.1, 5.2, 9.3</small>
        </div>
        <div className="ia-iso-kpi-cell">
          <span>Ethical AI Principles (Enforced / Partial)</span>
          <b className="tabular-nums">
            {metrics.enforcedPrinciples} Enforced · {metrics.partialPrinciples} Partial
          </b>
          <small>ISO/IEC 42001 Annex A.5 &amp; IFB Shariah</small>
        </div>
        <div className="ia-iso-kpi-cell">
          <span>RACI Accountability Domains Assigned</span>
          <b className="tabular-nums">
            {metrics.assignedRaci} / {metrics.totalRaci}
          </b>
          <small>ISO/IEC 42001 Cl. 5.3 · Annex A.3.2</small>
        </div>
        <div className="ia-iso-kpi-cell">
          <span>Onboarding Approval Gates Active/Designed</span>
          <b className="tabular-nums">
            {metrics.operationalGates} / {metrics.totalGates}
          </b>
          <small>ISO/IEC 42001 Cl. 8.1 · Annex A.9</small>
        </div>
      </div>

      <div className="ia-plan-subtabs no-print">
        <div className="segmented-control" role="tablist" aria-label="AI Governance Framework Views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "OVERSIGHT"}
            className={activeTab === "OVERSIGHT" ? "seg-btn active" : "seg-btn"}
            onClick={() => setActiveTab("OVERSIGHT")}
          >
            <ShieldCheck size={13} /> Oversight Arrangements ({oversightBodies.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "ETHICS"}
            className={activeTab === "ETHICS" ? "seg-btn active" : "seg-btn"}
            onClick={() => setActiveTab("ETHICS")}
          >
            <Scale size={13} /> Ethical AI Principles ({principles.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "RACI"}
            className={activeTab === "RACI" ? "seg-btn active" : "seg-btn"}
            onClick={() => setActiveTab("RACI")}
          >
            <Users size={13} /> Roles &amp; RACI Matrix ({raciRows.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "GATES"}
            className={activeTab === "GATES" ? "seg-btn active" : "seg-btn"}
            onClick={() => setActiveTab("GATES")}
          >
            <ClipboardCheck size={13} /> Accountability &amp; Approval Gates ({gates.length})
          </button>
        </div>
      </div>

      {activeTab === "OVERSIGHT" && (
        <motion.div
          key="gov-oversight"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="panel ia-section-card"
        >
          <div className="panel-head">
            <div>
              <h3>AI Oversight Committees, Charters &amp; Reporting Lines</h3>
              <p>
                Governance structures established to direct, monitor, and assure secure AI adoption
                under ISO/IEC 42001 Clauses 5.1–5.3 and NBE oversight directives
              </p>
            </div>
          </div>

          <div className="ia-aigf-grid">
            {oversightBodies.map((body) => (
              <div className="ia-aigf-card" key={body.id}>
                <div className="ia-aigf-top">
                  <b>{body.name}</b>
                  <span className="ia-gov-status-text">{body.status.replaceAll("_", " ")}</span>
                </div>
                <div className="ia-aigf-meta">
                  <span>{body.isoClause}</span>
                  <span aria-hidden="true">·</span>
                  <span>Cadence: {body.cadence}</span>
                  <span aria-hidden="true">·</span>
                  <span>Chair: {body.chair}</span>
                </div>
                <p className="ia-aigf-desc">{body.mandate}</p>
                <div className="ia-aigf-owner">
                  <small>NBE Alignment:</small> <span>{body.nbeAlignment}</span>
                </div>
                <div className="ia-aigf-owner">
                  <small>Next Milestone:</small> <strong>{body.nextMilestone}</strong>
                </div>
                <div className="ia-aigf-foot no-print">
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => onJumpToFinding(body.linkedFinding)}
                  >
                    <ExternalLink size={11} /> {body.linkedFinding}
                  </button>
                  <select
                    className="ia-inline-select"
                    disabled={!canEdit}
                    aria-label={`Oversight status for ${body.name}`}
                    value={body.status}
                    onChange={(e) => {
                      const next = e.target.value as AiOversightBody["status"];
                      setOversightBodies((prev) =>
                        prev.map((item) => (item.id === body.id ? { ...item, status: next } : item))
                      );
                      onNotify(`Updated oversight status for ${body.name}`);
                    }}
                  >
                    <option value="OPERATIONAL">OPERATIONAL</option>
                    <option value="CHARTER_DRAFTED">CHARTER DRAFTED</option>
                    <option value="ESTABLISHMENT_REQUIRED">ESTABLISHMENT REQUIRED</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {activeTab === "ETHICS" && (
        <motion.div
          key="gov-ethics"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="panel ia-section-card"
        >
          <div className="panel-head">
            <div>
              <h3>Ethical AI Principles &amp; Safeguard Verification (ISO/IEC 42001 Annex A.5)</h3>
              <p>
                Bank ethical principles, banking secrecy protections, and IFB Shariah standards mapped
                to verifiable checklist controls
              </p>
            </div>
          </div>

          <div className="ia-aigf-grid">
            {principles.map((pr) => (
              <div className="ia-aigf-card" key={pr.id}>
                <div className="ia-aigf-top">
                  <span className="ia-code">{pr.code}</span>
                  <b>{pr.title}</b>
                </div>
                <div className="ia-aigf-meta">
                  <span>{pr.isoRef}</span>
                  <span aria-hidden="true">·</span>
                  <span>Owner: {pr.owner}</span>
                </div>
                <p className="ia-aigf-desc">{pr.bankInterpretation}</p>
                <ul className="ia-ref-list">
                  {pr.requiredSafeguards.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
                <div className="ia-obj-ctl-list">
                  {pr.linkedControls.map((ref) => {
                    const res = controlStatusByRef.get(ref)?.result || "PENDING";
                    return (
                      <div key={ref} className="ia-obj-ctl-chip">
                        <span className="ia-code">{ref}</span>
                        <span className={`result-tag ${res.toLowerCase().replace("/", "")}`}>
                          {res}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="ia-aigf-foot no-print">
                  <span>Principle Implementation Status</span>
                  <select
                    className="ia-inline-select"
                    disabled={!canEdit}
                    aria-label={`Maturity status for ${pr.title}`}
                    value={pr.maturityStatus}
                    onChange={(e) => {
                      const next = e.target.value as EthicalAiPrinciple["maturityStatus"];
                      setPrinciples((prev) =>
                        prev.map((item) =>
                          item.id === pr.id ? { ...item, maturityStatus: next } : item
                        )
                      );
                      onNotify(`Updated ethical AI principle ${pr.code} to ${next}`);
                    }}
                  >
                    <option value="ENFORCED">ENFORCED</option>
                    <option value="PARTIAL">PARTIAL</option>
                    <option value="GAP">GAP</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {activeTab === "RACI" && (
        <motion.div
          key="gov-raci"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="panel ia-section-card"
        >
          <div className="panel-head">
            <div>
              <h3>AI Governance Roles, Responsibilities &amp; RACI Matrix (ISO/IEC 42001 Cl. 5.3)</h3>
              <p>
                Responsible (R), Accountable (A), Consulted (C), Informed (I) allocations across the
                Bank’s Three Lines Model to remediate FND-2026-AI-02
              </p>
            </div>
          </div>

          <div className="ia-gen-table-wrap">
            <table className="ia-gen-table ia-raci-table">
              <thead>
                <tr>
                  <th>AI GOVERNANCE DOMAIN &amp; CLAUSE</th>
                  <th>BOARD / EXCO</th>
                  <th>CIO / IT ARCH</th>
                  <th>IS SECURITY</th>
                  <th>ERM</th>
                  <th>COMPLIANCE / DPO</th>
                  <th>SHARIAH / LEGAL</th>
                  <th>INTERNAL AUDIT</th>
                  <th>ASSIGNMENT STATUS</th>
                </tr>
              </thead>
              <tbody>
                {raciRows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <b>{row.domain}</b>
                      <div className="ia-aigf-meta" style={{ marginTop: 3 }}>
                        <span>{row.isoClause}</span>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          className="ia-link-btn no-print"
                          onClick={() => onJumpToFinding(row.linkedFinding)}
                        >
                          {row.linkedFinding}
                        </button>
                      </div>
                    </td>
                    <td className="tabular-nums ia-raci-cell">{row.roles.boardExco}</td>
                    <td className="tabular-nums ia-raci-cell">{row.roles.cioItArch}</td>
                    <td className="tabular-nums ia-raci-cell">{row.roles.isSecurity}</td>
                    <td className="tabular-nums ia-raci-cell">{row.roles.enterpriseRisk}</td>
                    <td className="tabular-nums ia-raci-cell">{row.roles.complianceDpo}</td>
                    <td className="tabular-nums ia-raci-cell">{row.roles.shariahLegal}</td>
                    <td className="tabular-nums ia-raci-cell">{row.roles.internalAudit}</td>
                    <td>
                      <select
                        className="ia-inline-select"
                        disabled={!canEdit}
                        aria-label={`RACI status for ${row.domain}`}
                        value={row.assignmentStatus}
                        onChange={(e) => {
                          const next = e.target.value as AiRaciRow["assignmentStatus"];
                          setRaciRows((prev) =>
                            prev.map((item) =>
                              item.id === row.id ? { ...item, assignmentStatus: next } : item
                            )
                          );
                          onNotify(`Updated role assignment status for ${row.domain}`);
                        }}
                      >
                        <option value="ASSIGNED">ASSIGNED</option>
                        <option value="PARTIAL">PARTIAL</option>
                        <option value="UNASSIGNED">UNASSIGNED</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {activeTab === "GATES" && (
        <motion.div
          key="gov-gates"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="panel ia-section-card"
        >
          <div className="panel-head">
            <div>
              <h3>AI Accountability Structures &amp; Pre-Use Approval Gates (ISO/IEC 42001 Cl. 8.1)</h3>
              <p>
                Mandatory sequential sign-off gates governing new AI tools, vendor integrations, and
                high-risk use cases before production banking deployment
              </p>
            </div>
          </div>

          <div className="ia-aigf-grid">
            {gates.map((gate) => (
              <div className="ia-aigf-card" key={gate.gateCode}>
                <div className="ia-aigf-top">
                  <span className="ia-code">{gate.gateCode}</span>
                  <b>{gate.stageName}</b>
                </div>
                <div className="ia-aigf-meta">
                  <span>{gate.isoRef}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Target SLA: {gate.slaDays} business days</span>
                </div>
                <div className="ia-aigf-owner">
                  <small>Trigger:</small> <span>{gate.triggerCondition}</span>
                </div>
                <div className="ia-aigf-owner">
                  <small>Sign-Off Authority:</small> <strong>{gate.approvers}</strong>
                </div>
                <ul className="ia-ref-list">
                  {gate.mandatoryArtifacts.map((art) => (
                    <li key={art}>{art}</li>
                  ))}
                </ul>
                <div className="ia-aigf-foot no-print">
                  <div className="ia-aigf-finding-btns">
                    {gate.linkedFindings.map((code) => (
                      <button
                        key={code}
                        type="button"
                        className="mini-btn"
                        onClick={() => onJumpToFinding(code)}
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                  <select
                    className="ia-inline-select"
                    disabled={!canEdit}
                    aria-label={`Gate status for ${gate.gateCode}`}
                    value={gate.gateStatus}
                    onChange={(e) => {
                      const next = e.target.value as AiAccountabilityGate["gateStatus"];
                      setGates((prev) =>
                        prev.map((item) =>
                          item.gateCode === gate.gateCode ? { ...item, gateStatus: next } : item
                        )
                      );
                      onNotify(`Updated ${gate.gateCode} status to ${next}`);
                    }}
                  >
                    <option value="DESIGNED">DESIGNED</option>
                    <option value="PILOT">PILOT</option>
                    <option value="NOT_OPERATIONAL">NOT OPERATIONAL</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

interface AiAcceptableUsePolicyViewProps {
  canEdit: boolean;
  onOpenGovernanceDashboard: () => void;
  onJumpToFinding: (findingCode: string) => void;
  onNotify: (msg: string) => void;
}

export function AiAcceptableUsePolicyView({
  canEdit,
  onOpenGovernanceDashboard,
  onJumpToFinding,
  onNotify,
}: AiAcceptableUsePolicyViewProps) {
  const [rules, setRules] = useState<AiAupRule[]>(AUP_RULES_SEED);
  const [platforms, setPlatforms] = useState<AiPlatformClassification[]>(
    AI_PLATFORM_CLASSIFICATIONS_SEED
  );
  const [attestations, setAttestations] =
    useState<AupAttestationUnit[]>(AUP_ATTESTATION_UNITS_SEED);

  const [tierFilter, setTierFilter] = useState<"ALL" | AupTier>("ALL");
  const [scopeFilter, setScopeFilter] = useState<"ALL" | AupPlatformScope>("ALL");
  const [query, setQuery] = useState("");
  const [showAddRule, setShowAddRule] = useState(false);

  // Add Rule form fields
  const [newTitle, setNewTitle] = useState("");
  const [newTier, setNewTier] = useState<AupTier>("RESTRICTED");
  const [newScope, setNewScope] = useState<AupPlatformScope>("PUBLIC_AI");
  const [newPlatforms, setNewPlatforms] = useState("");
  const [newDataClass, setNewDataClass] = useState("");
  const [newGuideline, setNewGuideline] = useState("");
  const [newSafeguard, setNewSafeguard] = useState("");
  const [newEnforcement, setNewEnforcement] = useState("");

  const filteredRules = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rules.filter((r) => {
      if (tierFilter !== "ALL" && r.tier !== tierFilter) return false;
      if (scopeFilter !== "ALL" && r.platformScope !== scopeFilter) return false;
      if (!q) return true;
      const hay = `${r.code} ${r.title} ${r.platformExamples} ${r.dataClassification} ${r.guidelineSummary} ${r.mandatorySafeguards} ${r.enforcementControl} ${r.iso42001Ref} ${r.linkedFinding}`.toLowerCase();
      return hay.includes(q);
    });
  }, [rules, tierFilter, scopeFilter, query]);

  const aupStats = useMemo(() => {
    const permitted = rules.filter((r) => r.tier === "PERMITTED").length;
    const restricted = rules.filter((r) => r.tier === "RESTRICTED").length;
    const prohibited = rules.filter((r) => r.tier === "PROHIBITED").length;
    const totalHeadcount = attestations.reduce((s, u) => s + u.headcount, 0);
    const totalAttested = attestations.reduce((s, u) => s + u.attested, 0);
    const attestationPct =
      totalHeadcount > 0 ? Math.round((totalAttested / totalHeadcount) * 100) : 0;
    return { permitted, restricted, prohibited, totalHeadcount, totalAttested, attestationPct };
  }, [rules, attestations]);

  function handleAddRule(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) {
      onNotify("View-only access: Cannot add Acceptable-Use Policy rules.");
      return;
    }
    const nextNum = rules.length + 1;
    const code = `AUP-AI-${String(nextNum).padStart(2, "0")}`;
    const created: AiAupRule = {
      id: `aup-custom-${nextNum}`,
      code,
      title: newTitle.trim(),
      tier: newTier,
      platformScope: newScope,
      platformExamples: newPlatforms.trim() || "Enterprise & Public AI Platforms",
      dataClassification: newDataClass.trim() || "Internal Banking Information",
      guidelineSummary: newGuideline.trim(),
      mandatorySafeguards:
        newSafeguard.trim() || "Human verification and IS Security review required prior to use.",
      enforcementControl: newEnforcement.trim() || "DLP / AUP Staff Attestation",
      iso42001Ref: "Cl. 5.2 · Annex A.9 (Use of AI Systems)",
      nbeRef: "NBE Acceptable Use of Bank IT Platforms Directive",
      linkedFinding: newTier === "PROHIBITED" ? "FND-2026-AI-07" : "FND-2026-AI-04",
      owner: "IS Security Division",
      status: "DRAFT",
    };
    setRules((prev) => [created, ...prev]);
    setNewTitle("");
    setNewPlatforms("");
    setNewDataClass("");
    setNewGuideline("");
    setNewSafeguard("");
    setNewEnforcement("");
    setShowAddRule(false);
    onNotify(`Added ${code} (${newTier}) to Enterprise AI Acceptable-Use Policy`);
  }

  function exportAupCsv() {
    const escapeCsv = (val: string) => `"${val.replaceAll('"', '""')}"`;
    const headers = [
      "Rule Code",
      "Stance",
      "Platform Scope",
      "Title",
      "Applicable Platforms",
      "Allowed Data Classification",
      "Usage Guideline",
      "Mandatory Safeguards",
      "Enforcement Control",
      "ISO/IEC 42001 Reference",
      "NBE Mandate",
      "Status",
    ];
    const lines = [
      headers.map(escapeCsv).join(","),
      ...rules.map((r) =>
        [
          r.code,
          r.tier,
          r.platformScope,
          r.title,
          r.platformExamples,
          r.dataClassification,
          r.guidelineSummary,
          r.mandatorySafeguards,
          r.enforcementControl,
          r.iso42001Ref,
          r.nbeRef,
          r.status,
        ]
          .map(escapeCsv)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "enterprise-ai-acceptable-use-policy-2026.csv";
    link.click();
    URL.revokeObjectURL(url);
    onNotify("Exported Enterprise AI Acceptable-Use Policy matrix (.csv)");
  }

  return (
    <div className="ia-is-dossier">
      <div className="ia-header-bar no-print">
        <div>
          <div className="eyebrow">
            {AI_AUP_POLICY_META.policyCode} · {AI_AUP_POLICY_META.version}
          </div>
          <h2>AI Acceptable-Use Policy Management</h2>
          <p>
            Define and enforce permitted, restricted, and prohibited AI usage boundaries for Bank
            employees across approved enterprise tenants and external public AI platforms.
          </p>
        </div>
        <div className="ia-header-actions">
          <button type="button" className="secondary" onClick={onOpenGovernanceDashboard}>
            <ShieldCheck size={15} /> AI Governance Framework
          </button>
          <button type="button" className="secondary" onClick={exportAupCsv}>
            <Download size={15} /> Export Policy CSV
          </button>
          {canEdit && (
            <button
              type="button"
              className="primary ia-navy-btn"
              onClick={() => setShowAddRule((v) => !v)}
            >
              <Plus size={15} /> {showAddRule ? "Close Rule Form" : "Add Policy Rule"}
            </button>
          )}
        </div>
      </div>

      <div className="ia-iso-kpi-strip">
        <div className="ia-iso-kpi-cell">
          <span>Permitted AI Guidelines</span>
          <b className="tabular-nums">{aupStats.permitted}</b>
          <small>Approved enterprise &amp; public generic use</small>
        </div>
        <div className="ia-iso-kpi-cell">
          <span>Restricted AI Guidelines</span>
          <b className="tabular-nums">{aupStats.restricted}</b>
          <small>Sandbox, DPO masking &amp; human sign-off</small>
        </div>
        <div className="ia-iso-kpi-cell">
          <span>Prohibited AI Activities</span>
          <b className="tabular-nums">{aupStats.prohibited}</b>
          <small>Zero tolerance PII, secrets &amp; shadow AI</small>
        </div>
        <div className="ia-iso-kpi-cell">
          <span>Bank-Wide Policy Attestation</span>
          <b className="tabular-nums">
            {aupStats.attestationPct}% ({aupStats.totalAttested}/{aupStats.totalHeadcount})
          </b>
          <small>Target completion: {AI_AUP_POLICY_META.effectiveTarget}</small>
        </div>
      </div>

      {showAddRule && (
        <form className="panel ia-form-card no-print" onSubmit={handleAddRule}>
          <h3>Add Acceptable-Use Policy Guideline</h3>
          <div className="ia-form-grid">
            <label>
              Guideline Title
              <input
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Prohibition of uploading Board minutes to public tools"
              />
            </label>
            <label>
              Policy Stance
              <select value={newTier} onChange={(e) => setNewTier(e.target.value as AupTier)}>
                <option value="PERMITTED">PERMITTED</option>
                <option value="RESTRICTED">RESTRICTED</option>
                <option value="PROHIBITED">PROHIBITED</option>
              </select>
            </label>
            <label>
              Platform Scope
              <select
                value={newScope}
                onChange={(e) => setNewScope(e.target.value as AupPlatformScope)}
              >
                <option value="APPROVED_ENTERPRISE">Approved Enterprise AI</option>
                <option value="PUBLIC_AI">Public / External AI</option>
                <option value="ALL_PLATFORMS">All AI Platforms</option>
              </select>
            </label>
            <label>
              Applicable Platforms
              <input
                value={newPlatforms}
                onChange={(e) => setNewPlatforms(e.target.value)}
                placeholder="e.g., Public ChatGPT, Gemini, Enterprise Copilot"
              />
            </label>
            <label>
              Data Classification Boundary
              <input
                value={newDataClass}
                onChange={(e) => setNewDataClass(e.target.value)}
                placeholder="e.g., Customer PII, Anonymized Sandbox Only"
              />
            </label>
            <label>
              Enforcement Control
              <input
                value={newEnforcement}
                onChange={(e) => setNewEnforcement(e.target.value)}
                placeholder="e.g., CASB / DLP Block · Attestation"
              />
            </label>
            <label className="ia-span-2">
              Detailed Employee Usage Guideline
              <textarea
                required
                rows={2}
                value={newGuideline}
                onChange={(e) => setNewGuideline(e.target.value)}
                placeholder="Describe permitted, restricted, or prohibited usage expectations clearly..."
              />
            </label>
            <label className="ia-span-2">
              Mandatory Safeguards &amp; Verification Requirements
              <input
                value={newSafeguard}
                onChange={(e) => setNewSafeguard(e.target.value)}
                placeholder="e.g., Human verification required before official reliance"
              />
            </label>
          </div>
          <div className="ia-form-actions">
            <button type="submit" className="primary ia-navy-btn">
              <CheckCircle2 size={14} /> Save Policy Rule
            </button>
          </div>
        </form>
      )}

      <div className="panel ia-section-card">
        <div className="panel-head">
          <div>
            <h3>Approved vs. Public AI Platform Governance Posture ({platforms.length})</h3>
            <p>
              Technical boundaries, allowed data tiers, and human-in-the-loop expectations across
              Bank-approved and external AI platforms
            </p>
          </div>
        </div>
        <div className="ia-gen-table-wrap">
          <table className="ia-gen-table">
            <thead>
              <tr>
                <th>AI PLATFORM / ENVIRONMENT</th>
                <th>POSTURE</th>
                <th>ALLOWED DATA CLASSIFICATION</th>
                <th>TECHNICAL &amp; DLP CONTROL</th>
                <th>HUMAN VERIFICATION DUTY</th>
                <th>OWNER</th>
              </tr>
            </thead>
            <tbody>
              {platforms.map((plat) => (
                <tr key={plat.id}>
                  <td>
                    <b>{plat.platformName}</b>
                    <div className="ia-aigf-meta" style={{ marginTop: 2 }}>
                      <span>{plat.category.replaceAll("_", " ")}</span>
                    </div>
                  </td>
                  <td>
                    <select
                      className="ia-inline-select"
                      disabled={!canEdit}
                      aria-label={`Posture for ${plat.platformName}`}
                      value={plat.stance}
                      onChange={(e) => {
                        const next = e.target.value as AupTier;
                        setPlatforms((prev) =>
                          prev.map((item) =>
                            item.id === plat.id ? { ...item, stance: next } : item
                          )
                        );
                        onNotify(`Updated posture for ${plat.platformName} to ${next}`);
                      }}
                    >
                      <option value="PERMITTED">PERMITTED</option>
                      <option value="RESTRICTED">RESTRICTED</option>
                      <option value="PROHIBITED">PROHIBITED</option>
                    </select>
                  </td>
                  <td>{plat.allowedData}</td>
                  <td>{plat.technicalControl}</td>
                  <td>{plat.humanReviewRequired}</td>
                  <td>{plat.owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel ia-section-card">
        <div className="ia-is-findings-head">
          <div>
            <h3>
              Acceptable-Use Policy Rules Register ({filteredRules.length} of {rules.length})
            </h3>
            <p>
              Granular employee rules governing permitted, restricted, and prohibited AI activities
              mapped to ISO/IEC 42001 Clauses 5.2, 6.1.3, Annex A.7 &amp; Annex A.9
            </p>
          </div>
          <div className="ia-is-findings-tools no-print">
            <div className="ia-is-search">
              <Search size={13} />
              <input
                type="search"
                aria-label="Search Acceptable-Use Policy rules"
                placeholder="Search rule, data type, DLP, public AI..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="segmented-control" role="group" aria-label="Filter by policy stance">
              {(["ALL", "PERMITTED", "RESTRICTED", "PROHIBITED"] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  className={tierFilter === tier ? "seg-btn active" : "seg-btn"}
                  onClick={() => setTierFilter(tier)}
                >
                  {tier === "ALL" ? "All Rules" : tier}
                </button>
              ))}
            </div>
            <select
              className="ia-inline-select"
              aria-label="Filter by platform scope"
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value as "ALL" | AupPlatformScope)}
            >
              <option value="ALL">All Platform Scopes</option>
              <option value="APPROVED_ENTERPRISE">Approved Enterprise AI</option>
              <option value="PUBLIC_AI">Public / External AI</option>
              <option value="ALL_PLATFORMS">All Platforms</option>
            </select>
            {(query || tierFilter !== "ALL" || scopeFilter !== "ALL") && (
              <button
                type="button"
                className="mini-btn"
                onClick={() => {
                  setQuery("");
                  setTierFilter("ALL");
                  setScopeFilter("ALL");
                }}
              >
                <RotateCcw size={11} /> Reset
              </button>
            )}
          </div>
        </div>

        <div className="ia-gen-table-wrap">
          <table className="ia-gen-table ia-aup-rules-table">
            <thead>
              <tr>
                <th>RULE &amp; STANCE</th>
                <th>EMPLOYEE USAGE GUIDELINE &amp; DATA SCOPE</th>
                <th>MANDATORY SAFEGUARDS &amp; ENFORCEMENT</th>
                <th>STANDARDS &amp; AUDIT LINK</th>
                <th>RULE STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filteredRules.map((rule) => (
                <tr key={rule.id}>
                  <td className="ia-is-no-cell">
                    <span className="ia-code">{rule.code}</span>
                    <span
                      className={`ia-aup-stance-tag ${rule.tier.toLowerCase()}`}
                    >
                      {rule.tier === "PROHIBITED" && <ShieldAlert size={11} />}
                      {rule.tier}
                    </span>
                    <small>{rule.platformScope.replaceAll("_", " ")}</small>
                  </td>
                  <td>
                    <div className="ia-aup-rule-main">
                      <b>{rule.title}</b>
                      <p>{rule.guidelineSummary}</p>
                      <div className="ia-aigf-meta">
                        <span>Platforms: {rule.platformExamples}</span>
                        <span aria-hidden="true">·</span>
                        <span>Data: {rule.dataClassification}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="ia-aup-rule-main">
                      <p>{rule.mandatorySafeguards}</p>
                      <small>
                        <strong>Control:</strong> {rule.enforcementControl}
                      </small>
                    </div>
                  </td>
                  <td>
                    <div className="ia-aup-rule-main">
                      <small>{rule.iso42001Ref}</small>
                      <small>{rule.nbeRef}</small>
                      <button
                        type="button"
                        className="ia-link-btn no-print"
                        onClick={() => onJumpToFinding(rule.linkedFinding)}
                      >
                        {rule.linkedFinding}
                      </button>
                    </div>
                  </td>
                  <td>
                    <select
                      className="ia-inline-select"
                      disabled={!canEdit}
                      aria-label={`Status for ${rule.code}`}
                      value={rule.status}
                      onChange={(e) => {
                        const next = e.target.value as PolicyRuleStatus;
                        setRules((prev) =>
                          prev.map((item) =>
                            item.id === rule.id ? { ...item, status: next } : item
                          )
                        );
                        onNotify(`Updated ${rule.code} status to ${next}`);
                      }}
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="UNDER_REVIEW">UNDER REVIEW</option>
                      <option value="DRAFT">DRAFT</option>
                    </select>
                  </td>
                </tr>
              ))}
              {filteredRules.length === 0 && (
                <tr>
                  <td colSpan={5} className="muted" style={{ textAlign: "center", padding: 24 }}>
                    No Acceptable-Use Policy rules match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel ia-section-card">
        <div className="panel-head">
          <div>
            <h3>Department Employee Policy Attestation &amp; AI Awareness Progress</h3>
            <p>
              Track employee acknowledgement of acceptable-use rules and responsible-AI training
              completion across business units
            </p>
          </div>
        </div>
        <div className="ia-gen-table-wrap">
          <table className="ia-gen-table">
            <thead>
              <tr>
                <th>BUSINESS UNIT / DIVISION</th>
                <th>STAFF</th>
                <th>AUP ATTESTED</th>
                <th>AI TRAINED</th>
                <th>ATTESTATION %</th>
                <th>UNIT OWNER</th>
                <th>CAMPAIGN</th>
                {canEdit && <th className="no-print">UPDATE</th>}
              </tr>
            </thead>
            <tbody>
              {attestations.map((u) => {
                const pct = Math.round((u.attested / u.headcount) * 100);
                return (
                  <tr key={u.unit}>
                    <td>
                      <b>{u.unit}</b>
                    </td>
                    <td className="tabular-nums">{u.headcount}</td>
                    <td className="tabular-nums">{u.attested}</td>
                    <td className="tabular-nums">{u.trained}</td>
                    <td className="tabular-nums">
                      <b>{pct}%</b>
                    </td>
                    <td>{u.owner}</td>
                    <td className="tabular-nums">{u.lastCampaign}</td>
                    {canEdit && (
                      <td className="no-print">
                        <button
                          type="button"
                          className="mini-btn"
                          disabled={u.attested >= u.headcount}
                          onClick={() => {
                            setAttestations((prev) =>
                              prev.map((row) =>
                                row.unit === u.unit
                                  ? {
                                      ...row,
                                      attested: Math.min(row.headcount, row.attested + 5),
                                      trained: Math.min(row.headcount, row.trained + 5),
                                      lastCampaign: "2026-12-22",
                                    }
                                  : row
                              )
                            );
                            onNotify(`Recorded batch AUP attestation update for ${u.unit}`);
                          }}
                        >
                          <CheckCircle2 size={11} /> +5 Attested
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
