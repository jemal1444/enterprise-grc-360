import { NextRequest, NextResponse } from "next/server";
import { getStore, nextId, requireRoles, type GrcRole } from "@/lib/grc-store";
import {
  appendIntegratedAudit,
  type CombinedAssuranceRecord,
  type IntegratedCollectionKey,
  type LineStatus,
  type LossEventRecord,
  type RaciCode,
  type RaciDecisionRecord,
  type RegulatoryChangeRecord,
  type SpeakUpCaseRecord,
} from "@/lib/integrated-grc-data";

const EDIT_ROLES: GrcRole[] = [
  "GRC_ADMIN",
  "IT_RISK_MANAGER",
  "IS_SECURITY_OFFICER",
  "COMPLIANCE_OFFICER",
  "INTERNAL_AUDITOR",
];

const SPEAK_UP_ROLES: GrcRole[] = [
  "GRC_ADMIN",
  "COMPLIANCE_OFFICER",
  "INTERNAL_AUDITOR",
];

const DELETE_ROLES: GrcRole[] = ["GRC_ADMIN", "IT_RISK_MANAGER", "INTERNAL_AUDITOR"];

const VALID_COLLECTIONS = new Set<IntegratedCollectionKey>([
  "regulatoryChanges",
  "speakUpCases",
  "assuranceMaps",
  "raciDecisions",
  "lossEvents",
]);

const VALID_LINE = new Set<LineStatus>(["ASSURED", "PARTIAL", "GAP", "NOT_TESTED"]);
const VALID_RACI = new Set<RaciCode>(["R", "A", "C", "I", "-"]);

function isCollection(val: unknown): val is IntegratedCollectionKey {
  return typeof val === "string" && VALID_COLLECTIONS.has(val as IntegratedCollectionKey);
}

function cleanStr(val: unknown, maxLen = 400): string {
  return String(val ?? "").trim().slice(0, maxLen);
}

function cleanDate(val: unknown): string {
  const s = String(val ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
}

function cleanLine(val: unknown): LineStatus {
  const s = String(val ?? "").trim().toUpperCase() as LineStatus;
  return VALID_LINE.has(s) ? s : "NOT_TESTED";
}

function cleanRaci(val: unknown): RaciCode {
  const s = String(val ?? "").trim().toUpperCase() as RaciCode;
  return VALID_RACI.has(s) ? s : "-";
}

function cleanAmount(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100) / 100;
}

export async function POST(req: NextRequest) {
  const baseSession = requireRoles(
    req,
    EDIT_ROLES,
    "Only authorized risk, security, compliance, audit, or admin roles can add records."
  );
  if (baseSession instanceof NextResponse) return baseSession;

  const body = (await req.json().catch(() => null)) as {
    collection?: string;
    data?: Record<string, unknown>;
  } | null;

  if (!body || !isCollection(body.collection) || !body.data) {
    return NextResponse.json(
      { message: "Valid collection and data object are required." },
      { status: 400 }
    );
  }

  const session =
    body.collection === "speakUpCases"
      ? requireRoles(
          req,
          SPEAK_UP_ROLES,
          "Only Compliance, Internal Audit, or GRC Admin can manage confidential Speak-Up cases."
        )
      : baseSession;
  if (session instanceof NextResponse) return session;

  const ig = getStore().integratedGrc;
  const d = body.data;
  const id = nextId();
  const now = new Date().toISOString();
  let created: unknown = null;
  let targetRef = String(id);

  if (body.collection === "regulatoryChanges") {
    const title = cleanStr(d.title, 260);
    if (!title) {
      return NextResponse.json({ message: "Circular/change title is required." }, { status: 400 });
    }
    const regSet = new Set(["NBE", "INSA", "PCI_SSC", "SWIFT", "MOF", "SHARIAH", "INTERNAL"]);
    const impSet = new Set(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);
    const stSet = new Set(["NEW", "IMPACT_REVIEW", "IMPLEMENTING", "COMPLIANT", "OVERDUE", "NOT_APPLICABLE"]);
    const refCode = cleanStr(d.refCode, 40) || `REG-${String(ig.regulatoryChanges.length + 1).padStart(3, "0")}`;
    const rec: RegulatoryChangeRecord = {
      id,
      refCode,
      regulator: regSet.has(String(d.regulator)) ? (d.regulator as RegulatoryChangeRecord["regulator"]) : "NBE",
      circularNumber: cleanStr(d.circularNumber, 80),
      title,
      summary: cleanStr(d.summary, 600),
      issuedDate: cleanDate(d.issuedDate),
      effectiveDeadline: cleanDate(d.effectiveDeadline),
      impactLevel: impSet.has(String(d.impactLevel)) ? (d.impactLevel as RegulatoryChangeRecord["impactLevel"]) : "MEDIUM",
      affectedSystems: cleanStr(d.affectedSystems, 240),
      linkedControlRef: cleanStr(d.linkedControlRef, 120),
      owner: cleanStr(d.owner, 120),
      status: stSet.has(String(d.status)) ? (d.status as RegulatoryChangeRecord["status"]) : "NEW",
      updatedAt: now,
    };
    ig.regulatoryChanges.unshift(rec);
    created = rec;
    targetRef = refCode;
  } else if (body.collection === "speakUpCases") {
    const summary = cleanStr(d.summary, 800);
    if (!summary) {
      return NextResponse.json({ message: "Case summary is required." }, { status: 400 });
    }
    const catSet = new Set(["ETHICS", "FRAUD", "CYBER_BREACH", "COMPLIANCE", "CONFLICT_OF_INTEREST", "SHARIAH", "HARASSMENT"]);
    const chSet = new Set(["ANONYMOUS_PORTAL", "EMAIL", "HOTLINE", "IN_PERSON", "AUDIT_REFERRAL"]);
    const sevSet = new Set(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);
    const stgSet = new Set(["RECEIVED", "TRIAGED", "INVESTIGATING", "ACTION_REQUIRED", "CLOSED"]);
    const caseCode = cleanStr(d.caseCode, 40) || `SPK-${String(ig.speakUpCases.length + 1).padStart(3, "0")}`;
    const anonymous = Boolean(d.anonymous);
    const rec: SpeakUpCaseRecord = {
      id,
      caseCode,
      category: catSet.has(String(d.category)) ? (d.category as SpeakUpCaseRecord["category"]) : "COMPLIANCE",
      channel: chSet.has(String(d.channel)) ? (d.channel as SpeakUpCaseRecord["channel"]) : "ANONYMOUS_PORTAL",
      anonymous,
      reporterRef: anonymous ? "Anonymous" : cleanStr(d.reporterRef, 120) || "Confidential",
      severity: sevSet.has(String(d.severity)) ? (d.severity as SpeakUpCaseRecord["severity"]) : "MEDIUM",
      summary,
      nonRetaliationFlag: d.nonRetaliationFlag !== false,
      investigator: cleanStr(d.investigator, 120),
      stage: stgSet.has(String(d.stage)) ? (d.stage as SpeakUpCaseRecord["stage"]) : "RECEIVED",
      receivedDate: cleanDate(d.receivedDate) || now.slice(0, 10),
      targetCloseDate: cleanDate(d.targetCloseDate),
      resolutionSummary: cleanStr(d.resolutionSummary, 600),
      updatedAt: now,
    };
    ig.speakUpCases.unshift(rec);
    created = rec;
    targetRef = caseCode;
  } else if (body.collection === "assuranceMaps") {
    const domainOrSystem = cleanStr(d.domainOrSystem, 200);
    if (!domainOrSystem) {
      return NextResponse.json({ message: "System or domain name is required." }, { status: 400 });
    }
    const critSet = new Set(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);
    const refCode = cleanStr(d.refCode, 40) || `3LD-${String(ig.assuranceMaps.length + 1).padStart(3, "0")}`;
    const rec: CombinedAssuranceRecord = {
      id,
      refCode,
      domainOrSystem,
      criticality: critSet.has(String(d.criticality)) ? (d.criticality as CombinedAssuranceRecord["criticality"]) : "HIGH",
      linkedRef: cleanStr(d.linkedRef, 120),
      line1Owner: cleanStr(d.line1Owner, 120),
      line1Status: cleanLine(d.line1Status),
      line2Owner: cleanStr(d.line2Owner, 120),
      line2Status: cleanLine(d.line2Status),
      line3Owner: cleanStr(d.line3Owner, 120),
      line3Status: cleanLine(d.line3Status),
      lastAuditDate: cleanDate(d.lastAuditDate),
      notes: cleanStr(d.notes, 400),
      updatedAt: now,
    };
    ig.assuranceMaps.unshift(rec);
    created = rec;
    targetRef = refCode;
  } else if (body.collection === "raciDecisions") {
    const decisionTitle = cleanStr(d.decisionTitle, 240);
    if (!decisionTitle) {
      return NextResponse.json({ message: "Decision title is required." }, { status: 400 });
    }
    const tierSet = new Set(["BOARD", "EXECUTIVE", "COMMITTEE", "DEPARTMENT"]);
    const stSet = new Set(["APPROVED", "UNDER_REVIEW", "DRAFT"]);
    const refCode = cleanStr(d.refCode, 40) || `DOA-${String(ig.raciDecisions.length + 1).padStart(3, "0")}`;
    const rec: RaciDecisionRecord = {
      id,
      refCode,
      domain: cleanStr(d.domain, 120) || "IT Governance",
      decisionTitle,
      doaTier: tierSet.has(String(d.doaTier)) ? (d.doaTier as RaciDecisionRecord["doaTier"]) : "COMMITTEE",
      thresholdEtb: cleanStr(d.thresholdEtb, 120),
      charterRef: cleanStr(d.charterRef, 120),
      boardRiskCommittee: cleanRaci(d.boardRiskCommittee),
      executiveMgmt: cleanRaci(d.executiveMgmt),
      firstLineItBiz: cleanRaci(d.firstLineItBiz),
      secondLineRiskComp: cleanRaci(d.secondLineRiskComp),
      thirdLineAudit: cleanRaci(d.thirdLineAudit),
      shariahLegal: cleanRaci(d.shariahLegal),
      status: stSet.has(String(d.status)) ? (d.status as RaciDecisionRecord["status"]) : "DRAFT",
      updatedAt: now,
    };
    ig.raciDecisions.unshift(rec);
    created = rec;
    targetRef = refCode;
  } else if (body.collection === "lossEvents") {
    const description = cleanStr(d.description, 500);
    if (!description) {
      return NextResponse.json({ message: "Event description is required." }, { status: 400 });
    }
    const evtSet = new Set(["ACTUAL_LOSS", "NEAR_MISS", "REGULATORY_FINE", "RECOVERY"]);
    const catSet = new Set(["CYBER", "IT_OUTAGE", "FRAUD", "PROCESS", "VENDOR", "COMPLIANCE", "SHARIAH"]);
    const stSet = new Set(["OPEN", "INVESTIGATING", "REMEDIATED", "CLOSED"]);
    const gross = cleanAmount(d.grossLossEtb);
    const recovered = cleanAmount(d.recoveredEtb);
    const refCode = cleanStr(d.refCode, 40) || `LSS-${String(ig.lossEvents.length + 1).padStart(3, "0")}`;
    const rec: LossEventRecord = {
      id,
      refCode,
      eventType: evtSet.has(String(d.eventType)) ? (d.eventType as LossEventRecord["eventType"]) : "NEAR_MISS",
      riskCategory: catSet.has(String(d.riskCategory)) ? (d.riskCategory as LossEventRecord["riskCategory"]) : "PROCESS",
      description,
      eventDate: cleanDate(d.eventDate) || now.slice(0, 10),
      grossLossEtb: gross,
      recoveredEtb: recovered,
      netLossEtb: Math.max(0, Math.round((gross - recovered) * 100) / 100),
      linkedRiskCode: cleanStr(d.linkedRiskCode, 80),
      rootCause: cleanStr(d.rootCause, 300),
      owner: cleanStr(d.owner, 120),
      status: stSet.has(String(d.status)) ? (d.status as LossEventRecord["status"]) : "OPEN",
      updatedAt: now,
    };
    ig.lossEvents.unshift(rec);
    created = rec;
    targetRef = refCode;
  }

  appendIntegratedAudit(ig, {
    actor: session.username,
    actorRole: session.role,
    collection: body.collection,
    action: "CREATED",
    targetRef,
    summary:
      body.collection === "speakUpCases"
        ? `Logged confidential case (${targetRef}).`
        : `Created ${body.collection} record (${targetRef}).`,
  });

  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const baseSession = requireRoles(
    req,
    EDIT_ROLES,
    "Only authorized risk, security, compliance, audit, or admin roles can update records."
  );
  if (baseSession instanceof NextResponse) return baseSession;

  const body = (await req.json().catch(() => null)) as {
    collection?: string;
    id?: number;
    data?: Record<string, unknown>;
  } | null;

  const id = Number(body?.id);
  if (!body || !isCollection(body.collection) || !Number.isFinite(id) || !body.data) {
    return NextResponse.json({ message: "Valid collection, id, and data are required." }, { status: 400 });
  }

  const session =
    body.collection === "speakUpCases"
      ? requireRoles(
          req,
          SPEAK_UP_ROLES,
          "Only Compliance, Internal Audit, or GRC Admin can update confidential Speak-Up cases."
        )
      : baseSession;
  if (session instanceof NextResponse) return session;

  const ig = getStore().integratedGrc;
  const list = ig[body.collection] as unknown as Array<Record<string, unknown>>;
  const item = list.find((r) => Number(r.id) === id);
  if (!item) return NextResponse.json({ message: "Record not found." }, { status: 404 });

  const d = body.data;
  for (const k of Object.keys(item)) {
    if (k === "id" || k === "updatedAt" || d[k] === undefined) continue;
    if (typeof item[k] === "boolean") {
      item[k] = Boolean(d[k]);
    } else if (typeof item[k] === "number") {
      item[k] = cleanAmount(d[k]);
    } else if (typeof d[k] === "string") {
      item[k] = cleanStr(d[k], 800);
    }
  }
  if (body.collection === "lossEvents") {
    const gross = cleanAmount(item.grossLossEtb);
    const recovered = cleanAmount(item.recoveredEtb);
    item.grossLossEtb = gross;
    item.recoveredEtb = recovered;
    item.netLossEtb = Math.max(0, Math.round((gross - recovered) * 100) / 100);
  }
  if (body.collection === "speakUpCases" && item.anonymous) {
    item.reporterRef = "Anonymous";
  }
  item.updatedAt = new Date().toISOString();

  const targetRef = String(item.refCode || item.caseCode || id);
  appendIntegratedAudit(ig, {
    actor: session.username,
    actorRole: session.role,
    collection: body.collection,
    action: "UPDATED",
    targetRef,
    summary:
      body.collection === "speakUpCases"
        ? `Updated confidential case (${targetRef}).`
        : `Updated ${body.collection} record (${targetRef}).`,
  });

  return NextResponse.json({ item });
}

export async function DELETE(req: NextRequest) {
  const baseSession = requireRoles(
    req,
    DELETE_ROLES,
    "Insufficient role privileges to delete this record."
  );
  if (baseSession instanceof NextResponse) return baseSession;

  const collection = req.nextUrl.searchParams.get("collection");
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!isCollection(collection) || !Number.isFinite(id)) {
    return NextResponse.json({ message: "Valid collection and id are required." }, { status: 400 });
  }

  const session =
    collection === "speakUpCases"
      ? requireRoles(
          req,
          ["GRC_ADMIN", "INTERNAL_AUDITOR"],
          "Insufficient role privileges to delete confidential cases."
        )
      : baseSession;
  if (session instanceof NextResponse) return session;

  const ig = getStore().integratedGrc;
  const list = ig[collection] as unknown as Array<Record<string, unknown>>;
  const idx = list.findIndex((r) => Number(r.id) === id);
  if (idx === -1) return NextResponse.json({ message: "Record not found." }, { status: 404 });
  const [removed] = list.splice(idx, 1);
  const targetRef = String(removed.refCode || removed.caseCode || id);

  appendIntegratedAudit(ig, {
    actor: session.username,
    actorRole: session.role,
    collection,
    action: "DELETED",
    targetRef,
    summary: `Removed ${collection} record (${targetRef}).`,
  });

  return NextResponse.json({ deleted: true, id });
}
