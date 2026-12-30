"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  CheckSquare,
  FileSearch,
  Layers,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { refreshClientSession } from "@/lib/client-session";

interface SearchResultItem {
  id: string;
  entityType: "CONTROL" | "RISK" | "FINDING" | "POLICY" | "OBLIGATION" | "APPROVAL" | "CYBER" | "IT_GRC";
  code: string;
  title: string;
  subtitle: string;
  status: string;
  targetModule: string;
  href?: string;
}

interface GlobalCommandPaletteProps {
  open: boolean;
  onClose: () => void;
  apiBase: string;
  accessToken: string;
  onNavigateModule: (moduleKey: string) => void;
  onOpenApprovals: () => void;
}

const ENTITY_FILTERS = ["ALL", "RISK", "CONTROL", "CYBER", "IT_GRC", "FINDING", "POLICY", "OBLIGATION", "APPROVAL"] as const;

export default function GlobalCommandPalette({
  open,
  onClose,
  apiBase,
  accessToken,
  onNavigateModule,
  onOpenApprovals,
}: GlobalCommandPaletteProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [entityFilter, setEntityFilter] = useState<(typeof ENTITY_FILTERS)[number]>("ALL");
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 40);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const base = apiBase.trim().replace(/\/+$/, "") || "/api";
        const url = `${base}/search?q=${encodeURIComponent(query.trim())}&limit=32`;
        let res = await fetch(url, {
          headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
          credentials: "same-origin",
        });
        if (res.status === 401) {
          const refreshed = await refreshClientSession(base);
          if (refreshed?.accessToken) {
            res = await fetch(url, {
              headers: { Authorization: `Bearer ${refreshed.accessToken}` },
              credentials: "same-origin",
            });
          }
        }
        if (res.ok && !cancelled) {
          const data = (await res.json()) as { items?: SearchResultItem[] };
          setResults(Array.isArray(data.items) ? data.items : []);
          setActiveIndex(0);
        }
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 140);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query, apiBase, accessToken]);

  const visibleItems =
    entityFilter === "ALL"
      ? results
      : results.filter((item) => item.entityType === entityFilter);

  const selectItem = (item: SearchResultItem) => {
    onClose();
    if (item.targetModule === "__APPROVALS__") {
      onOpenApprovals();
      return;
    }
    if (item.href) {
      router.push(item.href);
      return;
    }
    onNavigateModule(item.targetModule);
  };

  const renderIcon = (type: SearchResultItem["entityType"]) => {
    switch (type) {
      case "RISK":
        return <ShieldAlert size={14} className="text-red-600" />;
      case "CONTROL":
        return <ShieldCheck size={14} className="text-teal-700" />;
      case "FINDING":
        return <FileSearch size={14} className="text-amber-600" />;
      case "POLICY":
        return <Layers size={14} className="text-blue-700" />;
      case "OBLIGATION":
        return <Scale size={14} className="text-indigo-700" />;
      case "APPROVAL":
        return <CheckSquare size={14} className="text-emerald-700" />;
      case "CYBER":
        return <ShieldCheck size={14} className="text-amber-600" />;
      case "IT_GRC":
        return <Layers size={14} className="text-sky-700" />;
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="command-palette-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.45)",
            backdropFilter: "blur(3px)",
            zIndex: 90,
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "center",
            paddingTop: "10vh",
            paddingLeft: 16,
            paddingRight: 16,
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Global GRC Command Search"
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 660,
              background: "#fff",
              borderRadius: 14,
              border: "1px solid #cbd5e1",
              boxShadow: "0 24px 64px rgba(15, 23, 42, 0.24)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "12px 14px",
                borderBottom: "1px solid #e2e8f0",
              }}
            >
              <Search size={17} color="#475569" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") onClose();
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActiveIndex((prev) => Math.min(Math.max(0, visibleItems.length - 1), prev + 1));
                  }
                  if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActiveIndex((prev) => Math.max(0, prev - 1));
                  }
                  if (e.key === "Enter" && visibleItems[activeIndex]) {
                    e.preventDefault();
                    selectItem(visibleItems[activeIndex]);
                  }
                }}
                placeholder="Search risks, IFB controls, findings, policies, obligations, or approvals..."
                style={{
                  flex: 1,
                  border: "none",
                  outline: "none",
                  fontSize: 13.5,
                  color: "#0f172a",
                  background: "transparent",
                }}
              />
              <kbd
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: "#64748b",
                  background: "#f1f5f9",
                  border: "1px solid #e2e8f0",
                  borderRadius: 5,
                  padding: "2px 6px",
                }}
              >
                ESC
              </kbd>
              <button
                type="button"
                className="iconbtn"
                aria-label="Close command search"
                onClick={onClose}
              >
                <X size={15} />
              </button>
            </div>

            {/* Filter strip */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderBottom: "1px solid #eef2f6",
                background: "#f8fafc",
                overflowX: "auto",
              }}
            >
              {ENTITY_FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    setEntityFilter(f);
                    setActiveIndex(0);
                  }}
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: "3px 9px",
                    borderRadius: 6,
                    border: entityFilter === f ? "1px solid #182e4b" : "1px solid #e2e8f0",
                    background: entityFilter === f ? "#182e4b" : "#fff",
                    color: entityFilter === f ? "#fff" : "#475569",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  {f === "ALL" ? "All Records" : f}
                </button>
              ))}
            </div>

            {/* Quick jumps */}
            {!query.trim() && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                  gap: 8,
                  padding: "10px 14px",
                  borderBottom: "1px solid #eef2f6",
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push("/grc-catalog");
                  }}
                  style={{
                    textAlign: "left",
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    cursor: "pointer",
                    fontSize: 11,
                  }}
                >
                  <b style={{ display: "block", color: "#182e4b" }}>IFB GRC Catalog</b>
                  <small style={{ color: "#64748b" }}>Weights, links &amp; board report</small>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenApprovals();
                  }}
                  style={{
                    textAlign: "left",
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    cursor: "pointer",
                    fontSize: 11,
                  }}
                >
                  <b style={{ display: "block", color: "#182e4b" }}>Approvals Inbox</b>
                  <small style={{ color: "#64748b" }}>Maker/Checker sign-offs</small>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateModule("Enterprise Risk");
                  }}
                  style={{
                    textAlign: "left",
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    cursor: "pointer",
                    fontSize: 11,
                  }}
                >
                  <b style={{ display: "block", color: "#182e4b" }}>Risk Matrix</b>
                  <small style={{ color: "#64748b" }}>Linked controls &amp; scores</small>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateModule("Cybersecurity Landscape 2027");
                  }}
                  style={{
                    textAlign: "left",
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: "1px solid #fde68a",
                    background: "#fffbeb",
                    cursor: "pointer",
                    fontSize: 11,
                  }}
                >
                  <b style={{ display: "block", color: "#92400e" }}>Cyber Landscape 2027</b>
                  <small style={{ color: "#b45309" }}>5 pillars &amp; 45 capabilities</small>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateModule("IT GRC Dashboard");
                  }}
                  style={{
                    textAlign: "left",
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: "1px solid #bfdbfe",
                    background: "#eff6ff",
                    cursor: "pointer",
                    fontSize: 11,
                  }}
                >
                  <b style={{ display: "block", color: "#1e3a8a" }}>Technology IT GRC 360</b>
                  <small style={{ color: "#1d4ed8" }}>20 modules &amp; 15 frameworks</small>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateModule("SLA & Deadlines");
                  }}
                  style={{
                    textAlign: "left",
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    cursor: "pointer",
                    fontSize: 11,
                  }}
                >
                  <b style={{ display: "block", color: "#182e4b" }}>SLA &amp; Deadlines</b>
                  <small style={{ color: "#64748b" }}>Cross-module calendar</small>
                </button>
              </div>
            )}

            {/* Results list */}
            <div style={{ maxHeight: 340, overflowY: "auto", padding: 8 }}>
              {loading ? (
                <div className="muted" style={{ padding: 18, textAlign: "center", fontSize: 12 }}>
                  Searching GRC records...
                </div>
              ) : visibleItems.length === 0 ? (
                <div className="muted" style={{ padding: 22, textAlign: "center", fontSize: 12 }}>
                  No matching records found for &ldquo;{query}&rdquo;.
                </div>
              ) : (
                <div style={{ display: "grid", gap: 4 }}>
                  {visibleItems.map((item, idx) => {
                    const active = idx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => selectItem(item)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 10,
                          width: "100%",
                          textAlign: "left",
                          padding: "9px 10px",
                          borderRadius: 8,
                          border: active ? "1px solid #cbd5e1" : "1px solid transparent",
                          background: active ? "#f1f5f9" : "#fff",
                          cursor: "pointer",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
                          <span
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 7,
                              background: "#f8fafc",
                              border: "1px solid #e2e8f0",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              flexShrink: 0,
                            }}
                          >
                            {renderIcon(item.entityType)}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                              <span
                                style={{
                                  fontFamily: "monospace",
                                  fontSize: 10.5,
                                  fontWeight: 700,
                                  color: "#182e4b",
                                }}
                              >
                                {item.code}
                              </span>
                              <b
                                style={{
                                  fontSize: 12,
                                  color: "#0f172a",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                  maxWidth: 380,
                                }}
                              >
                                {item.title}
                              </b>
                            </div>
                            <small style={{ color: "#64748b", fontSize: 10.5 }}>
                              {item.subtitle}
                            </small>
                          </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                          <span
                            style={{
                              fontSize: 9.5,
                              fontWeight: 700,
                              color: "#475569",
                              background: "#f1f5f9",
                              borderRadius: 5,
                              padding: "2px 6px",
                            }}
                          >
                            {item.status}
                          </span>
                          <ArrowRight size={13} color={active ? "#182e4b" : "#94a3b8"} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
