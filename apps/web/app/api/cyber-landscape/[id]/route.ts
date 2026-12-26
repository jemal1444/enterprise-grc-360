import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";
import type {
  CyberCapabilityRecord,
  CyberCapabilityStatus,
  CyberPriority,
} from "@/lib/cyber-landscape-data";

const VALID_STATUSES = new Set<CyberCapabilityStatus>([
  "IMPLEMENTED",
  "IN_PROGRESS",
  "PLANNED",
  "AT_RISK",
  "NOT_STARTED",
]);
const VALID_PRIORITIES = new Set<CyberPriority>(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR", "IS_SECURITY_OFFICER", "IT_RISK_MANAGER"],
    "Only authorized cyber, risk, or audit roles can update Cybersecurity Landscape capabilities."
  );
  if (session instanceof NextResponse) return session;

  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) {
    return NextResponse.json({ message: "Invalid capability ID." }, { status: 400 });
  }

  const store = getStore();
  const target = store.cyberLandscape.capabilities.find((c) => c.id === numericId);
  if (!target) {
    return NextResponse.json({ message: "Capability not found." }, { status: 404 });
  }

  const body = (await req.json().catch(() => null)) as Partial<CyberCapabilityRecord> | null;
  if (!body) {
    return NextResponse.json({ message: "Request body is required." }, { status: 400 });
  }

  if (body.name !== undefined && body.name.trim()) target.name = body.name.trim();
  if (body.description !== undefined) target.description = body.description.trim();
  if (body.status && VALID_STATUSES.has(body.status)) target.status = body.status;
  if (body.priority && VALID_PRIORITIES.has(body.priority)) target.priority = body.priority;
  if (body.maturityLevel !== undefined) {
    const m = Number(body.maturityLevel);
    if (Number.isInteger(m) && m >= 1 && m <= 5) {
      target.maturityLevel = m as 1 | 2 | 3 | 4 | 5;
    }
  }
  if (body.coveragePct !== undefined) {
    const pct = Number(body.coveragePct);
    if (Number.isFinite(pct)) {
      target.coveragePct = Math.max(0, Math.min(100, Math.round(pct)));
    }
  }
  if (body.owner !== undefined) target.owner = body.owner.trim();
  if (body.targetDate !== undefined) target.targetDate = body.targetDate.trim();
  if (body.evidenceRef !== undefined) target.evidenceRef = body.evidenceRef.trim();
  if (body.notes !== undefined) target.notes = body.notes.trim();
  if (body.linkedModule !== undefined) {
    target.linkedModule = body.linkedModule.trim() || undefined;
  }
  if (Array.isArray(body.frameworks)) {
    target.frameworks = body.frameworks.map((f) => String(f).trim()).filter(Boolean);
  }
  target.lastAssessed = new Date().toISOString().slice(0, 10);

  store.cyberLandscape.updatedAt = new Date().toISOString();
  store.cyberLandscape.updatedBy = session.displayName || session.username;

  return NextResponse.json({ item: target });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR", "IS_SECURITY_OFFICER", "IT_RISK_MANAGER"],
    "Only authorized cyber, risk, or audit roles can delete Cybersecurity Landscape capabilities."
  );
  if (session instanceof NextResponse) return session;

  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) {
    return NextResponse.json({ message: "Invalid capability ID." }, { status: 400 });
  }

  const store = getStore();
  const idx = store.cyberLandscape.capabilities.findIndex((c) => c.id === numericId);
  if (idx === -1) {
    return NextResponse.json({ message: "Capability not found." }, { status: 404 });
  }
  const [removed] = store.cyberLandscape.capabilities.splice(idx, 1);
  store.cyberLandscape.updatedAt = new Date().toISOString();
  store.cyberLandscape.updatedBy = session.displayName || session.username;

  return NextResponse.json({ deleted: removed.id });
}
