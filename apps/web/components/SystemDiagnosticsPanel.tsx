"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  RefreshCw,
  Server,
  XCircle,
} from "lucide-react";
import { refreshClientSession } from "@/lib/client-session";

interface EndpointProbe {
  key: string;
  label: string;
  path: string;
  requiresAuth: boolean;
}

interface ProbeResult extends EndpointProbe {
  ok: boolean;
  status: number | null;
  latencyMs: number;
  note: string;
  checkedAt: string;
}

interface SystemDiagnosticsPanelProps {
  apiBase: string;
  token: string;
  onNotify?: (msg: string) => void;
}

const PROBES: EndpointProbe[] = [
  { key: "health", label: "Runtime Health", path: "/health", requiresAuth: false },
  {
    key: "exec",
    label: "Executive Dashboard API",
    path: "/dashboard/executive",
    requiresAuth: true,
  },
  {
    key: "catalog",
    label: "IFB Control Catalog & Freshness",
    path: "/grc-catalog",
    requiresAuth: true,
  },
  {
    key: "board-pack",
    label: "Executive Board Pack API",
    path: "/board-pack",
    requiresAuth: true,
  },
  {
    key: "deadlines",
    label: "SLA & Deadlines API",
    path: "/deadlines",
    requiresAuth: true,
  },
  {
    key: "approvals",
    label: "Maker/Checker Approvals API",
    path: "/approvals",
    requiresAuth: true,
  },
  {
    key: "search",
    label: "Global Search API",
    path: "/search?q=IFB",
    requiresAuth: true,
  },
  {
    key: "risks",
    label: "Enterprise Risk Register API",
    path: "/risks",
    requiresAuth: true,
  },
  {
    key: "it-grc",
    label: "Technology & IT GRC API",
    path: "/it-grc",
    requiresAuth: true,
  },
  {
    key: "it-grc-snapshot",
    label: "IT GRC Snapshot Backup API",
    path: "/it-grc/snapshot",
    requiresAuth: true,
  },
];

export default function SystemDiagnosticsPanel({
  apiBase,
  token,
  onNotify,
}: SystemDiagnosticsPanelProps) {
  const [results, setResults] = useState<ProbeResult[]>([]);
  const [running, setRunning] = useState(false);
  const [lastRunAt, setLastRunAt] = useState<string>("");

  const runDiagnostics = useCallback(async () => {
    setRunning(true);
    try {
      let activeToken = token;
      const probeOne = async (probe: EndpointProbe): Promise<ProbeResult> => {
        const started = performance.now();
        const checkedAt = new Date().toISOString();
        const base = apiBase.trim().replace(/\/+$/, "") || "/api";
        const doFetch = async (bearer: string) => {
          const headers: HeadersInit =
            probe.requiresAuth && bearer ? { Authorization: `Bearer ${bearer}` } : {};
          return fetch(`${base}${probe.path}`, {
            headers,
            credentials: "same-origin",
            cache: "no-store",
          });
        };

        try {
          let res = await doFetch(activeToken);
          if (res.status === 401 && probe.requiresAuth) {
            const refreshed = await refreshClientSession(apiBase);
            if (refreshed?.accessToken) {
              activeToken = refreshed.accessToken;
              res = await doFetch(activeToken);
            }
          }
          const latencyMs = Math.max(1, Math.round(performance.now() - started));
          let note = res.ok ? "Responding normally" : `HTTP ${res.status} ${res.statusText}`;
          if (res.ok && probe.key === "catalog") {
            const payload = await res.json().catch(() => null);
            const count = payload?.summary?.baselineControlsCount;
            const evBacked = payload?.summary?.evidenceBackedControlsCount;
            if (typeof count === "number") {
              note = `${count} controls · ${evBacked ?? 0} evidence-backed`;
            }
          } else if (res.ok && probe.key === "deadlines") {
            const payload = await res.json().catch(() => null);
            const overdue = payload?.counts?.overdue;
            const total = payload?.counts?.total;
            if (typeof total === "number") {
              note = `${total} deadlines · ${overdue ?? 0} overdue`;
            }
          } else if (res.ok && probe.key === "search") {
            const payload = await res.json().catch(() => null);
            const total = Array.isArray(payload?.items)
              ? payload.items.length
              : typeof payload?.total === "number"
                ? payload.total
                : null;
            if (total !== null) {
              note = `${total} search hit${total === 1 ? "" : "s"} for "IFB"`;
            }
          } else if (res.ok && probe.key === "it-grc-snapshot") {
            const payload = await res.json().catch(() => null);
            const keys = payload?.itGrc && typeof payload.itGrc === "object" ? Object.keys(payload.itGrc).length : 0;
            if (keys > 0) {
              note = `${keys} IT GRC collections ready`;
            }
          } else if (res.ok && probe.key === "risks") {
            const payload = await res.json().catch(() => null);
            if (Array.isArray(payload)) {
              note = `${payload.length} risk record${payload.length === 1 ? "" : "s"}`;
            }
          } else if (res.ok && probe.key === "approvals") {
            const payload = await res.json().catch(() => null);
            const list = Array.isArray(payload) ? payload : payload?.items;
            if (Array.isArray(list)) {
              note = `${list.length} approval record${list.length === 1 ? "" : "s"}`;
            }
          }
          return {
            ...probe,
            ok: res.ok,
            status: res.status,
            latencyMs,
            note,
            checkedAt,
          };
        } catch (err) {
          const latencyMs = Math.max(1, Math.round(performance.now() - started));
          return {
            ...probe,
            ok: false,
            status: null,
            latencyMs,
            note: (err as Error).message || "Network request failed",
            checkedAt,
          };
        }
      };

      const outcomes = await Promise.all(PROBES.map(probeOne));
      setResults(outcomes);
      setLastRunAt(new Date().toISOString());
    } finally {
      setRunning(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    const t = setTimeout(() => {
      void runDiagnostics();
    }, 0);
    return () => clearTimeout(t);
  }, [runDiagnostics]);

  const healthyCount = results.filter((r) => r.ok).length;
  const failedCount = results.length - healthyCount;
  const avgLatency = results.length
    ? Math.round(results.reduce((sum, r) => sum + r.latencyMs, 0) / results.length)
    : 0;
  const runtimeHint =
    apiBase === "/api" || apiBase.endsWith("/api")
      ? "Next.js API Proxy"
      : "External / Spring Boot API";

  const exportDiagnosticsJson = () => {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      apiBase,
      runtimeHint,
      summary: {
        totalProbes: results.length,
        healthyCount,
        failedCount,
        avgLatencyMs: avgLatency,
        lastRunAt,
      },
      probes: results,
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `grc-diagnostics-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.("Exported runtime diagnostics snapshot JSON");
  };

  return (
    <div className="panel" style={{ display: "grid", gap: 14 }}>
      <div className="panel-head" style={{ alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: "#182e4b",
              color: "#fff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Activity size={16} />
          </span>
          <div>
            <h3 style={{ margin: 0 }}>API Health &amp; Runtime Diagnostics</h3>
            <p style={{ margin: 0 }}>
              Live admin probe verifying endpoint availability, parity responses, and latency.
            </p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="secondary"
            onClick={exportDiagnosticsJson}
            disabled={results.length === 0}
            style={{
              fontSize: 11.5,
              padding: "6px 11px",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <Download size={13} /> Export JSON
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => void runDiagnostics()}
            disabled={running}
            style={{
              fontSize: 11.5,
              padding: "6px 11px",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <RefreshCw size={13} className={running ? "animate-spin" : ""} />{" "}
            {running ? "Running..." : "Re-run Diagnostics"}
          </button>
        </div>
      </div>

      {/* Summary Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: 10,
        }}
      >
        <div className="ia-rating-cell">
          <small style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Server size={11} /> Active Runtime
          </small>
          <b style={{ fontSize: 13 }}>{runtimeHint}</b>
          <small className="muted mono-cell" style={{ fontSize: 10 }}>
            {apiBase}
          </small>
        </div>
        <div className="ia-rating-cell">
          <small>Healthy Endpoints</small>
          <b className="tabular-nums" style={{ color: "#0f766e", fontSize: 18 }}>
            {healthyCount} / {results.length || PROBES.length}
          </b>
        </div>
        <div className="ia-rating-cell">
          <small>Failed Probes</small>
          <b
            className="tabular-nums"
            style={{ color: failedCount > 0 ? "#b91c1c" : "#0f766e", fontSize: 18 }}
          >
            {failedCount}
          </b>
        </div>
        <div className="ia-rating-cell">
          <small>Average Latency</small>
          <b className="tabular-nums" style={{ color: "#182e4b", fontSize: 18 }}>
            {avgLatency} ms
          </b>
        </div>
      </div>

      {/* Endpoint Grid */}
      <div className="table-wrap">
        <table className="table" style={{ fontSize: 12 }}>
          <thead>
            <tr>
              <th>Endpoint</th>
              <th>Module</th>
              <th>Status</th>
              <th>Latency</th>
              <th>Observed Details</th>
            </tr>
          </thead>
          <tbody>
            {results.length === 0 ? (
              <tr>
                <td colSpan={5} className="muted" style={{ textAlign: "center", padding: 18 }}>
                  {running ? "Probing runtime endpoints..." : "No diagnostics run yet."}
                </td>
              </tr>
            ) : (
              results.map((r) => (
                <tr key={r.key}>
                  <td className="mono-cell" style={{ fontWeight: 700, color: "#182e4b" }}>
                    {r.path}
                  </td>
                  <td>{r.label}</td>
                  <td>
                    <span
                      className="tabular-nums"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: "2px 7px",
                        borderRadius: 5,
                        background: r.ok
                          ? "#dcfce7"
                          : r.status === 401 || r.status === 403
                            ? "#fef3c7"
                            : "#fee2e2",
                        color: r.ok
                          ? "#166534"
                          : r.status === 401 || r.status === 403
                            ? "#92400e"
                            : "#991b1b",
                      }}
                    >
                      {r.ok ? (
                        <CheckCircle2 size={11} />
                      ) : r.status === 401 || r.status === 403 ? (
                        <AlertTriangle size={11} />
                      ) : (
                        <XCircle size={11} />
                      )}
                      {r.status !== null ? `HTTP ${r.status}` : "ERROR"}
                    </span>
                  </td>
                  <td className="tabular-nums" style={{ fontWeight: 700 }}>
                    {r.latencyMs} ms
                  </td>
                  <td className="muted">{r.note}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {lastRunAt && (
        <small className="muted" style={{ fontSize: 10.5 }}>
          Last checked: <span className="tabular-nums">{new Date(lastRunAt).toLocaleString()}</span>
        </small>
      )}
    </div>
  );
}
