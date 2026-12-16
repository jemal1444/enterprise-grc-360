"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileWarning,
  Filter,
  GitMerge,
  Landmark,
  Layers,
  Link2,
  Plus,
  RefreshCw,
  RotateCcw,
  Scale,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import type {
  ControlDomainRecord,
  ControlFrequency,
  ControlType,
  CriticalityLevel,
  FrameworkApplicabilityStatus,
  FrameworkControlMappingRecord,
  GrcFrameworkRecord,
  IndependentReviewStatus,
} from "@/lib/ifb-catalog-seed";

export interface CatalogControlItem {
  id: number;
  control_code: string;
  domain_code?: string;
  domain: string;
  title: string;
  control_objective?: string;
  control_type?: ControlType;
  review_frequency?: ControlFrequency;
  evidence_expectations?: string;
  criticality: string;
  shariah_relevant?: boolean;
  description: string | null;
  owner: string | null;
  active: boolean;
}

export interface DomainSummary extends ControlDomainRecord {
  control_count: number;
  approved_mapped_count: number;
  unmapped_count: number;
  shariah_relevant_count: number;
  coverage_pct: number;
}

export interface FrameworkSummary extends GrcFrameworkRecord {
  mapping_count: number;
  approved_mapping_count: number;
  pending_mapping_count: number;
}

export interface CatalogSummary {
  domainCount: number;
  baselineControlsCount: number;
  frameworkCount: number;
  ifbControlsCount: number;
  shariahRelevantCount: number;
  totalMappingsCount: number;
  mappedControlsCount: number;
  approvedMappedControlsCount: number;
  independentlyVerifiedControlsCount: number;
  approvedCoveragePct: number;
  unmappedControlsCount: number;
  pendingApprovalCount: number;
  independentReviewPendingCount: number;
  conditionalFrameworkCount: number;
  ifbReferenceFrameworkCount: number;
}

interface CatalogPayload {
  domains: DomainSummary[];
  controls: CatalogControlItem[];
  frameworks: FrameworkSummary[];
  mappings: FrameworkControlMappingRecord[];
  unmappedControlIds: number[];
  summary: CatalogSummary;
  governanceNotice: string;
}

type CatalogTab = "controls" | "frameworks" | "domains" | "mappings";
type MappingCoverageFilter = "ALL" | "UNMAPPED" | "UNAPPROVED" | "APPROVED";

interface IfbGrcCatalogProps {
  apiBase: string;
  token: string;
  username: string;
  onNotify: (msg: string) => void;
  canEdit?: boolean;
}

export default function IfbGrcCatalog({
  apiBase,
  token,
  username,
  onNotify,
  canEdit = true,
}: IfbGrcCatalogProps) {
  const [payload, setPayload] = useState<CatalogPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<CatalogTab>("controls");

  // Control filters
  const [controlQuery, setControlQuery] = useState("");
  const [domainFilter, setDomainFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [criticalityFilter, setCriticalityFilter] = useState("ALL");
  const [shariahOnly, setShariahOnly] = useState(false);
  const [coverageFilter, setCoverageFilter] = useState<MappingCoverageFilter>("ALL");
  const [expandedControlId, setExpandedControlId] = useState<number | null>(null);

  // Framework filters & inline assessment edit
  const [fwCategoryFilter, setFwCategoryFilter] = useState("ALL");
  const [editingFwId, setEditingFwId] = useState<number | null>(null);
  const [fwStatusDraft, setFwStatusDraft] = useState<FrameworkApplicabilityStatus>("APPLICABLE");
  const [fwEditionDraft, setFwEditionDraft] = useState("");
  const [fwNoteDraft, setFwNoteDraft] = useState("");

  // Mapping workflow filters & creation
  const [mappingStatusFilter, setMappingStatusFilter] = useState("ALL");
  const [indReviewFilter, setIndReviewFilter] = useState("ALL");
  const [mappingQuery, setMappingQuery] = useState("");
  const [showNewMapping, setShowNewMapping] = useState(false);
  const [newMapControlId, setNewMapControlId] = useState<number>(0);
  const [newMapFrameworkId, setNewMapFrameworkId] = useState<number>(0);
  const [newMapClause, setNewMapClause] = useState("");
  const [newMapRationale, setNewMapRationale] = useState("");
  const [newMapSubmitImmediately, setNewMapSubmitImmediately] = useState(true);
  const [checkerSignerByMapping, setCheckerSignerByMapping] = useState<Record<number, string>>({});
  const [busyAction, setBusyAction] = useState(false);

  // New Control creation
  const [showNewControl, setShowNewControl] = useState(false);
  const [newCtrlCode, setNewCtrlCode] = useState("");
  const [newCtrlTitle, setNewCtrlTitle] = useState("");
  const [newCtrlDomainCode, setNewCtrlDomainCode] = useState("IFB");
  const [newCtrlType, setNewCtrlType] = useState<ControlType>("Preventive");
  const [newCtrlFreq, setNewCtrlFreq] = useState<ControlFrequency>("Quarterly");
  const [newCtrlCrit, setNewCtrlCrit] = useState<CriticalityLevel>("HIGH");
  const [newCtrlObjective, setNewCtrlObjective] = useState("");
  const [newCtrlEvidence, setNewCtrlEvidence] = useState("");
  const [newCtrlOwner, setNewCtrlOwner] = useState("Head of Shariah Governance");
  const [newCtrlShariah, setNewCtrlShariah] = useState(true);

  const loadCatalog = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/grc-catalog`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to load IFB GRC Control & Framework Catalog");
      const data = (await res.json()) as CatalogPayload;
      setPayload(data);
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [apiBase, token, onNotify]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadCatalog();
    }, 0);
    return () => clearTimeout(id);
  }, [loadCatalog]);

  const mappingsByControl = useMemo(() => {
    const map = new Map<number, FrameworkControlMappingRecord[]>();
    for (const m of payload?.mappings || []) {
      const list = map.get(m.control_id) || [];
      list.push(m);
      map.set(m.control_id, list);
    }
    return map;
  }, [payload]);

  const filteredControls = useMemo(() => {
    const controls = payload?.controls || [];
    const q = controlQuery.trim().toLowerCase();
    return controls.filter((c) => {
      if (domainFilter !== "ALL" && c.domain_code !== domainFilter) return false;
      if (typeFilter !== "ALL" && c.control_type !== typeFilter) return false;
      if (criticalityFilter !== "ALL" && c.criticality !== criticalityFilter) return false;
      if (shariahOnly && !c.shariah_relevant) return false;

      const ctrlMappings = mappingsByControl.get(c.id) || [];
      const hasAnyMapping = ctrlMappings.length > 0;
      const hasApprovedMapping = ctrlMappings.some((m) => m.mapping_status === "APPROVED");

      if (coverageFilter === "UNMAPPED" && hasAnyMapping) return false;
      if (coverageFilter === "UNAPPROVED" && hasApprovedMapping) return false;
      if (coverageFilter === "APPROVED" && !hasApprovedMapping) return false;

      if (q) {
        const hay = `${c.control_code} ${c.title} ${c.domain} ${c.control_objective || ""} ${
          c.evidence_expectations || ""
        } ${c.owner || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    payload,
    controlQuery,
    domainFilter,
    typeFilter,
    criticalityFilter,
    shariahOnly,
    coverageFilter,
    mappingsByControl,
  ]);

  const filteredFrameworks = useMemo(() => {
    const frameworks = payload?.frameworks || [];
    if (fwCategoryFilter === "ALL") return frameworks;
    return frameworks.filter((f) => f.category === fwCategoryFilter);
  }, [payload, fwCategoryFilter]);

  const filteredMappings = useMemo(() => {
    const mappings = payload?.mappings || [];
    const q = mappingQuery.trim().toLowerCase();
    return mappings.filter((m) => {
      if (mappingStatusFilter !== "ALL" && m.mapping_status !== mappingStatusFilter) return false;
      if (indReviewFilter !== "ALL" && m.independent_review_status !== indReviewFilter) {
        return false;
      }
      if (q) {
        const hay = `${m.control_code} ${m.control_title} ${m.framework_name} ${m.clause_reference} ${m.mapping_rationale} ${m.maker_username}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [payload, mappingStatusFilter, indReviewFilter, mappingQuery]);

  const unmappedControlsList = useMemo(() => {
    if (!payload) return [];
    const unmappedSet = new Set(payload.unmappedControlIds);
    return payload.controls.filter((c) => unmappedSet.has(c.id));
  }, [payload]);

  function openNewMappingModalForControl(controlId?: number) {
    const defaultCtrl =
      controlId || unmappedControlsList[0]?.id || payload?.controls[0]?.id || 0;
    const defaultFw = payload?.frameworks[0]?.id || 0;
    setNewMapControlId(defaultCtrl);
    setNewMapFrameworkId(defaultFw);
    setNewMapClause("");
    setNewMapRationale("");
    setNewMapSubmitImmediately(true);
    setActiveTab("mappings");
    setShowNewMapping(true);
  }

  async function handleCreateMapping(e: React.FormEvent) {
    e.preventDefault();
    if (!newMapControlId || !newMapFrameworkId) return;
    setBusyAction(true);
    try {
      const res = await fetch(`${apiBase}/grc-catalog`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          controlId: newMapControlId,
          frameworkId: newMapFrameworkId,
          clauseReference: newMapClause,
          mappingRationale: newMapRationale,
          submitForApproval: newMapSubmitImmediately,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Could not create mapping");
      setShowNewMapping(false);
      onNotify("Framework-to-control mapping recorded");
      await loadCatalog();
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setBusyAction(false);
    }
  }

  async function handleMappingWorkflow(
    mapping: FrameworkControlMappingRecord,
    action: "SUBMIT" | "APPROVE" | "REJECT" | "INDEPENDENT_REVIEW",
    reviewStatus?: IndependentReviewStatus
  ) {
    setBusyAction(true);
    try {
      const defaultChecker =
        mapping.maker_username.toLowerCase() === username.toLowerCase()
          ? "Chief GRC Officer"
          : username;
      const checkerName = checkerSignerByMapping[mapping.id] || defaultChecker;
      const res = await fetch(`${apiBase}/grc-catalog/mappings/${mapping.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action,
          checkerName,
          reviewerName: username,
          reviewStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Mapping update failed");
      onNotify(
        action === "APPROVE"
          ? `Approved mapping ${mapping.control_code} → ${mapping.framework_name}`
          : action === "REJECT"
            ? `Returned mapping ${mapping.control_code} to maker`
            : action === "SUBMIT"
              ? `Submitted ${mapping.control_code} for checker approval`
              : `Independent review updated (${reviewStatus})`
      );
      await loadCatalog();
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setBusyAction(false);
    }
  }

  async function handleSaveFrameworkAssessment(fwId: number) {
    setBusyAction(true);
    try {
      const res = await fetch(`${apiBase}/grc-catalog/frameworks/${fwId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          applicabilityStatus: fwStatusDraft,
          selectedEdition: fwEditionDraft,
          applicabilityNote: fwNoteDraft,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Could not update framework applicability");
      setEditingFwId(null);
      onNotify(`Updated applicability assessment for ${data.name}`);
      await loadCatalog();
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setBusyAction(false);
    }
  }

  async function handleCreateControl(e: React.FormEvent) {
    e.preventDefault();
    setBusyAction(true);
    try {
      const res = await fetch(`${apiBase}/controls`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          controlCode: newCtrlCode,
          title: newCtrlTitle,
          domainCode: newCtrlDomainCode,
          controlType: newCtrlType,
          reviewFrequency: newCtrlFreq,
          criticality: newCtrlCrit,
          controlObjective: newCtrlObjective,
          evidenceExpectations: newCtrlEvidence,
          owner: newCtrlOwner,
          shariahRelevant: newCtrlShariah,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Could not create control");
      setShowNewControl(false);
      setNewCtrlCode("");
      setNewCtrlTitle("");
      setNewCtrlObjective("");
      setNewCtrlEvidence("");
      onNotify(`Added control ${data.control_code} to catalog`);
      await loadCatalog();
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setBusyAction(false);
    }
  }

  const summary = payload?.summary;

  return (
    <section className="cat-wrap" aria-label="IFB GRC Control & Framework Catalog">
      {/* Header Banner */}
      <div className="cat-hero">
        <div>
          <div className="eyebrow">
            ENTERPRISE GRC 360 · R1.8 <i /> ISLAMIC FINANCIAL BANKING TAXONOMY
          </div>
          <h1>IFB GRC Control &amp; Framework Catalog</h1>
          <p>
            Comprehensive taxonomy spanning 13 control domains, 104 baseline controls (including 8
            IFB Shariah governance controls), 16 GRC frameworks, and maker/checker-governed
            framework mappings.
          </p>
        </div>
        <div className="cat-hero-actions">
          <button type="button" className="secondary" onClick={loadCatalog} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </button>
          {canEdit && (
            <>
              <button
                type="button"
                className="secondary"
                onClick={() => openNewMappingModalForControl()}
              >
                <GitMerge size={15} /> Map Control
              </button>
              <button type="button" className="primary" onClick={() => setShowNewControl(true)}>
                <Plus size={15} /> Add Control
              </button>
            </>
          )}
        </div>
      </div>

      {/* Explicit Governance & Compliance Disclaimer Banner */}
      <div className="cat-notice" role="note">
        <AlertCircle size={17} />
        <div>
          <b>Governance &amp; Compliance Proof Rule:</b>{" "}
          <span>
            A framework mapping is not automatically proof of compliance — actual compliance
            requires formal control assessment and verified supporting evidence. Conditional
            regulations (<b>DORA, NIS2, EU AI Act, IFRS S1/S2</b>) must be assessed against the
            Bank&apos;s jurisdiction, activities, and local adoption, while{" "}
            <b>AAOIFI Shariah Standards</b> and <b>IFSB Standards</b> require selecting applicable
            standards and editions.
            {!canEdit
              ? " (View-only mode: Control & framework updates are managed by GRC Administrators.)"
              : ""}
          </span>
        </div>
      </div>

      {/* Summary Statistics Strip */}
      <div className="cat-stats-grid">
        <div className="cat-stat-card">
          <small>Control Domains</small>
          <strong className="tabular-nums">{summary?.domainCount ?? 13}</strong>
          <span>Includes IFB Shariah domain</span>
        </div>
        <div className="cat-stat-card">
          <small>Baseline Controls</small>
          <strong className="tabular-nums">{summary?.baselineControlsCount ?? 104}</strong>
          <span>{summary?.shariahRelevantCount ?? 0} Shariah-review flagged</span>
        </div>
        <div className="cat-stat-card">
          <small>Framework References</small>
          <strong className="tabular-nums">{summary?.frameworkCount ?? 16}</strong>
          <span>
            {summary?.conditionalFrameworkCount ?? 4} conditional ·{" "}
            {summary?.ifbReferenceFrameworkCount ?? 2} IFB refs
          </span>
        </div>
        <div className="cat-stat-card">
          <small>IFB-Specific Controls</small>
          <strong className="tabular-nums">{summary?.ifbControlsCount ?? 8}</strong>
          <span>Islamic Finance &amp; Shariah Governance</span>
        </div>
        <div className="cat-stat-card">
          <small>Approved Mapping Coverage</small>
          <strong className="tabular-nums">{summary?.approvedCoveragePct ?? 0}%</strong>
          <span>
            {summary?.approvedMappedControlsCount ?? 0} of {summary?.baselineControlsCount ?? 104}{" "}
            controls approved
          </span>
        </div>
        <div className="cat-stat-card warn">
          <small>Unmapped Controls</small>
          <strong className="tabular-nums">{summary?.unmappedControlsCount ?? 0}</strong>
          <span>{summary?.pendingApprovalCount ?? 0} mappings pending checker</span>
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="cat-tabs-bar">
        <div className="segmented-control" role="tablist" aria-label="Catalog Views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "controls"}
            className={activeTab === "controls" ? "seg-btn active" : "seg-btn"}
            onClick={() => setActiveTab("controls")}
          >
            <ClipboardCheck size={14} /> Control Library ({summary?.baselineControlsCount ?? 104})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "frameworks"}
            className={activeTab === "frameworks" ? "seg-btn active" : "seg-btn"}
            onClick={() => setActiveTab("frameworks")}
          >
            <Scale size={14} /> Framework Register ({summary?.frameworkCount ?? 16})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "domains"}
            className={activeTab === "domains" ? "seg-btn active" : "seg-btn"}
            onClick={() => setActiveTab("domains")}
          >
            <Layers size={14} /> Domain Catalogue ({summary?.domainCount ?? 13})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "mappings"}
            className={activeTab === "mappings" ? "seg-btn active" : "seg-btn"}
            onClick={() => setActiveTab("mappings")}
          >
            <GitMerge size={14} /> Framework Mappings &amp; Approval (
            {summary?.totalMappingsCount ?? 0})
          </button>
        </div>
      </div>

      {/* TAB 1: CONTROL LIBRARY */}
      {activeTab === "controls" && (
        <div className="panel cat-panel">
          <div className="cat-filter-toolbar">
            <div className="rm-header-search" style={{ maxWidth: 320 }}>
              <Search size={15} />
              <input
                placeholder="Search code, title, objective, evidence, or owner..."
                value={controlQuery}
                onChange={(e) => setControlQuery(e.target.value)}
              />
              {controlQuery && (
                <button
                  type="button"
                  className="rm-search-clear"
                  onClick={() => setControlQuery("")}
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="cat-filter-controls">
              <select
                className="rm-category-select"
                aria-label="Filter by Control Domain"
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value)}
              >
                <option value="ALL">All 13 Domains</option>
                {(payload?.domains || []).map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.sort_order}. {d.name} ({d.control_count})
                  </option>
                ))}
              </select>

              <select
                className="rm-category-select"
                aria-label="Filter by Control Type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="ALL">All Types</option>
                <option value="Preventive">Preventive</option>
                <option value="Detective">Detective</option>
                <option value="Corrective">Corrective</option>
                <option value="Directive">Directive</option>
              </select>

              <select
                className="rm-category-select"
                aria-label="Filter by Criticality"
                value={criticalityFilter}
                onChange={(e) => setCriticalityFilter(e.target.value)}
              >
                <option value="ALL">All Criticalities</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>

              <select
                className="rm-category-select"
                aria-label="Filter by Mapping Coverage"
                value={coverageFilter}
                onChange={(e) => setCoverageFilter(e.target.value as MappingCoverageFilter)}
              >
                <option value="ALL">All Coverage</option>
                <option value="UNMAPPED">Unmapped Controls Only</option>
                <option value="UNAPPROVED">Without Approved Mapping</option>
                <option value="APPROVED">Approved Mapped</option>
              </select>

              <button
                type="button"
                className={shariahOnly ? "mini-btn cat-toggle-active" : "mini-btn"}
                onClick={() => setShariahOnly((v) => !v)}
              >
                <Landmark size={12} /> Shariah Review Flag
              </button>

              {(controlQuery ||
                domainFilter !== "ALL" ||
                typeFilter !== "ALL" ||
                criticalityFilter !== "ALL" ||
                coverageFilter !== "ALL" ||
                shariahOnly) && (
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => {
                    setControlQuery("");
                    setDomainFilter("ALL");
                    setTypeFilter("ALL");
                    setCriticalityFilter("ALL");
                    setCoverageFilter("ALL");
                    setShariahOnly(false);
                  }}
                >
                  <RotateCcw size={12} /> Reset
                </button>
              )}
            </div>
          </div>

          <div className="cat-result-meta tabular-nums">
            Showing <b>{filteredControls.length}</b> of{" "}
            <b>{payload?.controls.length ?? 104}</b> baseline controls
          </div>

          <div className="cat-table-wrap">
            <table className="cat-table">
              <thead>
                <tr>
                  <th>Control Code</th>
                  <th>Domain &amp; Title</th>
                  <th>Type</th>
                  <th>Frequency</th>
                  <th>Criticality</th>
                  <th>Shariah</th>
                  <th>Framework Mapping</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredControls.map((ctrl) => {
                  const linked = mappingsByControl.get(ctrl.id) || [];
                  const approvedCount = linked.filter(
                    (m) => m.mapping_status === "APPROVED"
                  ).length;
                  const isExpanded = expandedControlId === ctrl.id;
                  const critLower = (ctrl.criticality || "MEDIUM").toLowerCase();
                  return (
                    <>
                      <tr
                        key={ctrl.id}
                        className={isExpanded ? "cat-row-expanded" : ""}
                        onClick={() =>
                          setExpandedControlId(isExpanded ? null : ctrl.id)
                        }
                        style={{ cursor: "pointer" }}
                      >
                        <td className="mono-cell tabular-nums">{ctrl.control_code}</td>
                        <td>
                          <div className="cat-ctrl-title">
                            <b>{ctrl.title}</b>
                            <small>
                              {ctrl.domain} · Owner: {ctrl.owner || "Unassigned"}
                            </small>
                          </div>
                        </td>
                        <td>{ctrl.control_type || "Preventive"}</td>
                        <td>{ctrl.review_frequency || "Quarterly"}</td>
                        <td>
                          <span className={`priority ${critLower}`}>{ctrl.criticality}</span>
                        </td>
                        <td>
                          {ctrl.shariah_relevant ? (
                            <span className="cat-shariah-tag">Required</span>
                          ) : (
                            <span className="muted">Standard</span>
                          )}
                        </td>
                        <td>
                          {linked.length === 0 ? (
                            <span className="cat-unmapped-tag">Unmapped</span>
                          ) : (
                            <div className="cat-map-summary">
                              <span
                                className={
                                  approvedCount > 0 ? "cat-map-ok" : "cat-map-pending"
                                }
                              >
                                {approvedCount > 0
                                  ? `${approvedCount} Approved`
                                  : `${linked.length} Pending/Draft`}
                              </span>
                              <small>
                                {linked.map((m) => m.framework_name).join(", ")}
                              </small>
                            </div>
                          )}
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          {canEdit ? (
                            <button
                              type="button"
                              className="mini-btn"
                              onClick={() => openNewMappingModalForControl(ctrl.id)}
                            >
                              <Link2 size={12} /> Map
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="mini-btn"
                              onClick={() =>
                                setExpandedControlId(isExpanded ? null : ctrl.id)
                              }
                            >
                              {isExpanded ? "Hide" : "Inspect"}
                            </button>
                          )}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr key={`${ctrl.id}-detail`} className="cat-detail-row">
                          <td colSpan={8}>
                            <div className="cat-ctrl-detail-grid">
                              <div>
                                <small>CONTROL OBJECTIVE</small>
                                <p>{ctrl.control_objective || ctrl.description}</p>
                              </div>
                              <div>
                                <small>EVIDENCE EXPECTATIONS</small>
                                <p>
                                  {ctrl.evidence_expectations ||
                                    "Approved control evidence artifacts required."}
                                </p>
                              </div>
                              <div>
                                <small>LINKED FRAMEWORKS ({linked.length})</small>
                                {linked.length === 0 ? (
                                  <p className="muted">
                                    Not yet mapped to any framework. Click Map to propose linkage.
                                  </p>
                                ) : (
                                  <ul className="cat-mini-map-list">
                                    {linked.map((m) => (
                                      <li key={m.id}>
                                        <b>{m.framework_name}</b> ({m.clause_reference}) —{" "}
                                        <span>{m.mapping_status}</span> · Ind. Review:{" "}
                                        <span>{m.independent_review_status}</span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
                {!filteredControls.length && (
                  <tr>
                    <td colSpan={8} className="empty">
                      <b>No controls match your active filters</b>
                      <small>Clear one or more filters to view all 104 baseline controls.</small>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: FRAMEWORK REGISTER (16 Major Frameworks) */}
      {activeTab === "frameworks" && (
        <div className="panel cat-panel">
          <div className="cat-filter-toolbar">
            <div>
              <h3 style={{ margin: 0, fontSize: 13, color: "#182e4b" }}>
                Major GRC &amp; Islamic Finance Framework Register (16)
              </h3>
              <small className="muted">
                Includes 10 core governance/risk/audit standards, 4 conditional regulatory
                frameworks, and 2 IFB Shariah &amp; prudential reference standards.
              </small>
            </div>
            <div className="segmented-control">
              {[
                { key: "ALL", label: "All (16)" },
                { key: "CORE_STANDARD", label: "Core Standards (10)" },
                { key: "CONDITIONAL_REGULATION", label: "Conditional (4)" },
                { key: "IFB_REFERENCE", label: "IFB References (2)" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className={fwCategoryFilter === opt.key ? "seg-btn active" : "seg-btn"}
                  onClick={() => setFwCategoryFilter(opt.key)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="cat-fw-grid">
            {filteredFrameworks.map((fw) => {
              const isEditing = editingFwId === fw.id;
              return (
                <div key={fw.id} className="cat-fw-card">
                  <div className="cat-fw-top">
                    <div>
                      <span className="ia-code">{fw.code}</span>
                      <b>{fw.name}</b>
                      <small className="cat-fw-purpose">Purpose: {fw.purpose}</small>
                    </div>
                    <div className="cat-fw-flags">
                      {fw.conditional && (
                        <span className="cat-cond-tag">Conditional Applicability</span>
                      )}
                      {fw.additional_reference && (
                        <span className="cat-ifb-tag">IFB Reference</span>
                      )}
                      {!fw.conditional && !fw.additional_reference && (
                        <span className="cat-core-tag">Core Framework</span>
                      )}
                    </div>
                  </div>

                  <p className="cat-fw-note">{fw.applicability_note}</p>

                  <div className="cat-fw-meta">
                    <div>
                      <small>Selected Edition / Scope</small>
                      <b>{fw.selected_edition}</b>
                    </div>
                    <div>
                      <small>Applicability State</small>
                      <b>{fw.applicability_status.replaceAll("_", " ")}</b>
                    </div>
                    <div className="tabular-nums">
                      <small>Mapped Controls</small>
                      <b>
                        {fw.approved_mapping_count} approved / {fw.mapping_count} total
                      </b>
                    </div>
                  </div>

                  {canEdit && isEditing ? (
                    <div className="cat-fw-editor">
                      <label>
                        Applicability Status
                        <select
                          value={fwStatusDraft}
                          onChange={(e) =>
                            setFwStatusDraft(e.target.value as FrameworkApplicabilityStatus)
                          }
                        >
                          <option value="APPLICABLE">APPLICABLE</option>
                          <option value="ASSESSMENT_REQUIRED">ASSESSMENT REQUIRED</option>
                          <option value="SELECTED_EDITIONS">SELECTED EDITIONS</option>
                          <option value="NOT_APPLICABLE">NOT APPLICABLE</option>
                        </select>
                      </label>
                      <label>
                        Selected Edition / Applicable Standards
                        <input
                          value={fwEditionDraft}
                          onChange={(e) => setFwEditionDraft(e.target.value)}
                        />
                      </label>
                      <label>
                        Jurisdiction &amp; Adoption Assessment Note
                        <textarea
                          rows={2}
                          value={fwNoteDraft}
                          onChange={(e) => setFwNoteDraft(e.target.value)}
                        />
                      </label>
                      <div className="cat-fw-editor-actions">
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => setEditingFwId(null)}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="primary"
                          disabled={busyAction}
                          onClick={() => handleSaveFrameworkAssessment(fw.id)}
                        >
                          <Check size={14} /> Save Assessment
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="cat-fw-actions">
                      <span className="muted">{fw.jurisdiction_scope}</span>
                      {canEdit && (
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => {
                            setEditingFwId(fw.id);
                            setFwStatusDraft(fw.applicability_status);
                            setFwEditionDraft(fw.selected_edition);
                            setFwNoteDraft(fw.applicability_note);
                          }}
                        >
                          Assess Applicability / Edition
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: DOMAIN CATALOGUE (13 Domains) */}
      {activeTab === "domains" && (
        <div className="panel cat-panel">
          <div className="cat-filter-toolbar">
            <div>
              <h3 style={{ margin: 0, fontSize: 13, color: "#182e4b" }}>
                13 Core &amp; IFB Control Domains
              </h3>
              <small className="muted">
                Select any domain to inspect its baseline controls, Shariah relevance, and unmapped
                control gaps.
              </small>
            </div>
          </div>

          <div className="cat-domain-grid">
            {(payload?.domains || []).map((d) => (
              <button
                key={d.id}
                type="button"
                className={d.is_ifb_specific ? "cat-domain-card ifb" : "cat-domain-card"}
                onClick={() => {
                  setDomainFilter(d.code);
                  setCoverageFilter("ALL");
                  setShariahOnly(false);
                  setActiveTab("controls");
                }}
              >
                <div className="cat-domain-head">
                  <span className="cat-domain-idx tabular-nums">
                    {String(d.sort_order).padStart(2, "0")} · {d.code}
                  </span>
                  {d.is_ifb_specific && (
                    <span className="cat-ifb-tag">IFB Shariah Domain</span>
                  )}
                </div>
                <b>{d.name}</b>
                <p>{d.description}</p>
                <div className="cat-domain-metrics tabular-nums">
                  <span>{d.control_count} controls</span>
                  <span>·</span>
                  <span>{d.coverage_pct}% mapped</span>
                  <span>·</span>
                  <span>{d.unmapped_count} unmapped</span>
                </div>
                <div className="cat-domain-progress">
                  <i style={{ width: `${d.coverage_pct}%` }} />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: FRAMEWORK MAPPINGS & MAKER/CHECKER WORKFLOW */}
      {activeTab === "mappings" && (
        <div className="cat-mappings-stack">
          {/* Unmapped Control Watchlist */}
          <div className="panel cat-panel">
            <div className="cat-filter-toolbar">
              <div>
                <h3 style={{ margin: 0, fontSize: 13, color: "#182e4b" }}>
                  Unmapped Control Identification ({unmappedControlsList.length})
                </h3>
                <small className="muted">
                  Baseline controls without a framework mapping. Review and assign applicable
                  framework clauses via Maker/Checker workflow.
                </small>
              </div>
              {canEdit && (
                <button
                  type="button"
                  className="primary"
                  onClick={() => openNewMappingModalForControl()}
                >
                  <Plus size={14} /> New Framework Mapping
                </button>
              )}
            </div>

            {unmappedControlsList.length > 0 ? (
              <div className="cat-unmapped-strip">
                {unmappedControlsList.map((uc) => (
                  <div key={uc.id} className="cat-unmapped-card">
                    <div>
                      <span className="ia-code">{uc.control_code}</span>
                      <b>{uc.title}</b>
                      <small>{uc.domain}</small>
                    </div>
                    {canEdit && (
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => openNewMappingModalForControl(uc.id)}
                      >
                        <Link2 size={12} /> Map Now
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="muted" style={{ padding: "8px 0" }}>
                All baseline controls currently have at least one framework mapping.
              </div>
            )}
          </div>

          {/* Mapping Approval & Independent Review Queue */}
          <div className="panel cat-panel">
            <div className="cat-filter-toolbar">
              <div className="rm-header-search" style={{ maxWidth: 300 }}>
                <Search size={15} />
                <input
                  placeholder="Search control, framework, clause, or rationale..."
                  value={mappingQuery}
                  onChange={(e) => setMappingQuery(e.target.value)}
                />
              </div>

              <div className="cat-filter-controls">
                <select
                  className="rm-category-select"
                  aria-label="Filter by Maker/Checker status"
                  value={mappingStatusFilter}
                  onChange={(e) => setMappingStatusFilter(e.target.value)}
                >
                  <option value="ALL">All Checker Statuses</option>
                  <option value="PENDING_APPROVAL">Pending Checker Approval</option>
                  <option value="APPROVED">Approved</option>
                  <option value="DRAFT">Draft</option>
                  <option value="REJECTED">Rejected</option>
                </select>

                <select
                  className="rm-category-select"
                  aria-label="Filter by Independent Review status"
                  value={indReviewFilter}
                  onChange={(e) => setIndReviewFilter(e.target.value)}
                >
                  <option value="ALL">All Independent Reviews</option>
                  <option value="NOT_STARTED">Not Started</option>
                  <option value="IN_REVIEW">In Review</option>
                  <option value="VERIFIED">Verified</option>
                  <option value="CHALLENGED">Challenged</option>
                </select>
              </div>
            </div>

            <div className="cat-table-wrap">
              <table className="cat-table">
                <thead>
                  <tr>
                    <th>Control</th>
                    <th>Framework &amp; Clause</th>
                    <th>Mapping Rationale</th>
                    <th>Maker / Checker</th>
                    <th>Independent Review</th>
                    <th>Workflow Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMappings.map((m) => {
                    const needsDifferentChecker =
                      m.maker_username.toLowerCase() === username.toLowerCase();
                    const checkerVal =
                      checkerSignerByMapping[m.id] ??
                      (needsDifferentChecker ? "Chief GRC Officer" : username);
                    return (
                      <tr key={m.id}>
                        <td>
                          <span className="ia-code">{m.control_code}</span>
                          <b style={{ display: "block", marginTop: 2 }}>{m.control_title}</b>
                        </td>
                        <td>
                          <b>{m.framework_name}</b>
                          <small className="ia-sub">{m.clause_reference}</small>
                        </td>
                        <td style={{ maxWidth: 260 }}>
                          <span style={{ lineHeight: 1.45, display: "block" }}>
                            {m.mapping_rationale}
                          </span>
                        </td>
                        <td>
                          <span className={`status ${m.mapping_status.toLowerCase()}`}>
                            {m.mapping_status.replaceAll("_", " ")}
                          </span>
                          <small className="ia-sub">Maker: {m.maker_username}</small>
                          {m.checker_username && (
                            <small className="ia-sub">Checker: {m.checker_username}</small>
                          )}
                        </td>
                        <td>
                          <span
                            className={`status ${m.independent_review_status.toLowerCase()}`}
                          >
                            {m.independent_review_status.replaceAll("_", " ")}
                          </span>
                          {m.independent_reviewer && (
                            <small className="ia-sub">
                              Reviewer: {m.independent_reviewer}
                            </small>
                          )}
                        </td>
                        <td>
                          {canEdit ? (
                            <div className="cat-map-actions">
                              {(m.mapping_status === "DRAFT" || m.mapping_status === "REJECTED") && (
                                <button
                                  type="button"
                                  className="mini-btn"
                                  disabled={busyAction}
                                  onClick={() => handleMappingWorkflow(m, "SUBMIT")}
                                >
                                  Submit for Checker
                                </button>
                              )}
                              {m.mapping_status === "PENDING_APPROVAL" && (
                                <div className="cat-checker-box">
                                  <input
                                    aria-label="Checker Signer"
                                    value={checkerVal}
                                    onChange={(e) =>
                                      setCheckerSignerByMapping((prev) => ({
                                        ...prev,
                                        [m.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="Checker identity"
                                  />
                                  <div style={{ display: "flex", gap: 4 }}>
                                    <button
                                      type="button"
                                      className="mini-btn cat-approve-btn"
                                      disabled={busyAction}
                                      onClick={() => handleMappingWorkflow(m, "APPROVE")}
                                    >
                                      <CheckCircle2 size={11} /> Approve
                                    </button>
                                    <button
                                      type="button"
                                      className="mini-btn cat-reject-btn"
                                      disabled={busyAction}
                                      onClick={() => handleMappingWorkflow(m, "REJECT")}
                                    >
                                      Reject
                                    </button>
                                  </div>
                                </div>
                              )}
                              {m.mapping_status === "APPROVED" &&
                                m.independent_review_status !== "VERIFIED" && (
                                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                                    <button
                                      type="button"
                                      className="mini-btn cat-approve-btn"
                                      disabled={busyAction}
                                      onClick={() =>
                                        handleMappingWorkflow(m, "INDEPENDENT_REVIEW", "VERIFIED")
                                      }
                                    >
                                      <ShieldCheck size={11} /> Verify Mapping
                                    </button>
                                    <button
                                      type="button"
                                      className="mini-btn cat-reject-btn"
                                      disabled={busyAction}
                                      onClick={() =>
                                        handleMappingWorkflow(m, "INDEPENDENT_REVIEW", "CHALLENGED")
                                      }
                                    >
                                      <FileWarning size={11} /> Challenge
                                    </button>
                                  </div>
                                )}
                              {m.mapping_status === "APPROVED" &&
                                m.independent_review_status === "VERIFIED" && (
                                  <span className="muted">
                                    <ShieldCheck size={12} /> Verified
                                  </span>
                                )}
                            </div>
                          ) : (
                            <span className="muted">View only</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {!filteredMappings.length && (
                    <tr>
                      <td colSpan={6} className="empty">
                        <Filter size={20} />
                        <b>No framework mappings match your filter</b>
                        <small>Adjust filter criteria or create a new framework mapping.</small>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Framework-to-Control Mapping */}
      {canEdit && showNewMapping && (
        <div className="overlay">
          <form className="modal ia-wide-modal" onSubmit={handleCreateMapping}>
            <div className="modal-top">
              <div>
                <div className="eyebrow">FRAMEWORK-TO-CONTROL MAPPING</div>
                <h2>Create framework mapping</h2>
                <p>
                  Link a baseline control to a framework requirement. Mapping requires Maker/Checker
                  approval and does not replace compliance evidence testing.
                </p>
              </div>
              <button
                type="button"
                className="iconbtn"
                onClick={() => setShowNewMapping(false)}
              >
                ×
              </button>
            </div>

            <label>
              Baseline Control
              <select
                value={newMapControlId}
                onChange={(e) => setNewMapControlId(Number(e.target.value))}
                required
              >
                {(payload?.controls || []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.control_code} — {c.title} ({c.domain_code})
                  </option>
                ))}
              </select>
            </label>

            <label>
              Target Framework (16)
              <select
                value={newMapFrameworkId}
                onChange={(e) => setNewMapFrameworkId(Number(e.target.value))}
                required
              >
                {(payload?.frameworks || []).map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} — {f.purpose}
                    {f.conditional ? " (Conditional)" : f.additional_reference ? " (IFB Ref)" : ""}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Clause / Standard Reference
              <input
                required
                value={newMapClause}
                onChange={(e) => setNewMapClause(e.target.value)}
                placeholder="e.g. IFSB-10 Sec 4.2 or ISO 37301 Clause 8.1"
              />
            </label>

            <label>
              Mapping Rationale
              <textarea
                required
                rows={3}
                value={newMapRationale}
                onChange={(e) => setNewMapRationale(e.target.value)}
                placeholder="Explain how this control objective satisfies the referenced framework principle..."
              />
            </label>

            <label className="report-check" style={{ marginTop: 8 }}>
              <input
                type="checkbox"
                checked={newMapSubmitImmediately}
                onChange={(e) => setNewMapSubmitImmediately(e.target.checked)}
              />
              Submit immediately for Checker approval (Segregation of Duties enforced)
            </label>

            <div className="actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setShowNewMapping(false)}
              >
                Cancel
              </button>
              <button className="primary" disabled={busyAction}>
                {busyAction ? "Saving..." : "Save Mapping"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Add Baseline Control */}
      {canEdit && showNewControl && (
        <div className="overlay">
          <form className="modal ia-wide-modal" onSubmit={handleCreateControl}>
            <div className="modal-top">
              <div>
                <div className="eyebrow">IFB CONTROL LIBRARY</div>
                <h2>Add GRC baseline control</h2>
                <p>Register a new control with domain, frequency, evidence, and Shariah flag.</p>
              </div>
              <button
                type="button"
                className="iconbtn"
                onClick={() => setShowNewControl(false)}
              >
                ×
              </button>
            </div>

            <div className="ia-modal-cols">
              <label>
                Control Code
                <input
                  required
                  value={newCtrlCode}
                  onChange={(e) => setNewCtrlCode(e.target.value)}
                  placeholder="CTL-IFB-09"
                />
              </label>
              <label>
                Control Domain
                <select
                  value={newCtrlDomainCode}
                  onChange={(e) => setNewCtrlDomainCode(e.target.value)}
                >
                  {(payload?.domains || []).map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.sort_order}. {d.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label>
              Control Title
              <input
                required
                value={newCtrlTitle}
                onChange={(e) => setNewCtrlTitle(e.target.value)}
                placeholder="Clear control statement"
              />
            </label>

            <div className="ia-modal-cols">
              <label>
                Control Type
                <select
                  value={newCtrlType}
                  onChange={(e) => setNewCtrlType(e.target.value as ControlType)}
                >
                  <option value="Preventive">Preventive</option>
                  <option value="Detective">Detective</option>
                  <option value="Corrective">Corrective</option>
                  <option value="Directive">Directive</option>
                </select>
              </label>
              <label>
                Suggested Review Frequency
                <select
                  value={newCtrlFreq}
                  onChange={(e) => setNewCtrlFreq(e.target.value as ControlFrequency)}
                >
                  <option value="Continuous">Continuous</option>
                  <option value="Per-Transaction">Per-Transaction</option>
                  <option value="Monthly">Monthly</option>
                  <option value="Quarterly">Quarterly</option>
                  <option value="Semi-Annual">Semi-Annual</option>
                  <option value="Annual">Annual</option>
                </select>
              </label>
            </div>

            <div className="ia-modal-cols">
              <label>
                Criticality
                <select
                  value={newCtrlCrit}
                  onChange={(e) => setNewCtrlCrit(e.target.value as CriticalityLevel)}
                >
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="HIGH">HIGH</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="LOW">LOW</option>
                </select>
              </label>
              <label>
                Accountable Owner
                <input
                  value={newCtrlOwner}
                  onChange={(e) => setNewCtrlOwner(e.target.value)}
                />
              </label>
            </div>

            <label>
              Control Objective
              <textarea
                rows={2}
                required
                value={newCtrlObjective}
                onChange={(e) => setNewCtrlObjective(e.target.value)}
                placeholder="Describe the risk mitigated and intended assurance outcome..."
              />
            </label>

            <label>
              Evidence Expectations
              <input
                required
                value={newCtrlEvidence}
                onChange={(e) => setNewCtrlEvidence(e.target.value)}
                placeholder="Expected artifacts, sign-offs, or logs required for testing..."
              />
            </label>

            <label className="report-check" style={{ marginTop: 8 }}>
              <input
                type="checkbox"
                checked={newCtrlShariah}
                onChange={(e) => setNewCtrlShariah(e.target.checked)}
              />
              Requires Shariah Relevance Review
            </label>

            <div className="actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setShowNewControl(false)}
              >
                Cancel
              </button>
              <button className="primary" disabled={busyAction}>
                <BookOpenCheck size={14} /> {busyAction ? "Adding..." : "Add Control"}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
