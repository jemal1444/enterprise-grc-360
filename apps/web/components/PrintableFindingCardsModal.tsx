"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, FileText, Printer, Search, ShieldAlert, X } from "lucide-react";

export interface FindingSummaryCardItem {
  id: string;
  numericId: number;
  source: "INTERNAL_AUDIT" | "NBE_AUDIT";
  code: string;
  title: string;
  severity: string;
  status: string;
  owner: string;
  dueDate: string | null;
  daysLeft: number | null;
  escalated: boolean;
  criteria: string;
  rootCause: string;
  recommendation: string;
  managementResponse: string;
  linkedControls: string[];
}

interface PrintableFindingCardsModalProps {
  open: boolean;
  onClose: () => void;
  cards: FindingSummaryCardItem[];
}

function severityDotClass(sev: string): string {
  const s = sev.toUpperCase();
  if (s === "CRITICAL" || s === "HIGH") return "tg-dot-gap";
  if (s === "MEDIUM") return "tg-dot-partial";
  return "tg-dot-covered";
}

function formatDueBadge(daysLeft: number | null, dueDate: string | null, status: string): string {
  const st = status.toUpperCase();
  if (st === "CLOSED" || st === "VERIFIED") return "Verified / Closed";
  if (daysLeft === null || !dueDate) return "No due date";
  if (daysLeft < 0) return `Overdue ${Math.abs(daysLeft)}d (${dueDate})`;
  if (daysLeft === 0) return `Due today (${dueDate})`;
  return `${daysLeft}d left (${dueDate})`;
}

export default function PrintableFindingCardsModal({
  open,
  onClose,
  cards,
}: PrintableFindingCardsModalProps) {
  const [sourceFilter, setSourceFilter] = useState<"ALL" | "INTERNAL_AUDIT" | "NBE_AUDIT">("ALL");
  const [sevFilter, setSevFilter] = useState<string>("ALL");
  const [hideClosed, setHideClosed] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cards.filter((c) => {
      if (sourceFilter !== "ALL" && c.source !== sourceFilter) return false;
      if (sevFilter !== "ALL" && c.severity !== sevFilter) return false;
      if (hideClosed && (c.status === "CLOSED" || c.status === "VERIFIED")) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.owner.toLowerCase().includes(q) ||
        c.criteria.toLowerCase().includes(q)
      );
    });
  }, [cards, sourceFilter, sevFilter, hideClosed, query]);

  if (!open) return null;

  const internalCount = filtered.filter((c) => c.source === "INTERNAL_AUDIT").length;
  const nbeCount = filtered.filter((c) => c.source === "NBE_AUDIT").length;
  const escalatedCount = filtered.filter((c) => c.escalated).length;

  return (
    <div className="pfc-backdrop" role="dialog" aria-modal="true" aria-label="Printable NBE and Internal Audit Finding Summary Cards">
      <div className="pfc-modal">
        <div className="pfc-head no-print">
          <div>
            <h3>Printable Finding Summary Cards</h3>
            <p>Executive-ready Internal Audit and NBE regulatory observation cards formatted for clean printing.</p>
          </div>
          <div className="pfc-head-actions">
            <button type="button" className="primary" onClick={() => window.print()}>
              <Printer size={15} /> Print Cards
            </button>
            <button type="button" className="ghost" onClick={onClose} aria-label="Close modal">
              <X size={16} /> Close
            </button>
          </div>
        </div>

        <div className="pfc-toolbar no-print">
          <div className="tg-chip-group">
            <button
              type="button"
              className={sourceFilter === "ALL" ? "tg-chip active" : "tg-chip"}
              onClick={() => setSourceFilter("ALL")}
            >
              All ({cards.length})
            </button>
            <button
              type="button"
              className={sourceFilter === "INTERNAL_AUDIT" ? "tg-chip active" : "tg-chip"}
              onClick={() => setSourceFilter("INTERNAL_AUDIT")}
            >
              Internal Audit ({cards.filter((c) => c.source === "INTERNAL_AUDIT").length})
            </button>
            <button
              type="button"
              className={sourceFilter === "NBE_AUDIT" ? "tg-chip active" : "tg-chip"}
              onClick={() => setSourceFilter("NBE_AUDIT")}
            >
              NBE Audit ({cards.filter((c) => c.source === "NBE_AUDIT").length})
            </button>
          </div>

          <div className="pfc-filter-right">
            <div className="tg-search-box">
              <Search size={14} />
              <input
                type="text"
                placeholder="Search code, title, owner..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <select value={sevFilter} onChange={(e) => setSevFilter(e.target.value)}>
              <option value="ALL">All severities</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
            <label className="pfc-check">
              <input
                type="checkbox"
                checked={hideClosed}
                onChange={(e) => setHideClosed(e.target.checked)}
              />
              Open only
            </label>
          </div>
        </div>

        <div className="pfc-print-area">
          <div className="pfc-print-banner">
            <div>
              <strong>HIJRA BANK — TECHNOLOGY GRC</strong>
              <h2>Internal Audit &amp; NBE Finding Summary Cards</h2>
            </div>
            <div className="pfc-print-meta">
              <span>Generated: {new Date().toLocaleDateString()}</span>
              <span>
                Showing {filtered.length} card(s) · {internalCount} Internal · {nbeCount} NBE
                {escalatedCount > 0 ? ` · ${escalatedCount} Escalated` : ""}
              </span>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="tg-empty-state">
              <CheckCircle2 size={28} />
              <strong>No finding cards match the selected filters</strong>
              <p>Try clearing your search or switching back to all sources and severities.</p>
            </div>
          ) : (
            <div className="pfc-grid">
              {filtered.map((card) => (
                <article
                  key={card.id}
                  className={
                    card.source === "NBE_AUDIT" ? "pfc-card pfc-card-nbe" : "pfc-card pfc-card-ia"
                  }
                >
                  <header className="pfc-card-head">
                    <div className="pfc-card-tags">
                      <span
                        className={
                          card.source === "NBE_AUDIT" ? "tg-source-badge nbe" : "tg-source-badge ia"
                        }
                      >
                        {card.source === "NBE_AUDIT" ? <ShieldAlert size={12} /> : <FileText size={12} />}
                        {card.source === "NBE_AUDIT" ? "NBE Audit" : "Internal Audit"}
                      </span>
                      <span className="pfc-code">{card.code}</span>
                      {card.escalated && (
                        <span className="pfc-escalated-flag">
                          <AlertTriangle size={11} /> Escalated
                        </span>
                      )}
                    </div>
                    <span className="tg-dot-label">
                      <span className={`tg-status-dot ${severityDotClass(card.severity)}`} />
                      {card.severity}
                    </span>
                  </header>

                  <h4 className="pfc-card-title">{card.title}</h4>

                  <div className="pfc-card-meta">
                    <div>
                      <small>Owner</small>
                      <strong>{card.owner}</strong>
                    </div>
                    <div>
                      <small>Status</small>
                      <strong>{card.status.replace(/_/g, " ")}</strong>
                    </div>
                    <div>
                      <small>SLA / Target</small>
                      <strong className={card.daysLeft !== null && card.daysLeft < 0 ? "pfc-overdue" : ""}>
                        {formatDueBadge(card.daysLeft, card.dueDate, card.status)}
                      </strong>
                    </div>
                    <div>
                      <small>Criteria / Directive</small>
                      <strong>{card.criteria}</strong>
                    </div>
                  </div>

                  <div className="pfc-card-body">
                    <div>
                      <small>Root Cause / Context</small>
                      <p>{card.rootCause}</p>
                    </div>
                    <div>
                      <small>Recommendation / Action Plan</small>
                      <p>{card.recommendation}</p>
                    </div>
                    {card.managementResponse && (
                      <div>
                        <small>Management Response</small>
                        <p>{card.managementResponse}</p>
                      </div>
                    )}
                    {card.linkedControls.length > 0 && (
                      <div className="pfc-linked-ctrls">
                        <small>Linked Controls:</small>{" "}
                        <span>{card.linkedControls.join(", ")}</span>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
