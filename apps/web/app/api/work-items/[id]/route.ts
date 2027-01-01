import { NextRequest, NextResponse } from "next/server";
import {
  authenticate,
  getStore,
  isAuditWorkItemModule,
  requireRoles,
} from "@/lib/grc-store";

const ALLOWED_STATUSES = ["OPEN", "IN_PROGRESS", "CLOSED"] as const;
const ALLOWED_PRIORITIES = ["CRITICAL", "HIGH", "MEDIUM", "LOW"] as const;
const ALLOWED_ACCOUNTABILITY_ROLES = [
  "Control Owner",
  "Risk Owner",
  "Remediation Lead",
  "Audit Focal Point",
] as const;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  const item = getStore().workItems.find((w) => w.id === Number(id));
  if (!item) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json(item);
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR"],
    "Executive Viewers cannot modify work items."
  );
  if (session instanceof NextResponse) return session;
  const { id } = await context.params;
  const store = getStore();
  const item = store.workItems.find((w) => w.id === Number(id));
  if (!item) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "bad_request", message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const nextModule =
    typeof body.module === "string" && body.module.trim()
      ? body.module.trim()
      : item.module;

  if (
    session.role === "INTERNAL_AUDITOR" &&
    (!isAuditWorkItemModule(item.module) || !isAuditWorkItemModule(nextModule))
  ) {
    return NextResponse.json(
      {
        error: "forbidden",
        message: "Internal Auditors can only modify Internal Audit and NBE Audit work items.",
      },
      { status: 403 }
    );
  }

  if (body.status !== undefined) {
    const normalizedStatus = String(body.status || "").trim().toUpperCase();
    if (!ALLOWED_STATUSES.includes(normalizedStatus as (typeof ALLOWED_STATUSES)[number])) {
      return NextResponse.json(
        { error: "bad_request", message: "Status must be OPEN, IN_PROGRESS, or CLOSED." },
        { status: 400 }
      );
    }
    item.status = normalizedStatus;
  }

  if (body.priority !== undefined) {
    const normalizedPriority = String(body.priority || "").trim().toUpperCase();
    if (!ALLOWED_PRIORITIES.includes(normalizedPriority as (typeof ALLOWED_PRIORITIES)[number])) {
      return NextResponse.json(
        { error: "bad_request", message: "Priority must be CRITICAL, HIGH, MEDIUM, or LOW." },
        { status: 400 }
      );
    }
    item.priority = normalizedPriority;
  }

  if (body.owner !== undefined) {
    const nextOwner = String(body.owner || "").replace(/[\r\n]/g, "").trim();
    if (nextOwner.length > 100) {
      return NextResponse.json(
        { error: "bad_request", message: "Owner name must be 100 characters or fewer." },
        { status: 400 }
      );
    }
    item.owner = nextOwner;
  }

  if (body.dueDate !== undefined) {
    const rawDate = String(body.dueDate ?? "").trim();
    if (rawDate && !/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      return NextResponse.json(
        { error: "bad_request", message: "Due date must use YYYY-MM-DD format." },
        { status: 400 }
      );
    }
    item.dueDate = rawDate || undefined;
  }

  if (typeof body.module === "string" && body.module.trim()) {
    item.module = body.module.trim().slice(0, 120);
  }
  if (typeof body.title === "string") {
    item.title = body.title.trim().slice(0, 200);
  }
  if (typeof body.description === "string") {
    item.description = body.description.trim().slice(0, 1000);
  }

  const handoverNote =
    typeof body.handoverNote === "string"
      ? body.handoverNote.replace(/[\r\n]+/g, " ").trim().slice(0, 300)
      : "";
  const rawRole =
    typeof body.accountabilityRole === "string" ? body.accountabilityRole.trim() : "";
  const safeRole = ALLOWED_ACCOUNTABILITY_ROLES.includes(
    rawRole as (typeof ALLOWED_ACCOUNTABILITY_ROLES)[number]
  )
    ? rawRole
    : "";

  if (handoverNote) {
    const stampedNote = `[Reassigned to ${item.owner || "Unassigned"}${safeRole ? ` · ${safeRole}` : ""} by ${session.username}: ${handoverNote}]`;
    const baseDesc = (item.description || "").trim();
    item.description = baseDesc ? `${baseDesc} ${stampedNote}`.slice(0, 1000) : stampedNote;
  }

  return NextResponse.json(item);
}
