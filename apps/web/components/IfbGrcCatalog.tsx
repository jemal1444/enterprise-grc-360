"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BarChart3,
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
import { AnimatePresence, MotionConfig, motion } from "motion/react";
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

type CatalogTab = "controls" | "frameworks" | "domains" | "mappings" | "coverage";
type MappingCoverageFilter = "ALL" | "UNMAPPED" | "UNAPPROVED" | "APPROVED";
type DirectCoverageFilter = "ALL" | "UNMAPPED" | "PENDING_OR_DRAFT" | "APPROVED" | "VERIFIED";

const CATALOG_EASE = [0.16, 1, 0.3, 1] as const;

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

  // Dedicated Direct Mapping & Coverage tab state
  const [covDomainFilter, setCovDomainFilter] = useState("ALL");
  const [covFrameworkFilter, setCovFrameworkFilter] = useState("ALL");
  const [covStatusFilter, setCovStatusFilter] = useState<DirectCoverageFilter>("ALL");
  const [covQuery, setCovQuery] = useState("");
  const [showDirectWorkbench, setShowDirectWorkbench] = useState(false);
  const [directMapControlId, setDirectMapControlId] = useState<number>(0);
  const [directMapFrameworkId, setDirectMapFrameworkId] = useState<number>(0);
  const [directMapClause, setDirectMapClause] = useState("");
  const [directMapRationale, setDirectMapRationale] = useState("");
  const [directMapSubmitImmediately, setDirectMapSubmitImmediately] = useState(true);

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

  const activeDomainSummary = useMemo(() => {
    if (domainFilter === "ALL") return null;
    return (payload?.domains || []).find((d) => d.code === domainFilter) || null;
  }, [payload, domainFilter]);

  const coverageMetrics = useMemo(() => {
    const controls = payload?.controls || [];
    const total = controls.length;
    const mapped = payload?.summary.mappedControlsCount ?? 0;
    const approved = payload?.summary.approvedMappedControlsCount ?? 0;
    const verified = payload?.summary.independentlyVerifiedControlsCount ?? 0;
    const ifbCtrls = controls.filter((c) => c.domain_code === "IFB");
    const shariahCtrls = controls.filter((c) => c.shariah_relevant);

    const hasApproved = (id: number) =>
      (mappingsByControl.get(id) || []).some((m) => m.mapping_status === "APPROVED");

    const ifbApproved = ifbCtrls.filter((c) => hasApproved(c.id)).length;
    const shariahApproved = shariahCtrls.filter((c) => hasApproved(c.id)).length;

    return {
      total,
      mapped,
      mappedPct: total ? Math.round((mapped / total) * 100) : 0,
      approved,
      approvedPct: total ? Math.round((approved / total) * 100) : 0,
      verified,
      verifiedPct: total ? Math.round((verified / total) * 100) : 0,
      ifbTotal: ifbCtrls.length,
      ifbApproved,
      ifbPct: ifbCtrls.length ? Math.round((ifbApproved / ifbCtrls.length) * 100) : 0,
      shariahTotal: shariahCtrls.length,
      shariahApproved,
      shariahPct: shariahCtrls.length ? Math.round((shariahApproved / shariahCtrls.length) * 100) : 0,
    };
  }, [payload, mappingsByControl]);

  const filteredCoverageControls = useMemo(() => {
    const controls = payload?.controls || [];
    const q = covQuery.trim().toLowerCase();
    const fwIdNum = covFrameworkFilter !== "ALL" ? Number(covFrameworkFilter) : null;

    return controls.filter((c) => {
      if (covDomainFilter !== "ALL" && c.domain_code !== covDomainFilter) return false;
      const linked = mappingsByControl.get(c.id) || [];

      if (fwIdNum !== null && !linked.some((m) => m.framework_id === fwIdNum)) {
        return false;
      }

      const relevantMappings =
        fwIdNum !== null ? linked.filter((m) => m.framework_id === fwIdNum) : linked;
      const isMapped = relevantMappings.length > 0;
      const isApproved = relevantMappings.some((m) => m.mapping_status === "APPROVED");
      const isVerified = relevantMappings.some(
        (m) => m.mapping_status === "APPROVED" && m.independent_review_status === "VERIFIED"
      );

      if (covStatusFilter === "UNMAPPED" && isMapped) return false;
      if (covStatusFilter === "PENDING_OR_DRAFT" && (!isMapped || isApproved)) return false;
      if (covStatusFilter === "APPROVED" && !isApproved) return false;
      if (covStatusFilter === "VERIFIED" && !isVerified) return false;

      if (q) {
        const fwText = linked
          .map((m) => `${m.framework_name} ${m.clause_reference} ${m.mapping_rationale}`)
          .join(" ");
        const hay = `${c.control_code} ${c.title} ${c.domain} ${c.owner || ""} ${fwText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [payload, covDomainFilter, covFrameworkFilter, covStatusFilter, covQuery, mappingsByControl]);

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

  function openDirectWorkbenchForControl(controlId?: number) {
    const defaultCtrl =
      controlId || unmappedControlsList[0]?.id || payload?.controls[0]?.id || 0;
    const defaultFw =
      covFrameworkFilter !== "ALL"
        ? Number(covFrameworkFilter)
        : payload?.frameworks[0]?.id || 0;
    setDirectMapControlId(defaultCtrl);
    setDirectMapFrameworkId(defaultFw);
    setDirectMapClause("");
    setDirectMapRationale("");
    setDirectMapSubmitImmediately(true);
    setShowDirectWorkbench(true);
  }

  async function handleCreateDirectMapping(e: React.FormEvent) {
    e.preventDefault();
    if (!directMapControlId || !directMapFrameworkId) return;
    setBusyAction(true);
    try {
      const res = await fetch(`${apiBase}/grc-catalog`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          controlId: directMapControlId,
          frameworkId: directMapFrameworkId,
          clauseReference: directMapClause,
          mappingRationale: directMapRationale,
          submitForApproval: directMapSubmitImmediately,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Could not create direct mapping");
      setDirectMapClause("");
      setDirectMapRationale("");
      setShowDirectWorkbench(false);
      onNotify("Direct control-to-framework mapping saved");
      await loadCatalog();
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setBusyAction(false);
    }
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
    <MotionConfig reducedMotion="user">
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
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "coverage"}
            className={activeTab === "coverage" ? "seg-btn active" : "seg-btn"}
            onClick={() => setActiveTab("coverage")}
          >
            <BarChart3 size={14} /> Direct Mapping &amp; Coverage (
            {summary?.approvedCoveragePct ?? 0}%)
          </button>
        </div>
      </div>

      {/* TAB 1: CONTROL LIBRARY */}
      {activeTab === "controls" && (
        <motion.div
          key="tab-controls"
          initial={{ opacity: 0, y: 8, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.2, ease: CATALOG_EASE }}
          className="panel cat-panel"
        >
          <motion.div
            className="cat-filter-shell"
            initial={{ opacity: 0, y: -6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.22, ease: CATALOG_EASE }}
          >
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
                  onChange={(e) => {
                    setDomainFilter(e.target.value);
                    setExpandedControlId(null);
                  }}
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
                  <motion.button
                    type="button"
                    className="mini-btn"
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.16, ease: CATALOG_EASE }}
                    onClick={() => {
                      setControlQuery("");
                      setDomainFilter("ALL");
                      setTypeFilter("ALL");
                      setCriticalityFilter("ALL");
                      setCoverageFilter("ALL");
                      setShariahOnly(false);
                      setExpandedControlId(null);
                    }}
                  >
                    <RotateCcw size={12} /> Reset
                  </motion.button>
                )}
              </div>
            </div>

            {/* Quick Domain Switch Strip */}
            <div className="cat-domain-strip" role="group" aria-label="Quick Domain Switch">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                className={domainFilter === "ALL" ? "cat-domain-chip active" : "cat-domain-chip"}
                onClick={() => {
                  setDomainFilter("ALL");
                  setExpandedControlId(null);
                }}
              >
                <span>All Domains</span>
                <span className="cat-domain-chip-count">
                  {payload?.controls.length ?? 104}
                </span>
              </motion.button>
              {(payload?.domains || []).map((d) => {
                const isSelected = domainFilter === d.code;
                return (
                  <motion.button
                    key={d.code}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    className={`cat-domain-chip ${isSelected ? "active" : ""} ${
                      d.is_ifb_specific ? "ifb-chip" : ""
                    }`}
                    onClick={() => {
                      setDomainFilter(d.code);
                      setExpandedControlId(null);
                    }}
                  >
                    <span>
                      {d.code} · {d.name}
                    </span>
                    <span className="cat-domain-chip-count">{d.control_count}</span>
                  </motion.button>
                );
              })}
            </div>

            {/* Animated Active Domain Context Banner */}
            <AnimatePresence mode="wait">
              {activeDomainSummary && (
                <motion.div
                  key={activeDomainSummary.code}
                  className="cat-domain-banner"
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.985 }}
                  transition={{ duration: 0.18, ease: CATALOG_EASE }}
                >
                  <div className="cat-domain-banner-info">
                    <div className="cat-domain-banner-kicker">
                      <span>
                        DOMAIN {String(activeDomainSummary.sort_order).padStart(2, "0")} ·{" "}
                        {activeDomainSummary.code}
                      </span>
                      <span>·</span>
                      <span>Lead: {activeDomainSummary.lead_role}</span>
                      {activeDomainSummary.is_ifb_specific && (
                        <>
                          <span>·</span>
                          <span>IFB Shariah Domain</span>
                        </>
                      )}
                    </div>
                    <b>{activeDomainSummary.name}</b>
                    <p>{activeDomainSummary.description}</p>
                  </div>
                  <div className="cat-domain-banner-metrics tabular-nums">
                    <div className="cat-domain-banner-stat">
                      <small>Controls</small>
                      <strong>{activeDomainSummary.control_count}</strong>
                    </div>
                    <div className="cat-domain-banner-stat">
                      <small>Approved</small>
                      <strong>{activeDomainSummary.coverage_pct}%</strong>
                    </div>
                    <div className="cat-domain-banner-stat">
                      <small>Unmapped</small>
                      <strong>{activeDomainSummary.unmapped_count}</strong>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          <div className="cat-result-meta tabular-nums">
            Showing <b>{filteredControls.length}</b> of{" "}
            <b>{payload?.controls.length ?? 104}</b> baseline controls
            {activeDomainSummary ? ` in ${activeDomainSummary.name}` : ""}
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
              <motion.tbody
                key={`${domainFilter}-${typeFilter}-${criticalityFilter}-${coverageFilter}-${shariahOnly}`}
                initial={{ opacity: 0.4, scale: 0.995 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.16, ease: CATALOG_EASE }}
              >
                {filteredControls.map((ctrl, idx) => {
                  const linked = mappingsByControl.get(ctrl.id) || [];
                  const approvedCount = linked.filter(
                    (m) => m.mapping_status === "APPROVED"
                  ).length;
                  const isExpanded = expandedControlId === ctrl.id;
                  const critLower = (ctrl.criticality || "MEDIUM").toLowerCase();
                  return (
                    <Fragment key={ctrl.id}>
                      <motion.tr
                        initial={{ opacity: 0, y: 8, scale: 0.985 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{
                          duration: 0.18,
                          delay: Math.min(idx * 0.014, 0.16),
                          ease: CATALOG_EASE,
                        }}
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
                      </motion.tr>
                      {isExpanded && (
                        <motion.tr
                          key={`${ctrl.id}-detail`}
                          className="cat-detail-row"
                          initial={{ opacity: 0, y: -4, scale: 0.99 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.16, ease: CATALOG_EASE }}
                        >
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
                        </motion.tr>
                      )}
                    </Fragment>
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
              </motion.tbody>
            </table>
          </div>
        </motion.div>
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

      {/* TAB 5: DIRECT CONTROL-TO-FRAMEWORK MAPPINGS & COMPLIANCE COVERAGE METRICS */}
      {activeTab === "coverage" && (
        <motion.div
          key="tab-coverage"
          initial={{ opacity: 0, y: 8, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.2, ease: CATALOG_EASE }}
          className="cat-mappings-stack"
        >
          {/* Coverage Metric Strip */}
          <div className="cat-cov-kpi-strip">
            <div className="cat-cov-kpi">
              <small>Direct Mapped Controls</small>
              <strong className="tabular-nums">{coverageMetrics.mappedPct}%</strong>
              <span className="tabular-nums">
                {coverageMetrics.mapped} of {coverageMetrics.total} baseline controls linked
              </span>
              <div className="cat-cov-bar blue">
                <i style={{ width: `${coverageMetrics.mappedPct}%` }} />
              </div>
            </div>
            <div className="cat-cov-kpi">
              <small>Checker-Approved Coverage</small>
              <strong className="tabular-nums">{coverageMetrics.approvedPct}%</strong>
              <span className="tabular-nums">
                {coverageMetrics.approved} controls with Maker/Checker sign-off
              </span>
              <div className="cat-cov-bar">
                <i style={{ width: `${coverageMetrics.approvedPct}%` }} />
              </div>
            </div>
            <div className="cat-cov-kpi">
              <small>Independently Verified Coverage</small>
              <strong className="tabular-nums">{coverageMetrics.verifiedPct}%</strong>
              <span className="tabular-nums">
                {coverageMetrics.verified} controls verified by independent review
              </span>
              <div className="cat-cov-bar teal">
                <i style={{ width: `${coverageMetrics.verifiedPct}%` }} />
              </div>
            </div>
            <div className="cat-cov-kpi">
              <small>IFB &amp; Shariah Assurance Coverage</small>
              <strong className="tabular-nums">{coverageMetrics.shariahPct}%</strong>
              <span className="tabular-nums">
                {coverageMetrics.ifbApproved}/{coverageMetrics.ifbTotal} IFB ·{" "}
                {coverageMetrics.shariahApproved}/{coverageMetrics.shariahTotal} Shariah-flagged
                approved
              </span>
              <div className="cat-cov-bar amber">
                <i style={{ width: `${coverageMetrics.shariahPct}%` }} />
              </div>
            </div>
          </div>

          {/* Domain & Framework Coverage Breakdowns */}
          <div className="cat-coverage-grid">
            <div className="panel cat-panel">
              <div className="cat-filter-toolbar">
                <div>
                  <h3 style={{ margin: 0, fontSize: 13, color: "#182e4b" }}>
                    Domain Compliance Coverage (13)
                  </h3>
                  <small className="muted">
                    Select a domain to filter the direct control-to-framework matrix below.
                  </small>
                </div>
                {covDomainFilter !== "ALL" && (
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => setCovDomainFilter("ALL")}
                  >
                    Clear Domain
                  </button>
                )}
              </div>
              <div className="cat-cov-list">
                {(payload?.domains || []).map((d) => {
                  const selected = covDomainFilter === d.code;
                  return (
                    <button
                      key={d.code}
                      type="button"
                      className={selected ? "cat-cov-row selected" : "cat-cov-row"}
                      onClick={() => setCovDomainFilter(selected ? "ALL" : d.code)}
                    >
                      <div className="cat-cov-row-top">
                        <b>
                          {String(d.sort_order).padStart(2, "0")}. {d.name}
                        </b>
                        <span className="tabular-nums" style={{ fontWeight: 800, color: "#182e4b", fontSize: 10 }}>
                          {d.coverage_pct}%
                        </span>
                      </div>
                      <div className="cat-cov-row-meta tabular-nums">
                        <span>{d.approved_mapped_count} approved</span>
                        <span>·</span>
                        <span>{d.control_count} total</span>
                        <span>·</span>
                        <span>{d.unmapped_count} unmapped</span>
                        {d.shariah_relevant_count > 0 && (
                          <>
                            <span>·</span>
                            <span>{d.shariah_relevant_count} Shariah</span>
                          </>
                        )}
                      </div>
                      <div className="cat-cov-bar">
                        <i style={{ width: `${d.coverage_pct}%` }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="panel cat-panel">
              <div className="cat-filter-toolbar">
                <div>
                  <h3 style={{ margin: 0, fontSize: 13, color: "#182e4b" }}>
                    Framework Coverage Register (16)
                  </h3>
                  <small className="muted">
                    Select any standard to inspect directly mapped controls and clause gaps.
                  </small>
                </div>
                {covFrameworkFilter !== "ALL" && (
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => setCovFrameworkFilter("ALL")}
                  >
                    Clear Framework
                  </button>
                )}
              </div>
              <div className="cat-cov-list">
                {(payload?.frameworks || []).map((f) => {
                  const selected = covFrameworkFilter === String(f.id);
                  const pct = coverageMetrics.total
                    ? Math.round((f.approved_mapping_count / coverageMetrics.total) * 100)
                    : 0;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      className={selected ? "cat-cov-row selected" : "cat-cov-row"}
                      onClick={() => setCovFrameworkFilter(selected ? "ALL" : String(f.id))}
                    >
                      <div className="cat-cov-row-top">
                        <b>
                          {f.name} ({f.code})
                        </b>
                        <span className="tabular-nums" style={{ fontWeight: 800, color: "#182e4b", fontSize: 10 }}>
                          {f.approved_mapping_count} approved
                        </span>
                      </div>
                      <div className="cat-cov-row-meta tabular-nums">
                        <span>{f.applicability_status.replaceAll("_", " ")}</span>
                        <span>·</span>
                        <span>{f.mapping_count} linked clauses</span>
                        <span>·</span>
                        <span>{f.pending_mapping_count} pending checker</span>
                        <span>·</span>
                        <span>{pct}% of baseline</span>
                      </div>
                      <div className="cat-cov-bar blue">
                        <i style={{ width: `${Math.min(100, Math.max(pct, f.mapping_count > 0 ? 4 : 0))}%` }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Direct Control-to-Framework Matrix & Inline Linker */}
          <div className="panel cat-panel">
            <div className="cat-filter-toolbar">
              <div className="rm-header-search" style={{ maxWidth: 300 }}>
                <Search size={15} />
                <input
                  placeholder="Search control, framework, or clause..."
                  value={covQuery}
                  onChange={(e) => setCovQuery(e.target.value)}
                />
                {covQuery && (
                  <button
                    type="button"
                    className="rm-search-clear"
                    onClick={() => setCovQuery("")}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="cat-filter-controls">
                <select
                  className="rm-category-select"
                  aria-label="Filter matrix by domain"
                  value={covDomainFilter}
                  onChange={(e) => setCovDomainFilter(e.target.value)}
                >
                  <option value="ALL">All 13 Domains</option>
                  {(payload?.domains || []).map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.sort_order}. {d.name}
                    </option>
                  ))}
                </select>

                <select
                  className="rm-category-select"
                  aria-label="Filter matrix by framework"
                  value={covFrameworkFilter}
                  onChange={(e) => setCovFrameworkFilter(e.target.value)}
                >
                  <option value="ALL">All 16 Frameworks</option>
                  {(payload?.frameworks || []).map((f) => (
                    <option key={f.id} value={String(f.id)}>
                      {f.name}
                    </option>
                  ))}
                </select>

                <select
                  className="rm-category-select"
                  aria-label="Filter matrix by coverage status"
                  value={covStatusFilter}
                  onChange={(e) => setCovStatusFilter(e.target.value as DirectCoverageFilter)}
                >
                  <option value="ALL">All Coverage States</option>
                  <option value="UNMAPPED">Unmapped Gaps</option>
                  <option value="PENDING_OR_DRAFT">Pending / Draft Only</option>
                  <option value="APPROVED">Checker Approved</option>
                  <option value="VERIFIED">Independently Verified</option>
                </select>

                {(covQuery ||
                  covDomainFilter !== "ALL" ||
                  covFrameworkFilter !== "ALL" ||
                  covStatusFilter !== "ALL") && (
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => {
                      setCovQuery("");
                      setCovDomainFilter("ALL");
                      setCovFrameworkFilter("ALL");
                      setCovStatusFilter("ALL");
                    }}
                  >
                    <RotateCcw size={12} /> Reset
                  </button>
                )}

                {canEdit && (
                  <button
                    type="button"
                    className="primary"
                    onClick={() =>
                      showDirectWorkbench
                        ? setShowDirectWorkbench(false)
                        : openDirectWorkbenchForControl()
                    }
                  >
                    <Plus size={14} />{" "}
                    {showDirectWorkbench ? "Close Linker" : "Direct Link Control"}
                  </button>
                )}
              </div>
            </div>

            <AnimatePresence>
              {canEdit && showDirectWorkbench && (
                <motion.form
                  className="cat-direct-workbench"
                  onSubmit={handleCreateDirectMapping}
                  initial={{ opacity: 0, y: -8, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.985 }}
                  transition={{ duration: 0.18, ease: CATALOG_EASE }}
                >
                  <div className="cat-filter-toolbar">
                    <div>
                      <b style={{ fontSize: 12, color: "#182e4b" }}>
                        Direct Control-to-Framework Clause Linker
                      </b>
                      <small className="muted" style={{ display: "block" }}>
                        Link a baseline control to a regulatory or standard clause. Maker/Checker
                        Segregation of Duties applies upon submission.
                      </small>
                    </div>
                    <button
                      type="button"
                      className="iconbtn"
                      onClick={() => setShowDirectWorkbench(false)}
                      aria-label="Close direct linker"
                    >
                      ×
                    </button>
                  </div>

                  <div className="cat-direct-form-grid">
                    <label>
                      Baseline Control
                      <select
                        value={directMapControlId}
                        onChange={(e) => setDirectMapControlId(Number(e.target.value))}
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
                      Target Framework
                      <select
                        value={directMapFrameworkId}
                        onChange={(e) => setDirectMapFrameworkId(Number(e.target.value))}
                        required
                      >
                        {(payload?.frameworks || []).map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name} ({f.code})
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Clause / Article Reference
                      <input
                        required
                        value={directMapClause}
                        onChange={(e) => setDirectMapClause(e.target.value)}
                        placeholder="e.g. ISO 37301 Cl. 8.2 or IFSB-10 Sec. 3.1"
                      />
                    </label>
                  </div>

                  <label>
                    Mapping Rationale
                    <textarea
                      rows={2}
                      required
                      value={directMapRationale}
                      onChange={(e) => setDirectMapRationale(e.target.value)}
                      placeholder="Explain how this control fulfills the selected framework clause..."
                    />
                  </label>

                  <div className="cat-filter-toolbar">
                    <label className="report-check" style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <input
                        type="checkbox"
                        checked={directMapSubmitImmediately}
                        onChange={(e) => setDirectMapSubmitImmediately(e.target.checked)}
                        style={{ width: "auto" }}
                      />
                      Submit immediately for Checker approval
                    </label>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => setShowDirectWorkbench(false)}
                      >
                        Cancel
                      </button>
                      <button type="submit" className="primary" disabled={busyAction}>
                        <Link2 size={14} /> {busyAction ? "Saving..." : "Save Direct Mapping"}
                      </button>
                    </div>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            <div className="cat-result-meta tabular-nums">
              Showing <b>{filteredCoverageControls.length}</b> controls in coverage matrix
            </div>

            <div className="cat-table-wrap">
              <table className="cat-table">
                <thead>
                  <tr>
                    <th>Control</th>
                    <th>Domain &amp; Criticality</th>
                    <th>Coverage Status</th>
                    <th>Direct Control-to-Framework Mappings</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <motion.tbody
                  key={`${covDomainFilter}-${covFrameworkFilter}-${covStatusFilter}`}
                  initial={{ opacity: 0.4, scale: 0.995 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.16, ease: CATALOG_EASE }}
                >
                  {filteredCoverageControls.map((ctrl, idx) => {
                    const allLinked = mappingsByControl.get(ctrl.id) || [];
                    const displayLinked =
                      covFrameworkFilter !== "ALL"
                        ? allLinked.filter((m) => m.framework_id === Number(covFrameworkFilter))
                        : allLinked;
                    const approvedCnt = allLinked.filter(
                      (m) => m.mapping_status === "APPROVED"
                    ).length;
                    const verifiedCnt = allLinked.filter(
                      (m) =>
                        m.mapping_status === "APPROVED" &&
                        m.independent_review_status === "VERIFIED"
                    ).length;

                    return (
                      <motion.tr
                        key={ctrl.id}
                        initial={{ opacity: 0, y: 8, scale: 0.985 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{
                          duration: 0.18,
                          delay: Math.min(idx * 0.014, 0.16),
                          ease: CATALOG_EASE,
                        }}
                      >
                        <td style={{ minWidth: 210 }}>
                          <span className="ia-code tabular-nums">{ctrl.control_code}</span>
                          <b style={{ display: "block", marginTop: 3, color: "#182e4b" }}>
                            {ctrl.title}
                          </b>
                          <small className="muted">
                            {ctrl.control_type || "Preventive"} · {ctrl.review_frequency || "Quarterly"}
                          </small>
                        </td>
                        <td>
                          <b style={{ display: "block", color: "#182e4b" }}>{ctrl.domain}</b>
                          <small className="muted">
                            {ctrl.criticality}
                            {ctrl.shariah_relevant ? " · Shariah Review" : ""}
                          </small>
                        </td>
                        <td className="tabular-nums">
                          {allLinked.length === 0 ? (
                            <span className="cat-unmapped-tag">Unmapped Gap</span>
                          ) : verifiedCnt > 0 ? (
                            <span className="cat-map-ok" style={{ fontWeight: 800 }}>
                              Independently Verified ({verifiedCnt})
                            </span>
                          ) : approvedCnt > 0 ? (
                            <span className="cat-map-ok" style={{ fontWeight: 800 }}>
                              Checker Approved ({approvedCnt})
                            </span>
                          ) : (
                            <span className="cat-map-pending" style={{ fontWeight: 800 }}>
                              Pending / Draft ({allLinked.length})
                            </span>
                          )}
                        </td>
                        <td style={{ minWidth: 340 }}>
                          {displayLinked.length === 0 ? (
                            <span className="muted">
                              No direct framework clause mapped yet.
                            </span>
                          ) : (
                            <div className="cat-direct-clause-list">
                              {displayLinked.map((m) => {
                                const needsDiffChecker =
                                  m.maker_username.toLowerCase() === username.toLowerCase();
                                const checkerVal =
                                  checkerSignerByMapping[m.id] ??
                                  (needsDiffChecker ? "Chief GRC Officer" : username);
                                return (
                                  <div key={m.id} className="cat-direct-clause-item">
                                    <div className="cat-direct-clause-meta">
                                      <b>
                                        {m.framework_name} · {m.clause_reference}
                                      </b>
                                      <small>
                                        {m.mapping_status.replaceAll("_", " ")} · Maker:{" "}
                                        {m.maker_username}
                                        {m.checker_username
                                          ? ` · Checker: ${m.checker_username}`
                                          : ""}
                                        {m.independent_review_status !== "NOT_STARTED"
                                          ? ` · Review: ${m.independent_review_status.replaceAll("_", " ")}`
                                          : ""}
                                      </small>
                                    </div>
                                    {canEdit && (
                                      <div className="cat-direct-clause-actions">
                                        {(m.mapping_status === "DRAFT" ||
                                          m.mapping_status === "REJECTED") && (
                                          <button
                                            type="button"
                                            className="mini-btn"
                                            disabled={busyAction}
                                            onClick={() => handleMappingWorkflow(m, "SUBMIT")}
                                          >
                                            Submit
                                          </button>
                                        )}
                                        {m.mapping_status === "PENDING_APPROVAL" && (
                                          <>
                                            <input
                                              aria-label={`Checker signer for ${m.control_code}`}
                                              value={checkerVal}
                                              onChange={(e) =>
                                                setCheckerSignerByMapping((prev) => ({
                                                  ...prev,
                                                  [m.id]: e.target.value,
                                                }))
                                              }
                                              style={{
                                                padding: "3px 6px",
                                                fontSize: 9,
                                                width: 110,
                                                borderRadius: 5,
                                                border: "1px solid #cbd5e1",
                                              }}
                                            />
                                            <button
                                              type="button"
                                              className="mini-btn cat-approve-btn"
                                              disabled={busyAction}
                                              onClick={() => handleMappingWorkflow(m, "APPROVE")}
                                            >
                                              Approve
                                            </button>
                                            <button
                                              type="button"
                                              className="mini-btn cat-reject-btn"
                                              disabled={busyAction}
                                              onClick={() => handleMappingWorkflow(m, "REJECT")}
                                            >
                                              Reject
                                            </button>
                                          </>
                                        )}
                                        {m.mapping_status === "APPROVED" &&
                                          m.independent_review_status !== "VERIFIED" && (
                                            <button
                                              type="button"
                                              className="mini-btn cat-approve-btn"
                                              disabled={busyAction}
                                              onClick={() =>
                                                handleMappingWorkflow(
                                                  m,
                                                  "INDEPENDENT_REVIEW",
                                                  "VERIFIED"
                                                )
                                              }
                                            >
                                              <ShieldCheck size={11} /> Verify
                                            </button>
                                          )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </td>
                        <td>
                          {canEdit ? (
                            <button
                              type="button"
                              className="mini-btn"
                              onClick={() => openDirectWorkbenchForControl(ctrl.id)}
                            >
                              <Link2 size={12} /> Link
                            </button>
                          ) : (
                            <span className="muted">Read only</span>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })}
                  {!filteredCoverageControls.length && (
                    <tr>
                      <td colSpan={5} className="empty">
                        <Filter size={20} />
                        <b>No controls match the selected coverage filters</b>
                        <small>Adjust domain, framework, or coverage state filters.</small>
                      </td>
                    </tr>
                  )}
                </motion.tbody>
              </table>
            </div>
          </div>
        </motion.div>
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
    </MotionConfig>
  );
}
