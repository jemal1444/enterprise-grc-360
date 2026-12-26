import { NextRequest, NextResponse } from "next/server";
import { getStore, requireRoles } from "@/lib/grc-store";
import {
  IT_GRC_COLLECTION_KEYS,
  appendItGrcAuditEvent,
  getItGrcRecordCode,
  type ItGrcCollectionKey,
  type ItGrcWorkflowMeta,
} from "@/lib/it-grc-data";

const ALLOWED_ROLES = [
  "GRC_ADMIN",
  "INTERNAL_AUDITOR",
  "IT_RISK_MANAGER",
  "IS_SECURITY_OFFICER",
  "COMPLIANCE_OFFICER",
  "IT_CONTROL_OWNER",
] as const;

type WorkflowAction = "SUBMIT" | "REVIEW" | "RETURN" | "APPROVE" | "REJECT";

function isValidCollection(val: string): val is ItGrcCollectionKey {
  return (IT_GRC_COLLECTION_KEYS as string[]).includes(val);
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    [...ALLOWED_ROLES],
    "Executive Viewers cannot execute Maker/Reviewer/Approver workflow actions."
  );
  if (session instanceof NextResponse) return session;

  const body = (await req.json().catch(() => null)) as {
    collection?: string;
    recordId?: number;
    action?: string;
    comment?: string;
  } | null;

  const collection = String(body?.collection || "");
  const recordId = Number(body?.recordId);
  const action = String(body?.action || "").toUpperCase() as WorkflowAction;
  const comment = String(body?.comment || "").trim();

  if (!isValidCollection(collection) || !Number.isFinite(recordId)) {
    return NextResponse.json(
      { error: "bad_request", message: "Valid collection and numeric recordId are required." },
      { status: 400 }
    );
  }
  if (!["SUBMIT", "REVIEW", "RETURN", "APPROVE", "REJECT"].includes(action)) {
    return NextResponse.json(
      { error: "bad_request", message: "Action must be SUBMIT, REVIEW, RETURN, APPROVE, or REJECT." },
      { status: 400 }
    );
  }
  if ((action === "RETURN" || action === "REJECT") && comment.length < 5) {
    return NextResponse.json(
      {
        error: "validation_error",
        message: "A written justification (at least 5 characters) is required when returning or rejecting a record.",
      },
      { status: 400 }
    );
  }

  const store = getStore();
  const list = store.itGrc[collection] as unknown as Array<Record<string, unknown>>;
  const record = list.find((item) => Number(item.id) === recordId);
  if (!record) {
    return NextResponse.json({ error: "not_found", message: "IT GRC record not found." }, { status: 404 });
  }

  if (!store.itGrc.workflowStates) {
    store.itGrc.workflowStates = {};
  }

  const key = `${collection}:${recordId}`;
  const recordCode = getItGrcRecordCode(record, collection, recordId);
  const now = new Date().toISOString();
  const existing: ItGrcWorkflowMeta = store.itGrc.workflowStates[key] || {
    key,
    collection,
    recordId,
    recordCode,
    stage: "DRAFT",
    makerUsername: null,
    makerRole: null,
    submittedAt: null,
    reviewerUsername: null,
    reviewerRole: null,
    reviewedAt: null,
    reviewerComment: null,
    approverUsername: null,
    approverRole: null,
    approvedAt: null,
    approverComment: null,
    updatedAt: now,
  };

  const prevStage = existing.stage;
  const actor = session.username;
  const actorLower = actor.toLowerCase();

  if (action === "SUBMIT") {
    if (!["DRAFT", "RETURNED", "REJECTED"].includes(existing.stage)) {
      return NextResponse.json(
        { error: "conflict", message: `Record cannot be submitted from stage ${existing.stage}.` },
        { status: 409 }
      );
    }
    existing.stage = "PENDING_REVIEW";
    existing.makerUsername = actor;
    existing.makerRole = session.role;
    existing.submittedAt = now;
    existing.reviewerUsername = null;
    existing.reviewerRole = null;
    existing.reviewedAt = null;
    existing.reviewerComment = null;
    existing.approverUsername = null;
    existing.approverRole = null;
    existing.approvedAt = null;
    existing.approverComment = null;
  } else if (action === "REVIEW") {
    if (existing.stage !== "PENDING_REVIEW") {
      return NextResponse.json(
        { error: "conflict", message: `Record must be in PENDING_REVIEW to advance (currently ${existing.stage}).` },
        { status: 409 }
      );
    }
    if (existing.makerUsername && existing.makerUsername.toLowerCase() === actorLower) {
      return NextResponse.json(
        {
          error: "sod_violation",
          message: "Segregation of Duties violation: the Maker cannot act as Reviewer on the same record.",
        },
        { status: 403 }
      );
    }
    existing.stage = "PENDING_APPROVAL";
    existing.reviewerUsername = actor;
    existing.reviewerRole = session.role;
    existing.reviewedAt = now;
    existing.reviewerComment = comment || "Reviewed and advanced for final approval.";
  } else if (action === "RETURN") {
    if (!["PENDING_REVIEW", "PENDING_APPROVAL"].includes(existing.stage)) {
      return NextResponse.json(
        { error: "conflict", message: `Record cannot be returned from stage ${existing.stage}.` },
        { status: 409 }
      );
    }
    if (existing.makerUsername && existing.makerUsername.toLowerCase() === actorLower) {
      return NextResponse.json(
        {
          error: "sod_violation",
          message: "Segregation of Duties violation: the Maker cannot return their own submission.",
        },
        { status: 403 }
      );
    }
    existing.stage = "RETURNED";
    if (prevStage === "PENDING_REVIEW") {
      existing.reviewerUsername = actor;
      existing.reviewerRole = session.role;
      existing.reviewedAt = now;
      existing.reviewerComment = comment;
    } else {
      existing.approverUsername = actor;
      existing.approverRole = session.role;
      existing.approvedAt = now;
      existing.approverComment = comment;
    }
  } else if (action === "APPROVE" || action === "REJECT") {
    if (existing.stage !== "PENDING_APPROVAL") {
      return NextResponse.json(
        {
          error: "conflict",
          message: `Record must pass independent review (PENDING_APPROVAL) before final ${action.toLowerCase()}.`,
        },
        { status: 409 }
      );
    }
    if (existing.makerUsername && existing.makerUsername.toLowerCase() === actorLower) {
      return NextResponse.json(
        {
          error: "sod_violation",
          message: "Segregation of Duties violation: the Maker cannot approve or reject their own submission.",
        },
        { status: 403 }
      );
    }
    if (existing.reviewerUsername && existing.reviewerUsername.toLowerCase() === actorLower) {
      return NextResponse.json(
        {
          error: "sod_violation",
          message: "Segregation of Duties violation: the Reviewer cannot also act as final Approver.",
        },
        { status: 403 }
      );
    }
    existing.stage = action === "APPROVE" ? "APPROVED" : "REJECTED";
    existing.approverUsername = actor;
    existing.approverRole = session.role;
    existing.approvedAt = now;
    existing.approverComment =
      comment || (action === "APPROVE" ? "Approved with independent Maker/Reviewer/Approver SoD." : "");
  }

  existing.updatedAt = now;
  store.itGrc.workflowStates[key] = existing;

  const auditAction =
    action === "SUBMIT"
      ? "SUBMITTED"
      : action === "REVIEW"
        ? "REVIEWED"
        : action === "RETURN"
          ? "RETURNED"
          : action === "APPROVE"
            ? "APPROVED"
            : "REJECTED";

  const event = appendItGrcAuditEvent(store.itGrc, {
    collection,
    recordId,
    recordCode,
    action: auditAction,
    actor,
    actorRole: session.role,
    comment:
      comment ||
      `Transitioned workflow stage from ${prevStage.replaceAll("_", " ")} to ${existing.stage.replaceAll("_", " ")}.`,
    diffs: [{ field: "workflowStage", before: prevStage, after: existing.stage }],
  });

  return NextResponse.json({
    workflow: existing,
    event,
  });
}
