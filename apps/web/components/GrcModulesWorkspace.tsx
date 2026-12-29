"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Download,
  Edit3,
  Filter,
  Network,
  Plus,
  RefreshCw,
  Search,
  Upload,
  X,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { normalizeArrayPayload } from "@/lib/api-normalize";
import { refreshClientSession } from "@/lib/client-session";
import type {
  ChangeRequestRecord,
  GovernanceResolutionRecord,
  IfbProductRecord,
  IncidentRecord,
  IndicatorRecord,
  InfraAssessmentRecord,
  InfraDomain,
  InfraResponseRecord,
  ObligationRecord,
  PolicyRecord,
  PrivacyProcessingRecord,
  ProgramInitiativeRecord,
  PurificationLedgerRecord,
  ShariahRulingRecord,
  VendorRecord,
} from "@/lib/grc-store";

export type FunctionalGrcModule =
  | "Governance"
  | "Compliance"
  | "Third-Party Risk"
  | "Cybersecurity GRC"
  | "Incident & Issue Management"
  | "KPI & KRI Management"
  | "Privacy"
  | "Program Management"
  | "IT Infrastructure Assessment";

export const FUNCTIONAL_GRC_MODULES = new Set<string>([
  "Governance",
  "Compliance",
  "Third-Party Risk",
  "Cybersecurity GRC",
  "Incident & Issue Management",
  "KPI & KRI Management",
  "Privacy",
  "Program Management",
  "IT Infrastructure Assessment",
]);

interface InfraJoinedResponse extends InfraResponseRecord {
  control_ref: string;
  control_title: string;
  pillar: string;
  criticality: string;
  guidance: string | null;
  domain_code: string;
  domain_name: string;
}

interface InfraAssessmentSummaryRow extends InfraAssessmentRecord {
  total_controls?: number;
  compliant_count?: number;
  gap_count?: number;
}

interface GrcModulesWorkspaceProps {
  moduleName: FunctionalGrcModule;
  apiBase: string;
  token: string;
  canEdit: boolean;
  onNotify: (msg: string) => void;
  onRefreshParent?: () => Promise<void> | void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

function statusBadgeClass(raw: string | null | undefined): string {
  const s = String(raw || "").toUpperCase();
  if (
    [
      "APPROVED",
      "ACTIVE",
      "ISSUED",
      "FATWA_ISSUED",
      "COMPLIANT",
      "DISBURSED",
      "CLEARED",
      "DEPLOYED",
      "COMPLETED",
      "MITIGATED",
      "VERIFIED",
      "CLOSED",
      "REMEDIATED",
      "MEETING_SLA",
      "TESTED",
      "GREEN",
      "ON_TRACK",
      "YES",
    ].includes(s)
  ) {
    return "status verified";
  }
  if (
    [
      "NON_COMPLIANT",
      "CRITICAL",
      "REJECTED",
      "REVOKED",
      "SUSPENDED",
      "BREACHED",
      "OVERDUE",
      "OVER_BUDGET",
      "RED",
      "NONE",
      "NO",
    ].includes(s)
  ) {
    return "status reopened";
  }
  if (
    [
      "IN_PROGRESS",
      "PARTIALLY_COMPLIANT",
      "IN_REVIEW",
      "CAB_REVIEW",
      "CONTAINED",
      "WATCHLIST",
      "AMBER",
      "PARTIAL",
      "SSB_APPROVED",
      "INVESTIGATING",
    ].includes(s)
  ) {
    return "status in_progress";
  }
  return "status open";
}

function fmtLabel(val: string | null | undefined): string {
  return String(val || "—").replaceAll("_", " ");
}

function fmtEtb(val: number | string | null | undefined): string {
  const num = Number(val || 0);
  return `${num.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB`;
}

function daysUntilDate(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const ms = Date.parse(dateStr);
  if (!Number.isFinite(ms)) return null;
  return Math.ceil((ms - Date.now()) / 86400000);
}

function csvEscape(val: unknown): string {
  const s = String(val ?? "");
  if (/[",\n]/.test(s)) return `"${s.replaceAll('"', '""')}"`;
  return s;
}

function downloadModuleCsv(filename: string, headers: string[], rows: unknown[][]) {
  const lines = [
    headers.map(csvEscape).join(","),
    ...rows.map((r) => r.map(csvEscape).join(",")),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function GrcModulesWorkspace({
  moduleName,
  apiBase,
  token,
  canEdit,
  onNotify,
}: GrcModulesWorkspaceProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Governance & Shariah
  const [govTab, setGovTab] = useState<"policies" | "shariah" | "resolutions">("policies");
  const [policies, setPolicies] = useState<PolicyRecord[]>([]);
  const [rulings, setRulings] = useState<ShariahRulingRecord[]>([]);
  const [products, setProducts] = useState<IfbProductRecord[]>([]);
  const [purification, setPurification] = useState<PurificationLedgerRecord[]>([]);
  const [resolutions, setResolutions] = useState<GovernanceResolutionRecord[]>([]);

  // Compliance
  const [obligations, setObligations] = useState<ObligationRecord[]>([]);
  const [obFrameworkFilter, setObFrameworkFilter] = useState("ALL");
  const [obStatusFilter, setObStatusFilter] = useState("ALL");

  // Vendors
  const [vendors, setVendors] = useState<VendorRecord[]>([]);
  const [vendorCritFilter, setVendorCritFilter] = useState("ALL");

  // Cybersecurity & Changes
  const [changes, setChanges] = useState<ChangeRequestRecord[]>([]);
  const [changeStatusFilter, setChangeStatusFilter] = useState("ALL");

  // Incidents
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [incidentCatFilter, setIncidentCatFilter] = useState("ALL");

  // Indicators
  const [indicators, setIndicators] = useState<IndicatorRecord[]>([]);
  const [indTypeFilter, setIndTypeFilter] = useState("ALL");

  // Privacy
  const [privacyItems, setPrivacyItems] = useState<PrivacyProcessingRecord[]>([]);
  const [privacyDpiaFilter, setPrivacyDpiaFilter] = useState("ALL");

  // Program
  const [initiatives, setInitiatives] = useState<ProgramInitiativeRecord[]>([]);

  // Infrastructure
  const [infraDomains, setInfraDomains] = useState<InfraDomain[]>([]);
  const [infraAssessments, setInfraAssessments] = useState<InfraAssessmentSummaryRow[]>([]);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<number>(0);
  const [infraResponses, setInfraResponses] = useState<InfraJoinedResponse[]>([]);
  const [selectedDomainCode, setSelectedDomainCode] = useState<string>("ALL");

  // Shared search
  const [searchQuery, setSearchQuery] = useState("");

  // Modal state (typed discriminated union-style object)
  const [modalMode, setModalMode] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formState, setFormState] = useState<Record<string, string | number | boolean>>({});

  const apiFetch = useCallback(
    async (path: string, init?: RequestInit): Promise<Response> => {
      const headers = new Headers(init?.headers || {});
      if (token && !headers.has("Authorization")) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      let res = await fetch(`${apiBase}${path}`, {
        ...init,
        headers,
        credentials: "same-origin",
      });
      if (res.status === 401) {
        const refreshed = await refreshClientSession(apiBase);
        if (refreshed?.accessToken) {
          headers.set("Authorization", `Bearer ${refreshed.accessToken}`);
          res = await fetch(`${apiBase}${path}`, {
            ...init,
            headers,
            credentials: "same-origin",
          });
        }
      }
      return res;
    },
    [apiBase, token]
  );

  const loadModuleData = useCallback(async () => {
    setLoading(true);
    try {
      if (moduleName === "Governance") {
        const [pRes, ruRes, prRes, puRes, resRes] = await Promise.all([
          apiFetch("/policies"),
          apiFetch("/shariah/rulings"),
          apiFetch("/shariah/products"),
          apiFetch("/shariah/purification"),
          apiFetch("/governance/resolutions"),
        ]);
        if (pRes.ok) setPolicies(normalizeArrayPayload<PolicyRecord>(await pRes.json()));
        if (ruRes.ok) setRulings(normalizeArrayPayload<ShariahRulingRecord>(await ruRes.json()));
        if (prRes.ok) setProducts(normalizeArrayPayload<IfbProductRecord>(await prRes.json()));
        if (puRes.ok)
          setPurification(normalizeArrayPayload<PurificationLedgerRecord>(await puRes.json()));
        if (resRes.ok)
          setResolutions(normalizeArrayPayload<GovernanceResolutionRecord>(await resRes.json()));
      } else if (moduleName === "Compliance") {
        const r = await apiFetch("/obligations");
        if (r.ok) setObligations(normalizeArrayPayload<ObligationRecord>(await r.json()));
      } else if (moduleName === "Third-Party Risk") {
        const r = await apiFetch("/vendors");
        if (r.ok) setVendors(normalizeArrayPayload<VendorRecord>(await r.json()));
      } else if (moduleName === "Cybersecurity GRC") {
        const [cRes, iRes] = await Promise.all([apiFetch("/changes"), apiFetch("/incidents")]);
        if (cRes.ok) setChanges(normalizeArrayPayload<ChangeRequestRecord>(await cRes.json()));
        if (iRes.ok) setIncidents(normalizeArrayPayload<IncidentRecord>(await iRes.json()));
      } else if (moduleName === "Incident & Issue Management") {
        const r = await apiFetch("/incidents");
        if (r.ok) setIncidents(normalizeArrayPayload<IncidentRecord>(await r.json()));
      } else if (moduleName === "KPI & KRI Management") {
        const r = await apiFetch("/indicators");
        if (r.ok) setIndicators(normalizeArrayPayload<IndicatorRecord>(await r.json()));
      } else if (moduleName === "Privacy") {
        const r = await apiFetch("/privacy/processing");
        if (r.ok)
          setPrivacyItems(normalizeArrayPayload<PrivacyProcessingRecord>(await r.json()));
      } else if (moduleName === "Program Management") {
        const r = await apiFetch("/program/initiatives");
        if (r.ok)
          setInitiatives(normalizeArrayPayload<ProgramInitiativeRecord>(await r.json()));
      } else if (moduleName === "IT Infrastructure Assessment") {
        const [dRes, aRes] = await Promise.all([
          apiFetch("/infrastructure/domains"),
          apiFetch("/infrastructure/assessments"),
        ]);
        if (dRes.ok) setInfraDomains(normalizeArrayPayload<InfraDomain>(await dRes.json()));
        if (aRes.ok) {
          const list = normalizeArrayPayload<InfraAssessmentSummaryRow>(await aRes.json());
          setInfraAssessments(list);
          if (list.length > 0) {
            setSelectedAssessmentId((prev) =>
              prev && list.some((a) => a.id === prev) ? prev : list[0].id
            );
          }
        }
      }
    } catch {
      onNotify(`Failed to load ${moduleName} records`);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, moduleName, onNotify]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadModuleData();
    }, 0);
    return () => clearTimeout(id);
  }, [loadModuleData]);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearchQuery("");
    }, 0);
    return () => clearTimeout(id);
  }, [moduleName, govTab]);

  const loadInfraResponses = useCallback(
    async (assessmentId: number) => {
      if (!assessmentId) return;
      try {
        const r = await apiFetch(`/infrastructure/assessments/${assessmentId}/responses`);
        if (r.ok) {
          setInfraResponses(normalizeArrayPayload<InfraJoinedResponse>(await r.json()));
        }
      } catch {
        onNotify("Unable to load infrastructure control responses");
      }
    },
    [apiFetch, onNotify]
  );

  useEffect(() => {
    if (moduleName !== "IT Infrastructure Assessment" || selectedAssessmentId <= 0) return;
    const id = setTimeout(() => {
      void loadInfraResponses(selectedAssessmentId);
    }, 0);
    return () => clearTimeout(id);
  }, [moduleName, selectedAssessmentId, loadInfraResponses]);

  function openModal(
    mode: string,
    id: number | null,
    initial: Record<string, string | number | boolean>
  ) {
    setModalMode(mode);
    setEditingId(id);
    setFormState(initial);
  }

  function closeModal() {
    setModalMode(null);
    setEditingId(null);
    setFormState({});
  }

  async function submitJson(
    method: "POST" | "PATCH",
    path: string,
    payload: Record<string, unknown>,
    successMsg: string
  ) {
    setSaving(true);
    try {
      const res = await apiFetch(path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || data?.error || "Operation failed");
      }
      onNotify(successMsg);
      closeModal();
      await loadModuleData();
      if (moduleName === "IT Infrastructure Assessment" && selectedAssessmentId > 0) {
        await loadInfraResponses(selectedAssessmentId);
      }
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function quickPatch(path: string, payload: Record<string, unknown>, successMsg: string) {
    if (!canEdit) return;
    try {
      const res = await apiFetch(path, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || "Update rejected");
      }
      onNotify(successMsg);
      await loadModuleData();
      if (moduleName === "IT Infrastructure Assessment" && selectedAssessmentId > 0) {
        await loadInfraResponses(selectedAssessmentId);
      }
    } catch (err) {
      onNotify((err as Error).message);
    }
  }

  async function handleInfraImport(file: File | null) {
    if (!file || !canEdit) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await apiFetch("/infrastructure/controls/import", {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || "Import failed");
      }
      onNotify(
        `Imported ${data?.importedRows ?? 0} infrastructure controls (${data?.rejectedRows ?? 0} skipped)`
      );
      await loadModuleData();
      if (selectedAssessmentId > 0) {
        await loadInfraResponses(selectedAssessmentId);
      }
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const q = searchQuery.trim().toLowerCase();

  const filteredPolicies = useMemo(
    () =>
      policies.filter(
        (p) =>
          !q ||
          `${p.policy_code} ${p.title} ${p.category} ${p.owner || ""} ${p.status}`
            .toLowerCase()
            .includes(q)
      ),
    [policies, q]
  );

  const filteredRulings = useMemo(
    () =>
      rulings.filter(
        (r) =>
          !q ||
          `${r.ruling_code} ${r.title} ${r.contract_type} ${r.product_code || ""} ${
            r.ssb_scholar_chair || ""
          } ${r.aaoifi_ref || ""} ${r.nbe_ref || ""} ${r.status}`
            .toLowerCase()
            .includes(q)
      ),
    [rulings, q]
  );

  const filteredProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          !q ||
          `${p.product_code} ${p.name} ${p.contract_type} ${p.ruling_code || ""} ${
            p.owner || ""
          } ${p.cbs_ledger_code || ""} ${p.status}`
            .toLowerCase()
            .includes(q)
      ),
    [products, q]
  );

  const filteredPurification = useMemo(
    () =>
      purification.filter(
        (pur) =>
          !q ||
          `${pur.entry_code} ${pur.source_type} ${pur.product_code || ""} ${
            pur.charity_account
          } ${pur.ssb_approval_ref || ""} ${pur.disbursement_status}`
            .toLowerCase()
            .includes(q)
      ),
    [purification, q]
  );

  const filteredResolutions = useMemo(
    () =>
      resolutions.filter(
        (res) =>
          !q ||
          `${res.resolution_code} ${res.title} ${res.committee_name} ${res.owner} ${res.status}`
            .toLowerCase()
            .includes(q)
      ),
    [resolutions, q]
  );

  const filteredInitiatives = useMemo(
    () =>
      initiatives.filter(
        (init) =>
          !q ||
          `${init.code} ${init.title} ${init.release_phase} ${init.domain} ${init.owner || ""} ${
            init.milestones_notes || ""
          } ${init.status}`
            .toLowerCase()
            .includes(q)
      ),
    [initiatives, q]
  );

  const filteredObligations = useMemo(() => {
    return obligations.filter((o) => {
      if (obFrameworkFilter !== "ALL" && (o.framework_code || "") !== obFrameworkFilter) {
        return false;
      }
      if (obStatusFilter !== "ALL" && (o.compliance_status || o.status) !== obStatusFilter) {
        return false;
      }
      if (
        q &&
        !`${o.reference_code || ""} ${o.title} ${o.framework_code || ""} ${o.source || ""} ${
          o.linked_control_code || ""
        } ${o.owner || ""}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [obligations, obFrameworkFilter, obStatusFilter, q]);

  function exportObligationsCsv() {
    const headers = [
      "Reference",
      "Title",
      "Framework",
      "Source",
      "Linked Control",
      "Owner",
      "Due Date",
      "Compliance Status",
      "Assessment Notes",
    ];
    const rows = filteredObligations.map((o) =>
      [
        o.reference_code,
        o.title,
        o.framework_code,
        o.source,
        o.linked_control_code,
        o.owner,
        o.due_date,
        o.compliance_status,
        o.assessment_notes,
      ]
        .map(csvEscape)
        .join(",")
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hijra-compliance-obligations.csv";
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Compliance obligations exported to CSV");
  }

  const obligationFrameworks = useMemo(
    () =>
      Array.from(
        new Set(obligations.map((o) => o.framework_code).filter((v): v is string => Boolean(v)))
      ),
    [obligations]
  );

  const filteredVendors = useMemo(
    () =>
      vendors.filter((v) => {
        if (vendorCritFilter !== "ALL" && (v.criticality || "") !== vendorCritFilter) {
          return false;
        }
        if (
          q &&
          !`${v.vendor_code} ${v.name} ${v.service_category || ""} ${v.api_integration || ""} ${
            v.owner || ""
          }`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [vendors, vendorCritFilter, q]
  );

  const filteredChanges = useMemo(
    () =>
      changes.filter((c) => {
        if (changeStatusFilter !== "ALL" && c.cab_status !== changeStatusFilter) return false;
        if (
          q &&
          !`${c.rfc_code} ${c.title} ${c.system_tier} ${c.owner || ""}`.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [changes, changeStatusFilter, q]
  );

  const filteredIncidents = useMemo(
    () =>
      incidents.filter((inc) => {
        if (incidentCatFilter !== "ALL" && inc.category !== incidentCatFilter) return false;
        if (
          q &&
          !`${inc.incident_code} ${inc.title} ${inc.category} ${inc.owner || ""} ${
            inc.charity_ledger_ref || ""
          }`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [incidents, incidentCatFilter, q]
  );

  const filteredIndicators = useMemo(
    () =>
      indicators.filter((ind) => {
        if (indTypeFilter !== "ALL" && ind.indicator_type !== indTypeFilter) return false;
        if (
          q &&
          !`${ind.code} ${ind.name} ${ind.domain} ${ind.owner || ""}`.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [indicators, indTypeFilter, q]
  );

  const filteredPrivacy = useMemo(
    () =>
      privacyItems.filter((p) => {
        if (privacyDpiaFilter !== "ALL" && p.dpia_status !== privacyDpiaFilter) return false;
        if (
          q &&
          !`${p.activity_name} ${p.data_categories || ""} ${p.lawful_basis || ""} ${
            p.owner || ""
          }`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [privacyItems, privacyDpiaFilter, q]
  );

  const filteredInfraResponses = useMemo(
    () =>
      infraResponses.filter((r) => {
        if (selectedDomainCode !== "ALL" && r.domain_code !== selectedDomainCode) return false;
        if (
          q &&
          !`${r.control_ref} ${r.control_title} ${r.domain_name} ${r.pillar} ${r.owner || ""}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [infraResponses, selectedDomainCode, q]
  );

  const issuedRulingCodes = useMemo(
    () =>
      rulings
        .filter((r) => r.status === "FATWA_ISSUED" || r.status === "ISSUED")
        .map((r) => r.ruling_code),
    [rulings]
  );

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        <motion.section
          key={moduleName}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.22, ease: EASE }}
          style={{ marginBottom: 22 }}
        >
          {/* ================= 1. GOVERNANCE & SHARIAH SSB ================= */}
          {moduleName === "Governance" && (
            <div className="ia-workspace">
              <div className="panel">
                <div className="panel-head" style={{ flexWrap: "wrap", gap: 12 }}>
                  <div>
                    <h3>Policy Lifecycle, Shariah Supervisory Board &amp; IFB Governance</h3>
                    <p>
                      Manage bank-wide policies, SSB Fatwas, SNC-01 IFB product launch gates,
                      charity purification ledgers, and committee resolutions.
                    </p>
                  </div>
                  <div className="segmented-control">
                    <button
                      type="button"
                      className={govTab === "policies" ? "seg-btn active" : "seg-btn"}
                      onClick={() => setGovTab("policies")}
                    >
                      Policies ({policies.length})
                    </button>
                    <button
                      type="button"
                      className={govTab === "shariah" ? "seg-btn active" : "seg-btn"}
                      onClick={() => setGovTab("shariah")}
                    >
                      Shariah &amp; IFB ({rulings.length + products.length})
                    </button>
                    <button
                      type="button"
                      className={govTab === "resolutions" ? "seg-btn active" : "seg-btn"}
                      onClick={() => setGovTab("resolutions")}
                    >
                      Resolutions ({resolutions.length})
                    </button>
                  </div>
                </div>

                <div className="ia-rating-grid" style={{ marginTop: 14 }}>
                  <div className="ia-rating-cell good">
                    <small>Active / Approved Policies</small>
                    <b className="tabular-nums">
                      {
                        policies.filter((p) => p.status === "ACTIVE" || p.status === "APPROVED")
                          .length
                      }{" "}
                      / {policies.length}
                    </b>
                  </div>
                  <div className="ia-rating-cell">
                    <small>Issued SSB Fatwas</small>
                    <b className="tabular-nums">
                      {
                        rulings.filter((r) => r.status === "FATWA_ISSUED" || r.status === "ISSUED")
                          .length
                      }{" "}
                      Active
                    </b>
                  </div>
                  <div className="ia-rating-cell warn">
                    <small>Purification Fund Isolated</small>
                    <b className="tabular-nums">
                      {fmtEtb(purification.reduce((sum, p) => sum + Number(p.amount_etb || 0), 0))}
                    </b>
                  </div>
                </div>
              </div>

              {govTab === "policies" && (
                <div className="panel">
                  <div className="listhead" style={{ marginBottom: 10 }}>
                    <div>
                      <h3>Policies &amp; Procedures Lifecycle</h3>
                      <p>Versioned control policies, Shariah review sign-off, and staff attestation.</p>
                    </div>
                    <div className="list-tools">
                      <div className="search">
                        <Search size={14} />
                        <input
                          placeholder="Search policies..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            className="iconbtn"
                            aria-label="Clear search"
                            onClick={() => setSearchQuery("")}
                            style={{ padding: 2 }}
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        className="secondary whitespace-nowrap shrink-0"
                        disabled={filteredPolicies.length === 0}
                        onClick={() => {
                          downloadModuleCsv(
                            "hijra-policies.csv",
                            [
                              "Policy Code",
                              "Title",
                              "Category",
                              "Version",
                              "Owner",
                              "Shariah Reviewed",
                              "Ack %",
                              "Next Review",
                              "Status",
                            ],
                            filteredPolicies.map((p) => [
                              p.policy_code,
                              p.title,
                              p.category,
                              p.version,
                              p.owner || "",
                              p.shariah_reviewed ? "YES" : "NO",
                              p.acknowledgement_pct,
                              p.review_date || "",
                              p.status,
                            ])
                          );
                          onNotify("Policies exported to CSV");
                        }}
                      >
                        <Download size={14} /> Export CSV
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          className="primary whitespace-nowrap shrink-0"
                          onClick={() =>
                            openModal("policy-create", null, {
                              policyCode: `POL-${String(policies.length + 1).padStart(3, "0")}`,
                              title: "",
                              version: "v1.0",
                              category: "Governance & Risk",
                              owner: "Chief Compliance Officer",
                              effectiveDate: new Date().toISOString().slice(0, 10),
                              reviewDate: "2027-12-31",
                              status: "IN_REVIEW",
                              shariahReviewed: true,
                              acknowledgementPct: 0,
                              summary: "",
                            })
                          }
                        >
                          <Plus size={14} /> New policy
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="tablewrap">
                    <table>
                      <thead>
                        <tr>
                          <th>POLICY</th>
                          <th>CATEGORY</th>
                          <th>VERSION</th>
                          <th>SHARIAH REVIEW</th>
                          <th>ACK %</th>
                          <th>NEXT REVIEW</th>
                          <th>STATUS</th>
                          <th>ACTION</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPolicies.map((p) => (
                          <tr key={p.id}>
                            <td>
                              <b>
                                {p.policy_code} · {p.title}
                              </b>
                              <small className="ia-sub">{p.owner || "Unassigned"}</small>
                            </td>
                            <td>{p.category}</td>
                            <td className="mono-cell">{p.version}</td>
                            <td>{p.shariah_reviewed ? "SSB Cleared" : "Pending"}</td>
                            <td className="tabular-nums">{p.acknowledgement_pct}%</td>
                            <td>{p.review_date || "—"}</td>
                            <td>
                              <span className={statusBadgeClass(p.status)}>
                                {fmtLabel(p.status)}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: "flex", gap: 6 }}>
                                <button
                                  type="button"
                                  className="mini-btn whitespace-nowrap"
                                  disabled={!canEdit}
                                  onClick={() =>
                                    openModal("policy-edit", p.id, {
                                      policyCode: p.policy_code,
                                      title: p.title,
                                      version: p.version,
                                      category: p.category,
                                      owner: p.owner || "",
                                      effectiveDate: p.effective_date || "",
                                      reviewDate: p.review_date || "",
                                      status: p.status,
                                      shariahReviewed: Boolean(p.shariah_reviewed),
                                      acknowledgementPct: p.acknowledgement_pct,
                                      summary: p.summary || "",
                                    })
                                  }
                                >
                                  <Edit3 size={12} /> Edit
                                </button>
                                {canEdit && (
                                  <button
                                    type="button"
                                    className="mini-btn whitespace-nowrap"
                                    onClick={async () => {
                                      try {
                                        const res = await apiFetch("/approvals", {
                                          method: "POST",
                                          headers: { "Content-Type": "application/json" },
                                          body: JSON.stringify({
                                            entityType: "POLICY",
                                            entityId: p.id,
                                            entityCode: p.policy_code,
                                            entityTitle: p.title,
                                            actionSummary: `Approve policy v${p.version} (${p.status})`,
                                            proposedChange: `Annual Maker/Checker sign-off for ${p.policy_code} v${p.version}`,
                                            proposedPayload: {
                                              status: "APPROVED",
                                              version: p.version,
                                            },
                                            dueDate: p.review_date || null,
                                          }),
                                        });
                                        if (res.ok) {
                                          onNotify(`Queued ${p.policy_code} in Maker/Checker Approvals Inbox.`);
                                        } else {
                                          onNotify("Unable to submit policy approval request.");
                                        }
                                      } catch {
                                        onNotify("Network error submitting policy approval.");
                                      }
                                    }}
                                  >
                                    Request Approval
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {govTab === "shariah" && (
                <div className="ia-workspace">
                  <div className="panel">
                    <div className="listhead" style={{ marginBottom: 10 }}>
                      <div>
                        <h3>SSB Fatwas &amp; Shariah Rulings (AAOIFI / NBE IFB)</h3>
                        <p>Issued rulings authorize IFB contract structures and core ledger rules.</p>
                      </div>
                      <div className="list-tools">
                        <div className="search">
                          <Search size={14} />
                          <input
                            placeholder="Search fatwas, products, purification..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                          />
                          {searchQuery && (
                            <button
                              type="button"
                              className="iconbtn"
                              aria-label="Clear search"
                              onClick={() => setSearchQuery("")}
                              style={{ padding: 2 }}
                            >
                              <X size={13} />
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          className="secondary whitespace-nowrap shrink-0"
                          disabled={filteredRulings.length === 0}
                          onClick={() => {
                            downloadModuleCsv(
                              "hijra-ssb-fatwas.csv",
                              [
                                "Fatwa Ref",
                                "Title",
                                "Contract Type",
                                "Product Code",
                                "SSB Chair",
                                "AAOIFI Ref",
                                "NBE Ref",
                                "Effective Date",
                                "Status",
                              ],
                              filteredRulings.map((r) => [
                                r.ruling_code,
                                r.title,
                                r.contract_type,
                                r.product_code || "",
                                r.ssb_scholar_chair,
                                r.aaoifi_ref || "",
                                r.nbe_ref || "",
                                r.effective_date || "",
                                r.status,
                              ])
                            );
                            onNotify("SSB Fatwas exported to CSV");
                          }}
                        >
                          <Download size={14} /> Export CSV
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            className="primary whitespace-nowrap shrink-0"
                            onClick={() =>
                              openModal("ruling-create", null, {
                                rulingCode: `FTW-2026-0${rulings.length + 1}`,
                                title: "",
                                productCode: "",
                                contractType: "Murabaha",
                                ssbScholarChair: "Dr. Sheikh Abdurahman",
                                aaoifiRef: "AAOIFI SS-8",
                                nbeRef: "NBE-IFB-2026",
                                effectiveDate: new Date().toISOString().slice(0, 10),
                                status: "PENDING_SSB",
                                rulingSummary: "",
                              })
                            }
                          >
                            <Plus size={14} /> Issue Fatwa
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="tablewrap">
                      <table>
                        <thead>
                          <tr>
                            <th>FATWA REF</th>
                            <th>TITLE &amp; CONTRACT</th>
                            <th>SSB CHAIR</th>
                            <th>STANDARDS</th>
                            <th>EFFECTIVE</th>
                            <th>STATUS</th>
                            <th>ACTION</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredRulings.map((r) => (
                            <tr key={r.id}>
                              <td className="mono-cell">{r.ruling_code}</td>
                              <td>
                                <b>{r.title}</b>
                                <small className="ia-sub">
                                  {r.contract_type} · Product: {r.product_code || "Bank-wide"}
                                </small>
                              </td>
                              <td>{r.ssb_scholar_chair}</td>
                              <td>
                                {r.aaoifi_ref || "—"} · {r.nbe_ref || "—"}
                              </td>
                              <td>{r.effective_date || "—"}</td>
                              <td>
                                <span className={statusBadgeClass(r.status)}>
                                  {fmtLabel(r.status)}
                                </span>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="mini-btn whitespace-nowrap"
                                  disabled={!canEdit}
                                  onClick={() =>
                                    openModal("ruling-edit", r.id, {
                                      rulingCode: r.ruling_code,
                                      title: r.title,
                                      productCode: r.product_code || "",
                                      contractType: r.contract_type,
                                      ssbScholarChair: r.ssb_scholar_chair,
                                      aaoifiRef: r.aaoifi_ref || "",
                                      nbeRef: r.nbe_ref || "",
                                      effectiveDate: r.effective_date || "",
                                      status: r.status,
                                      rulingSummary: r.ruling_summary || "",
                                    })
                                  }
                                >
                                  Edit
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="panel">
                    <div className="listhead" style={{ marginBottom: 10 }}>
                      <div>
                        <h3>IFB Products Register (SNC-01 Mandatory Fatwa Gate)</h3>
                        <p>
                          Products cannot transition to ACTIVE status unless a valid SSB Fatwa code
                          is linked.
                        </p>
                      </div>
                      <div className="welcome-actions">
                        <button
                          type="button"
                          className="secondary whitespace-nowrap shrink-0"
                          disabled={filteredProducts.length === 0}
                          onClick={() => {
                            downloadModuleCsv(
                              "hijra-ifb-products.csv",
                              [
                                "Product Code",
                                "Name",
                                "Contract Type",
                                "Linked Fatwa",
                                "CBS Ledger",
                                "Profit Sharing Ratio",
                                "PER/IRR Policy",
                                "Security Cleared",
                                "Owner",
                                "Status",
                              ],
                              filteredProducts.map((p) => [
                                p.product_code,
                                p.name,
                                p.contract_type,
                                p.ruling_code || "",
                                p.cbs_ledger_code || "",
                                p.profit_sharing_ratio || "",
                                p.per_irr_reserve_policy || "",
                                p.security_cleared ? "YES" : "NO",
                                p.owner || "",
                                p.status,
                              ])
                            );
                            onNotify("IFB Products exported to CSV");
                          }}
                        >
                          <Download size={14} /> Export CSV
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            className="primary whitespace-nowrap shrink-0"
                            onClick={() =>
                              openModal("product-create", null, {
                                productCode: `IFB-PROD-0${products.length + 1}`,
                                name: "",
                                contractType: "Murabaha",
                                rulingCode: issuedRulingCodes[0] || "",
                                cbsLedgerCode: "",
                                profitSharingRatio: "N/A",
                                perIrrReservePolicy: "PER 1.5% / IRR 1.0%",
                                securityCleared: true,
                                status: "PENDING_APPROVAL",
                                owner: "Head of IFB Products",
                              })
                            }
                          >
                            <Plus size={14} /> New IFB product
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="tablewrap">
                      <table>
                        <thead>
                          <tr>
                            <th>CODE</th>
                            <th>PRODUCT &amp; CONTRACT</th>
                            <th>LINKED FATWA</th>
                            <th>CBS LEDGER</th>
                            <th>PROFIT / RESERVE</th>
                            <th>SECURITY</th>
                            <th>STATUS</th>
                            <th>ACTION</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredProducts.map((p) => (
                            <tr key={p.id}>
                              <td className="mono-cell">{p.product_code}</td>
                              <td>
                                <b>{p.name}</b>
                                <small className="ia-sub">
                                  {p.contract_type} · {p.owner || "Unassigned"}
                                </small>
                              </td>
                              <td className="mono-cell">{p.ruling_code || "UNLINKED"}</td>
                              <td className="mono-cell">{p.cbs_ledger_code || "—"}</td>
                              <td>
                                {p.profit_sharing_ratio || "—"} · {p.per_irr_reserve_policy || "—"}
                              </td>
                              <td>{p.security_cleared ? "Cleared" : "Pending"}</td>
                              <td>
                                <span className={statusBadgeClass(p.status)}>
                                  {fmtLabel(p.status)}
                                </span>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="mini-btn whitespace-nowrap"
                                  disabled={!canEdit}
                                  onClick={() =>
                                    openModal("product-edit", p.id, {
                                      productCode: p.product_code,
                                      name: p.name,
                                      contractType: p.contract_type,
                                      rulingCode: p.ruling_code || "",
                                      cbsLedgerCode: p.cbs_ledger_code || "",
                                      profitSharingRatio: p.profit_sharing_ratio || "",
                                      perIrrReservePolicy: p.per_irr_reserve_policy || "",
                                      securityCleared: Boolean(p.security_cleared),
                                      status: p.status,
                                      owner: p.owner || "",
                                    })
                                  }
                                >
                                  Manage
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="panel">
                    <div className="listhead" style={{ marginBottom: 10 }}>
                      <div>
                        <h3>Charity Purification Ledger (SNC-02)</h3>
                        <p>
                          Segregation and SSB-approved disbursement of non-permissible or late-payment
                          charity income.
                        </p>
                      </div>
                      <div className="welcome-actions">
                        <button
                          type="button"
                          className="secondary whitespace-nowrap shrink-0"
                          disabled={filteredPurification.length === 0}
                          onClick={() => {
                            downloadModuleCsv(
                              "hijra-purification-ledger.csv",
                              [
                                "Entry Code",
                                "Source Type",
                                "Product Code",
                                "Amount (ETB)",
                                "Charity Account",
                                "SSB Approval Ref",
                                "Recorded Date",
                                "Status",
                              ],
                              filteredPurification.map((pur) => [
                                pur.entry_code,
                                pur.source_type,
                                pur.product_code || "",
                                pur.amount_etb,
                                pur.charity_account,
                                pur.ssb_approval_ref || "",
                                pur.recorded_date || "",
                                pur.disbursement_status,
                              ])
                            );
                            onNotify("Purification ledger exported to CSV");
                          }}
                        >
                          <Download size={14} /> Export CSV
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            className="primary whitespace-nowrap shrink-0"
                            onClick={() =>
                              openModal("purification-create", null, {
                                entryCode: `PUR-2026-0${purification.length + 1}`,
                                sourceType: "LATE_PAYMENT_CHARITY",
                                productCode: "IFB-MUR-01",
                                amountEtb: 0,
                                charityAccount: "ET-CHARITY-WAQF-01",
                                disbursementStatus: "ISOLATED",
                                ssbApprovalRef: "",
                                recordedDate: new Date().toISOString().slice(0, 10),
                                notes: "",
                              })
                            }
                          >
                            <Plus size={14} /> Record purification
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="tablewrap">
                      <table>
                        <thead>
                          <tr>
                            <th>ENTRY</th>
                            <th>SOURCE &amp; PRODUCT</th>
                            <th>AMOUNT (ETB)</th>
                            <th>CHARITY ACCOUNT</th>
                            <th>SSB APPROVAL</th>
                            <th>STATUS</th>
                            <th>ACTION</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredPurification.map((pur) => (
                            <tr key={pur.id}>
                              <td className="mono-cell">{pur.entry_code}</td>
                              <td>
                                <b>{fmtLabel(pur.source_type)}</b>
                                <small className="ia-sub">{pur.product_code || "General"}</small>
                              </td>
                              <td className="tabular-nums font-semibold">{fmtEtb(pur.amount_etb)}</td>
                              <td className="mono-cell">{pur.charity_account}</td>
                              <td>{pur.ssb_approval_ref || "Pending"}</td>
                              <td>
                                <span className={statusBadgeClass(pur.disbursement_status)}>
                                  {fmtLabel(pur.disbursement_status)}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: "flex", gap: 6 }}>
                                  <button
                                    type="button"
                                    className="mini-btn whitespace-nowrap"
                                    disabled={!canEdit}
                                    onClick={() =>
                                      openModal("purification-edit", pur.id, {
                                        entryCode: pur.entry_code,
                                        sourceType: pur.source_type,
                                        productCode: pur.product_code || "",
                                        amountEtb: pur.amount_etb,
                                        charityAccount: pur.charity_account,
                                        disbursementStatus: pur.disbursement_status,
                                        ssbApprovalRef: pur.ssb_approval_ref || "",
                                        notes: pur.notes || "",
                                      })
                                    }
                                  >
                                    Update
                                  </button>
                                  {canEdit && String(pur.disbursement_status || "").toUpperCase() !== "DISBURSED" && (
                                    <button
                                      type="button"
                                      className="mini-btn whitespace-nowrap"
                                      style={{ color: "#b91c1c", borderColor: "#fca5a5" }}
                                      onClick={async () => {
                                        try {
                                          const res = await apiFetch("/remediation/escalate", {
                                            method: "POST",
                                            headers: { "Content-Type": "application/json" },
                                            body: JSON.stringify({
                                              sourceType: "PURIFICATION",
                                              sourceId: pur.id,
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
                                                ? `Finding ${payload.finding?.finding_code || ""} already exists.`
                                                : `Escalated ${pur.entry_code} to ${payload.finding?.finding_code || "Audit Finding"}.`
                                            );
                                          } else {
                                            onNotify(payload.message || "Unable to escalate purification item.");
                                          }
                                        } catch {
                                          onNotify("Network error while escalating purification item.");
                                        }
                                      }}
                                    >
                                      Escalate
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {govTab === "resolutions" && (
                <div className="panel">
                  <div className="listhead" style={{ marginBottom: 10 }}>
                    <div>
                      <h3>Board &amp; Executive Committee Resolutions</h3>
                      <p>Track directives from Board Risk Committee, SSB, and Audit Committee.</p>
                    </div>
                    <div className="list-tools">
                      <div className="search">
                        <Search size={14} />
                        <input
                          placeholder="Search resolutions..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            className="iconbtn"
                            aria-label="Clear search"
                            onClick={() => setSearchQuery("")}
                            style={{ padding: 2 }}
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        className="secondary whitespace-nowrap shrink-0"
                        disabled={filteredResolutions.length === 0}
                        onClick={() => {
                          downloadModuleCsv(
                            "hijra-committee-resolutions.csv",
                            [
                              "Code",
                              "Title",
                              "Committee",
                              "Owner",
                              "Meeting Date",
                              "Due Date",
                              "Status",
                            ],
                            filteredResolutions.map((res) => [
                              res.resolution_code,
                              res.title,
                              res.committee_name,
                              res.owner,
                              res.meeting_date || "",
                              res.due_date || "",
                              res.status,
                            ])
                          );
                          onNotify("Committee resolutions exported to CSV");
                        }}
                      >
                        <Download size={14} /> Export CSV
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          className="primary whitespace-nowrap shrink-0"
                          onClick={() =>
                            openModal("resolution-create", null, {
                              resolutionCode: `RES-2026-0${resolutions.length + 1}`,
                              committeeName: "Board Risk & Compliance Committee",
                              meetingDate: new Date().toISOString().slice(0, 10),
                              title: "",
                              owner: "Chief Risk Officer",
                              dueDate: "2027-01-31",
                              status: "OPEN",
                              decisionSummary: "",
                            })
                          }
                        >
                          <Plus size={14} /> Log resolution
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="tablewrap">
                    <table>
                      <thead>
                        <tr>
                          <th>CODE</th>
                          <th>COMMITTEE &amp; TITLE</th>
                          <th>OWNER</th>
                          <th>MEETING DATE</th>
                          <th>DUE DATE</th>
                          <th>STATUS</th>
                          <th>ACTION</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredResolutions.map((res) => (
                          <tr key={res.id}>
                            <td className="mono-cell">{res.resolution_code}</td>
                            <td>
                              <b>{res.title}</b>
                              <small className="ia-sub">{res.committee_name}</small>
                            </td>
                            <td>{res.owner}</td>
                            <td>{res.meeting_date || "—"}</td>
                            <td>{res.due_date || "—"}</td>
                            <td>
                              <span className={statusBadgeClass(res.status)}>
                                {fmtLabel(res.status)}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="mini-btn whitespace-nowrap"
                                disabled={!canEdit}
                                onClick={() =>
                                  openModal("resolution-edit", res.id, {
                                    resolutionCode: res.resolution_code,
                                    committeeName: res.committee_name,
                                    meetingDate: res.meeting_date || "",
                                    title: res.title,
                                    owner: res.owner,
                                    dueDate: res.due_date || "",
                                    status: res.status,
                                    decisionSummary: res.decision_summary || "",
                                  })
                                }
                              >
                                Update
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= 2. COMPLIANCE ================= */}
          {moduleName === "Compliance" && (
            <div className="panel">
              <div className="panel-head" style={{ flexWrap: "wrap", gap: 10 }}>
                <div>
                  <h3>Regulatory Obligations &amp; Compliance Register</h3>
                  <p>
                    Monitor NBE IFB directives, AAOIFI governance standards, ISO 27001/42001, and
                    SWIFT CSP obligations mapped to unified controls.
                  </p>
                </div>
                <div className="welcome-actions">
                  <button
                    type="button"
                    className="secondary whitespace-nowrap"
                    onClick={exportObligationsCsv}
                  >
                    <Download size={14} /> Export CSV
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      className="primary whitespace-nowrap"
                      onClick={() =>
                        openModal("obligation-create", null, {
                          referenceCode: `OBL-${String(obligations.length + 1).padStart(3, "0")}`,
                          title: "",
                          frameworkCode: "NBE-IFB",
                          source: "National Bank of Ethiopia",
                          jurisdiction: "Ethiopia — NBE",
                          linkedControlCode: "SNC-01",
                          owner: "Chief Compliance Officer",
                          effectiveDate: new Date().toISOString().slice(0, 10),
                          dueDate: "2027-03-31",
                          complianceStatus: "NOT_ASSESSED",
                          assessmentNotes: "",
                        })
                      }
                    >
                      <Plus size={14} /> New obligation
                    </button>
                  )}
                </div>
              </div>

              <div className="ia-rating-grid" style={{ marginTop: 14, marginBottom: 14 }}>
                <div className="ia-rating-cell">
                  <small>Total Obligations</small>
                  <b className="tabular-nums">{obligations.length}</b>
                </div>
                <div className="ia-rating-cell good">
                  <small>Compliant</small>
                  <b className="tabular-nums">
                    {obligations.filter((o) => o.compliance_status === "COMPLIANT").length}
                  </b>
                </div>
                <div className="ia-rating-cell warn">
                  <small>Partial / Non-Compliant</small>
                  <b className="tabular-nums">
                    {
                      obligations.filter((o) =>
                        ["PARTIALLY_COMPLIANT", "NON_COMPLIANT"].includes(o.compliance_status)
                      ).length
                    }
                  </b>
                </div>
              </div>

              <div className="list-tools" style={{ marginBottom: 12, flexWrap: "wrap" }}>
                <div className="search" style={{ flex: 1, minWidth: 200 }}>
                  <Search size={14} />
                  <input
                    placeholder="Search reference, title, framework, control..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <select
                  className="ia-inline-select"
                  value={obFrameworkFilter}
                  onChange={(e) => setObFrameworkFilter(e.target.value)}
                >
                  <option value="ALL">All Frameworks</option>
                  {obligationFrameworks.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
                <select
                  className="ia-inline-select"
                  value={obStatusFilter}
                  onChange={(e) => setObStatusFilter(e.target.value)}
                >
                  <option value="ALL">All Statuses</option>
                  <option value="COMPLIANT">Compliant</option>
                  <option value="PARTIALLY_COMPLIANT">Partially Compliant</option>
                  <option value="NON_COMPLIANT">Non-Compliant</option>
                  <option value="NOT_ASSESSED">Not Assessed</option>
                </select>
              </div>

              <div className="tablewrap">
                <table>
                  <thead>
                    <tr>
                      <th>REF</th>
                      <th>OBLIGATION</th>
                      <th>FRAMEWORK</th>
                      <th>LINKED CONTROL</th>
                      <th>OWNER &amp; DUE</th>
                      <th>COMPLIANCE STATUS</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredObligations.map((o) => (
                      <tr key={o.id}>
                        <td className="mono-cell">{o.reference_code || `OBL-${o.id}`}</td>
                        <td>
                          <b>{o.title}</b>
                          <small className="ia-sub">{o.assessment_notes || o.source || "—"}</small>
                        </td>
                        <td className="mono-cell">{o.framework_code || "—"}</td>
                        <td className="mono-cell">{o.linked_control_code || "—"}</td>
                        <td>
                          {o.owner || "Unassigned"}
                          <small className="ia-sub">Due: {o.due_date || "—"}</small>
                        </td>
                        <td>
                          {canEdit ? (
                            <select
                              className="ia-inline-select"
                              value={o.compliance_status || o.status}
                              onChange={(e) =>
                                void quickPatch(
                                  `/obligations/${o.id}`,
                                  { complianceStatus: e.target.value, status: e.target.value },
                                  `Updated ${o.reference_code || o.title}`
                                )
                              }
                            >
                              <option value="COMPLIANT">COMPLIANT</option>
                              <option value="PARTIALLY_COMPLIANT">PARTIALLY COMPLIANT</option>
                              <option value="NON_COMPLIANT">NON-COMPLIANT</option>
                              <option value="NOT_ASSESSED">NOT ASSESSED</option>
                            </select>
                          ) : (
                            <span className={statusBadgeClass(o.compliance_status)}>
                              {fmtLabel(o.compliance_status)}
                            </span>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="mini-btn whitespace-nowrap"
                            disabled={!canEdit}
                            onClick={() =>
                              openModal("obligation-edit", o.id, {
                                referenceCode: o.reference_code || "",
                                title: o.title,
                                frameworkCode: o.framework_code || "NBE-IFB",
                                source: o.source || "",
                                jurisdiction: o.jurisdiction || "Ethiopia — NBE",
                                linkedControlCode: o.linked_control_code || "",
                                owner: o.owner || "",
                                dueDate: o.due_date || "",
                                complianceStatus: o.compliance_status || "NOT_ASSESSED",
                                assessmentNotes: o.assessment_notes || "",
                              })
                            }
                          >
                            <Edit3 size={12} /> Assess
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 3. THIRD-PARTY RISK ================= */}
          {moduleName === "Third-Party Risk" && (
            <div className="panel">
              <div className="panel-head" style={{ flexWrap: "wrap", gap: 10 }}>
                <div>
                  <h3>Third-Party &amp; Fintech API Risk Management (TPR-01..03)</h3>
                  <p>
                    Monitor critical banking providers, API TLS certificates, Shariah compliance
                    attestations, SLA adherence, and exit plan testing.
                  </p>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    className="primary whitespace-nowrap"
                    onClick={() =>
                      openModal("vendor-create", null, {
                        vendorCode: `VND-0${vendors.length + 1}`,
                        name: "",
                        serviceCategory: "Fintech API & Payments",
                        criticality: "HIGH",
                        owner: "Head of Vendor Risk",
                        status: "ACTIVE",
                        apiIntegration: "",
                        shariahCompliant: true,
                        tlsCertExpiry: "2027-06-30",
                        slaStatus: "MEETING_SLA",
                        riskScore: 10,
                        exitPlanStatus: "DOCUMENTED",
                        assessmentNotes: "",
                      })
                    }
                  >
                    <Plus size={14} /> Onboard vendor
                  </button>
                )}
              </div>

              <div className="ia-rating-grid" style={{ marginTop: 14, marginBottom: 14 }}>
                <div className="ia-rating-cell">
                  <small>Monitored Vendors</small>
                  <b className="tabular-nums">{vendors.length}</b>
                </div>
                <div className="ia-rating-cell good">
                  <small>Shariah Compliant</small>
                  <b className="tabular-nums">
                    {vendors.filter((v) => v.shariah_compliant).length} / {vendors.length}
                  </b>
                </div>
                <div className="ia-rating-cell bad">
                  <small>TLS Cert Alerts (&le; 60d)</small>
                  <b className="tabular-nums">
                    {
                      vendors.filter((v) => {
                        const d = daysUntilDate(v.tls_cert_expiry);
                        return d !== null && d <= 60;
                      }).length
                    }
                  </b>
                </div>
              </div>

              <div className="list-tools" style={{ marginBottom: 12 }}>
                <div className="search" style={{ flex: 1 }}>
                  <Search size={14} />
                  <input
                    placeholder="Search vendor, API integration, owner..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <select
                  className="ia-inline-select"
                  value={vendorCritFilter}
                  onChange={(e) => setVendorCritFilter(e.target.value)}
                >
                  <option value="ALL">All Criticalities</option>
                  <option value="CRITICAL">Critical</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>
                <button
                  type="button"
                  className="secondary whitespace-nowrap shrink-0"
                  disabled={filteredVendors.length === 0}
                  onClick={() => {
                    downloadModuleCsv(
                      "hijra-vendors.csv",
                      [
                        "Vendor Code",
                        "Name",
                        "Service Category",
                        "Criticality",
                        "API Integration",
                        "Shariah Compliant",
                        "TLS Cert Expiry",
                        "SLA Status",
                        "Exit Plan",
                        "Risk Score",
                        "Owner",
                      ],
                      filteredVendors.map((v) => [
                        v.vendor_code,
                        v.name,
                        v.service_category || "",
                        v.criticality || "",
                        v.api_integration || "",
                        v.shariah_compliant ? "YES" : "NO",
                        v.tls_cert_expiry || "",
                        v.sla_status,
                        v.exit_plan_status,
                        v.risk_score,
                        v.owner || "",
                      ])
                    );
                    onNotify("Vendors exported to CSV");
                  }}
                >
                  <Download size={14} /> Export CSV
                </button>
              </div>

              <div className="tablewrap">
                <table>
                  <thead>
                    <tr>
                      <th>VENDOR</th>
                      <th>API / SERVICE</th>
                      <th>SHARIAH</th>
                      <th>TLS CERT EXPIRY</th>
                      <th>SLA / EXIT PLAN</th>
                      <th>RISK SCORE</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVendors.map((v) => {
                      const days = daysUntilDate(v.tls_cert_expiry);
                      const certAlert = days !== null && days <= 60;
                      return (
                        <tr key={v.id}>
                          <td>
                            <b>
                              {v.vendor_code} · {v.name}
                            </b>
                            <small className="ia-sub">
                              {v.criticality || "HIGH"} · {v.owner || "Unassigned"}
                            </small>
                          </td>
                          <td>
                            {v.api_integration || "—"}
                            <small className="ia-sub">{v.service_category || "—"}</small>
                          </td>
                          <td>
                            <span
                              className={
                                v.shariah_compliant ? "status verified" : "status reopened"
                              }
                            >
                              {v.shariah_compliant ? "CLEARED" : "REVIEW NEEDED"}
                            </span>
                          </td>
                          <td>
                            <span className={certAlert ? "status reopened" : "mono-cell"}>
                              {v.tls_cert_expiry || "Not tracked"}
                              {days !== null && certAlert ? ` (${days}d)` : ""}
                            </span>
                          </td>
                          <td>
                            <span className={statusBadgeClass(v.sla_status)}>
                              {fmtLabel(v.sla_status)}
                            </span>
                            <small className="ia-sub">Exit: {fmtLabel(v.exit_plan_status)}</small>
                          </td>
                          <td className="tabular-nums font-bold">{v.risk_score} / 25</td>
                          <td>
                            <button
                              type="button"
                              className="mini-btn whitespace-nowrap"
                              disabled={!canEdit}
                              onClick={() =>
                                openModal("vendor-edit", v.id, {
                                  vendorCode: v.vendor_code,
                                  name: v.name,
                                  serviceCategory: v.service_category || "",
                                  criticality: v.criticality || "HIGH",
                                  owner: v.owner || "",
                                  status: v.status,
                                  apiIntegration: v.api_integration || "",
                                  shariahCompliant: Boolean(v.shariah_compliant),
                                  tlsCertExpiry: v.tls_cert_expiry || "",
                                  slaStatus: v.sla_status,
                                  riskScore: v.risk_score,
                                  exitPlanStatus: v.exit_plan_status,
                                  assessmentNotes: v.assessment_notes || "",
                                })
                              }
                            >
                              <Edit3 size={12} /> Review
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 4. CYBERSECURITY GRC ================= */}
          {moduleName === "Cybersecurity GRC" && (
            <div className="ia-workspace">
              <div className="panel">
                <div className="panel-head" style={{ flexWrap: "wrap", gap: 10 }}>
                  <div>
                    <h3>IT Change Control, Security Clearance &amp; Shariah Gate (ITG-01 / ITG-02)</h3>
                    <p>
                      Enforce cybersecurity clearance and Shariah impact review before CAB deployment
                      approval across IFB core systems.
                    </p>
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      className="primary whitespace-nowrap"
                      onClick={() =>
                        openModal("change-create", null, {
                          rfcCode: `RFC-2026-0${changes.length + 1}`,
                          title: "",
                          changeType: "NORMAL",
                          systemTier: "IFB Core Banking",
                          riskScore: 10,
                          securityClearance: "PENDING",
                          shariahImpactRequired: false,
                          shariahClearance: "NOT_REQUIRED",
                          cabStatus: "CAB_REVIEW",
                          owner: "CISO / Change Manager",
                          targetDate: "2027-01-15",
                          rollbackPlan: "",
                          pirNotes: "",
                        })
                      }
                    >
                      <Plus size={14} /> New RFC
                    </button>
                  )}
                </div>

                <div className="ia-rating-grid" style={{ marginTop: 14, marginBottom: 14 }}>
                  <div className="ia-rating-cell">
                    <small>Active Change Requests</small>
                    <b className="tabular-nums">{changes.length}</b>
                  </div>
                  <div className="ia-rating-cell good">
                    <small>Security Cleared</small>
                    <b className="tabular-nums">
                      {changes.filter((c) => c.security_clearance === "CLEARED").length}
                    </b>
                  </div>
                  <div className="ia-rating-cell warn">
                    <small>Open Cyber Incidents</small>
                    <b className="tabular-nums">
                      {
                        incidents.filter(
                          (i) => i.category === "CYBER" && i.status !== "CLOSED"
                        ).length
                      }
                    </b>
                  </div>
                </div>

                <div className="list-tools" style={{ marginBottom: 12 }}>
                  <div className="search" style={{ flex: 1 }}>
                    <Search size={14} />
                    <input
                      placeholder="Search RFC code, title, system tier..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <select
                    className="ia-inline-select"
                    value={changeStatusFilter}
                    onChange={(e) => setChangeStatusFilter(e.target.value)}
                  >
                    <option value="ALL">All CAB Statuses</option>
                    <option value="CAB_REVIEW">CAB Review</option>
                    <option value="APPROVED">Approved</option>
                    <option value="DEPLOYED">Deployed</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                  <button
                    type="button"
                    className="secondary whitespace-nowrap shrink-0"
                    disabled={filteredChanges.length === 0}
                    onClick={() => {
                      downloadModuleCsv(
                        "hijra-change-requests.csv",
                        [
                          "RFC Code",
                          "Title",
                          "Change Type",
                          "System Tier",
                          "Risk Score",
                          "Security Clearance",
                          "Shariah Clearance",
                          "CAB Status",
                          "Target Date",
                          "Owner",
                        ],
                        filteredChanges.map((c) => [
                          c.rfc_code,
                          c.title,
                          c.change_type,
                          c.system_tier,
                          c.risk_score,
                          c.security_clearance,
                          c.shariah_clearance,
                          c.cab_status,
                          c.target_date || "",
                          c.owner || "",
                        ])
                      );
                      onNotify("Change requests exported to CSV");
                    }}
                  >
                    <Download size={14} /> Export CSV
                  </button>
                </div>

                <div className="tablewrap">
                  <table>
                    <thead>
                      <tr>
                        <th>RFC</th>
                        <th>CHANGE &amp; TIER</th>
                        <th>RISK</th>
                        <th>SECURITY CLEARANCE</th>
                        <th>SHARIAH GATE</th>
                        <th>CAB STATUS</th>
                        <th>ACTION</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredChanges.map((c) => (
                        <tr key={c.id}>
                          <td className="mono-cell">{c.rfc_code}</td>
                          <td>
                            <b>{c.title}</b>
                            <small className="ia-sub">
                              {c.change_type} · {c.system_tier} · {c.owner || "Unassigned"}
                            </small>
                          </td>
                          <td className="tabular-nums">{c.risk_score}</td>
                          <td>
                            {canEdit ? (
                              <select
                                className="ia-inline-select"
                                value={c.security_clearance}
                                onChange={(e) =>
                                  void quickPatch(
                                    `/changes/${c.id}`,
                                    { securityClearance: e.target.value },
                                    `Security clearance updated for ${c.rfc_code}`
                                  )
                                }
                              >
                                <option value="PENDING">PENDING</option>
                                <option value="CLEARED">CLEARED</option>
                                <option value="REJECTED">REJECTED</option>
                              </select>
                            ) : (
                              <span className={statusBadgeClass(c.security_clearance)}>
                                {fmtLabel(c.security_clearance)}
                              </span>
                            )}
                          </td>
                          <td>
                            <span className={statusBadgeClass(c.shariah_clearance)}>
                              {fmtLabel(c.shariah_clearance)}
                            </span>
                          </td>
                          <td>
                            <span className={statusBadgeClass(c.cab_status)}>
                              {fmtLabel(c.cab_status)}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="mini-btn whitespace-nowrap"
                              disabled={!canEdit}
                              onClick={() =>
                                openModal("change-edit", c.id, {
                                  rfcCode: c.rfc_code,
                                  title: c.title,
                                  changeType: c.change_type,
                                  systemTier: c.system_tier,
                                  riskScore: c.risk_score,
                                  securityClearance: c.security_clearance,
                                  shariahImpactRequired: Boolean(c.shariah_impact_required),
                                  shariahClearance: c.shariah_clearance,
                                  cabStatus: c.cab_status,
                                  owner: c.owner || "",
                                  targetDate: c.target_date || "",
                                  rollbackPlan: c.rollback_plan || "",
                                  pirNotes: c.pir_notes || "",
                                })
                              }
                            >
                              Manage
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="panel">
                <div className="panel-head">
                  <div>
                    <h3>Linked Cyber &amp; Security Events</h3>
                    <p>Active cybersecurity events monitored alongside CAB changes.</p>
                  </div>
                </div>
                <div className="finding-rows">
                  {incidents
                    .filter((i) => i.category === "CYBER")
                    .map((inc) => (
                      <div className="finding-item-row" key={inc.id}>
                        <div>
                          <b>
                            {inc.incident_code} · {inc.title}
                          </b>
                          <small>
                            {inc.root_cause || "Investigation ongoing"} · CAPA:{" "}
                            {inc.capa_action || "Pending"}
                          </small>
                        </div>
                        <div className="finding-badges">
                          <span className={"priority " + inc.severity.toLowerCase()}>
                            {inc.severity}
                          </span>
                          <span className={statusBadgeClass(inc.status)}>
                            {fmtLabel(inc.status)}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= 5. INCIDENT & ISSUE MANAGEMENT ================= */}
          {moduleName === "Incident & Issue Management" && (
            <div className="panel">
              <div className="panel-head" style={{ flexWrap: "wrap", gap: 10 }}>
                <div>
                  <h3>Incidents, CAPA &amp; SNCR Charity Isolation Register</h3>
                  <p>
                    Track operational, cyber, privacy, and Shariah Non-Compliance (SNCR) incidents
                    with ETB purification ledger linkage and CAPA deadlines.
                  </p>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    className="primary whitespace-nowrap"
                    onClick={() =>
                      openModal("incident-create", null, {
                        incidentCode: `INC-2026-0${incidents.length + 1}`,
                        title: "",
                        category: "SHARIAH_SNCR",
                        severity: "HIGH",
                        owner: "Head of Shariah Risk",
                        status: "OPEN",
                        rootCause: "",
                        financialImpact: 0,
                        nonPermissibleAmount: 0,
                        charityLedgerRef: "",
                        capaAction: "",
                        dueDate: "2027-01-31",
                      })
                    }
                  >
                    <Plus size={14} /> Log incident
                  </button>
                )}
              </div>

              <div className="ia-rating-grid" style={{ marginTop: 14, marginBottom: 14 }}>
                <div className="ia-rating-cell">
                  <small>Open / Contained Incidents</small>
                  <b className="tabular-nums">
                    {incidents.filter((i) => i.status !== "CLOSED").length} / {incidents.length}
                  </b>
                </div>
                <div className="ia-rating-cell warn">
                  <small>Financial Loss Exposure</small>
                  <b className="tabular-nums">
                    {fmtEtb(incidents.reduce((s, i) => s + Number(i.financial_impact || 0), 0))}
                  </b>
                </div>
                <div className="ia-rating-cell bad">
                  <small>SNCR Non-Permissible Income</small>
                  <b className="tabular-nums">
                    {fmtEtb(
                      incidents.reduce((s, i) => s + Number(i.non_permissible_amount || 0), 0)
                    )}
                  </b>
                </div>
              </div>

              <div className="list-tools" style={{ marginBottom: 12 }}>
                <div className="search" style={{ flex: 1 }}>
                  <Search size={14} />
                  <input
                    placeholder="Search code, title, charity ref..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <select
                  className="ia-inline-select"
                  value={incidentCatFilter}
                  onChange={(e) => setIncidentCatFilter(e.target.value)}
                >
                  <option value="ALL">All Categories</option>
                  <option value="SHARIAH_SNCR">Shariah SNCR</option>
                  <option value="CYBER">Cyber</option>
                  <option value="OPERATIONAL">Operational</option>
                  <option value="PRIVACY">Privacy</option>
                </select>
                <button
                  type="button"
                  className="secondary whitespace-nowrap shrink-0"
                  disabled={filteredIncidents.length === 0}
                  onClick={() => {
                    downloadModuleCsv(
                      "hijra-incidents.csv",
                      [
                        "Code",
                        "Title",
                        "Category",
                        "Severity",
                        "Status",
                        "Financial Impact (ETB)",
                        "Non-Permissible Amount (ETB)",
                        "Charity Ledger Ref",
                        "CAPA Action",
                        "Owner",
                        "Due Date",
                      ],
                      filteredIncidents.map((inc) => [
                        inc.incident_code,
                        inc.title,
                        inc.category,
                        inc.severity,
                        inc.status,
                        inc.financial_impact,
                        inc.non_permissible_amount,
                        inc.charity_ledger_ref || "",
                        inc.capa_action || "",
                        inc.owner || "",
                        inc.due_date || "",
                      ])
                    );
                    onNotify("Incidents exported to CSV");
                  }}
                >
                  <Download size={14} /> Export CSV
                </button>
              </div>

              <div className="tablewrap">
                <table>
                  <thead>
                    <tr>
                      <th>CODE</th>
                      <th>INCIDENT &amp; CAPA</th>
                      <th>CATEGORY</th>
                      <th>SEVERITY</th>
                      <th>SNCR / LOSS (ETB)</th>
                      <th>STATUS</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredIncidents.map((inc) => (
                      <tr key={inc.id}>
                        <td className="mono-cell">{inc.incident_code}</td>
                        <td>
                          <b>{inc.title}</b>
                          <small className="ia-sub">
                            {inc.capa_action || inc.root_cause || "—"}
                          </small>
                        </td>
                        <td>{fmtLabel(inc.category)}</td>
                        <td>
                          <span className={"priority " + inc.severity.toLowerCase()}>
                            {inc.severity}
                          </span>
                        </td>
                        <td className="tabular-nums">
                          {Number(inc.non_permissible_amount || 0) > 0
                            ? `${fmtEtb(inc.non_permissible_amount)} (${
                                inc.charity_ledger_ref || "PUR"
                              })`
                            : fmtEtb(inc.financial_impact)}
                        </td>
                        <td>
                          <span className={statusBadgeClass(inc.status)}>
                            {fmtLabel(inc.status)}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="mini-btn whitespace-nowrap"
                            disabled={!canEdit}
                            onClick={() =>
                              openModal("incident-edit", inc.id, {
                                incidentCode: inc.incident_code,
                                title: inc.title,
                                category: inc.category,
                                severity: inc.severity,
                                owner: inc.owner || "",
                                status: inc.status,
                                rootCause: inc.root_cause || "",
                                financialImpact: inc.financial_impact,
                                nonPermissibleAmount: inc.non_permissible_amount,
                                charityLedgerRef: inc.charity_ledger_ref || "",
                                capaAction: inc.capa_action || "",
                                dueDate: inc.due_date || "",
                              })
                            }
                          >
                            Edit CAPA
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 6. KPI & KRI MANAGEMENT ================= */}
          {moduleName === "KPI & KRI Management" && (
            <div className="panel">
              <div className="panel-head" style={{ flexWrap: "wrap", gap: 10 }}>
                <div>
                  <h3>Live KPI, KRI &amp; KCI Threshold Monitoring</h3>
                  <p>
                    Track strategic performance (KPI), risk exposure (KRI), and control effectiveness (KCI) readings; breach status (GREEN / AMBER / RED) is evaluated automatically against thresholds.
                  </p>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    className="primary whitespace-nowrap"
                    onClick={() =>
                      openModal("indicator-create", null, {
                        code: `KRI-${String(indicators.length + 1).padStart(2, "0")}`,
                        name: "",
                        indicatorType: "KRI",
                        domain: "Cybersecurity",
                        currentValue: 0,
                        threshold: 5,
                        targetValue: 0,
                        direction: "LOWER_IS_BETTER",
                        unit: "%",
                        owner: "Chief Risk Officer",
                        escalationNote: "",
                      })
                    }
                  >
                    <Plus size={14} /> New indicator
                  </button>
                )}
              </div>

              <div className="ia-rating-grid" style={{ marginTop: 14, marginBottom: 14 }}>
                <div className="ia-rating-cell good">
                  <small>Within Appetite (GREEN)</small>
                  <b className="tabular-nums">
                    {indicators.filter((i) => i.breach_status === "GREEN").length}
                  </b>
                </div>
                <div className="ia-rating-cell warn">
                  <small>Warning Zone (AMBER)</small>
                  <b className="tabular-nums">
                    {indicators.filter((i) => i.breach_status === "AMBER").length}
                  </b>
                </div>
                <div className="ia-rating-cell bad">
                  <small>Breached (RED)</small>
                  <b className="tabular-nums">
                    {indicators.filter((i) => i.breach_status === "RED").length}
                  </b>
                </div>
              </div>
              <div className="tabular-nums" style={{ fontSize: 11.5, color: "#475569", marginBottom: 12 }}>
                {indicators.filter((i) => i.indicator_type === "KPI").length} KPI ·{" "}
                {indicators.filter((i) => i.indicator_type === "KRI").length} KRI ·{" "}
                {indicators.filter((i) => i.indicator_type === "KCI").length} KCI
              </div>

              <div className="list-tools" style={{ marginBottom: 12 }}>
                <div className="search" style={{ flex: 1 }}>
                  <Search size={14} />
                  <input
                    placeholder="Search indicator code, name, domain..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <select
                  className="ia-inline-select"
                  value={indTypeFilter}
                  onChange={(e) => setIndTypeFilter(e.target.value)}
                >
                  <option value="ALL">KPI, KRI &amp; KCI</option>
                  <option value="KRI">KRI Only (Risk)</option>
                  <option value="KPI">KPI Only (Performance)</option>
                  <option value="KCI">KCI Only (Control)</option>
                </select>
                <button
                  type="button"
                  className="secondary whitespace-nowrap shrink-0"
                  disabled={filteredIndicators.length === 0}
                  onClick={() => {
                    downloadModuleCsv(
                      "hijra-kpi-kri-kci.csv",
                      [
                        "Code",
                        "Type",
                        "Name",
                        "Domain",
                        "Current Value",
                        "Threshold",
                        "Target Value",
                        "Unit",
                        "Breach Status",
                        "Owner",
                      ],
                      filteredIndicators.map((ind) => [
                        ind.code,
                        ind.indicator_type,
                        ind.name,
                        ind.domain,
                        ind.current_value,
                        ind.threshold,
                        ind.target_value,
                        ind.unit || "",
                        ind.breach_status,
                        ind.owner || "",
                      ])
                    );
                    onNotify("KPI, KRI & KCI indicators exported to CSV");
                  }}
                >
                  <Download size={14} /> Export CSV
                </button>
              </div>

              <div className="tablewrap">
                <table>
                  <thead>
                    <tr>
                      <th>CODE</th>
                      <th>INDICATOR</th>
                      <th>CURRENT</th>
                      <th>THRESHOLD</th>
                      <th>TARGET</th>
                      <th>BREACH</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredIndicators.map((ind) => (
                      <tr key={ind.id}>
                        <td className="mono-cell">
                          {ind.code}
                          <small className="ia-sub">{ind.indicator_type}</small>
                        </td>
                        <td>
                          <b>{ind.name}</b>
                          <small className="ia-sub">
                            {ind.domain} · {ind.owner || "Unassigned"}
                            {ind.escalation_note ? ` · ${ind.escalation_note}` : ""}
                          </small>
                        </td>
                        <td className="tabular-nums font-bold">
                          {ind.current_value} {ind.unit || ""}
                        </td>
                        <td className="tabular-nums">
                          {ind.threshold} {ind.unit || ""}
                        </td>
                        <td className="tabular-nums">
                          {ind.target_value} {ind.unit || ""}
                        </td>
                        <td>
                          <span className={statusBadgeClass(ind.breach_status)}>
                            {ind.breach_status}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="mini-btn whitespace-nowrap"
                            disabled={!canEdit}
                            onClick={() =>
                              openModal("indicator-edit", ind.id, {
                                code: ind.code,
                                name: ind.name,
                                indicatorType: ind.indicator_type,
                                domain: ind.domain,
                                currentValue: ind.current_value,
                                threshold: ind.threshold,
                                targetValue: ind.target_value,
                                direction: ind.direction,
                                unit: ind.unit || "",
                                owner: ind.owner || "",
                                escalationNote: ind.escalation_note || "",
                              })
                            }
                          >
                            Record reading
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 7. PRIVACY (RoPA) ================= */}
          {moduleName === "Privacy" && (
            <div className="panel">
              <div className="panel-head" style={{ flexWrap: "wrap", gap: 10 }}>
                <div>
                  <h3>Data Governance &amp; Privacy Processing Inventory (RoPA)</h3>
                  <p>
                    Maintain records of processing activities, lawful bases, retention schedules,
                    cross-border transfer controls, and DPIA status.
                  </p>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    className="primary whitespace-nowrap"
                    onClick={() =>
                      openModal("privacy-create", null, {
                        activityName: "",
                        purpose: "",
                        dataCategories: "Customer PII & Account Metadata",
                        lawfulBasis: "Contractual Necessity & NBE KYC Mandate",
                        owner: "Data Protection Officer",
                        retentionPeriod: "10 years",
                        riskLevel: "MEDIUM",
                        classification: "CONFIDENTIAL",
                        crossBorderTransfer: false,
                        dpiaStatus: "REQUIRED",
                        status: "ACTIVE",
                      })
                    }
                  >
                    <Plus size={14} /> Add RoPA entry
                  </button>
                )}
              </div>

              <div className="ia-rating-grid" style={{ marginTop: 14, marginBottom: 14 }}>
                <div className="ia-rating-cell">
                  <small>Processing Activities</small>
                  <b className="tabular-nums">{privacyItems.length}</b>
                </div>
                <div className="ia-rating-cell warn">
                  <small>Cross-Border Transfers</small>
                  <b className="tabular-nums">
                    {privacyItems.filter((p) => p.cross_border_transfer).length}
                  </b>
                </div>
                <div className="ia-rating-cell good">
                  <small>DPIA Completed</small>
                  <b className="tabular-nums">
                    {privacyItems.filter((p) => p.dpia_status === "COMPLETED").length}
                  </b>
                </div>
              </div>

              <div className="list-tools" style={{ marginBottom: 12 }}>
                <div className="search" style={{ flex: 1 }}>
                  <Search size={14} />
                  <input
                    placeholder="Search processing activity, lawful basis, categories..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <select
                  className="ia-inline-select"
                  value={privacyDpiaFilter}
                  onChange={(e) => setPrivacyDpiaFilter(e.target.value)}
                >
                  <option value="ALL">All DPIA Statuses</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="IN_REVIEW">In Review</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="REQUIRED">Required</option>
                </select>
                <button
                  type="button"
                  className="secondary whitespace-nowrap shrink-0"
                  disabled={filteredPrivacy.length === 0}
                  onClick={() => {
                    downloadModuleCsv(
                      "hijra-privacy-ropa.csv",
                      [
                        "Activity Name",
                        "Data Categories",
                        "Classification",
                        "Lawful Basis",
                        "Retention",
                        "Cross-Border Transfer",
                        "DPIA Status",
                        "Risk Level",
                        "Owner",
                      ],
                      filteredPrivacy.map((p) => [
                        p.activity_name,
                        p.data_categories || "",
                        p.classification,
                        p.lawful_basis || "",
                        p.retention_period || "",
                        p.cross_border_transfer ? "YES" : "NO",
                        p.dpia_status,
                        p.risk_level,
                        p.owner || "",
                      ])
                    );
                    onNotify("Privacy RoPA inventory exported to CSV");
                  }}
                >
                  <Download size={14} /> Export CSV
                </button>
              </div>

              <div className="tablewrap">
                <table>
                  <thead>
                    <tr>
                      <th>PROCESSING ACTIVITY</th>
                      <th>CLASSIFICATION &amp; BASIS</th>
                      <th>RETENTION</th>
                      <th>CROSS-BORDER</th>
                      <th>DPIA STATUS</th>
                      <th>RISK</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPrivacy.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <b>{p.activity_name}</b>
                          <small className="ia-sub">
                            {p.data_categories || "—"} · {p.owner || "Unassigned"}
                          </small>
                        </td>
                        <td>
                          {p.classification}
                          <small className="ia-sub">{p.lawful_basis || "—"}</small>
                        </td>
                        <td>{p.retention_period || "—"}</td>
                        <td>{p.cross_border_transfer ? "Yes (Monitored)" : "Domestic Only"}</td>
                        <td>
                          <span className={statusBadgeClass(p.dpia_status)}>
                            {fmtLabel(p.dpia_status)}
                          </span>
                        </td>
                        <td>
                          <span className={"priority " + p.risk_level.toLowerCase()}>
                            {p.risk_level}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="mini-btn whitespace-nowrap"
                            disabled={!canEdit}
                            onClick={() =>
                              openModal("privacy-edit", p.id, {
                                activityName: p.activity_name,
                                purpose: p.purpose || "",
                                dataCategories: p.data_categories || "",
                                lawfulBasis: p.lawful_basis || "",
                                owner: p.owner || "",
                                retentionPeriod: p.retention_period || "",
                                riskLevel: p.risk_level,
                                classification: p.classification,
                                crossBorderTransfer: Boolean(p.cross_border_transfer),
                                dpiaStatus: p.dpia_status,
                                status: p.status,
                              })
                            }
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 8. PROGRAM MANAGEMENT (R1-R6) ================= */}
          {moduleName === "Program Management" && (
            <div className="panel">
              <div className="panel-head" style={{ flexWrap: "wrap", gap: 10 }}>
                <div>
                  <h3>R1–R6 IFB GRC Transformation Roadmap</h3>
                  <p>
                    Track implementation phases, delivery milestones, and budget posture across the
                    Hijra Bank GRC rollout.
                  </p>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    className="primary whitespace-nowrap"
                    onClick={() =>
                      openModal("program-create", null, {
                        code: `PRG-0${initiatives.length + 1}`,
                        title: "",
                        releasePhase: "R4",
                        domain: "Assurance Automation",
                        owner: "GRC Program Director",
                        startDate: new Date().toISOString().slice(0, 10),
                        targetDate: "2027-06-30",
                        status: "PLANNED",
                        progress: 0,
                        budgetStatus: "ON_TRACK",
                        milestonesNotes: "",
                      })
                    }
                  >
                    <Plus size={14} /> New initiative
                  </button>
                )}
              </div>

              {(() => {
                const avgPct = initiatives.length
                  ? Math.round(
                      initiatives.reduce((s, i) => s + Number(i.progress || 0), 0) /
                        initiatives.length
                    )
                  : 0;
                return (
                  <div style={{ margin: "14px 0 18px" }}>
                    <div className="panel-foot">
                      <span>Overall R1–R6 Program Delivery</span>
                      <b className="tabular-nums">{avgPct}%</b>
                    </div>
                    <div className="progress">
                      <i style={{ width: `${avgPct}%` }} />
                    </div>
                  </div>
                );
              })()}

              <div className="list-tools" style={{ marginBottom: 12 }}>
                <div className="search" style={{ flex: 1 }}>
                  <Search size={14} />
                  <input
                    placeholder="Search initiatives by phase, code, title, owner..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className="iconbtn"
                      aria-label="Clear search"
                      onClick={() => setSearchQuery("")}
                      style={{ padding: 2 }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  className="secondary whitespace-nowrap shrink-0"
                  disabled={filteredInitiatives.length === 0}
                  onClick={() => {
                    downloadModuleCsv(
                      "hijra-program-roadmap.csv",
                      [
                        "Phase",
                        "Code",
                        "Title",
                        "Domain",
                        "Owner",
                        "Target Date",
                        "Progress %",
                        "Budget Status",
                        "Status",
                        "Milestones Notes",
                      ],
                      filteredInitiatives.map((init) => [
                        init.release_phase,
                        init.code,
                        init.title,
                        init.domain,
                        init.owner || "",
                        init.target_date || "",
                        init.progress,
                        init.budget_status,
                        init.status,
                        init.milestones_notes || "",
                      ])
                    );
                    onNotify("Program roadmap exported to CSV");
                  }}
                >
                  <Download size={14} /> Export CSV
                </button>
              </div>

              <div className="tablewrap">
                <table>
                  <thead>
                    <tr>
                      <th>PHASE</th>
                      <th>INITIATIVE &amp; MILESTONES</th>
                      <th>OWNER</th>
                      <th>TARGET DATE</th>
                      <th>PROGRESS</th>
                      <th>BUDGET</th>
                      <th>STATUS</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInitiatives.map((init) => (
                      <tr key={init.id}>
                        <td className="mono-cell">
                          {init.release_phase} · {init.code}
                        </td>
                        <td>
                          <b>{init.title}</b>
                          <small className="ia-sub">{init.milestones_notes || init.domain}</small>
                        </td>
                        <td>{init.owner || "Unassigned"}</td>
                        <td>{init.target_date || "—"}</td>
                        <td className="tabular-nums" style={{ minWidth: 110 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <div className="progress" style={{ flex: 1 }}>
                              <i style={{ width: `${init.progress}%` }} />
                            </div>
                            <b>{init.progress}%</b>
                          </div>
                        </td>
                        <td>
                          <span className={statusBadgeClass(init.budget_status)}>
                            {fmtLabel(init.budget_status)}
                          </span>
                        </td>
                        <td>
                          <span className={statusBadgeClass(init.status)}>
                            {fmtLabel(init.status)}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="mini-btn whitespace-nowrap"
                            disabled={!canEdit}
                            onClick={() =>
                              openModal("program-edit", init.id, {
                                code: init.code,
                                title: init.title,
                                releasePhase: init.release_phase,
                                domain: init.domain,
                                owner: init.owner || "",
                                startDate: init.start_date || "",
                                targetDate: init.target_date || "",
                                status: init.status,
                                progress: init.progress,
                                budgetStatus: init.budget_status,
                                milestonesNotes: init.milestones_notes || "",
                              })
                            }
                          >
                            Update
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= 9. IT INFRASTRUCTURE ASSESSMENT ================= */}
          {moduleName === "IT Infrastructure Assessment" && (
            <div className="ia-workspace">
              <div className="ops-card infra-card" style={{ marginBottom: 0 }}>
                <div
                  className="panel-head"
                  style={{ flexWrap: "wrap", gap: 12, marginBottom: 12 }}
                >
                  <div className="ops-title" style={{ marginBottom: 0 }}>
                    <span className="ops-icon infra">
                      <Network />
                    </span>
                    <div>
                      <b>Six-Domain IT Infrastructure Assessment</b>
                      <small>
                        Select a domain card to filter controls, import workbooks, or record
                        testing answers.
                      </small>
                    </div>
                  </div>
                  <div className="welcome-actions" style={{ flexWrap: "wrap" }}>
                    <select
                      className="ia-engagement-picker"
                      value={selectedAssessmentId || ""}
                      onChange={(e) => setSelectedAssessmentId(Number(e.target.value))}
                    >
                      {infraAssessments.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({a.assessment_date})
                        </option>
                      ))}
                    </select>
                    {canEdit && (
                      <>
                        <label className="mini-upload-btn whitespace-nowrap">
                          <Upload size={14} /> Import CSV/XLSX
                          <input
                            type="file"
                            accept=".csv,.xlsx"
                            hidden
                            onChange={(e) => {
                              const f = e.target.files?.[0] || null;
                              e.target.value = "";
                              void handleInfraImport(f);
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          className="primary whitespace-nowrap"
                          onClick={() =>
                            openModal("infra-assessment-create", null, {
                              name: `IFB Infrastructure Assessment ${new Date().getFullYear()}`,
                              assessor: "Head of IT Infrastructure",
                              assessmentDate: new Date().toISOString().slice(0, 10),
                              status: "IN_PROGRESS",
                            })
                          }
                        >
                          <Plus size={14} /> Launch assessment
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="infra-grid">
                  {infraDomains.map((d, i) => {
                    const isActive = selectedDomainCode === d.code;
                    return (
                      <button
                        type="button"
                        key={d.id}
                        className="infra-domain"
                        onClick={() =>
                          setSelectedDomainCode((prev) => (prev === d.code ? "ALL" : d.code))
                        }
                        style={{
                          textAlign: "left",
                          background: isActive ? "#f3fbf7" : "#fff",
                          borderColor: isActive ? "#249d91" : "#edf0f5",
                        }}
                      >
                        <span>
                          {String(i + 1).padStart(2, "0")} · {d.code}
                        </span>
                        <b>{d.name}</b>
                        <small>{d.description}</small>
                        <em>{d.control_count} controls configured</em>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="panel">
                <div className="ia-rating-grid" style={{ marginBottom: 14 }}>
                  <div className="ia-rating-cell good">
                    <small>Compliant (YES)</small>
                    <b className="tabular-nums">
                      {infraResponses.filter((r) => r.answer === "YES").length}
                    </b>
                  </div>
                  <div className="ia-rating-cell bad">
                    <small>Gaps (NO / PARTIAL)</small>
                    <b className="tabular-nums">
                      {
                        infraResponses.filter(
                          (r) => r.answer === "NO" || r.answer === "PARTIAL"
                        ).length
                      }
                    </b>
                  </div>
                  <div className="ia-rating-cell">
                    <small>Readiness Score</small>
                    <b className="tabular-nums">
                      {(() => {
                        const applicable = infraResponses.filter(
                          (r) => r.answer !== "NA" && r.answer !== "UNANSWERED"
                        );
                        if (!applicable.length) return "0%";
                        const pts = applicable.reduce(
                          (s, r) =>
                            s + (r.answer === "YES" ? 1 : r.answer === "PARTIAL" ? 0.5 : 0),
                          0
                        );
                        return `${Math.round((pts / applicable.length) * 100)}%`;
                      })()}
                    </b>
                  </div>
                </div>

                <div className="list-tools" style={{ marginBottom: 12 }}>
                  <div className="search" style={{ flex: 1 }}>
                    <Search size={14} />
                    <input
                      placeholder="Filter controls by code, title, pillar..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  {selectedDomainCode !== "ALL" && (
                    <button
                      type="button"
                      className="filter-btn"
                      onClick={() => setSelectedDomainCode("ALL")}
                    >
                      <Filter size={13} /> Clear domain ({selectedDomainCode})
                    </button>
                  )}
                  <button
                    type="button"
                    className="secondary whitespace-nowrap shrink-0"
                    disabled={filteredInfraResponses.length === 0}
                    onClick={() => {
                      downloadModuleCsv(
                        "hijra-it-infra-assessment.csv",
                        [
                          "Control Ref",
                          "Title",
                          "Domain",
                          "Pillar",
                          "Answer",
                          "Owner",
                          "Guidance",
                        ],
                        filteredInfraResponses.map((r) => [
                          r.control_ref,
                          r.control_title,
                          r.domain_name,
                          r.pillar,
                          r.answer,
                          r.owner || "",
                          r.guidance || "",
                        ])
                      );
                      onNotify("Infrastructure assessment exported to CSV");
                    }}
                  >
                    <Download size={14} /> Export CSV
                  </button>
                </div>

                <div className="tablewrap">
                  <table>
                    <thead>
                      <tr>
                        <th>CONTROL</th>
                        <th>DOMAIN &amp; PILLAR</th>
                        <th>ANSWER</th>
                        <th>GAP / EVIDENCE</th>
                        <th>STATUS</th>
                        <th>DETAILS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredInfraResponses.map((r) => (
                        <tr key={r.id}>
                          <td>
                            <b>
                              {r.control_ref} · {r.control_title}
                            </b>
                            <small className="ia-sub">{r.guidance || "—"}</small>
                          </td>
                          <td>
                            {r.domain_name}
                            <small className="ia-sub">
                              {r.pillar} · {r.criticality}
                            </small>
                          </td>
                          <td>
                            <div className="ia-result-pills">
                              {(["YES", "PARTIAL", "NO", "NA"] as const).map((ans) => (
                                <button
                                  key={ans}
                                  type="button"
                                  disabled={!canEdit}
                                  className={`ia-res-btn ${
                                    ans === "YES"
                                      ? "pass"
                                      : ans === "NO"
                                        ? "fail"
                                        : "na"
                                  } ${r.answer === ans ? "selected" : ""}`}
                                  onClick={() =>
                                    void quickPatch(
                                      `/infrastructure/responses/${r.id}`,
                                      {
                                        answer: ans,
                                        status: ans === "YES" || ans === "NA" ? "CLOSED" : "OPEN",
                                      },
                                      `${r.control_ref} marked ${ans}`
                                    )
                                  }
                                >
                                  {ans}
                                </button>
                              ))}
                            </div>
                          </td>
                          <td>
                            {r.gap || r.evidence_note || "—"}
                            <small className="ia-sub">Owner: {r.owner || "Unassigned"}</small>
                          </td>
                          <td>
                            <span className={statusBadgeClass(r.status)}>
                              {fmtLabel(r.status)}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="mini-btn whitespace-nowrap"
                              disabled={!canEdit}
                              onClick={() =>
                                openModal("infra-response-edit", r.id, {
                                  controlRef: r.control_ref,
                                  controlTitle: r.control_title,
                                  answer: r.answer,
                                  evidenceNote: r.evidence_note || "",
                                  gap: r.gap || "",
                                  recommendation: r.recommendation || "",
                                  owner: r.owner || "",
                                  targetDate: r.target_date || "",
                                  status: r.status,
                                })
                              }
                            >
                              CAPA / Note
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {loading && (
            <div style={{ marginTop: 8, fontSize: 10, color: "#78859a", display: "flex", gap: 6, alignItems: "center" }}>
              <RefreshCw size={12} /> Synchronizing {moduleName} data...
            </div>
          )}
        </motion.section>
      </AnimatePresence>

      {/* ================= SHARED CREATE / EDIT MODALS ================= */}
      {modalMode && (
        <div className="overlay">
          <form
            className="modal ia-wide-modal"
            onSubmit={(e) => {
              e.preventDefault();
              if (modalMode === "policy-create") {
                void submitJson("POST", "/policies", formState, "Policy created");
              } else if (modalMode === "policy-edit" && editingId) {
                void submitJson("PATCH", `/policies/${editingId}`, formState, "Policy updated");
              } else if (modalMode === "ruling-create") {
                void submitJson("POST", "/shariah/rulings", formState, "SSB Fatwa recorded");
              } else if (modalMode === "ruling-edit" && editingId) {
                void submitJson(
                  "PATCH",
                  `/shariah/rulings/${editingId}`,
                  formState,
                  "SSB Fatwa updated"
                );
              } else if (modalMode === "product-create") {
                void submitJson("POST", "/shariah/products", formState, "IFB product created");
              } else if (modalMode === "product-edit" && editingId) {
                void submitJson(
                  "PATCH",
                  `/shariah/products/${editingId}`,
                  formState,
                  "IFB product updated"
                );
              } else if (modalMode === "purification-create") {
                void submitJson(
                  "POST",
                  "/shariah/purification",
                  formState,
                  "Purification ledger entry recorded"
                );
              } else if (modalMode === "purification-edit" && editingId) {
                void submitJson(
                  "PATCH",
                  `/shariah/purification/${editingId}`,
                  formState,
                  "Purification entry updated"
                );
              } else if (modalMode === "resolution-create") {
                void submitJson(
                  "POST",
                  "/governance/resolutions",
                  formState,
                  "Committee resolution logged"
                );
              } else if (modalMode === "resolution-edit" && editingId) {
                void submitJson(
                  "PATCH",
                  `/governance/resolutions/${editingId}`,
                  formState,
                  "Resolution updated"
                );
              } else if (modalMode === "obligation-create") {
                void submitJson("POST", "/obligations", formState, "Regulatory obligation added");
              } else if (modalMode === "obligation-edit" && editingId) {
                void submitJson(
                  "PATCH",
                  `/obligations/${editingId}`,
                  formState,
                  "Obligation assessment saved"
                );
              } else if (modalMode === "vendor-create") {
                void submitJson("POST", "/vendors", formState, "Vendor onboarded");
              } else if (modalMode === "vendor-edit" && editingId) {
                void submitJson(
                  "PATCH",
                  `/vendors/${editingId}`,
                  formState,
                  "Vendor assessment updated"
                );
              } else if (modalMode === "change-create") {
                void submitJson("POST", "/changes", formState, "Change request created");
              } else if (modalMode === "change-edit" && editingId) {
                void submitJson(
                  "PATCH",
                  `/changes/${editingId}`,
                  formState,
                  "Change request updated"
                );
              } else if (modalMode === "incident-create") {
                void submitJson("POST", "/incidents", formState, "Incident logged");
              } else if (modalMode === "incident-edit" && editingId) {
                void submitJson(
                  "PATCH",
                  `/incidents/${editingId}`,
                  formState,
                  "Incident & CAPA updated"
                );
              } else if (modalMode === "indicator-create") {
                void submitJson("POST", "/indicators", formState, "Indicator created");
              } else if (modalMode === "indicator-edit" && editingId) {
                void submitJson(
                  "PATCH",
                  `/indicators/${editingId}`,
                  formState,
                  "Indicator reading updated"
                );
              } else if (modalMode === "privacy-create") {
                void submitJson(
                  "POST",
                  "/privacy/processing",
                  formState,
                  "Privacy RoPA entry created"
                );
              } else if (modalMode === "privacy-edit" && editingId) {
                void submitJson(
                  "PATCH",
                  `/privacy/processing/${editingId}`,
                  formState,
                  "Privacy RoPA entry updated"
                );
              } else if (modalMode === "program-create") {
                void submitJson(
                  "POST",
                  "/program/initiatives",
                  formState,
                  "Program initiative created"
                );
              } else if (modalMode === "program-edit" && editingId) {
                void submitJson(
                  "PATCH",
                  `/program/initiatives/${editingId}`,
                  formState,
                  "Program initiative updated"
                );
              } else if (modalMode === "infra-assessment-create") {
                void submitJson(
                  "POST",
                  "/infrastructure/assessments",
                  formState,
                  "Infrastructure assessment launched"
                );
              } else if (modalMode === "infra-response-edit" && editingId) {
                void submitJson(
                  "PATCH",
                  `/infrastructure/responses/${editingId}`,
                  formState,
                  "Control response & CAPA saved"
                );
              }
            }}
          >
            <div className="modal-top">
              <div>
                <div className="eyebrow">{moduleName.toUpperCase()}</div>
                <h2>
                  {modalMode.endsWith("-create") ? "Create Record" : "Update Record"}
                </h2>
              </div>
              <button type="button" className="iconbtn" onClick={closeModal}>
                <X size={16} />
              </button>
            </div>

            {(modalMode === "policy-create" || modalMode === "policy-edit") && (
              <div className="ia-modal-cols">
                <label>
                  Policy Code
                  <input
                    required
                    disabled={modalMode === "policy-edit"}
                    value={String(formState.policyCode || "")}
                    onChange={(e) => setFormState({ ...formState, policyCode: e.target.value })}
                  />
                </label>
                <label>
                  Version
                  <input
                    value={String(formState.version || "")}
                    onChange={(e) => setFormState({ ...formState, version: e.target.value })}
                  />
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Title
                  <input
                    required
                    value={String(formState.title || "")}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  />
                </label>
                <label>
                  Category
                  <input
                    value={String(formState.category || "")}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                  />
                </label>
                <label>
                  Owner
                  <input
                    value={String(formState.owner || "")}
                    onChange={(e) => setFormState({ ...formState, owner: e.target.value })}
                  />
                </label>
                <label>
                  Status
                  <select
                    value={String(formState.status || "DRAFT")}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="IN_REVIEW">IN REVIEW</option>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="APPROVED">APPROVED</option>
                    <option value="RETIRED">RETIRED</option>
                  </select>
                </label>
                <label>
                  Acknowledgement %
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={Number(formState.acknowledgementPct || 0)}
                    onChange={(e) =>
                      setFormState({ ...formState, acknowledgementPct: Number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  Next Review Date
                  <input
                    type="date"
                    value={String(formState.reviewDate || "")}
                    onChange={(e) => setFormState({ ...formState, reviewDate: e.target.value })}
                  />
                </label>
                <label className="report-check" style={{ alignSelf: "end", paddingBottom: 10 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(formState.shariahReviewed)}
                    onChange={(e) =>
                      setFormState({ ...formState, shariahReviewed: e.target.checked })
                    }
                  />
                  Shariah Board Reviewed
                </label>
              </div>
            )}

            {(modalMode === "ruling-create" || modalMode === "ruling-edit") && (
              <div className="ia-modal-cols">
                <label>
                  Fatwa Code
                  <input
                    required
                    disabled={modalMode === "ruling-edit"}
                    value={String(formState.rulingCode || "")}
                    onChange={(e) => setFormState({ ...formState, rulingCode: e.target.value })}
                  />
                </label>
                <label>
                  Contract Type
                  <input
                    required
                    value={String(formState.contractType || "")}
                    onChange={(e) => setFormState({ ...formState, contractType: e.target.value })}
                  />
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Ruling Title
                  <input
                    required
                    value={String(formState.title || "")}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  />
                </label>
                <label>
                  SSB Scholar Chair
                  <input
                    required
                    value={String(formState.ssbScholarChair || "")}
                    onChange={(e) =>
                      setFormState({ ...formState, ssbScholarChair: e.target.value })
                    }
                  />
                </label>
                <label>
                  Status
                  <select
                    value={String(formState.status || "PENDING_SSB")}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                  >
                    <option value="PENDING_SSB">PENDING SSB</option>
                    <option value="FATWA_ISSUED">FATWA ISSUED</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                    <option value="REVOKED">REVOKED</option>
                  </select>
                </label>
                <label>
                  AAOIFI Reference
                  <input
                    value={String(formState.aaoifiRef || "")}
                    onChange={(e) => setFormState({ ...formState, aaoifiRef: e.target.value })}
                  />
                </label>
                <label>
                  NBE Directive Ref
                  <input
                    value={String(formState.nbeRef || "")}
                    onChange={(e) => setFormState({ ...formState, nbeRef: e.target.value })}
                  />
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Ruling Summary
                  <input
                    value={String(formState.rulingSummary || "")}
                    onChange={(e) => setFormState({ ...formState, rulingSummary: e.target.value })}
                  />
                </label>
              </div>
            )}

            {(modalMode === "product-create" || modalMode === "product-edit") && (
              <div className="ia-modal-cols">
                <label>
                  Product Code
                  <input
                    required
                    disabled={modalMode === "product-edit"}
                    value={String(formState.productCode || "")}
                    onChange={(e) => setFormState({ ...formState, productCode: e.target.value })}
                  />
                </label>
                <label>
                  Contract Type
                  <input
                    required
                    value={String(formState.contractType || "")}
                    onChange={(e) => setFormState({ ...formState, contractType: e.target.value })}
                  />
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Product Name
                  <input
                    required
                    value={String(formState.name || "")}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  />
                </label>
                <label>
                  Linked SSB Fatwa (SNC-01 Gate)
                  <input
                    list="issued-fatwa-list"
                    value={String(formState.rulingCode || "")}
                    onChange={(e) => setFormState({ ...formState, rulingCode: e.target.value })}
                    placeholder="e.g. FTW-2026-01"
                  />
                  <datalist id="issued-fatwa-list">
                    {issuedRulingCodes.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </label>
                <label>
                  Status
                  <select
                    value={String(formState.status || "PENDING_APPROVAL")}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                  >
                    <option value="PENDING_APPROVAL">PENDING APPROVAL</option>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                  </select>
                </label>
                <label>
                  CBS Ledger Code
                  <input
                    value={String(formState.cbsLedgerCode || "")}
                    onChange={(e) => setFormState({ ...formState, cbsLedgerCode: e.target.value })}
                  />
                </label>
                <label>
                  Owner
                  <input
                    value={String(formState.owner || "")}
                    onChange={(e) => setFormState({ ...formState, owner: e.target.value })}
                  />
                </label>
              </div>
            )}

            {(modalMode === "purification-create" || modalMode === "purification-edit") && (
              <div className="ia-modal-cols">
                <label>
                  Entry Code
                  <input
                    required
                    disabled={modalMode === "purification-edit"}
                    value={String(formState.entryCode || "")}
                    onChange={(e) => setFormState({ ...formState, entryCode: e.target.value })}
                  />
                </label>
                <label>
                  Amount (ETB)
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={Number(formState.amountEtb || 0)}
                    onChange={(e) =>
                      setFormState({ ...formState, amountEtb: Number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  Source Type
                  <input
                    required
                    value={String(formState.sourceType || "")}
                    onChange={(e) => setFormState({ ...formState, sourceType: e.target.value })}
                  />
                </label>
                <label>
                  Disbursement Status
                  <select
                    value={String(formState.disbursementStatus || "ISOLATED")}
                    onChange={(e) =>
                      setFormState({ ...formState, disbursementStatus: e.target.value })
                    }
                  >
                    <option value="ISOLATED">ISOLATED</option>
                    <option value="SSB_APPROVED">SSB APPROVED</option>
                    <option value="DISBURSED">DISBURSED</option>
                  </select>
                </label>
                <label>
                  Charity Account
                  <input
                    required
                    value={String(formState.charityAccount || "")}
                    onChange={(e) => setFormState({ ...formState, charityAccount: e.target.value })}
                  />
                </label>
                <label>
                  SSB Approval Ref
                  <input
                    value={String(formState.ssbApprovalRef || "")}
                    onChange={(e) => setFormState({ ...formState, ssbApprovalRef: e.target.value })}
                  />
                </label>
              </div>
            )}

            {(modalMode === "resolution-create" || modalMode === "resolution-edit") && (
              <div className="ia-modal-cols">
                <label>
                  Resolution Code
                  <input
                    required
                    disabled={modalMode === "resolution-edit"}
                    value={String(formState.resolutionCode || "")}
                    onChange={(e) => setFormState({ ...formState, resolutionCode: e.target.value })}
                  />
                </label>
                <label>
                  Committee Name
                  <input
                    required
                    value={String(formState.committeeName || "")}
                    onChange={(e) => setFormState({ ...formState, committeeName: e.target.value })}
                  />
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Resolution Title
                  <input
                    required
                    value={String(formState.title || "")}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  />
                </label>
                <label>
                  Owner
                  <input
                    required
                    value={String(formState.owner || "")}
                    onChange={(e) => setFormState({ ...formState, owner: e.target.value })}
                  />
                </label>
                <label>
                  Status
                  <select
                    value={String(formState.status || "OPEN")}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="OVERDUE">OVERDUE</option>
                  </select>
                </label>
                <label>
                  Due Date
                  <input
                    type="date"
                    value={String(formState.dueDate || "")}
                    onChange={(e) => setFormState({ ...formState, dueDate: e.target.value })}
                  />
                </label>
                <label>
                  Decision Summary
                  <input
                    value={String(formState.decisionSummary || "")}
                    onChange={(e) =>
                      setFormState({ ...formState, decisionSummary: e.target.value })
                    }
                  />
                </label>
              </div>
            )}

            {(modalMode === "obligation-create" || modalMode === "obligation-edit") && (
              <div className="ia-modal-cols">
                <label>
                  Reference Code
                  <input
                    value={String(formState.referenceCode || "")}
                    onChange={(e) => setFormState({ ...formState, referenceCode: e.target.value })}
                  />
                </label>
                <label>
                  Framework Code
                  <input
                    value={String(formState.frameworkCode || "")}
                    onChange={(e) => setFormState({ ...formState, frameworkCode: e.target.value })}
                  />
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Obligation Title
                  <input
                    required
                    value={String(formState.title || "")}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  />
                </label>
                <label>
                  Linked Unified Control
                  <input
                    value={String(formState.linkedControlCode || "")}
                    onChange={(e) =>
                      setFormState({ ...formState, linkedControlCode: e.target.value })
                    }
                  />
                </label>
                <label>
                  Compliance Status
                  <select
                    value={String(formState.complianceStatus || "NOT_ASSESSED")}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        complianceStatus: e.target.value,
                        status: e.target.value,
                      })
                    }
                  >
                    <option value="COMPLIANT">COMPLIANT</option>
                    <option value="PARTIALLY_COMPLIANT">PARTIALLY COMPLIANT</option>
                    <option value="NON_COMPLIANT">NON-COMPLIANT</option>
                    <option value="NOT_ASSESSED">NOT ASSESSED</option>
                  </select>
                </label>
                <label>
                  Owner
                  <input
                    value={String(formState.owner || "")}
                    onChange={(e) => setFormState({ ...formState, owner: e.target.value })}
                  />
                </label>
                <label>
                  Due Date
                  <input
                    type="date"
                    value={String(formState.dueDate || "")}
                    onChange={(e) => setFormState({ ...formState, dueDate: e.target.value })}
                  />
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Assessment Notes
                  <input
                    value={String(formState.assessmentNotes || "")}
                    onChange={(e) =>
                      setFormState({ ...formState, assessmentNotes: e.target.value })
                    }
                  />
                </label>
              </div>
            )}

            {(modalMode === "vendor-create" || modalMode === "vendor-edit") && (
              <div className="ia-modal-cols">
                <label>
                  Vendor Code
                  <input
                    required
                    disabled={modalMode === "vendor-edit"}
                    value={String(formState.vendorCode || "")}
                    onChange={(e) => setFormState({ ...formState, vendorCode: e.target.value })}
                  />
                </label>
                <label>
                  Vendor Name
                  <input
                    required
                    value={String(formState.name || "")}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  />
                </label>
                <label>
                  API Integration / Endpoint
                  <input
                    value={String(formState.apiIntegration || "")}
                    onChange={(e) => setFormState({ ...formState, apiIntegration: e.target.value })}
                  />
                </label>
                <label>
                  Criticality
                  <select
                    value={String(formState.criticality || "HIGH")}
                    onChange={(e) => setFormState({ ...formState, criticality: e.target.value })}
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </label>
                <label>
                  TLS Cert Expiry
                  <input
                    type="date"
                    value={String(formState.tlsCertExpiry || "")}
                    onChange={(e) => setFormState({ ...formState, tlsCertExpiry: e.target.value })}
                  />
                </label>
                <label>
                  SLA Status
                  <select
                    value={String(formState.slaStatus || "MEETING_SLA")}
                    onChange={(e) => setFormState({ ...formState, slaStatus: e.target.value })}
                  >
                    <option value="MEETING_SLA">MEETING SLA</option>
                    <option value="WATCHLIST">WATCHLIST</option>
                    <option value="BREACHED">BREACHED</option>
                  </select>
                </label>
                <label>
                  Risk Score (1–25)
                  <input
                    type="number"
                    min={1}
                    max={25}
                    value={Number(formState.riskScore || 10)}
                    onChange={(e) =>
                      setFormState({ ...formState, riskScore: Number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  Exit Plan Status
                  <select
                    value={String(formState.exitPlanStatus || "DOCUMENTED")}
                    onChange={(e) => setFormState({ ...formState, exitPlanStatus: e.target.value })}
                  >
                    <option value="TESTED">TESTED</option>
                    <option value="DOCUMENTED">DOCUMENTED</option>
                    <option value="NONE">NONE</option>
                  </select>
                </label>
                <label className="report-check" style={{ gridColumn: "span 2" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(formState.shariahCompliant)}
                    onChange={(e) =>
                      setFormState({ ...formState, shariahCompliant: e.target.checked })
                    }
                  />
                  Shariah Governance Cleared (TPR-02)
                </label>
              </div>
            )}

            {(modalMode === "change-create" || modalMode === "change-edit") && (
              <div className="ia-modal-cols">
                <label>
                  RFC Code
                  <input
                    required
                    disabled={modalMode === "change-edit"}
                    value={String(formState.rfcCode || "")}
                    onChange={(e) => setFormState({ ...formState, rfcCode: e.target.value })}
                  />
                </label>
                <label>
                  System Tier
                  <input
                    value={String(formState.systemTier || "")}
                    onChange={(e) => setFormState({ ...formState, systemTier: e.target.value })}
                  />
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Change Title
                  <input
                    required
                    value={String(formState.title || "")}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  />
                </label>
                <label>
                  Security Clearance
                  <select
                    value={String(formState.securityClearance || "PENDING")}
                    onChange={(e) =>
                      setFormState({ ...formState, securityClearance: e.target.value })
                    }
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="CLEARED">CLEARED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </label>
                <label>
                  Shariah Gate Clearance
                  <select
                    value={String(formState.shariahClearance || "NOT_REQUIRED")}
                    onChange={(e) =>
                      setFormState({ ...formState, shariahClearance: e.target.value })
                    }
                  >
                    <option value="NOT_REQUIRED">NOT REQUIRED</option>
                    <option value="PENDING">PENDING</option>
                    <option value="CLEARED">CLEARED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </label>
                <label>
                  CAB Status
                  <select
                    value={String(formState.cabStatus || "CAB_REVIEW")}
                    onChange={(e) => setFormState({ ...formState, cabStatus: e.target.value })}
                  >
                    <option value="CAB_REVIEW">CAB REVIEW</option>
                    <option value="APPROVED">APPROVED</option>
                    <option value="DEPLOYED">DEPLOYED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </label>
                <label>
                  Target Date
                  <input
                    type="date"
                    value={String(formState.targetDate || "")}
                    onChange={(e) => setFormState({ ...formState, targetDate: e.target.value })}
                  />
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Rollback Plan &amp; PIR Notes
                  <input
                    value={String(formState.rollbackPlan || "")}
                    onChange={(e) => setFormState({ ...formState, rollbackPlan: e.target.value })}
                  />
                </label>
              </div>
            )}

            {(modalMode === "incident-create" || modalMode === "incident-edit") && (
              <div className="ia-modal-cols">
                <label>
                  Incident Code
                  <input
                    required
                    disabled={modalMode === "incident-edit"}
                    value={String(formState.incidentCode || "")}
                    onChange={(e) => setFormState({ ...formState, incidentCode: e.target.value })}
                  />
                </label>
                <label>
                  Category
                  <select
                    value={String(formState.category || "OPERATIONAL")}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                  >
                    <option value="SHARIAH_SNCR">SHARIAH SNCR</option>
                    <option value="CYBER">CYBER</option>
                    <option value="OPERATIONAL">OPERATIONAL</option>
                    <option value="PRIVACY">PRIVACY</option>
                  </select>
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Incident Title
                  <input
                    required
                    value={String(formState.title || "")}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  />
                </label>
                <label>
                  Severity
                  <select
                    value={String(formState.severity || "HIGH")}
                    onChange={(e) => setFormState({ ...formState, severity: e.target.value })}
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </label>
                <label>
                  Status
                  <select
                    value={String(formState.status || "OPEN")}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN PROGRESS</option>
                    <option value="CONTAINED">CONTAINED</option>
                    <option value="INVESTIGATING">INVESTIGATING</option>
                    <option value="MITIGATED">MITIGATED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </label>
                <label>
                  Non-Permissible ETB
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={Number(formState.nonPermissibleAmount || 0)}
                    onChange={(e) =>
                      setFormState({ ...formState, nonPermissibleAmount: Number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  Charity Ledger Ref
                  <input
                    value={String(formState.charityLedgerRef || "")}
                    onChange={(e) =>
                      setFormState({ ...formState, charityLedgerRef: e.target.value })
                    }
                  />
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  CAPA Action Plan
                  <input
                    value={String(formState.capaAction || "")}
                    onChange={(e) => setFormState({ ...formState, capaAction: e.target.value })}
                  />
                </label>
              </div>
            )}

            {(modalMode === "indicator-create" || modalMode === "indicator-edit") && (
              <div className="ia-modal-cols">
                <label>
                  Code
                  <input
                    required
                    disabled={modalMode === "indicator-edit"}
                    value={String(formState.code || "")}
                    onChange={(e) => setFormState({ ...formState, code: e.target.value })}
                  />
                </label>
                <label>
                  Type
                  <select
                    value={String(formState.indicatorType || "KRI")}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      const currentCode = String(formState.code || "");
                      const updatedCode =
                        modalMode === "indicator-create" && /^(KPI|KRI|KCI)-\d+$/.test(currentCode)
                          ? `${nextType}-${currentCode.split("-")[1]}`
                          : currentCode;
                      setFormState({ ...formState, indicatorType: nextType, code: updatedCode });
                    }}
                  >
                    <option value="KRI">KRI — Key Risk Indicator</option>
                    <option value="KPI">KPI — Key Performance Indicator</option>
                    <option value="KCI">KCI — Key Control Indicator</option>
                  </select>
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Indicator Name
                  <input
                    required
                    value={String(formState.name || "")}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  />
                </label>
                <label>
                  Current Reading
                  <input
                    type="number"
                    step="0.01"
                    value={Number(formState.currentValue || 0)}
                    onChange={(e) =>
                      setFormState({ ...formState, currentValue: Number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  Threshold
                  <input
                    type="number"
                    step="0.01"
                    value={Number(formState.threshold || 0)}
                    onChange={(e) =>
                      setFormState({ ...formState, threshold: Number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  Target Value
                  <input
                    type="number"
                    step="0.01"
                    value={Number(formState.targetValue || 0)}
                    onChange={(e) =>
                      setFormState({ ...formState, targetValue: Number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  Evaluation Direction
                  <select
                    value={String(formState.direction || "LOWER_IS_BETTER")}
                    onChange={(e) => setFormState({ ...formState, direction: e.target.value })}
                  >
                    <option value="LOWER_IS_BETTER">LOWER IS BETTER</option>
                    <option value="HIGHER_IS_BETTER">HIGHER IS BETTER</option>
                  </select>
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Escalation Note
                  <input
                    value={String(formState.escalationNote || "")}
                    onChange={(e) => setFormState({ ...formState, escalationNote: e.target.value })}
                  />
                </label>
              </div>
            )}

            {(modalMode === "privacy-create" || modalMode === "privacy-edit") && (
              <div className="ia-modal-cols">
                <label style={{ gridColumn: "span 2" }}>
                  Processing Activity Name
                  <input
                    required
                    value={String(formState.activityName || "")}
                    onChange={(e) => setFormState({ ...formState, activityName: e.target.value })}
                  />
                </label>
                <label>
                  Data Categories
                  <input
                    value={String(formState.dataCategories || "")}
                    onChange={(e) => setFormState({ ...formState, dataCategories: e.target.value })}
                  />
                </label>
                <label>
                  Lawful Basis
                  <input
                    value={String(formState.lawfulBasis || "")}
                    onChange={(e) => setFormState({ ...formState, lawfulBasis: e.target.value })}
                  />
                </label>
                <label>
                  Retention Period
                  <input
                    value={String(formState.retentionPeriod || "")}
                    onChange={(e) =>
                      setFormState({ ...formState, retentionPeriod: e.target.value })
                    }
                  />
                </label>
                <label>
                  DPIA Status
                  <select
                    value={String(formState.dpiaStatus || "REQUIRED")}
                    onChange={(e) => setFormState({ ...formState, dpiaStatus: e.target.value })}
                  >
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="IN_REVIEW">IN REVIEW</option>
                    <option value="IN_PROGRESS">IN PROGRESS</option>
                    <option value="REQUIRED">REQUIRED</option>
                  </select>
                </label>
                <label>
                  Classification
                  <select
                    value={String(formState.classification || "CONFIDENTIAL")}
                    onChange={(e) => setFormState({ ...formState, classification: e.target.value })}
                  >
                    <option value="RESTRICTED">RESTRICTED</option>
                    <option value="CONFIDENTIAL">CONFIDENTIAL</option>
                    <option value="INTERNAL">INTERNAL</option>
                  </select>
                </label>
                <label className="report-check" style={{ alignSelf: "end", paddingBottom: 10 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(formState.crossBorderTransfer)}
                    onChange={(e) =>
                      setFormState({ ...formState, crossBorderTransfer: e.target.checked })
                    }
                  />
                  Cross-Border Transfer
                </label>
              </div>
            )}

            {(modalMode === "program-create" || modalMode === "program-edit") && (
              <div className="ia-modal-cols">
                <label>
                  Initiative Code
                  <input
                    required
                    disabled={modalMode === "program-edit"}
                    value={String(formState.code || "")}
                    onChange={(e) => setFormState({ ...formState, code: e.target.value })}
                  />
                </label>
                <label>
                  Release Phase
                  <select
                    value={String(formState.releasePhase || "R1")}
                    onChange={(e) => setFormState({ ...formState, releasePhase: e.target.value })}
                  >
                    {["R1", "R2", "R3", "R4", "R5", "R6"].map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Initiative Title
                  <input
                    required
                    value={String(formState.title || "")}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  />
                </label>
                <label>
                  Progress %
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={Number(formState.progress || 0)}
                    onChange={(e) =>
                      setFormState({ ...formState, progress: Number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  Status
                  <select
                    value={String(formState.status || "PLANNED")}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                  >
                    <option value="PLANNED">PLANNED</option>
                    <option value="IN_PROGRESS">IN PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="AT_RISK">AT RISK</option>
                  </select>
                </label>
                <label>
                  Budget Status
                  <select
                    value={String(formState.budgetStatus || "ON_TRACK")}
                    onChange={(e) => setFormState({ ...formState, budgetStatus: e.target.value })}
                  >
                    <option value="ON_TRACK">ON TRACK</option>
                    <option value="WATCH">WATCH</option>
                    <option value="OVER_BUDGET">OVER BUDGET</option>
                  </select>
                </label>
                <label>
                  Target Date
                  <input
                    type="date"
                    value={String(formState.targetDate || "")}
                    onChange={(e) => setFormState({ ...formState, targetDate: e.target.value })}
                  />
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Milestones &amp; Delivery Notes
                  <input
                    value={String(formState.milestonesNotes || "")}
                    onChange={(e) =>
                      setFormState({ ...formState, milestonesNotes: e.target.value })
                    }
                  />
                </label>
              </div>
            )}

            {modalMode === "infra-assessment-create" && (
              <div className="ia-modal-cols">
                <label style={{ gridColumn: "span 2" }}>
                  Assessment Name
                  <input
                    required
                    value={String(formState.name || "")}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  />
                </label>
                <label>
                  Lead Assessor
                  <input
                    value={String(formState.assessor || "")}
                    onChange={(e) => setFormState({ ...formState, assessor: e.target.value })}
                  />
                </label>
                <label>
                  Assessment Date
                  <input
                    type="date"
                    value={String(formState.assessmentDate || "")}
                    onChange={(e) => setFormState({ ...formState, assessmentDate: e.target.value })}
                  />
                </label>
              </div>
            )}

            {modalMode === "infra-response-edit" && (
              <div className="ia-modal-cols">
                <div style={{ gridColumn: "span 2", fontSize: 11, color: "#182e4b" }}>
                  <b>
                    {String(formState.controlRef)} · {String(formState.controlTitle)}
                  </b>
                </div>
                <label>
                  Compliance Answer
                  <select
                    value={String(formState.answer || "UNANSWERED")}
                    onChange={(e) => setFormState({ ...formState, answer: e.target.value })}
                  >
                    <option value="YES">YES (Compliant)</option>
                    <option value="PARTIAL">PARTIAL</option>
                    <option value="NO">NO (Gap)</option>
                    <option value="NA">N/A</option>
                    <option value="UNANSWERED">UNANSWERED</option>
                  </select>
                </label>
                <label>
                  Remediation Status
                  <select
                    value={String(formState.status || "OPEN")}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN PROGRESS</option>
                    <option value="REMEDIATED">REMEDIATED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </label>
                <label>
                  Owner
                  <input
                    value={String(formState.owner || "")}
                    onChange={(e) => setFormState({ ...formState, owner: e.target.value })}
                  />
                </label>
                <label>
                  Target Date
                  <input
                    type="date"
                    value={String(formState.targetDate || "")}
                    onChange={(e) => setFormState({ ...formState, targetDate: e.target.value })}
                  />
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Evidence Note
                  <input
                    value={String(formState.evidenceNote || "")}
                    onChange={(e) => setFormState({ ...formState, evidenceNote: e.target.value })}
                  />
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Identified Gap
                  <input
                    value={String(formState.gap || "")}
                    onChange={(e) => setFormState({ ...formState, gap: e.target.value })}
                  />
                </label>
                <label style={{ gridColumn: "span 2" }}>
                  Recommendation
                  <input
                    value={String(formState.recommendation || "")}
                    onChange={(e) =>
                      setFormState({ ...formState, recommendation: e.target.value })
                    }
                  />
                </label>
              </div>
            )}

            <div className="actions">
              <button type="button" className="secondary" onClick={closeModal}>
                Cancel
              </button>
              <button type="submit" className="primary" disabled={saving}>
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </MotionConfig>
  );
}
