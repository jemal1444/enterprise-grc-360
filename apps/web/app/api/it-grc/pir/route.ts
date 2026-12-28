import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, nextId, requireRoles } from "@/lib/grc-store";
import { appendItGrcAuditEvent, type PostIncidentReviewRecord } from "@/lib/it-grc-data";

const EDIT_ROLES = [
  "GRC_ADMIN",
  "INTERNAL_AUDITOR",
  "IT_RISK_MANAGER",
  "IS_SECURITY_OFFICER",
  "COMPLIANCE_OFFICER",
] as const;

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  return NextResponse.json({ items: store.itGrc.postIncidentReviews || [] });
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    [...EDIT_ROLES],
    "Only authorized roles can create Post-Incident Review (PIR) records."
  );
  if (session instanceof NextResponse) return session;

  const body = (await req.json().catch(() => null)) as Partial<PostIncidentReviewRecord> | null;
  if (!body || !body.title?.trim()) {
    return NextResponse.json(
      { error: "bad_request", message: "PIR title is required." },
      { status: 400 }
    );
  }
  const store = getStore();
  if (!Array.isArray(store.itGrc.postIncidentReviews)) store.itGrc.postIncidentReviews = [];
  const id = nextId();
  const incDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.incidentDate || ""))
    ? String(body.incidentDate)
    : new Date().toISOString().slice(0, 10);
  const addDays = (iso: string, days: number) =>
    new Date(new Date(iso).getTime() + days * 86400000).toISOString().slice(0, 10);
  const pirCode =
    body.pirCode?.trim() ||
    `PIR-2026-${String(store.itGrc.postIncidentReviews.length + 1).padStart(2, "0")}`;

  const created: PostIncidentReviewRecord = {
    id,
    pirCode,
    incidentRef: String(body.incidentRef || `INC-2026-${id}`).trim(),
    title: body.title.trim(),
    severity:
      body.severity === "CRITICAL" || body.severity === "HIGH" || body.severity === "MEDIUM"
        ? body.severity
        : "HIGH",
    incidentDate: incDate,
    nbeDeadline: body.nbeDeadline || addDays(incDate, 2),
    nbeStatus: "PENDING",
    insaDeadline: body.insaDeadline || addDays(incDate, 1),
    insaStatus: body.severity === "CRITICAL" ? "PENDING" : "NOT_REQUIRED",
    rootCause5Whys:
      Array.isArray(body.rootCause5Whys) && body.rootCause5Whys.length > 0
        ? body.rootCause5Whys.map((x) => String(x)).slice(0, 5)
        : ["1. Initial symptom documented — complete 5-Whys analysis."],
    lessonsLearned: String(body.lessonsLearned || "Pending post-incident review workshop.").trim(),
    owner: String(body.owner || session.username).trim(),
    status: "DRAFT",
    milestones: [
      { phase: "DETECTED", timestamp: `${incDate} UTC`, owner: "SOC", summary: "Incident detected and logged", completed: true },
      { phase: "CONTAINED", timestamp: "Pending", owner: "IT Operations", summary: "Containment confirmation pending", completed: false },
      { phase: "NBE_NOTIFIED", timestamp: "Pending", owner: "Compliance Officer", summary: "Submit NBE statutory incident notice", completed: false },
      { phase: "INSA_NOTIFIED", timestamp: "Pending", owner: "CISO Office", summary: "Submit INSA cyber desk filing if applicable", completed: false },
      { phase: "RECOVERED", timestamp: "Pending", owner: "IT Operations", summary: "Service restoration sign-off", completed: false },
      { phase: "CLOSED", timestamp: "Pending", owner: "IT Risk Manager", summary: "PIR approval & CAPA tracking", completed: false },
    ],
  };

  store.itGrc.postIncidentReviews.unshift(created);
  appendItGrcAuditEvent(store.itGrc, {
    collection: "SYSTEM",
    recordId: id,
    recordCode: pirCode,
    action: "CREATED",
    actor: session.username,
    actorRole: session.role,
    comment: `Created Post-Incident Review ${pirCode} (${created.severity}) with NBE/INSA timeline.`,
    diffs: [],
  });

  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = requireRoles(
    req,
    [...EDIT_ROLES],
    "Only authorized roles can update Post-Incident Reviews."
  );
  if (session instanceof NextResponse) return session;

  const body = (await req.json().catch(() => null)) as {
    id?: number;
    nbeStatus?: PostIncidentReviewRecord["nbeStatus"];
    insaStatus?: PostIncidentReviewRecord["insaStatus"];
    status?: PostIncidentReviewRecord["status"];
    togglePhase?: string;
    lessonsLearned?: string;
  } | null;

  const id = Number(body?.id);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "bad_request", message: "Valid id is required." }, { status: 400 });
  }
  const store = getStore();
  const item = (store.itGrc.postIncidentReviews || []).find((p) => p.id === id);
  if (!item) {
    return NextResponse.json({ error: "not_found", message: "PIR not found." }, { status: 404 });
  }

  const diffs: Array<{ field: string; before: string; after: string }> = [];
  if (body?.nbeStatus && body.nbeStatus !== item.nbeStatus) {
    diffs.push({ field: "nbeStatus", before: item.nbeStatus, after: body.nbeStatus });
    item.nbeStatus = body.nbeStatus;
    if (body.nbeStatus === "SUBMITTED") {
      const m = item.milestones.find((x) => x.phase === "NBE_NOTIFIED");
      if (m) {
        m.completed = true;
        m.timestamp = new Date().toISOString().replace("T", " ").slice(0, 16) + " UTC";
      }
    }
  }
  if (body?.insaStatus && body.insaStatus !== item.insaStatus) {
    diffs.push({ field: "insaStatus", before: item.insaStatus, after: body.insaStatus });
    item.insaStatus = body.insaStatus;
    if (body.insaStatus === "SUBMITTED" || body.insaStatus === "NOT_REQUIRED") {
      const m = item.milestones.find((x) => x.phase === "INSA_NOTIFIED");
      if (m) {
        m.completed = true;
        m.timestamp =
          body.insaStatus === "NOT_REQUIRED"
            ? "—"
            : new Date().toISOString().replace("T", " ").slice(0, 16) + " UTC";
      }
    }
  }
  if (body?.status && body.status !== item.status) {
    diffs.push({ field: "status", before: item.status, after: body.status });
    item.status = body.status;
  }
  if (typeof body?.lessonsLearned === "string") {
    item.lessonsLearned = body.lessonsLearned.trim();
  }
  if (body?.togglePhase) {
    const m = item.milestones.find((x) => x.phase === body.togglePhase);
    if (m) {
      m.completed = !m.completed;
      m.timestamp = m.completed
        ? new Date().toISOString().replace("T", " ").slice(0, 16) + " UTC"
        : "Pending";
      diffs.push({
        field: `milestone:${m.phase}`,
        before: m.completed ? "PENDING" : "DONE",
        after: m.completed ? "DONE" : "PENDING",
      });
    }
  }

  appendItGrcAuditEvent(store.itGrc, {
    collection: "SYSTEM",
    recordId: item.id,
    recordCode: item.pirCode,
    action: "UPDATED",
    actor: session.username,
    actorRole: session.role,
    comment: `Updated Post-Incident Review ${item.pirCode}.`,
    diffs,
  });

  return NextResponse.json({ item });
}
