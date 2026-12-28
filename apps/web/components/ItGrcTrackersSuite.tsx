"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  Network,
  Plus,
  Server,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import type { ItGrcSnapshotData } from "@/components/ItGrcModalsAndAnalytics";
import type {
  EvidenceRequestRecord,
  PolicyAttestationRecord,
  PostIncidentReviewRecord,
} from "@/lib/it-grc-data";

type ApiFetchFn = (path: string, init?: RequestInit) => Promise<Response>;

function badgeTone(status: string): { bg: string; fg: string; bd: string } {
  const s = status.toUpperCase();
  if (["OVERDUE", "REJECTED", "CRITICAL", "FAIL"].includes(s)) {
    return { bg: "#fef2f2", fg: "#991b1b", bd: "#fecaca" };
  }
  if (["PENDING", "AT_RISK", "DRAFT", "REQUESTED", "IN_REVIEW", "HIGH"].includes(s)) {
    return { bg: "#fffbeb", fg: "#92400e", bd: "#fde68a" };
  }
  if (["ACCEPTED", "COMPLETED", "SUBMITTED", "APPROVED", "CERTIFIED", "PASSED"].includes(s)) {
    return { bg: "#f0fdf4", fg: "#166534", bd: "#bbf7d0" };
  }
  return { bg: "#f1f5f9", fg: "#334155", bd: "#cbd5e1" };
}

// =============================================================================
// 1. QUARTERLY EVIDENCE REQUEST TRACKER MODAL
// =============================================================================
export function ItGrcEvidenceRequestsModal({
  open,
  items,
  canEdit,
  onClose,
  apiFetch,
  onRefresh,
  onNotify,
}: {
  open: boolean;
  items: EvidenceRequestRecord[];
  canEdit: boolean;
  onClose: () => void;
  apiFetch: ApiFetchFn;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [filter, setFilter] = useState("ALL");
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState(() => ({
    quarter: "2026-Q4",
    controlCode: "ITG-002",
    title: "",
    framework: "NBE-IT / ISO 27001",
    owner: "",
    department: "IT Infrastructure",
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  }));

  if (!open) return null;

  const filtered = filter === "ALL" ? items : items.filter((i) => i.status === filter);
  const counts = {
    total: items.length,
    overdue: items.filter((i) => i.status === "OVERDUE").length,
    submitted: items.filter((i) => i.status === "SUBMITTED").length,
    accepted: items.filter((i) => i.status === "ACCEPTED").length,
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch("/it-grc/evidence-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    if (!res.ok) {
      onNotify("Unable to create evidence request — check role permissions.");
      return;
    }
    setCreating(false);
    setDraft((p) => ({ ...p, title: "", owner: "" }));
    onNotify("Quarterly evidence request assigned.");
    await onRefresh();
  };

  const updateStatus = async (id: number, status: EvidenceRequestRecord["status"]) => {
    const res = await apiFetch("/it-grc/evidence-requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) {
      onNotify("Unable to update evidence request status.");
      return;
    }
    onNotify(`Evidence request marked ${status}.`);
    await onRefresh();
  };

  const removeReq = async (id: number) => {
    const res = await apiFetch(`/it-grc/evidence-requests?id=${id}`, { method: "DELETE" });
    if (!res.ok) {
      onNotify("Unable to remove evidence request.");
      return;
    }
    onNotify("Evidence request removed.");
    await onRefresh();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quarterly Evidence Request Tracker"
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.52)", zIndex: 115, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 1020, maxHeight: "90vh", display: "grid", gridTemplateRows: "auto auto 1fr", background: "#fff", borderRadius: 14, overflow: "hidden", boxShadow: "0 24px 64px rgba(15,23,42,0.3)" }}
      >
        <div style={{ padding: "14px 18px", background: "#182e4b", color: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ClipboardCheck size={19} color="#5eead4" />
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", opacity: 0.78 }}>QUARTERLY ASSURANCE COLLECTION</div>
              <h3 style={{ margin: 0, fontSize: 15.5, color: "#fff" }}>Evidence Request Tracker ({counts.accepted}/{counts.total} Accepted)</h3>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {canEdit && (
              <button type="button" className="primary" onClick={() => setCreating((c) => !c)} style={{ fontSize: 11.5 }}>
                <Plus size={13} /> {creating ? "Close Form" : "New Request"}
              </button>
            )}
            <button type="button" className="iconbtn" onClick={onClose} style={{ color: "#fff" }}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div style={{ padding: "10px 18px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0", display: "grid", gap: 10 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {["ALL", "REQUESTED", "SUBMITTED", "ACCEPTED", "OVERDUE"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilter(st)}
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "4px 10px",
                    borderRadius: 999,
                    border: filter === st ? "1px solid #182e4b" : "1px solid #cbd5e1",
                    background: filter === st ? "#182e4b" : "#fff",
                    color: filter === st ? "#fff" : "#334155",
                    cursor: "pointer",
                  }}
                >
                  {st}
                </button>
              ))}
            </div>
            <div style={{ fontSize: 11, color: "#475569", fontWeight: 600 }}>
              Overdue: <b style={{ color: "#b91c1c" }}>{counts.overdue}</b> · Awaiting Review: <b style={{ color: "#1d4ed8" }}>{counts.submitted}</b>
            </div>
          </div>

          {creating && (
            <form onSubmit={handleCreate} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 8, padding: 10, borderRadius: 9, background: "#fff", border: "1px solid #cbd5e1" }}>
              <input required placeholder="Control (e.g. ITG-002)" value={draft.controlCode} onChange={(e) => setDraft((p) => ({ ...p, controlCode: e.target.value }))} />
              <input required placeholder="Evidence request title *" value={draft.title} onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))} style={{ gridColumn: "span 2" }} />
              <input required placeholder="Owner username *" value={draft.owner} onChange={(e) => setDraft((p) => ({ ...p, owner: e.target.value }))} />
              <input placeholder="Quarter" value={draft.quarter} onChange={(e) => setDraft((p) => ({ ...p, quarter: e.target.value }))} />
              <input type="date" value={draft.dueDate} onChange={(e) => setDraft((p) => ({ ...p, dueDate: e.target.value }))} />
              <button type="submit" className="primary">Assign Request</button>
            </form>
          )}
        </div>

        <div style={{ overflowY: "auto", padding: "12px 18px" }}>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>CODE</th>
                  <th>CONTROL &amp; REQUEST</th>
                  <th>OWNER / DEPT</th>
                  <th>DUE DATE</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((req) => {
                  const tone = badgeTone(req.status);
                  return (
                    <tr key={req.id}>
                      <td className="mono-cell" style={{ fontWeight: 700 }}>{req.reqCode}<div style={{ fontSize: 10, color: "#64748b" }}>{req.quarter}</div></td>
                      <td>
                        <div><b>{req.title}</b></div>
                        <div style={{ fontSize: 10.5, color: "#475569" }}>{req.controlCode} · {req.framework}{req.evidenceRef ? ` · ${req.evidenceRef}` : ""}</div>
                      </td>
                      <td><div style={{ fontWeight: 600 }}>{req.owner}</div><div style={{ fontSize: 10, color: "#64748b" }}>{req.department}</div></td>
                      <td className="mono-cell">{req.dueDate}</td>
                      <td>
                        <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 5, background: tone.bg, color: tone.fg, border: `1px solid ${tone.bd}` }}>
                          {req.status}
                        </span>
                      </td>
                      <td>
                        {canEdit && (
                          <div style={{ display: "flex", gap: 4, flexWrap: "nowrap" }}>
                            {req.status !== "SUBMITTED" && req.status !== "ACCEPTED" && (
                              <button type="button" className="mini-btn whitespace-nowrap" onClick={() => void updateStatus(req.id, "SUBMITTED")}>Submit</button>
                            )}
                            {req.status === "SUBMITTED" && (
                              <button type="button" className="mini-btn whitespace-nowrap" style={{ color: "#166534", borderColor: "#bbf7d0" }} onClick={() => void updateStatus(req.id, "ACCEPTED")}>Accept</button>
                            )}
                            {req.status === "SUBMITTED" && (
                              <button type="button" className="mini-btn whitespace-nowrap" style={{ color: "#991b1b", borderColor: "#fecaca" }} onClick={() => void updateStatus(req.id, "REJECTED")}>Reject</button>
                            )}
                            <button type="button" className="mini-btn" onClick={() => void removeReq(req.id)} title="Delete request"><Trash2 size={12} /></button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 2. POLICY ATTESTATION & EMPLOYEE SIGN-OFF TRACKING MODAL
// =============================================================================
export function ItGrcPolicyAttestationsModal({
  open,
  items,
  canEdit,
  onClose,
  apiFetch,
  onRefresh,
  onNotify,
}: {
  open: boolean;
  items: PolicyAttestationRecord[];
  canEdit: boolean;
  onClose: () => void;
  apiFetch: ApiFetchFn;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState(() => ({
    policyCode: "POL-IT-012",
    policyTitle: "",
    version: "v1.0",
    department: "Branch Operations",
    targetHeadcount: 60,
    dueDate: new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10),
  }));

  if (!open) return null;

  const avgPct = items.length
    ? Math.round(
        items.reduce((sum, p) => sum + (p.attestedCount / Math.max(1, p.targetHeadcount)) * 100, 0) /
          items.length
      )
    : 0;

  const act = async (id: number, action: "INCREMENT" | "REMIND" | "COMPLETE", delta?: number) => {
    const res = await apiFetch("/it-grc/policy-attestations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, delta }),
    });
    if (!res.ok) {
      onNotify("Unable to update policy attestation.");
      return;
    }
    onNotify(
      action === "REMIND"
        ? "Sent attestation reminder to pending staff."
        : action === "COMPLETE"
        ? "Marked campaign 100% attested."
        : "Recorded employee policy sign-offs."
    );
    await onRefresh();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch("/it-grc/policy-attestations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    if (!res.ok) {
      onNotify("Unable to launch campaign — check role permissions.");
      return;
    }
    setCreating(false);
    setDraft((p) => ({ ...p, policyTitle: "" }));
    onNotify("Launched policy attestation campaign.");
    await onRefresh();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Policy Attestation Tracker"
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.52)", zIndex: 115, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 960, maxHeight: "90vh", display: "grid", gridTemplateRows: "auto auto 1fr", background: "#fff", borderRadius: 14, overflow: "hidden", boxShadow: "0 24px 64px rgba(15,23,42,0.3)" }}
      >
        <div style={{ padding: "14px 18px", background: "#0f766e", color: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <FileCheck2 size={19} color="#ccfbf1" />
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", opacity: 0.82 }}>WORKFORCE COMPLIANCE</div>
              <h3 style={{ margin: 0, fontSize: 15.5, color: "#fff" }}>Policy Attestation &amp; Sign-off Tracking (Avg {avgPct}%)</h3>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {canEdit && (
              <button type="button" className="secondary" onClick={() => setCreating((c) => !c)} style={{ fontSize: 11.5, background: "rgba(255,255,255,0.18)", color: "#fff", borderColor: "rgba(255,255,255,0.35)" }}>
                <Plus size={13} /> {creating ? "Close Form" : "New Campaign"}
              </button>
            )}
            <button type="button" className="iconbtn" onClick={onClose} style={{ color: "#fff" }}><X size={18} /></button>
          </div>
        </div>

        {creating && (
          <form onSubmit={handleCreate} style={{ padding: "12px 18px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(165px, 1fr))", gap: 8 }}>
            <input required placeholder="Policy Code" value={draft.policyCode} onChange={(e) => setDraft((p) => ({ ...p, policyCode: e.target.value }))} />
            <input required placeholder="Policy Title *" value={draft.policyTitle} onChange={(e) => setDraft((p) => ({ ...p, policyTitle: e.target.value }))} style={{ gridColumn: "span 2" }} />
            <input required placeholder="Department *" value={draft.department} onChange={(e) => setDraft((p) => ({ ...p, department: e.target.value }))} />
            <input type="number" min={1} max={10000} value={draft.targetHeadcount} onChange={(e) => setDraft((p) => ({ ...p, targetHeadcount: Number(e.target.value) }))} />
            <input type="date" value={draft.dueDate} onChange={(e) => setDraft((p) => ({ ...p, dueDate: e.target.value }))} />
            <button type="submit" className="primary">Launch Campaign</button>
          </form>
        )}

        <div style={{ overflowY: "auto", padding: 18, display: "grid", gap: 12 }}>
          {items.map((p) => {
            const pct = Math.min(100, Math.round((p.attestedCount / Math.max(1, p.targetHeadcount)) * 100));
            const tone = badgeTone(p.status);
            return (
              <div key={p.id} style={{ padding: 14, borderRadius: 11, border: "1px solid #e2e8f0", background: "#f8fafc", display: "grid", gap: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span className="mono-cell" style={{ fontSize: 11, fontWeight: 700, color: "#0f766e" }}>{p.policyCode} {p.version}</span>
                      <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 5, background: tone.bg, color: tone.fg, border: `1px solid ${tone.bd}` }}>{p.status}</span>
                    </div>
                    <b style={{ fontSize: 13.5, color: "#0f172a" }}>{p.policyTitle}</b>
                    <div style={{ fontSize: 11, color: "#64748b" }}>Audience: {p.department} · Owner: {p.owner} · Due: {p.dueDate}</div>
                  </div>
                  <div className="tabular-nums" style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 22, fontWeight: 800, color: tone.fg }}>{pct}%</div>
                    <small style={{ fontSize: 10.5, color: "#475569" }}>{p.attestedCount} / {p.targetHeadcount} signed</small>
                  </div>
                </div>
                <div style={{ height: 8, borderRadius: 999, background: "#e2e8f0", overflow: "hidden" }}>
                  <div style={{ width: `${pct}%`, height: "100%", background: pct === 100 ? "#166534" : p.status === "OVERDUE" ? "#b91c1c" : "#0f766e" }} />
                </div>
                {canEdit && (
                  <div style={{ display: "flex", gap: 8, justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
                    <small className="muted" style={{ fontSize: 10.5 }}>
                      {p.lastReminderAt ? `Last reminded: ${p.lastReminderAt.slice(0, 10)}` : "No reminders sent yet"}
                    </small>
                    <div style={{ display: "flex", gap: 6 }}>
                      {pct < 100 && (
                        <>
                          <button type="button" className="mini-btn" onClick={() => void act(p.id, "REMIND")}><Bell size={12} /> Send Reminder</button>
                          <button type="button" className="mini-btn" onClick={() => void act(p.id, "INCREMENT", 5)}>+5 Sign-offs</button>
                          <button type="button" className="mini-btn" style={{ color: "#166534", borderColor: "#bbf7d0" }} onClick={() => void act(p.id, "COMPLETE")}>Mark 100%</button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 3. POST-INCIDENT REVIEW (PIR) & NBE/INSA NOTIFICATION TIMELINE MODAL
// =============================================================================
export function ItGrcPirTimelineModal({
  open,
  items,
  canEdit,
  onClose,
  apiFetch,
  onRefresh,
  onNotify,
}: {
  open: boolean;
  items: PostIncidentReviewRecord[];
  canEdit: boolean;
  onClose: () => void;
  apiFetch: ApiFetchFn;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftSeverity, setDraftSeverity] = useState<"CRITICAL" | "HIGH" | "MEDIUM">("HIGH");

  if (!open) return null;

  const active = items.find((i) => i.id === selectedId) || items[0] || null;

  const patchPir = async (payload: Record<string, unknown>, msg: string) => {
    const res = await apiFetch("/it-grc/pir", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      onNotify("Unable to update PIR record.");
      return;
    }
    onNotify(msg);
    await onRefresh();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch("/it-grc/pir", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: draftTitle, severity: draftSeverity }),
    });
    if (!res.ok) {
      onNotify("Unable to create PIR — check role permissions.");
      return;
    }
    const created = (await res.json()) as { item?: PostIncidentReviewRecord };
    setCreating(false);
    setDraftTitle("");
    if (created.item) setSelectedId(created.item.id);
    onNotify("Created Post-Incident Review with NBE/INSA deadlines.");
    await onRefresh();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Post-Incident Review and NBE/INSA Notification Timeline"
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.52)", zIndex: 115, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 1080, maxHeight: "90vh", display: "grid", gridTemplateRows: "auto 1fr", background: "#fff", borderRadius: 14, overflow: "hidden", boxShadow: "0 24px 64px rgba(15,23,42,0.3)" }}
      >
        <div style={{ padding: "14px 18px", background: "#7c2d12", color: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Clock size={19} color="#fed7aa" />
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", opacity: 0.82 }}>INCIDENT GOVERNANCE &amp; REGULATORY TIMELINE</div>
              <h3 style={{ margin: 0, fontSize: 15.5, color: "#fff" }}>Post-Incident Reviews (5-Whys) &amp; NBE / INSA Notifications</h3>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {canEdit && (
              <button type="button" className="secondary" onClick={() => setCreating((c) => !c)} style={{ fontSize: 11.5, background: "rgba(255,255,255,0.18)", color: "#fff", borderColor: "rgba(255,255,255,0.35)" }}>
                <Plus size={13} /> New PIR
              </button>
            )}
            <button type="button" className="iconbtn" onClick={onClose} style={{ color: "#fff" }}><X size={18} /></button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "290px 1fr", overflow: "hidden" }}>
          <div style={{ borderRight: "1px solid #e2e8f0", background: "#f8fafc", overflowY: "auto", padding: 12, display: "grid", gap: 8, alignContent: "start" }}>
            {creating && (
              <form onSubmit={handleCreate} style={{ padding: 10, borderRadius: 8, background: "#fff", border: "1px solid #cbd5e1", display: "grid", gap: 6 }}>
                <input required placeholder="Incident title *" value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} />
                <select value={draftSeverity} onChange={(e) => setDraftSeverity(e.target.value as "CRITICAL" | "HIGH" | "MEDIUM")}>
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="HIGH">HIGH</option>
                  <option value="MEDIUM">MEDIUM</option>
                </select>
                <button type="submit" className="primary">Create PIR</button>
              </form>
            )}
            {items.map((p) => {
              const sel = active?.id === p.id;
              const sevTone = badgeTone(p.severity);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  style={{
                    textAlign: "left",
                    padding: 10,
                    borderRadius: 9,
                    border: sel ? "1.5px solid #7c2d12" : "1px solid #e2e8f0",
                    background: sel ? "#fff7ed" : "#fff",
                    cursor: "pointer",
                    display: "grid",
                    gap: 4,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="mono-cell" style={{ fontSize: 10.5, fontWeight: 700, color: "#7c2d12" }}>{p.pirCode}</span>
                    <span style={{ fontSize: 9, fontWeight: 700, padding: "1px 6px", borderRadius: 4, background: sevTone.bg, color: sevTone.fg, border: `1px solid ${sevTone.bd}` }}>{p.severity}</span>
                  </div>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: "#0f172a" }}>{p.title}</div>
                  <div style={{ fontSize: 10, color: "#64748b" }}>NBE: {p.nbeStatus} · INSA: {p.insaStatus}</div>
                </button>
              );
            })}
          </div>

          <div style={{ overflowY: "auto", padding: 18, display: "grid", gap: 14, alignContent: "start" }}>
            {active ? (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
                  <div>
                    <div className="mono-cell" style={{ fontSize: 11, color: "#7c2d12", fontWeight: 700 }}>{active.pirCode} · Ref {active.incidentRef} · {active.incidentDate}</div>
                    <h3 style={{ margin: "2px 0 0", fontSize: 16 }}>{active.title}</h3>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <label style={{ fontSize: 10.5, fontWeight: 700, display: "grid", gap: 2 }}>
                      <span>NBE (due {active.nbeDeadline})</span>
                      <select
                        disabled={!canEdit}
                        value={active.nbeStatus}
                        onChange={(e) => void patchPir({ id: active.id, nbeStatus: e.target.value }, `Updated NBE notice status to ${e.target.value}.`)}
                      >
                        <option value="NOT_REQUIRED">NOT REQUIRED</option>
                        <option value="PENDING">PENDING</option>
                        <option value="SUBMITTED">SUBMITTED</option>
                        <option value="OVERDUE">OVERDUE</option>
                      </select>
                    </label>
                    <label style={{ fontSize: 10.5, fontWeight: 700, display: "grid", gap: 2 }}>
                      <span>INSA (due {active.insaDeadline})</span>
                      <select
                        disabled={!canEdit}
                        value={active.insaStatus}
                        onChange={(e) => void patchPir({ id: active.id, insaStatus: e.target.value }, `Updated INSA notice status to ${e.target.value}.`)}
                      >
                        <option value="NOT_REQUIRED">NOT REQUIRED</option>
                        <option value="PENDING">PENDING</option>
                        <option value="SUBMITTED">SUBMITTED</option>
                        <option value="OVERDUE">OVERDUE</option>
                      </select>
                    </label>
                  </div>
                </div>

                <div>
                  <b style={{ fontSize: 12, color: "#0f172a" }}>Regulatory &amp; Recovery Timeline</b>
                  <div style={{ display: "grid", gap: 7, marginTop: 8 }}>
                    {active.milestones.map((m) => (
                      <div key={m.phase} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 8, background: m.completed ? "#f0fdf4" : "#f8fafc", border: `1px solid ${m.completed ? "#bbf7d0" : "#e2e8f0"}` }}>
                        <input
                          type="checkbox"
                          disabled={!canEdit}
                          checked={m.completed}
                          onChange={() => void patchPir({ id: active.id, togglePhase: m.phase }, `Toggled ${m.phase} milestone.`)}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 11.5, fontWeight: 700, color: "#0f172a" }}>{m.phase.replaceAll("_", " ")} <span style={{ fontWeight: 400, color: "#64748b" }}>· {m.owner}</span></div>
                          <div style={{ fontSize: 11, color: "#475569" }}>{m.summary}</div>
                        </div>
                        <span className="mono-cell" style={{ fontSize: 10, color: "#475569", whiteSpace: "nowrap" }}>{m.timestamp}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
                  <div style={{ padding: 12, borderRadius: 9, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                    <b style={{ fontSize: 12 }}>5-Whys Root Cause Analysis</b>
                    <ul style={{ margin: "6px 0 0", paddingLeft: 16, fontSize: 11.5, color: "#334155", display: "grid", gap: 4 }}>
                      {active.rootCause5Whys.map((w, idx) => <li key={idx}>{w}</li>)}
                    </ul>
                  </div>
                  <div style={{ padding: 12, borderRadius: 9, background: "#fffbeb", border: "1px solid #fde68a" }}>
                    <b style={{ fontSize: 12, color: "#92400e" }}>Lessons Learned &amp; Preventive Action</b>
                    <p style={{ margin: "6px 0 0", fontSize: 11.5, color: "#78350f", lineHeight: 1.5 }}>{active.lessonsLearned}</p>
                  </div>
                </div>
              </>
            ) : (
              <div className="muted">Select or create a Post-Incident Review.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 4. INTERACTIVE RISK–CONTROL–ASSET DEPENDENCY MAP MODAL
// =============================================================================
export function ItGrcDependencyMapModal({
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
  const [selectedAssetId, setSelectedAssetId] = useState<number | null>(null);

  const assets = useMemo(() => data?.itGrc.itAssets || [], [data]);
  const activeAsset = useMemo(
    () => assets.find((a) => a.id === selectedAssetId) || assets[0] || null,
    [assets, selectedAssetId]
  );

  const linked = useMemo(() => {
    if (!data || !activeAsset) {
      return { vulns: [], risks: [], controls: [], drPlans: [] };
    }
    const tokens = `${activeAsset.name} ${activeAsset.assetTag} ${activeAsset.category}`
      .toLowerCase()
      .split(/[\s\-_/]+/)
      .filter((t) => t.length >= 3);
    const matchText = (raw: string) => {
      const lower = raw.toLowerCase();
      return tokens.some((t) => lower.includes(t));
    };

    const vulns = data.itGrc.vulnerabilities.filter(
      (v) => matchText(v.assetName) || v.status === "OVERDUE" && assets.indexOf(activeAsset) === 0
    ).slice(0, 6);
    const risks = (data.shared.itRisks || []).filter((r) => matchText(`${r.title} ${r.category}`)).slice(0, 5);
    const controlCodes = new Set<string>(
      data.itGrc.socAlerts
        .filter((s) => matchText(`${s.ruleName} ${s.source}`))
        .map((s) => s.linkedControl)
        .filter(Boolean)
    );
    if (activeAsset.linkedControl) controlCodes.add(activeAsset.linkedControl);
    if (vulns.length > 0) controlCodes.add("ITG-005");
    const controls = data.itGrc.controlTests
      .filter((c) => controlCodes.has(c.controlCode) || matchText(c.controlTitle))
      .slice(0, 6);
    const drPlans = data.itGrc.bcpDrPlans.filter((p) => matchText(p.serviceName)).slice(0, 4);
    return { vulns, risks, controls, drPlans };
  }, [data, activeAsset, assets]);

  if (!open || !data) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Risk-Control-Asset Dependency Map"
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.52)", zIndex: 118, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 1120, maxHeight: "90vh", display: "grid", gridTemplateRows: "auto 1fr", background: "#fff", borderRadius: 14, overflow: "hidden", boxShadow: "0 24px 64px rgba(15,23,42,0.3)" }}
      >
        <div style={{ padding: "14px 18px", background: "#1e3a8a", color: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Network size={19} color="#bfdbfe" />
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", opacity: 0.8 }}>BLAST RADIUS &amp; LINEAGE</div>
              <h3 style={{ margin: 0, fontSize: 15.5, color: "#fff" }}>Interactive Risk–Control–Asset Dependency Map</h3>
            </div>
          </div>
          <button type="button" className="iconbtn" onClick={onClose} style={{ color: "#fff" }}><X size={18} /></button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "250px 1fr", overflow: "hidden" }}>
          <div style={{ borderRight: "1px solid #e2e8f0", background: "#f8fafc", overflowY: "auto", padding: 10, display: "grid", gap: 6, alignContent: "start" }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: "#475569", padding: "2px 4px" }}>CMDB ASSETS ({assets.length})</div>
            {assets.map((a) => {
              const sel = activeAsset?.id === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelectedAssetId(a.id)}
                  style={{
                    textAlign: "left",
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: sel ? "1.5px solid #1e3a8a" : "1px solid #e2e8f0",
                    background: sel ? "#eff6ff" : "#fff",
                    cursor: "pointer",
                  }}
                >
                  <div className="mono-cell" style={{ fontSize: 10, color: "#1e3a8a", fontWeight: 700 }}>{a.assetTag}</div>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: "#0f172a" }}>{a.name}</div>
                  <div style={{ fontSize: 10, color: "#64748b" }}>{a.criticality} · {a.lifecycleStatus.replaceAll("_", " ")}</div>
                </button>
              );
            })}
          </div>

          <div style={{ overflowY: "auto", padding: 18, display: "grid", gap: 14, alignContent: "start" }}>
            {activeAsset && (
              <>
                <div style={{ padding: 14, borderRadius: 11, background: "#eff6ff", border: "1px solid #bfdbfe", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Server size={22} color="#1e3a8a" />
                    <div>
                      <div className="mono-cell" style={{ fontSize: 10.5, fontWeight: 700, color: "#1e3a8a" }}>{activeAsset.assetTag} · {activeAsset.category}</div>
                      <h3 style={{ margin: 0, fontSize: 16 }}>{activeAsset.name}</h3>
                    </div>
                  </div>
                  <button type="button" className="mini-btn" onClick={() => { onJump("IT Asset & CMDB", activeAsset.assetTag); onClose(); }}>
                    Open in CMDB <ArrowRight size={12} />
                  </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                  <div style={{ padding: 12, borderRadius: 10, border: "1px solid #fecaca", background: "#fef2f2", display: "grid", gap: 8, alignContent: "start" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, fontWeight: 800, color: "#991b1b" }}>
                      <AlertTriangle size={14} /> Linked CVEs ({linked.vulns.length})
                    </div>
                    {linked.vulns.length === 0 ? <small className="muted">No matching open CVEs</small> : linked.vulns.map((v) => (
                      <button key={v.id} type="button" onClick={() => { onJump("Vulnerability & Patch", v.cveId); onClose(); }} style={{ textAlign: "left", padding: "6px 8px", borderRadius: 6, border: "1px solid #fecaca", background: "#fff", cursor: "pointer", fontSize: 11 }}>
                        <div className="mono-cell" style={{ fontWeight: 700, color: "#991b1b" }}>{v.cveId}</div>
                        <div>{v.severity} · {v.status}</div>
                      </button>
                    ))}
                  </div>

                  <div style={{ padding: 12, borderRadius: 10, border: "1px solid #fde68a", background: "#fffbeb", display: "grid", gap: 8, alignContent: "start" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, fontWeight: 800, color: "#92400e" }}>
                      <ShieldAlert size={14} /> Related IT Risks ({linked.risks.length})
                    </div>
                    {linked.risks.length === 0 ? <small className="muted">No direct risk keyword match</small> : linked.risks.map((r) => (
                      <button key={r.id} type="button" onClick={() => { onJump("IT Risk Register"); onClose(); }} style={{ textAlign: "left", padding: "6px 8px", borderRadius: 6, border: "1px solid #fde68a", background: "#fff", cursor: "pointer", fontSize: 11 }}>
                        <div className="mono-cell" style={{ fontWeight: 700, color: "#92400e" }}>{r.risk_code}</div>
                        <div>{r.title}</div>
                      </button>
                    ))}
                  </div>

                  <div style={{ padding: 12, borderRadius: 10, border: "1px solid #99f6e4", background: "#f0fdfa", display: "grid", gap: 8, alignContent: "start" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, fontWeight: 800, color: "#0f766e" }}>
                      <ShieldCheck size={14} /> Controls ({linked.controls.length})
                    </div>
                    {linked.controls.length === 0 ? <small className="muted">No direct control match</small> : linked.controls.map((c) => (
                      <button key={c.id} type="button" onClick={() => { onJump("IT Control Testing", c.controlCode); onClose(); }} style={{ textAlign: "left", padding: "6px 8px", borderRadius: 6, border: "1px solid #99f6e4", background: "#fff", cursor: "pointer", fontSize: 11 }}>
                        <div className="mono-cell" style={{ fontWeight: 700, color: "#0f766e" }}>{c.controlCode}</div>
                        <div>{c.status}</div>
                      </button>
                    ))}
                  </div>

                  <div style={{ padding: 12, borderRadius: 10, border: "1px solid #bbf7d0", background: "#f0fdf4", display: "grid", gap: 8, alignContent: "start" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, fontWeight: 800, color: "#166534" }}>
                      <CheckCircle2 size={14} /> DR Plans ({linked.drPlans.length})
                    </div>
                    {linked.drPlans.length === 0 ? <small className="muted">No matching DR plan</small> : linked.drPlans.map((p) => (
                      <button key={p.id} type="button" onClick={() => { onJump("BCP & Disaster Recovery", p.planCode); onClose(); }} style={{ textAlign: "left", padding: "6px 8px", borderRadius: 6, border: "1px solid #bbf7d0", background: "#fff", cursor: "pointer", fontSize: 11 }}>
                        <div className="mono-cell" style={{ fontWeight: 700, color: "#166534" }}>{p.planCode}</div>
                        <div>{p.status} · RTO {p.rtoActualHours}h</div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
