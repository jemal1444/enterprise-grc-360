import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";
import type { CyberCapabilityStatus, CyberPriority } from "@/lib/cyber-landscape-data";

const VALID_STATUSES = new Set<CyberCapabilityStatus>([
  "IMPLEMENTED",
  "IN_PROGRESS",
  "PLANNED",
  "AT_RISK",
  "NOT_STARTED",
]);
const VALID_PRIORITIES = new Set<CyberPriority>(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN", "INTERNAL_AUDITOR", "IS_SECURITY_OFFICER", "IT_RISK_MANAGER"],
    "Only authorized cyber, risk, or audit roles can perform bulk capability updates."
  );
  if (session instanceof NextResponse) return session;

  const body = (await req.json().catch(() => null)) as {
    ids?: number[];
    status?: CyberCapabilityStatus;
    priority?: CyberPriority;
  } | null;

  if (!body || !Array.isArray(body.ids) || body.ids.length === 0) {
    return NextResponse.json(
      { message: "Select at least one capability to update." },
      { status: 400 }
    );
  }
  if (body.status && !VALID_STATUSES.has(body.status)) {
    return NextResponse.json({ message: "Invalid status value." }, { status: 400 });
  }
  if (body.priority && !VALID_PRIORITIES.has(body.priority)) {
    return NextResponse.json({ message: "Invalid priority value." }, { status: 400 });
  }
  if (!body.status && !body.priority) {
    return NextResponse.json(
      { message: "Choose a status or priority to apply." },
      { status: 400 }
    );
  }

  const idSet = new Set(body.ids.map(Number).filter(Number.isFinite));
  const store = getStore();
  const today = new Date().toISOString().slice(0, 10);
  let updatedCount = 0;

  for (const cap of store.cyberLandscape.capabilities) {
    if (!idSet.has(cap.id)) continue;
    if (body.status) cap.status = body.status;
    if (body.priority) cap.priority = body.priority;
    cap.lastAssessed = today;
    updatedCount += 1;
  }

  if (updatedCount > 0) {
    store.cyberLandscape.updatedAt = new Date().toISOString();
    store.cyberLandscape.updatedBy = session.displayName || session.username;
  }

  return NextResponse.json({ updatedCount });
}
