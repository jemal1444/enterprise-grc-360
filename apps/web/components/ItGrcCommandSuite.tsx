"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Compass,
  Database,
  FileWarning,
  Keyboard,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import type { ItGrcSnapshotData } from "@/components/ItGrcModalsAndAnalytics";
import {
  IT_GRC_COLLECTION_KEYS,
  IT_GRC_NAV_GROUPS,
  type ItGrcCollectionKey,
  type ItGrcViewKey,
} from "@/lib/it-grc-data";
import { IT_GRC_REGISTER_CONFIGS } from "@/components/it-grc-schemas";

const COLLECTION_TO_VIEW: Partial<Record<ItGrcCollectionKey, ItGrcViewKey>> = {
  govDecisions: "IT Governance",
  itProjects: "IT Program & Projects",
  itRcsa: "IT RCSA / CSA",
  controlTests: "IT Control Testing",
  ismsSoa: "ISMS / ISO 27001",
  itFrameworks: "Tech Compliance Dashboard",
  vulnerabilities: "Vulnerability & Patch",
  socAlerts: "SOC & Security Assurance",
  iamAccessReviews: "IAM & Access Governance",
  networkRules: "Network, DMZ & Firewall",
  dcDbAssurance: "Data Center & Database",
  itAssets: "IT Asset & CMDB",
  itServices: "IT Service Management",
  digitalApis: "Digital Banking & API",
  bcpDrPlans: "BCP & Disaster Recovery",
  resilienceMetrics: "Technology Resilience",
};

interface SearchHit {
  id: string;
  kind: "PAGE" | "REGISTER" | "SHARED";
  code: string;
  title: string;
  subtitle: string;
  targetView: string;
  prefillSearch?: string;
}

export function ItGrcCommandPalette({
  open,
  data,
  onClose,
  onJump,
}: {
  open: boolean;
  data: ItGrcSnapshotData | null;
  onClose: () => void;
  onJump: (targetView: string, prefillSearch?: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      setQuery("");
      setActiveIdx(0);
      inputRef.current?.focus();
    }, 0);
    return () => clearTimeout(t);
  }, [open]);

  const index = useMemo<SearchHit[]>(() => {
    const hits: SearchHit[] = [];

    for (const grp of IT_GRC_NAV_GROUPS) {
      for (const item of grp.items) {
        hits.push({
          id: `page-${item.key}`,
          kind: "PAGE",
          code: grp.label,
          title: item.label,
          subtitle: `Navigate to ${item.key}`,
          targetView: item.key,
        });
      }
    }

    if (data) {
      for (const col of IT_GRC_COLLECTION_KEYS) {
        const cfg = IT_GRC_REGISTER_CONFIGS[col];
        const rows = (data.itGrc[col] as unknown as Array<Record<string, unknown>>) || [];
        const targetView = COLLECTION_TO_VIEW[col] || "IT GRC Dashboard";
        for (const row of rows) {
          const code = String(
            (cfg ? row[cfg.codeKey] : undefined) || row.code || row.cveId || row.alertId || `${col}-${row.id}`
          );
          const title = String(
            (cfg ? row[cfg.nameKey] : undefined) || row.title || row.name || row.systemName || code
          );
          const status = String(row.status || row.recertStatus || row.testResult || row.implementationStatus || "");
          hits.push({
            id: `reg-${col}-${String(row.id)}`,
            kind: "REGISTER",
            code,
            title,
            subtitle: `${cfg?.title || col}${status ? ` · ${status.replaceAll("_", " ")}` : ""}`,
            targetView,
            prefillSearch: code,
          });
        }
      }

      for (const r of data.shared.itRisks || []) {
        hits.push({
          id: `risk-${r.id}`,
          kind: "SHARED",
          code: r.risk_code,
          title: r.title,
          subtitle: `Enterprise Risk · ${r.category} · ${r.owner}`,
          targetView: "IT Risk Register",
        });
      }
      for (const f of data.shared.findings || []) {
        hits.push({
          id: `fnd-${String(f.id)}`,
          kind: "SHARED",
          code: String(f.finding_code || "FND"),
          title: String(f.title || "Finding"),
          subtitle: `Audit Finding · ${String(f.severity || "")} · ${String(f.status || "")}`,
          targetView: "IT Audit & Remediation",
        });
      }
      for (const c of data.shared.changeRequests || []) {
        hits.push({
          id: `rfc-${String(c.id)}`,
          kind: "SHARED",
          code: String(c.rfc_code || "RFC"),
          title: String(c.title || "Change Request"),
          subtitle: `CAB Change · ${String(c.cab_status || "")}`,
          targetView: "Change & CAB Management",
        });
      }
      for (const v of data.shared.vendors || []) {
        hits.push({
          id: `vnd-${String(v.id)}`,
          kind: "SHARED",
          code: String(v.vendor_code || "VND"),
          title: String(v.name || "Vendor"),
          subtitle: `Third-Party IT · ${String(v.criticality || "")}`,
          targetView: "Third-Party IT Risk",
        });
      }
      for (const p of data.shared.policies || []) {
        hits.push({
          id: `pol-${String(p.id)}`,
          kind: "SHARED",
          code: String(p.policy_code || "POL"),
          title: String(p.title || "Policy"),
          subtitle: `IT Policy · ${String(p.status || "")}`,
          targetView: "IT Policies & Standards",
        });
      }
    }

    return hits;
  }, [data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return index.slice(0, 22);
    return index
      .filter((h) => `${h.code} ${h.title} ${h.subtitle} ${h.targetView}`.toLowerCase().includes(q))
      .slice(0, 30);
  }, [index, query]);

  const clampedIdx = filtered.length === 0 ? 0 : Math.min(activeIdx, filtered.length - 1);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => Math.min(Math.max(0, filtered.length - 1), i + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter" && filtered[clampedIdx]) {
        e.preventDefault();
        const hit = filtered[clampedIdx];
        onJump(hit.targetView, hit.prefillSearch);
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, clampedIdx, onClose, onJump]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Search Command Palette"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.52)",
        zIndex: 140,
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: "70px 16px 16px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 680,
          background: "#fff",
          borderRadius: 14,
          overflow: "hidden",
          boxShadow: "0 28px 72px rgba(15,23,42,0.34)",
          border: "1px solid #cbd5e1",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "13px 16px",
            borderBottom: "1px solid #e2e8f0",
          }}
        >
          <Search size={18} color="#0f766e" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder="Search pages, CVEs, controls, risks, findings, RFCs, vendors, assets..."
            style={{
              flex: 1,
              border: 0,
              outline: "none",
              fontSize: 14,
              background: "transparent",
              color: "#0f172a",
            }}
          />
          <kbd style={{ fontSize: 10, fontWeight: 700, padding: "2px 6px", borderRadius: 4, border: "1px solid #cbd5e1", color: "#64748b", background: "#f8fafc" }}>
            ESC
          </kbd>
        </div>

        <div style={{ maxHeight: "56vh", overflowY: "auto", padding: 8, display: "grid", gap: 3 }}>
          {filtered.length === 0 ? (
            <div style={{ padding: 28, textAlign: "center", color: "#64748b", fontSize: 12.5 }}>
              No matching pages or IT GRC records found for “{query}”.
            </div>
          ) : (
            filtered.map((hit, idx) => {
              const active = idx === clampedIdx;
              const Icon =
                hit.kind === "PAGE"
                  ? Compass
                  : hit.kind === "REGISTER"
                  ? Database
                  : hit.code.startsWith("FND")
                  ? FileWarning
                  : ShieldAlert;
              return (
                <button
                  key={hit.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    onJump(hit.targetView, hit.prefillSearch);
                    onClose();
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    padding: "9px 11px",
                    borderRadius: 8,
                    border: "none",
                    cursor: "pointer",
                    textAlign: "left",
                    background: active ? "#eff6ff" : "transparent",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    <Icon size={15} color={active ? "#1d4ed8" : "#64748b"} style={{ flexShrink: 0 }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <span className="mono-cell" style={{ fontSize: 10.5, fontWeight: 700, color: "#0f766e" }}>
                          {hit.code}
                        </span>
                        <span style={{ fontSize: 12.5, fontWeight: 600, color: "#0f172a" }}>
                          {hit.title}
                        </span>
                      </div>
                      <div style={{ fontSize: 10.5, color: "#64748b" }}>{hit.subtitle}</div>
                    </div>
                  </div>
                  <ArrowRight size={13} color={active ? "#1d4ed8" : "#cbd5e1"} style={{ flexShrink: 0 }} />
                </button>
              );
            })
          )}
        </div>

        <div
          style={{
            padding: "8px 14px",
            borderTop: "1px solid #e2e8f0",
            background: "#f8fafc",
            fontSize: 10.5,
            color: "#64748b",
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <span>{index.length} indexed records across 16 registers &amp; shared links</span>
          <span>↑↓ Navigate · Enter Open · Esc Close</span>
        </div>
      </div>
    </div>
  );
}

export function ItGrcShortcutsHelpModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  const shortcuts = [
    { keys: "Ctrl + K / Cmd + K", desc: "Open global search across all registers and pages" },
    { keys: "Shift + N", desc: "Open Quick Create menu (Risk, RFC, CVE, Finding)" },
    { keys: "Shift + A", desc: "Open Global Audit Trail Explorer" },
    { keys: "Shift + B", desc: "Launch interactive Board Committee Deck" },
    { keys: "Shift + S", desc: "Open What-If Gap Closure Simulator" },
    { keys: "Shift + M", desc: "Open Interactive Risk–Control–Asset Dependency Map" },
    { keys: "Shift + D", desc: "Toggle Compact / Comfortable table density" },
    { keys: "Shift + ?", desc: "Show this keyboard shortcuts reference" },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.5)",
        zIndex: 135,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 480,
          background: "#fff",
          borderRadius: 12,
          padding: 18,
          display: "grid",
          gap: 12,
          boxShadow: "0 20px 52px rgba(15,23,42,0.28)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Keyboard size={18} color="#0f766e" />
            <h3 style={{ margin: 0, fontSize: 15.5 }}>Keyboard Shortcuts</h3>
          </div>
          <button type="button" className="iconbtn" onClick={onClose} aria-label="Close shortcuts help">
            <X size={16} />
          </button>
        </div>
        <div style={{ display: "grid", gap: 7 }}>
          {shortcuts.map((sc) => (
            <div
              key={sc.keys}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                padding: "7px 10px",
                borderRadius: 7,
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                fontSize: 12,
              }}
            >
              <span style={{ color: "#334155" }}>{sc.desc}</span>
              <kbd
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  padding: "2px 7px",
                  borderRadius: 5,
                  background: "#fff",
                  border: "1px solid #cbd5e1",
                  color: "#0f172a",
                  whiteSpace: "nowrap",
                }}
              >
                {sc.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
