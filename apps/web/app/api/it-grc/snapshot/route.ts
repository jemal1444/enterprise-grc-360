import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, requireRoles } from "@/lib/grc-store";
import {
  IT_GRC_COLLECTION_KEYS,
  appendItGrcAuditEvent,
  type ItGrcAuditEvent,
  type ItGrcStoreState,
  type ItGrcWorkflowMeta,
} from "@/lib/it-grc-data";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const store = getStore();
  return NextResponse.json({
    version: 1,
    exportedAt: new Date().toISOString(),
    itGrc: store.itGrc,
    changeRequests: store.changeRequests,
    findings: store.findings,
  });
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    [
      "GRC_ADMIN",
      "INTERNAL_AUDITOR",
      "IT_RISK_MANAGER",
      "IS_SECURITY_OFFICER",
      "COMPLIANCE_OFFICER",
      "IT_CONTROL_OWNER",
    ],
    "Only authorized Technology IT GRC roles can restore snapshots."
  );
  if (session instanceof NextResponse) return session;

  const body = (await req.json().catch(() => null)) as {
    version?: number;
    itGrc?: Partial<ItGrcStoreState>;
    changeRequests?: unknown;
    findings?: unknown;
  } | null;

  if (!body || typeof body !== "object") {
    return NextResponse.json({ message: "Invalid backup snapshot JSON" }, { status: 400 });
  }

  const store = getStore();
  let restoredCollections = 0;

  if (body.itGrc && typeof body.itGrc === "object") {
    for (const key of IT_GRC_COLLECTION_KEYS) {
      const candidate = body.itGrc[key];
      if (Array.isArray(candidate)) {
        (store.itGrc as unknown as Record<string, unknown[]>)[key] = candidate;
        restoredCollections += 1;
      }
    }
    if (body.itGrc.workflowStates && typeof body.itGrc.workflowStates === "object") {
      store.itGrc.workflowStates = body.itGrc.workflowStates as Record<string, ItGrcWorkflowMeta>;
    }
    if (Array.isArray(body.itGrc.auditTrail)) {
      store.itGrc.auditTrail = body.itGrc.auditTrail as ItGrcAuditEvent[];
    }
    if (body.itGrc.thresholds && typeof body.itGrc.thresholds === "object") {
      store.itGrc.thresholds = {
        ...(store.itGrc.thresholds || {}),
        ...body.itGrc.thresholds,
      } as typeof store.itGrc.thresholds;
    }
    if (Array.isArray(body.itGrc.evidenceRequests)) {
      store.itGrc.evidenceRequests = body.itGrc.evidenceRequests as typeof store.itGrc.evidenceRequests;
    }
    if (Array.isArray(body.itGrc.policyAttestations)) {
      store.itGrc.policyAttestations = body.itGrc.policyAttestations as typeof store.itGrc.policyAttestations;
    }
    if (Array.isArray(body.itGrc.postIncidentReviews)) {
      store.itGrc.postIncidentReviews = body.itGrc.postIncidentReviews as typeof store.itGrc.postIncidentReviews;
    }
  }
  appendItGrcAuditEvent(store.itGrc, {
    collection: "SYSTEM",
    recordId: 0,
    recordCode: "SNAPSHOT",
    action: "RESTORED",
    actor: session.username,
    actorRole: session.role,
    comment: `Restored ${restoredCollections} IT GRC register collections from snapshot backup.`,
    diffs: [{ field: "restoredCollections", before: "0", after: String(restoredCollections) }],
  });

  if (Array.isArray(body.changeRequests)) {
    store.changeRequests = body.changeRequests as typeof store.changeRequests;
  }

  if (Array.isArray(body.findings)) {
    store.findings = body.findings as typeof store.findings;
  }

  return NextResponse.json({
    restored: true,
    restoredCollections,
    changeRequestsCount: store.changeRequests.length,
    findingsCount: store.findings.length,
    restoredAt: new Date().toISOString(),
  });
}
