"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Crosshair,
  Download,
  Image as ImageIcon,
  Layers,
  LockKeyhole,
  Network,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Table2,
  Trash2,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CYBER_PILLARS,
  CYBER_STATUS_META,
  MATURITY_LABELS,
  type CyberCapabilityRecord,
  type CyberCapabilityStatus,
  type CyberPillarId,
  type CyberPillarMeta,
  type CyberPriority,
} from "@/lib/cyber-landscape-data";
import { downloadCsvFile } from "@/components/IfbCatalogChartsAndReport";

interface SubdomainRollup {
  name: string;
  count: number;
  avgCoveragePct: number;
  avgMaturity: number;
  atRiskCount: number;
}

interface PillarSummary {
  id: CyberPillarId;
  name: string;
  shortName: string;
  accent: string;
  count: number;
  avgCoveragePct: number;
  avgMaturity: number;
  implemented: number;
  inProgress: number;
  planned: number;
  atRisk: number;
  notStarted: number;
  subdomains: SubdomainRollup[];
}

interface LandscapePayload {
  edition: string;
  updatedAt: string;
  updatedBy: string;
  summary: {
    totalCapabilities: number;
    overallCoveragePct: number;
    overallMaturity: number;
    implementedCount: number;
    inProgressCount: number;
    plannedCount: number;
    atRiskCount: number;
    notStartedCount: number;
    linkedRisksCount: number;
    linkedFindingsOpen: number;
    linkedIncidentsActive: number;
    linkedControlsCount: number;
  };
  pillarSummaries: PillarSummary[];
  capabilities: CyberCapabilityRecord[];
}

const emptySubscribe = () => () => {};

function pillarIcon(id: CyberPillarId) {
  switch (id) {
    case "GRC":
      return <ShieldCheck size={18} />;
    case "DEFENSE":
      return <Shield size={18} />;
    case "OFFENSE":
      return <Crosshair size={18} />;
    case "ARCHITECTURE":
      return <Network size={18} />;
    case "RESILIENCE":
      return <RefreshCw size={18} />;
  }
}

export default function CyberLandscapeWorkspace({
  apiBase,
  token,
  canEdit,
  onNavigate,
  onNotify,
}: {
  apiBase: string;
  token: string;
  canEdit: boolean;
  onNavigate?: (viewKey: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [payload, setPayload] = useState<LandscapePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState<"map" | "matrix" | "analytics">("map");
  const [pillarFilter, setPillarFilter] = useState<CyberPillarId | "ALL">("ALL");
  const [subdomainFilter, setSubdomainFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<CyberCapabilityStatus | "ALL">("ALL");
  const [priorityFilter, setPriorityFilter] = useState<CyberPriority | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCap, setSelectedCap] = useState<CyberCapabilityRecord | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPosterModal, setShowPosterModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkStatus, setBulkStatus] = useState<CyberCapabilityStatus | "">("IN_PROGRESS");
  const [bulkPriority, setBulkPriority] = useState<CyberPriority | "">("");

  // Edit drawer state
  const [draftStatus, setDraftStatus] = useState<CyberCapabilityStatus>("PLANNED");
  const [draftMaturity, setDraftMaturity] = useState<number>(3);
  const [draftCoverage, setDraftCoverage] = useState<number>(50);
  const [draftPriority, setDraftPriority] = useState<CyberPriority>("HIGH");
  const [draftOwner, setDraftOwner] = useState("");
  const [draftTargetDate, setDraftTargetDate] = useState("");
  const [draftEvidence, setDraftEvidence] = useState("");
  const [draftNotes, setDraftNotes] = useState("");

  // Create modal state
  const [newPillar, setNewPillar] = useState<CyberPillarId>("GRC");
  const [newSubdomain, setNewSubdomain] = useState(CYBER_PILLARS[0].subdomains[0]);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newPriority, setNewPriority] = useState<CyberPriority>("HIGH");
  const [newOwner, setNewOwner] = useState("Chief Information Security Officer");
  const [newTargetDate, setNewTargetDate] = useState("2027-09-30");
  const [newFrameworks, setNewFrameworks] = useState("NIST CSF 2.0, ISO/IEC 27001");

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const loadData = useCallback(async () => {
    setError("");
    try {
      const res = await fetch(`${apiBase}/cyber-landscape`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const msg = await res.json().catch(() => null);
        throw new Error(msg?.message || `Failed to load Cybersecurity Landscape (${res.status})`);
      }
      const data = (await res.json()) as LandscapePayload;
      setPayload(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load Cybersecurity Landscape.");
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`${apiBase}/cyber-landscape`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) {
          const msg = await res.json().catch(() => null);
          throw new Error(msg?.message || `Failed to load Cybersecurity Landscape (${res.status})`);
        }
        const data = (await res.json()) as LandscapePayload;
        if (active) {
          setPayload(data);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load Cybersecurity Landscape.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [apiBase, token]);

  const openCapability = (cap: CyberCapabilityRecord) => {
    setSelectedCap(cap);
    setDraftStatus(cap.status);
    setDraftMaturity(cap.maturityLevel);
    setDraftCoverage(cap.coveragePct);
    setDraftPriority(cap.priority);
    setDraftOwner(cap.owner);
    setDraftTargetDate(cap.targetDate);
    setDraftEvidence(cap.evidenceRef);
    setDraftNotes(cap.notes);
  };

  const handleSaveCapability = async () => {
    if (!selectedCap || !canEdit) return;
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/cyber-landscape/${selectedCap.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          status: draftStatus,
          maturityLevel: draftMaturity,
          coveragePct: draftCoverage,
          priority: draftPriority,
          owner: draftOwner,
          targetDate: draftTargetDate,
          evidenceRef: draftEvidence,
          notes: draftNotes,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Failed to update capability.");
      }
      onNotify(`Updated ${selectedCap.name} (${selectedCap.code}).`);
      setSelectedCap(null);
      await loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCapability = async (cap: CyberCapabilityRecord) => {
    if (!canEdit) return;
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/cyber-landscape/${cap.id}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Failed to delete capability.");
      }
      onNotify(`Removed ${cap.name}.`);
      setSelectedCap(null);
      await loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCapability = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !canEdit) return;
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/cyber-landscape`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          pillarId: newPillar,
          subdomain: newSubdomain,
          name: newName.trim(),
          description: newDesc.trim(),
          priority: newPriority,
          owner: newOwner.trim(),
          targetDate: newTargetDate,
          frameworks: newFrameworks
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Failed to create capability.");
      }
      onNotify(`Added "${newName.trim()}" to the 2027 Cybersecurity Landscape.`);
      setNewName("");
      setNewDesc("");
      setShowCreateModal(false);
      await loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Creation failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleQuickStatusChange = async (
    cap: CyberCapabilityRecord,
    status: CyberCapabilityStatus
  ) => {
    if (!canEdit) return;
    try {
      const res = await fetch(`${apiBase}/cyber-landscape/${cap.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Quick update failed.");
      }
      onNotify(`${cap.name} marked as ${CYBER_STATUS_META[status].label}.`);
      await loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const handleBulkUpdate = async () => {
    if (!canEdit || selectedIds.length === 0) return;
    if (!bulkStatus && !bulkPriority) {
      onNotify("Select a status or priority to apply in bulk.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/cyber-landscape/batch`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          ids: selectedIds,
          ...(bulkStatus ? { status: bulkStatus } : {}),
          ...(bulkPriority ? { priority: bulkPriority } : {}),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Bulk update failed.");
      }
      const data = (await res.json()) as { updatedCount?: number };
      onNotify(`Updated ${data.updatedCount ?? selectedIds.length} capabilities.`);
      setSelectedIds([]);
      await loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Bulk update failed.");
    } finally {
      setBusy(false);
    }
  };

  const capabilities = useMemo(() => payload?.capabilities || [], [payload]);
  const pillarMap = useMemo(() => {
    const map = new Map<CyberPillarId, PillarSummary>();
    for (const ps of payload?.pillarSummaries || []) {
      map.set(ps.id, ps);
    }
    return map;
  }, [payload]);

  const availableSubdomains = useMemo(() => {
    if (pillarFilter === "ALL") {
      return CYBER_PILLARS.flatMap((p) => p.subdomains);
    }
    return CYBER_PILLARS.find((p) => p.id === pillarFilter)?.subdomains || [];
  }, [pillarFilter]);

  const filteredCapabilities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return capabilities.filter((c) => {
      if (pillarFilter !== "ALL" && c.pillarId !== pillarFilter) return false;
      if (subdomainFilter !== "ALL" && c.subdomain !== subdomainFilter) return false;
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (priorityFilter !== "ALL" && c.priority !== priorityFilter) return false;
      if (q) {
        const hay = `${c.code} ${c.name} ${c.subdomain} ${c.owner} ${c.description} ${c.frameworks.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [capabilities, pillarFilter, subdomainFilter, statusFilter, priorityFilter, searchQuery]);

  const statusDistributionData = useMemo(() => {
    if (!payload) return [];
    const s = payload.summary;
    return [
      { name: "Implemented", value: s.implementedCount, color: "#16a34a" },
      { name: "In Progress", value: s.inProgressCount, color: "#0284c7" },
      { name: "Planned", value: s.plannedCount, color: "#7c3aed" },
      { name: "At Risk", value: s.atRiskCount, color: "#dc2626" },
      { name: "Not Started", value: s.notStartedCount, color: "#64748b" },
    ].filter((d) => d.value > 0);
  }, [payload]);

  const subdomainRankingData = useMemo(() => {
    const rows: Array<{ label: string; coverage: number; pillar: string; color: string }> = [];
    for (const ps of payload?.pillarSummaries || []) {
      for (const sub of ps.subdomains) {
        rows.push({
          label: sub.name,
          coverage: sub.avgCoveragePct,
          pillar: ps.shortName,
          color: ps.accent,
        });
      }
    }
    return rows.sort((a, b) => a.coverage - b.coverage);
  }, [payload]);

  const priorityGaps = useMemo(() => {
    return [...capabilities]
      .filter((c) => c.status === "AT_RISK" || c.status === "NOT_STARTED" || c.coveragePct < 55)
      .sort((a, b) => a.coveragePct - b.coveragePct)
      .slice(0, 6);
  }, [capabilities]);

  const handleExportCsv = () => {
    downloadCsvFile(
      "cybersecurity-landscape-2027.csv",
      [
        "Code",
        "Pillar",
        "Subdomain",
        "Capability",
        "Status",
        "Maturity (1-5)",
        "Coverage (%)",
        "Priority",
        "Owner",
        "Target Date",
        "Frameworks",
        "Evidence Ref",
        "Linked Module",
      ],
      filteredCapabilities.map((c) => [
        c.code,
        CYBER_PILLARS.find((p) => p.id === c.pillarId)?.name || c.pillarId,
        c.subdomain,
        c.name,
        CYBER_STATUS_META[c.status].label,
        c.maturityLevel,
        c.coveragePct,
        c.priority,
        c.owner,
        c.targetDate,
        c.frameworks.join(" | "),
        c.evidenceRef,
        c.linkedModule || "",
      ])
    );
    onNotify(`Exported ${filteredCapabilities.length} capabilities to CSV.`);
  };

  const renderPillarCard = (pillar: CyberPillarMeta, isWide = false) => {
    const summary = pillarMap.get(pillar.id);
    const dimmed = pillarFilter !== "ALL" && pillarFilter !== pillar.id;
    const style = {
      "--cl-accent": pillar.accent,
      "--cl-accent-soft": pillar.accentSoft,
      "--cl-border": pillar.border,
    } as CSSProperties;

    return (
      <section
        key={pillar.id}
        className={`cl-pillar-card${dimmed ? " dimmed" : ""}`}
        style={style}
        aria-label={pillar.name}
      >
        <div className="cl-pillar-head">
          <div className="cl-pillar-title">
            <span className="cl-pillar-icon">{pillarIcon(pillar.id)}</span>
            <div>
              <h3>{pillar.name}</h3>
              <small>{pillar.description}</small>
            </div>
          </div>
          {summary && (
            <div className="cl-pillar-metrics tabular-nums">
              <span>
                <b style={{ color: pillar.accent }}>{summary.avgCoveragePct}%</b> cov.
              </span>
              <span>
                <b>{summary.avgMaturity}</b>/5 mat.
              </span>
              {summary.atRisk > 0 && (
                <span style={{ color: "#fda4af", fontWeight: 700 }}>
                  {summary.atRisk} at risk
                </span>
              )}
            </div>
          )}
        </div>

        <div className="cl-pillar-bar">
          <span style={{ width: `${summary?.avgCoveragePct ?? 0}%` }} />
        </div>

        <div className={isWide ? "cl-subdomains-grid" : "cl-subdomains-stack"}>
          {pillar.subdomains.map((sub) => {
            const items = capabilities.filter(
              (c) => c.pillarId === pillar.id && c.subdomain === sub
            );
            return (
              <div key={sub} className="cl-subdomain-col">
                <div className="cl-subdomain-title">
                  <span>{sub}</span>
                  <span className="tabular-nums" style={{ opacity: 0.75 }}>
                    {items.length}
                  </span>
                </div>
                <div className="cl-subdomain-list">
                  {items.map((cap) => {
                    const meta = CYBER_STATUS_META[cap.status];
                    return (
                      <button
                        key={cap.id}
                        type="button"
                        className="cl-cap-btn"
                        onClick={() => openCapability(cap)}
                        title={`${cap.code} · ${meta.label} · Maturity ${cap.maturityLevel}/5 (${cap.coveragePct}%)`}
                      >
                        <span className="cl-cap-left">
                          <span
                            className="cl-status-dot"
                            style={{ background: meta.color }}
                            aria-hidden="true"
                          />
                          <span className="cl-cap-name">{cap.name}</span>
                        </span>
                        <span className="cl-cap-pct tabular-nums">{cap.coveragePct}%</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  if (loading && !payload) {
    return (
      <div className="card" style={{ padding: 28, textAlign: "center" }}>
        <RefreshCw size={20} className="muted animate-spin" />
        <p className="muted" style={{ marginTop: 8 }}>
          Loading Cybersecurity Landscape 2027...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card" style={{ padding: 24 }}>
        <b style={{ color: "#b91c1c" }}>Unable to load Cybersecurity Landscape</b>
        <p className="muted">{error}</p>
        <button type="button" className="primary" onClick={() => void loadData()}>
          Retry
        </button>
      </div>
    );
  }

  const s = payload?.summary;

  return (
    <div className="cl-wrap">
      <div className="cl-toolbar">
        <div className="cl-mode-tabs" role="tablist" aria-label="Cybersecurity landscape views">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "map"}
            className={`cl-mode-btn${viewMode === "map" ? " active" : ""}`}
            onClick={() => setViewMode("map")}
          >
            <Layers size={14} /> Landscape Map
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "matrix"}
            className={`cl-mode-btn${viewMode === "matrix" ? " active" : ""}`}
            onClick={() => setViewMode("matrix")}
          >
            <Table2 size={14} /> Capability Matrix ({capabilities.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "analytics"}
            className={`cl-mode-btn${viewMode === "analytics" ? " active" : ""}`}
            onClick={() => setViewMode("analytics")}
          >
            <BarChart3 size={14} /> Readiness Analytics
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="secondary"
            onClick={() => setShowPosterModal(true)}
            style={{ fontSize: 11.5 }}
          >
            <ImageIcon size={14} /> Reference Poster
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => setShowReportModal(true)}
            style={{ fontSize: 11.5 }}
          >
            <Printer size={14} /> PDF Report
          </button>
          <button
            type="button"
            className="secondary"
            onClick={handleExportCsv}
            style={{ fontSize: 11.5 }}
          >
            <Download size={14} /> Export CSV
          </button>
          {canEdit && (
            <button
              type="button"
              className="primary"
              onClick={() => setShowCreateModal(true)}
              style={{ fontSize: 11.5 }}
            >
              <Plus size={14} /> Add Capability
            </button>
          )}
        </div>
      </div>

      {s && (
        <div className="cl-kpi-strip tabular-nums">
          <div className="cl-kpi-card">
            <small>Overall Readiness</small>
            <strong style={{ color: "#0f766e" }}>{s.overallCoveragePct}%</strong>
            <span>Avg maturity {s.overallMaturity} / 5.0</span>
          </div>
          <div className="cl-kpi-card">
            <small>Implemented</small>
            <strong style={{ color: "#15803d" }}>{s.implementedCount}</strong>
            <span>of {s.totalCapabilities} tracked capabilities</span>
          </div>
          <div className="cl-kpi-card">
            <small>In Progress / Planned</small>
            <strong style={{ color: "#0369a1" }}>
              {s.inProgressCount + s.plannedCount}
            </strong>
            <span>
              {s.inProgressCount} active · {s.plannedCount} planned
            </span>
          </div>
          <div className="cl-kpi-card">
            <small>At Risk / Not Started</small>
            <strong style={{ color: s.atRiskCount > 0 ? "#b91c1c" : "#334155" }}>
              {s.atRiskCount + s.notStartedCount}
            </strong>
            <span>
              {s.atRiskCount} at risk · {s.notStartedCount} queued
            </span>
          </div>
          <div className="cl-kpi-card">
            <small>Linked GRC Context</small>
            <strong style={{ color: "#182e4b" }}>{s.linkedControlsCount}</strong>
            <span>
              {s.linkedRisksCount} risks · {s.linkedFindingsOpen} open findings
            </span>
          </div>
        </div>
      )}

      {viewMode === "map" && (
        <div className="cl-canvas">
          <div className="cl-hero-head">
            <h2>The Cybersecurity Landscape</h2>
            <span className="cl-edition-pill">{payload?.edition || "2027 EDITION"}</span>
            <p>Explore the Key Domains Shaping Modern Cybersecurity — click any capability to assess or link</p>
          </div>

          {/* Top Pillar: Governance, Risk & Compliance */}
          {renderPillarCard(CYBER_PILLARS[0], true)}

          {/* Middle Row: Defense | Center Nexus | Offense */}
          <div className="cl-mid-grid">
            {renderPillarCard(CYBER_PILLARS[1])}

            <div className="cl-nexus-col">
              <div className="cl-ray cl-ray-top" aria-hidden="true" />
              <div className="cl-ray cl-ray-left" aria-hidden="true" />
              <div className="cl-ray cl-ray-right" aria-hidden="true" />
              <div className="cl-ray cl-ray-bl" aria-hidden="true" />
              <div className="cl-ray cl-ray-br" aria-hidden="true" />
              <div className="cl-nexus-ring tabular-nums">
                <div className="cl-nexus-inner">
                  <LockKeyhole size={20} color="#fbbf24" />
                  <strong>{s?.overallCoveragePct ?? 0}%</strong>
                  <span>Readiness</span>
                </div>
              </div>
              <div className="cl-nexus-sub tabular-nums">
                Maturity {s?.overallMaturity ?? 0} / 5.0 · 5 Pillars
              </div>
            </div>

            {renderPillarCard(CYBER_PILLARS[2])}
          </div>

          {/* Bottom Row: Architecture | Resilience */}
          <div className="cl-bottom-grid">
            {renderPillarCard(CYBER_PILLARS[3])}
            {renderPillarCard(CYBER_PILLARS[4])}
          </div>

          <div className="cl-canvas-foot">
            <div className="cl-pillar-strip" role="group" aria-label="Highlight pillar">
              <button
                type="button"
                className={`cl-strip-btn${pillarFilter === "ALL" ? " active" : ""}`}
                onClick={() => setPillarFilter("ALL")}
              >
                All Pillars
              </button>
              {CYBER_PILLARS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`cl-strip-btn${pillarFilter === p.id ? " active" : ""}`}
                  onClick={() => setPillarFilter((prev) => (prev === p.id ? "ALL" : p.id))}
                >
                  {p.shortName}
                </button>
              ))}
            </div>
            <small>Building Secure, Resilient &amp; Future-Ready Organizations</small>
            <div
              style={{
                display: "flex",
                gap: 14,
                flexWrap: "wrap",
                fontSize: 10.5,
                color: "#cbd5e1",
                marginTop: 2,
              }}
            >
              {(Object.entries(CYBER_STATUS_META) as Array<[CyberCapabilityStatus, (typeof CYBER_STATUS_META)[CyberCapabilityStatus]]>).map(
                ([key, meta]) => (
                  <span key={key} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: 999,
                        background: meta.color,
                        display: "inline-block",
                      }}
                    />
                    {meta.label}
                  </span>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {viewMode === "matrix" && (
        <div className="card" style={{ padding: 16 }}>
          <div
            style={{
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 7, flex: 1, minWidth: 220 }}>
              <Search size={15} color="#475569" />
              <input
                type="text"
                placeholder="Search capability, code, framework, or owner..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  flex: 1,
                  padding: "7px 10px",
                  border: "1px solid #cbd5e1",
                  borderRadius: 7,
                  fontSize: 12,
                }}
              />
            </div>

            <select
              aria-label="Filter by pillar"
              value={pillarFilter}
              onChange={(e) => {
                setPillarFilter(e.target.value as CyberPillarId | "ALL");
                setSubdomainFilter("ALL");
              }}
              style={{ padding: "7px 9px", border: "1px solid #cbd5e1", borderRadius: 7, fontSize: 12 }}
            >
              <option value="ALL">All Pillars</option>
              {CYBER_PILLARS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by subdomain"
              value={subdomainFilter}
              onChange={(e) => setSubdomainFilter(e.target.value)}
              style={{ padding: "7px 9px", border: "1px solid #cbd5e1", borderRadius: 7, fontSize: 12 }}
            >
              <option value="ALL">All Subdomains</option>
              {availableSubdomains.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as CyberCapabilityStatus | "ALL")}
              style={{ padding: "7px 9px", border: "1px solid #cbd5e1", borderRadius: 7, fontSize: 12 }}
            >
              <option value="ALL">All Statuses</option>
              {(Object.keys(CYBER_STATUS_META) as CyberCapabilityStatus[]).map((st) => (
                <option key={st} value={st}>
                  {CYBER_STATUS_META[st].label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as CyberPriority | "ALL")}
              style={{ padding: "7px 9px", border: "1px solid #cbd5e1", borderRadius: 7, fontSize: 12 }}
            >
              <option value="ALL">All Priorities</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>

            {(pillarFilter !== "ALL" ||
              subdomainFilter !== "ALL" ||
              statusFilter !== "ALL" ||
              priorityFilter !== "ALL" ||
              searchQuery) && (
              <button
                type="button"
                className="mini-btn"
                onClick={() => {
                  setPillarFilter("ALL");
                  setSubdomainFilter("ALL");
                  setStatusFilter("ALL");
                  setPriorityFilter("ALL");
                  setSearchQuery("");
                }}
              >
                Reset
              </button>
            )}
          </div>

          {canEdit && selectedIds.length > 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                flexWrap: "wrap",
                padding: "9px 12px",
                marginBottom: 10,
                borderRadius: 9,
                background: "#fffbeb",
                border: "1px solid #fde68a",
                fontSize: 12,
              }}
            >
              <b style={{ color: "#92400e" }}>
                {selectedIds.length} capabilit{selectedIds.length === 1 ? "y" : "ies"} selected
              </b>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <select
                  aria-label="Bulk status"
                  value={bulkStatus}
                  onChange={(e) => setBulkStatus(e.target.value as CyberCapabilityStatus | "")}
                  style={{ padding: "5px 8px", borderRadius: 6, border: "1px solid #fcd34d", fontSize: 11.5, background: "#fff" }}
                >
                  <option value="">Keep status</option>
                  {(Object.keys(CYBER_STATUS_META) as CyberCapabilityStatus[]).map((st) => (
                    <option key={st} value={st}>
                      Set {CYBER_STATUS_META[st].label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Bulk priority"
                  value={bulkPriority}
                  onChange={(e) => setBulkPriority(e.target.value as CyberPriority | "")}
                  style={{ padding: "5px 8px", borderRadius: 6, border: "1px solid #fcd34d", fontSize: 11.5, background: "#fff" }}
                >
                  <option value="">Keep priority</option>
                  <option value="CRITICAL">Set Critical</option>
                  <option value="HIGH">Set High</option>
                  <option value="MEDIUM">Set Medium</option>
                  <option value="LOW">Set Low</option>
                </select>
                <button
                  type="button"
                  className="primary"
                  disabled={busy}
                  onClick={() => void handleBulkUpdate()}
                  style={{ fontSize: 11.5, padding: "5px 11px" }}
                >
                  <CheckCircle2 size={13} /> Apply Bulk Update
                </button>
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => setSelectedIds([])}
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          <div className="cat-table-wrap">
            <table className="cat-table">
              <thead>
                <tr>
                  {canEdit && (
                    <th style={{ width: 32 }}>
                      <input
                        type="checkbox"
                        aria-label="Select all visible capabilities"
                        checked={
                          filteredCapabilities.length > 0 &&
                          filteredCapabilities.every((c) => selectedIds.includes(c.id))
                        }
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedIds(filteredCapabilities.map((c) => c.id));
                          } else {
                            setSelectedIds([]);
                          }
                        }}
                      />
                    </th>
                  )}
                  <th>Code</th>
                  <th>Capability &amp; Subdomain</th>
                  <th>Pillar</th>
                  <th>Status</th>
                  <th>Maturity</th>
                  <th>Coverage</th>
                  <th>Priority</th>
                  <th>Owner</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody key={`${pillarFilter}-${subdomainFilter}-${statusFilter}-${priorityFilter}`}>
                {filteredCapabilities.map((cap, idx) => {
                  const pillar = CYBER_PILLARS.find((p) => p.id === cap.pillarId)!;
                  const meta = CYBER_STATUS_META[cap.status];
                  const isSelected = selectedIds.includes(cap.id);
                  return (
                    <tr
                      key={cap.id}
                      className="cat-row-animate"
                      style={{ "--row-idx": idx } as CSSProperties}
                    >
                      {canEdit && (
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`Select ${cap.name}`}
                            checked={isSelected}
                            onChange={() =>
                              setSelectedIds((prev) =>
                                prev.includes(cap.id)
                                  ? prev.filter((id) => id !== cap.id)
                                  : [...prev, cap.id]
                              )
                            }
                          />
                        </td>
                      )}
                      <td className="mono-cell tabular-nums">{cap.code}</td>
                      <td>
                        <div className="cat-ctrl-title">
                          <b>{cap.name}</b>
                          <small>
                            {cap.subdomain} · {cap.frameworks.slice(0, 2).join(", ")}
                          </small>
                        </div>
                      </td>
                      <td>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            fontSize: 10.5,
                            fontWeight: 700,
                            color: "#1e293b",
                          }}
                        >
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: 999,
                              background: pillar.accent,
                            }}
                          />
                          {pillar.shortName}
                        </span>
                      </td>
                      <td>
                        {canEdit ? (
                          <select
                            aria-label={`Status for ${cap.name}`}
                            value={cap.status}
                            onChange={(e) =>
                              void handleQuickStatusChange(
                                cap,
                                e.target.value as CyberCapabilityStatus
                              )
                            }
                            style={{
                              padding: "3px 6px",
                              borderRadius: 6,
                              fontSize: 10.5,
                              fontWeight: 700,
                              color: meta.color,
                              background: meta.bg,
                              border: `1px solid ${meta.border}`,
                              cursor: "pointer",
                            }}
                          >
                            {(Object.keys(CYBER_STATUS_META) as CyberCapabilityStatus[]).map(
                              (st) => (
                                <option key={st} value={st}>
                                  {CYBER_STATUS_META[st].label}
                                </option>
                              )
                            )}
                          </select>
                        ) : (
                          <span
                            style={{
                              padding: "2px 8px",
                              borderRadius: 6,
                              fontSize: 10.5,
                              fontWeight: 700,
                              color: meta.color,
                              background: meta.bg,
                              border: `1px solid ${meta.border}`,
                            }}
                          >
                            {meta.label}
                          </span>
                        )}
                      </td>
                      <td className="tabular-nums">
                        <b>{cap.maturityLevel}/5</b>{" "}
                        <small className="muted">{MATURITY_LABELS[cap.maturityLevel]}</small>
                      </td>
                      <td className="tabular-nums" style={{ minWidth: 96 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <div
                            style={{
                              flex: 1,
                              height: 6,
                              borderRadius: 999,
                              background: "#e2e8f0",
                              overflow: "hidden",
                            }}
                          >
                            <span
                              style={{
                                display: "block",
                                height: "100%",
                                width: `${cap.coveragePct}%`,
                                background:
                                  cap.coveragePct >= 80
                                    ? "#16a34a"
                                    : cap.coveragePct >= 55
                                    ? "#0284c7"
                                    : "#dc2626",
                              }}
                            />
                          </div>
                          <b style={{ fontSize: 11 }}>{cap.coveragePct}%</b>
                        </div>
                      </td>
                      <td>
                        <span className={`priority ${cap.priority.toLowerCase()}`}>
                          {cap.priority}
                        </span>
                      </td>
                      <td style={{ fontSize: 11.5, color: "#334155" }}>{cap.owner}</td>
                      <td>
                        <div style={{ display: "flex", gap: 5 }}>
                          <button
                            type="button"
                            className="mini-btn"
                            onClick={() => openCapability(cap)}
                          >
                            {canEdit ? "Assess" : "View"}
                          </button>
                          {cap.linkedModule && onNavigate && (
                            <button
                              type="button"
                              className="mini-btn"
                              onClick={() => onNavigate(cap.linkedModule!)}
                              title={`Open ${cap.linkedModule}`}
                            >
                              <ArrowUpRight size={12} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!filteredCapabilities.length && (
                  <tr>
                    <td colSpan={canEdit ? 10 : 9} className="empty">
                      <b>No capabilities match your active filters</b>
                      <small>Clear filters to see all 2027 landscape domains.</small>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {viewMode === "analytics" && payload && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="cl-analytics-grid">
            <div className="cl-analytics-card">
              <h3>Readiness Coverage by Cybersecurity Pillar (%)</h3>
              <small className="muted">
                Average capability implementation coverage across the 5 core 2027 domains.
              </small>
              <div style={{ width: "100%", height: 250 }}>
                {isClient ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={payload.pillarSummaries}
                      margin={{ top: 10, right: 12, left: -14, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f5" />
                      <XAxis
                        dataKey="shortName"
                        tick={{ fontSize: 11, fill: "#334155", fontWeight: 700 }}
                        axisLine={{ stroke: "#e2e8f0" }}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[0, 100]}
                        unit="%"
                        tick={{ fontSize: 10.5, fill: "#64748b" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(val, _name, item) => {
                          const ps = item?.payload as PillarSummary | undefined;
                          return [
                            `${val}% avg coverage · Maturity ${ps?.avgMaturity ?? 0}/5`,
                            ps?.name || "Pillar",
                          ];
                        }}
                      />
                      <Bar dataKey="avgCoveragePct" radius={[6, 6, 0, 0]} maxBarSize={52}>
                        {payload.pillarSummaries.map((p) => (
                          <Cell key={p.id} fill={p.accent} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="chart-skeleton" style={{ height: 250 }} />
                )}
              </div>
            </div>

            <div className="cl-analytics-card">
              <h3>Implementation Status Breakdown</h3>
              <small className="muted">Distribution across {payload.summary.totalCapabilities} capabilities.</small>
              <div className="cat-donut-wrap" style={{ height: 250 }}>
                {isClient ? (
                  <>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={statusDistributionData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={62}
                          outerRadius={92}
                          paddingAngle={2}
                        >
                          {statusDistributionData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} stroke="#fff" strokeWidth={1.5} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="cat-donut-center tabular-nums">
                      <strong>{payload.summary.totalCapabilities}</strong>
                      <span>Capabilities</span>
                    </div>
                  </>
                ) : (
                  <div className="chart-skeleton" style={{ height: 250 }} />
                )}
              </div>
            </div>
          </div>

          <div className="cl-analytics-card">
            <h3>Subdomain Coverage Ranking (15 Subdomains)</h3>
            <small className="muted">Lowest-coverage subdomains surface at the top to guide 2027 remediation funding.</small>
            <div style={{ width: "100%", height: 340 }}>
              {isClient ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={subdomainRankingData}
                    layout="vertical"
                    margin={{ top: 6, right: 20, left: 26, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#edf1f5" />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      unit="%"
                      tick={{ fontSize: 10.5, fill: "#64748b" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={158}
                      tick={{ fontSize: 10.5, fill: "#334155", fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val, _n, item) => [
                        `${val}% avg coverage`,
                        String((item?.payload as { pillar?: string })?.pillar || "Pillar"),
                      ]}
                    />
                    <Bar dataKey="coverage" radius={[0, 5, 5, 0]} barSize={15}>
                      {subdomainRankingData.map((row) => (
                        <Cell key={row.label} fill={row.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="chart-skeleton" style={{ height: 340 }} />
              )}
            </div>
          </div>

          <div className="cl-analytics-card">
            <h3 style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <AlertTriangle size={15} color="#dc2626" /> Priority Remediation Gaps
            </h3>
            <div className="cl-gap-list">
              {priorityGaps.map((cap) => {
                const meta = CYBER_STATUS_META[cap.status];
                return (
                  <button
                    key={cap.id}
                    type="button"
                    className="cl-gap-item"
                    onClick={() => openCapability(cap)}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", width: "100%", gap: 8 }}>
                      <b style={{ fontSize: 12.5, color: "#0f172a" }}>
                        {cap.code} · {cap.name}
                      </b>
                      <span
                        className="tabular-nums"
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          color: meta.color,
                          background: meta.bg,
                          border: `1px solid ${meta.border}`,
                          borderRadius: 6,
                          padding: "1px 7px",
                        }}
                      >
                        {cap.coveragePct}%
                      </span>
                    </div>
                    <small style={{ color: "#475569", fontSize: 11 }}>
                      {cap.subdomain} · Owner: {cap.owner} · Target {cap.targetDate}
                    </small>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Capability Assessment & Detail Modal */}
      {selectedCap && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label={selectedCap.name}>
          <div className="modal" style={{ maxWidth: 620 }}>
            <div className="modal-top">
              <div>
                <div className="eyebrow">
                  {selectedCap.code} · {CYBER_PILLARS.find((p) => p.id === selectedCap.pillarId)?.name} ·{" "}
                  {selectedCap.subdomain}
                </div>
                <h2>{selectedCap.name}</h2>
                <p>{selectedCap.description}</p>
              </div>
              <button
                type="button"
                className="iconbtn"
                onClick={() => setSelectedCap(null)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: "14px 20px", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                {selectedCap.frameworks.map((fw) => (
                  <span
                    key={fw}
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      color: "#182e4b",
                      background: "#eef2f7",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      padding: "2px 8px",
                    }}
                  >
                    {fw}
                  </span>
                ))}
                {selectedCap.linkedModule && onNavigate && (
                  <button
                    type="button"
                    className="mini-btn"
                    style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 4 }}
                    onClick={() => {
                      const target = selectedCap.linkedModule!;
                      setSelectedCap(null);
                      onNavigate(target);
                    }}
                  >
                    Open in {selectedCap.linkedModule} <ArrowUpRight size={12} />
                  </button>
                )}
              </div>

              <div className="cl-form-grid">
                <label>
                  Status
                  <select
                    disabled={!canEdit}
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value as CyberCapabilityStatus)}
                  >
                    {(Object.keys(CYBER_STATUS_META) as CyberCapabilityStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {CYBER_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Priority
                  <select
                    disabled={!canEdit}
                    value={draftPriority}
                    onChange={(e) => setDraftPriority(e.target.value as CyberPriority)}
                  >
                    <option value="CRITICAL">Critical</option>
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </label>

                <label>
                  Maturity Level (1–5)
                  <select
                    disabled={!canEdit}
                    value={draftMaturity}
                    onChange={(e) => setDraftMaturity(Number(e.target.value))}
                  >
                    {([1, 2, 3, 4, 5] as const).map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl} — {MATURITY_LABELS[lvl]}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Coverage ({draftCoverage}%)
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    disabled={!canEdit}
                    value={draftCoverage}
                    onChange={(e) => setDraftCoverage(Number(e.target.value))}
                  />
                </label>

                <label>
                  Owner
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={draftOwner}
                    onChange={(e) => setDraftOwner(e.target.value)}
                  />
                </label>

                <label>
                  Target Date
                  <input
                    type="date"
                    disabled={!canEdit}
                    value={draftTargetDate}
                    onChange={(e) => setDraftTargetDate(e.target.value)}
                  />
                </label>

                <label className="cl-span-2">
                  Evidence Reference
                  <input
                    type="text"
                    disabled={!canEdit}
                    placeholder="e.g. CERT-ISMS-27001-2026"
                    value={draftEvidence}
                    onChange={(e) => setDraftEvidence(e.target.value)}
                  />
                </label>

                <label className="cl-span-2">
                  Assessment Notes
                  <textarea
                    rows={3}
                    disabled={!canEdit}
                    value={draftNotes}
                    onChange={(e) => setDraftNotes(e.target.value)}
                  />
                </label>
              </div>
              <small className="muted">Last assessed: {selectedCap.lastAssessed}</small>
            </div>

            <div className="actions">
              {canEdit && selectedCap.isCustom && (
                <button
                  type="button"
                  className="secondary"
                  disabled={busy}
                  style={{ color: "#b91c1c", marginRight: "auto" }}
                  onClick={() => void handleDeleteCapability(selectedCap)}
                >
                  <Trash2 size={14} /> Delete
                </button>
              )}
              <button type="button" className="secondary" onClick={() => setSelectedCap(null)}>
                Close
              </button>
              {canEdit && (
                <button
                  type="button"
                  className="primary"
                  disabled={busy}
                  onClick={() => void handleSaveCapability()}
                >
                  <CheckCircle2 size={14} /> Save Assessment
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Custom Capability Modal */}
      {showCreateModal && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Add Cybersecurity Capability">
          <form className="modal" style={{ maxWidth: 560 }} onSubmit={(e) => void handleCreateCapability(e)}>
            <div className="modal-top">
              <div>
                <div className="eyebrow">CYBERSECURITY LANDSCAPE 2027</div>
                <h2>Add Tracked Capability</h2>
                <p>Extend any of the 5 core pillars with an organization-specific control or initiative.</p>
              </div>
              <button
                type="button"
                className="iconbtn"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: "14px 20px" }} className="cl-form-grid">
              <label>
                Pillar
                <select
                  value={newPillar}
                  onChange={(e) => {
                    const pid = e.target.value as CyberPillarId;
                    setNewPillar(pid);
                    const p = CYBER_PILLARS.find((item) => item.id === pid);
                    if (p) setNewSubdomain(p.subdomains[0]);
                  }}
                >
                  {CYBER_PILLARS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Subdomain
                <select value={newSubdomain} onChange={(e) => setNewSubdomain(e.target.value)}>
                  {(CYBER_PILLARS.find((p) => p.id === newPillar)?.subdomains || []).map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </label>

              <label className="cl-span-2">
                Capability Name
                <input
                  required
                  type="text"
                  placeholder="e.g. Sovereign Key Management"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </label>

              <label className="cl-span-2">
                Description
                <textarea
                  rows={2}
                  placeholder="Describe the objective and expected assurance outcome..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
              </label>

              <label>
                Priority
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as CyberPriority)}
                >
                  <option value="CRITICAL">Critical</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>
              </label>

              <label>
                Target Date
                <input
                  type="date"
                  value={newTargetDate}
                  onChange={(e) => setNewTargetDate(e.target.value)}
                />
              </label>

              <label>
                Owner
                <input
                  type="text"
                  value={newOwner}
                  onChange={(e) => setNewOwner(e.target.value)}
                />
              </label>

              <label>
                Frameworks (comma-separated)
                <input
                  type="text"
                  value={newFrameworks}
                  onChange={(e) => setNewFrameworks(e.target.value)}
                />
              </label>
            </div>

            <div className="actions">
              <button type="button" className="secondary" onClick={() => setShowCreateModal(false)}>
                Cancel
              </button>
              <button type="submit" className="primary" disabled={busy}>
                <Plus size={14} /> Add Capability
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reference Poster Preview Modal */}
      {showPosterModal && (
        <div
          className="overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Cybersecurity Landscape 2027 Reference Poster"
          onClick={() => setShowPosterModal(false)}
        >
          <div
            className="modal"
            style={{ maxWidth: 820, maxHeight: "92vh", overflow: "auto" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-top">
              <div>
                <div className="eyebrow">REFERENCE ARCHITECTURE</div>
                <h2>The Cybersecurity Landscape — 2027 Edition</h2>
                <p>Original reference blueprint mapped into live interactive GRC capabilities.</p>
              </div>
              <button
                type="button"
                className="iconbtn"
                onClick={() => setShowPosterModal(false)}
                aria-label="Close reference poster"
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ padding: 16, display: "flex", justifyContent: "center", background: "#0d0c0a" }}>
              <Image
                src="/assets/grc360/cybersecurity-landscape-2027.png"
                alt="The Cybersecurity Landscape 2027 Edition reference poster"
                width={760}
                height={950}
                style={{ width: "100%", height: "auto", maxWidth: 740, borderRadius: 10 }}
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
      )}

      {/* Printable PDF Executive Readiness Report Modal */}
      {showReportModal && payload && (
        <div
          className="overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Cybersecurity Landscape 2027 Readiness Report"
          onClick={() => setShowReportModal(false)}
        >
          <div className="modal cat-report-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top cat-no-print">
              <div>
                <div className="eyebrow">
                  BOARD-READY READINESS BRIEF · {new Date().toISOString().slice(0, 10)}
                </div>
                <h2>Cybersecurity Landscape 2027 — Executive Readiness Report</h2>
                <p>
                  Consolidated posture across Governance, Defense, Offense, Architecture, and
                  Resilience pillars with priority remediation gaps.
                </p>
              </div>
              <button
                type="button"
                className="iconbtn"
                onClick={() => setShowReportModal(false)}
                aria-label="Close report"
              >
                <X size={18} />
              </button>
            </div>

            <div className="cat-report-sheet">
              <div className="cat-report-kpis tabular-nums">
                <div>
                  <small>Overall Readiness</small>
                  <strong>{payload.summary.overallCoveragePct}%</strong>
                </div>
                <div>
                  <small>Avg Maturity</small>
                  <strong>{payload.summary.overallMaturity} / 5</strong>
                </div>
                <div>
                  <small>Implemented</small>
                  <strong>{payload.summary.implementedCount}</strong>
                  <span>of {payload.summary.totalCapabilities}</span>
                </div>
                <div>
                  <small>At Risk</small>
                  <strong>{payload.summary.atRiskCount}</strong>
                </div>
                <div>
                  <small>In Progress / Planned</small>
                  <strong>{payload.summary.inProgressCount + payload.summary.plannedCount}</strong>
                </div>
              </div>

              <div className="cat-report-section">
                <h3>5-Pillar Readiness Scorecard</h3>
                <div className="cat-table-wrap">
                  <table className="cat-table" style={{ minWidth: 620 }}>
                    <thead>
                      <tr>
                        <th>Pillar</th>
                        <th>Capabilities</th>
                        <th>Implemented</th>
                        <th>In Progress</th>
                        <th>At Risk</th>
                        <th>Avg Maturity</th>
                        <th>Avg Coverage</th>
                      </tr>
                    </thead>
                    <tbody className="tabular-nums">
                      {payload.pillarSummaries.map((p) => (
                        <tr key={p.id}>
                          <td><b>{p.name}</b></td>
                          <td>{p.count}</td>
                          <td>{p.implemented}</td>
                          <td>{p.inProgress}</td>
                          <td style={{ color: p.atRisk > 0 ? "#b91c1c" : undefined, fontWeight: p.atRisk > 0 ? 700 : 400 }}>{p.atRisk}</td>
                          <td>{p.avgMaturity} / 5</td>
                          <td><b style={{ color: "#0f766e" }}>{p.avgCoveragePct}%</b></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="cat-report-section">
                <h3>Priority Remediation Gaps ({priorityGaps.length})</h3>
                <div className="cat-table-wrap">
                  <table className="cat-table" style={{ minWidth: 620 }}>
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Capability</th>
                        <th>Subdomain</th>
                        <th>Status</th>
                        <th>Coverage</th>
                        <th>Owner</th>
                        <th>Target Date</th>
                      </tr>
                    </thead>
                    <tbody className="tabular-nums">
                      {priorityGaps.map((cap) => (
                        <tr key={cap.id}>
                          <td className="mono-cell">{cap.code}</td>
                          <td><b>{cap.name}</b></td>
                          <td>{cap.subdomain}</td>
                          <td>{CYBER_STATUS_META[cap.status].label}</td>
                          <td><b style={{ color: "#b91c1c" }}>{cap.coveragePct}%</b></td>
                          <td>{cap.owner}</td>
                          <td>{cap.targetDate}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="actions cat-no-print">
              <button type="button" className="secondary" onClick={handleExportCsv}>
                <Download size={14} /> Export CSV
              </button>
              <button type="button" className="primary" onClick={() => window.print()}>
                <Printer size={14} /> Print / Save as PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
