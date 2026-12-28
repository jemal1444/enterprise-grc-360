import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles, type GrcRole } from "@/lib/grc-store";
import {
  appendRiskFrameworkAudit,
  type RequirementStatus,
} from "@/lib/risk-frameworks-data";

const EDIT_ROLES: GrcRole[] = [
  "GRC_ADMIN",
  "IT_RISK_MANAGER",
  "IS_SECURITY_OFFICER",
  "COMPLIANCE_OFFICER",
  "INTERNAL_AUDITOR",
];

const VALID_STATUSES = new Set<RequirementStatus>([
  "NOT_STARTED",
  "IN_PROGRESS",
  "PARTIAL",
  "IMPLEMENTED",
  "GAP",
  "NOT_APPLICABLE",
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    EDIT_ROLES,
    "Only authorized risk, security, compliance, audit, or admin roles can update framework assessments."
  );
  if (session instanceof NextResponse) return session;

  const { id } = await context.params;
  const body = (await req.json().catch(() => null)) as {
    status?: string;
    maturityLevel?: number;
    owner?: string;
    targetDate?: string;
    evidenceRef?: string;
    reviewerName?: string;
    notes?: string;
  } | null;

  if (!body) {
    return NextResponse.json({ message: "Invalid JSON payload." }, { status: 400 });
  }

  const store = getStore();
  const item = store.riskFrameworks.requirements.find((r) => r.id === id);
  if (!item) {
    return NextResponse.json({ message: "Requirement clause not found." }, { status: 404 });
  }

  const prevStatus = item.status;
  if (body.status && VALID_STATUSES.has(body.status as RequirementStatus)) {
    item.status = body.status as RequirementStatus;
  }
  if (body.maturityLevel !== undefined) {
    const num = Number(body.maturityLevel);
    if (Number.isInteger(num) && num >= 0 && num <= 5) {
      item.maturityLevel = num as 0 | 1 | 2 | 3 | 4 | 5;
    }
  }
  if (typeof body.owner === "string") item.owner = body.owner.trim().slice(0, 120);
  if (typeof body.targetDate === "string") {
    const trimmed = body.targetDate.trim();
    item.targetDate = /^\d{4}-\d{2}-\d{2}$/.test(trimmed) || trimmed === "" ? trimmed : item.targetDate;
  }
  if (typeof body.evidenceRef === "string") item.evidenceRef = body.evidenceRef.trim().slice(0, 160);
  if (typeof body.reviewerName === "string") item.reviewerName = body.reviewerName.trim().slice(0, 120);
  if (typeof body.notes === "string") item.notes = body.notes.trim().slice(0, 1000);

  item.updatedAt = new Date().toISOString();
  item.updatedBy = session.displayName || session.username;

  appendRiskFrameworkAudit(store.riskFrameworks, {
    actor: session.username,
    actorRole: session.role,
    frameworkId: item.frameworkId,
    action: "ASSESSED",
    targetRef: item.clauseRef,
    summary: `Assessed ${item.clauseRef} (${item.title}): ${prevStatus} → ${item.status}, maturity ${item.maturityLevel}/5.`,
  });

  return NextResponse.json({ item });
}
