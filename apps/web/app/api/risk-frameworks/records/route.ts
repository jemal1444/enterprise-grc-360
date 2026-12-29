import { NextRequest, NextResponse } from "next/server";
import { getStore, nextId, requireRoles, type GrcRole } from "@/lib/grc-store";
import {
  appendRiskFrameworkAudit,
  type BiaRecord,
  type CosoObjectiveLink,
  type Iso27005RiskRecord,
  type Iso37000CharterRecord,
  type Iso37301ObligationRecord,
  type NistAiRiskRecord,
  type RiskAppetiteStatement,
  type RiskFrameworkId,
  type TechniqueAssessmentRecord,
} from "@/lib/risk-frameworks-data";

const EDIT_ROLES: GrcRole[] = [
  "GRC_ADMIN",
  "IT_RISK_MANAGER",
  "IS_SECURITY_OFFICER",
  "COMPLIANCE_OFFICER",
  "INTERNAL_AUDITOR",
];

const DELETE_ROLES: GrcRole[] = ["GRC_ADMIN", "IT_RISK_MANAGER", "INTERNAL_AUDITOR"];

type CollectionKey =
  | "appetiteStatements"
  | "techniqueAssessments"
  | "cosoObjectives"
  | "iso27005Risks"
  | "biaRecords"
  | "aiRiskRecords"
  | "iso37000Charter"
  | "iso37301Obligations";

const COLLECTION_TO_FRAMEWORK: Record<CollectionKey, RiskFrameworkId> = {
  appetiteStatements: "ISO_31000",
  techniqueAssessments: "IEC_31010",
  cosoObjectives: "COSO_ERM",
  iso27005Risks: "ISO_27005",
  biaRecords: "ISO_22301",
  aiRiskRecords: "NIST_AI_RMF",
  iso37000Charter: "ISO_37000",
  iso37301Obligations: "ISO_37301",
};

function clamp1to5(val: unknown, fallback = 3): 1 | 2 | 3 | 4 | 5 {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return fallback as 1 | 2 | 3 | 4 | 5;
  return Math.max(1, Math.min(5, n)) as 1 | 2 | 3 | 4 | 5;
}

function cleanStr(val: unknown, maxLen = 240): string {
  return String(val ?? "").trim().slice(0, maxLen);
}

function cleanDate(val: unknown): string {
  const s = String(val ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
}

function isCollectionKey(val: unknown): val is CollectionKey {
  return typeof val === "string" && val in COLLECTION_TO_FRAMEWORK;
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    EDIT_ROLES,
    "Only authorized risk, security, compliance, audit, or admin roles can add records."
  );
  if (session instanceof NextResponse) return session;

  const body = (await req.json().catch(() => null)) as {
    collection?: string;
    data?: Record<string, unknown>;
  } | null;

  if (!body || !isCollectionKey(body.collection) || !body.data) {
    return NextResponse.json(
      { message: "Valid collection and data object are required." },
      { status: 400 }
    );
  }

  const store = getStore();
  const rf = store.riskFrameworks;
  const d = body.data;
  const id = nextId();
  const now = new Date().toISOString();
  const fwId = COLLECTION_TO_FRAMEWORK[body.collection];

  let targetRef = "";
  let created: unknown = null;

  if (body.collection === "appetiteStatements") {
    const domain = cleanStr(d.domain, 120);
    const statement = cleanStr(d.statement, 500);
    if (!domain || !statement) {
      return NextResponse.json({ message: "Risk domain and appetite statement are required." }, { status: 400 });
    }
    const statusSet = new Set(["WITHIN_APPETITE", "NEAR_LIMIT", "BREACHED", "UNDER_REVIEW"]);
    const rec: RiskAppetiteStatement = {
      id,
      domain,
      statement,
      metricName: cleanStr(d.metricName, 140),
      toleranceLimit: cleanStr(d.toleranceLimit, 120),
      escalationTrigger: cleanStr(d.escalationTrigger, 180),
      currentStatus: statusSet.has(String(d.currentStatus))
        ? (d.currentStatus as RiskAppetiteStatement["currentStatus"])
        : "UNDER_REVIEW",
      owner: cleanStr(d.owner, 120),
      boardApprovalDate: cleanDate(d.boardApprovalDate),
      updatedAt: now,
    };
    rf.appetiteStatements.unshift(rec);
    created = rec;
    targetRef = domain;
  } else if (body.collection === "techniqueAssessments") {
    const techniqueName = cleanStr(d.techniqueName, 140);
    const targetScope = cleanStr(d.targetScope, 200);
    if (!techniqueName || !targetScope) {
      return NextResponse.json({ message: "Technique name and target scope are required." }, { status: 400 });
    }
    const phaseSet = new Set(["IDENTIFY", "ANALYZE", "EVALUATE"]);
    const statusSet = new Set(["PLANNED", "IN_PROGRESS", "COMPLETED", "REVIEWED"]);
    const refCode = cleanStr(d.refCode, 40) || `IEC-${String(rf.techniqueAssessments.length + 1).padStart(3, "0")}`;
    const rec: TechniqueAssessmentRecord = {
      id,
      refCode,
      techniqueCode: cleanStr(d.techniqueCode, 20) || "B-20",
      techniqueName,
      targetScope,
      phase: phaseSet.has(String(d.phase))
        ? (d.phase as TechniqueAssessmentRecord["phase"])
        : "ANALYZE",
      facilitator: cleanStr(d.facilitator, 120),
      assessmentDate: cleanDate(d.assessmentDate) || now.slice(0, 10),
      findingsCount: Math.max(0, Math.round(Number(d.findingsCount) || 0)),
      linkedRiskCode: cleanStr(d.linkedRiskCode, 40),
      summary: cleanStr(d.summary, 600),
      status: statusSet.has(String(d.status))
        ? (d.status as TechniqueAssessmentRecord["status"])
        : "PLANNED",
      updatedAt: now,
    };
    rf.techniqueAssessments.unshift(rec);
    created = rec;
    targetRef = refCode;
  } else if (body.collection === "cosoObjectives") {
    const strategicObjective = cleanStr(d.strategicObjective, 220);
    const keyRisk = cleanStr(d.keyRisk, 220);
    if (!strategicObjective || !keyRisk) {
      return NextResponse.json({ message: "Strategic objective and key risk are required." }, { status: 400 });
    }
    const statusSet = new Set(["ON_TRACK", "AT_RISK", "OFF_TRACK", "NOT_ASSESSED"]);
    const objCode = cleanStr(d.objCode, 40) || `OBJ-${String(rf.cosoObjectives.length + 1).padStart(3, "0")}`;
    const rec: CosoObjectiveLink = {
      id,
      objCode,
      strategicObjective,
      cosoComponent: cleanStr(d.cosoComponent, 80) || "2. Strategy & Objective-Setting",
      kpiTarget: cleanStr(d.kpiTarget, 160),
      keyRisk,
      toleranceBand: cleanStr(d.toleranceBand, 140),
      alignmentStatus: statusSet.has(String(d.alignmentStatus))
        ? (d.alignmentStatus as CosoObjectiveLink["alignmentStatus"])
        : "NOT_ASSESSED",
      owner: cleanStr(d.owner, 120),
      reviewDate: cleanDate(d.reviewDate),
      updatedAt: now,
    };
    rf.cosoObjectives.unshift(rec);
    created = rec;
    targetRef = objCode;
  } else if (body.collection === "iso27005Risks") {
    const assetName = cleanStr(d.assetName, 180);
    const threatScenario = cleanStr(d.threatScenario, 260);
    if (!assetName || !threatScenario) {
      return NextResponse.json({ message: "Asset name and threat scenario are required." }, { status: 400 });
    }
    const inhL = clamp1to5(d.inherentLikelihood, 3);
    const inhI = clamp1to5(d.inherentImpact, 3);
    const resL = clamp1to5(d.residualLikelihood, Math.max(1, inhL - 1));
    const resI = clamp1to5(d.residualImpact, inhI);
    const critSet = new Set(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);
    const treatSet = new Set(["MODIFY", "RETAIN", "AVOID", "SHARE"]);
    const accSet = new Set(["DRAFT", "PENDING_ACCEPTANCE", "ACCEPTED", "MITIGATING", "CLOSED"]);
    const refCode = cleanStr(d.refCode, 40) || `ISRM-${String(rf.iso27005Risks.length + 1).padStart(3, "0")}`;
    const rec: Iso27005RiskRecord = {
      id,
      refCode,
      assetName,
      assetCriticality: critSet.has(String(d.assetCriticality))
        ? (d.assetCriticality as Iso27005RiskRecord["assetCriticality"])
        : "HIGH",
      threatScenario,
      vulnerability: cleanStr(d.vulnerability, 260),
      existingControls: cleanStr(d.existingControls, 300),
      inherentLikelihood: inhL,
      inherentImpact: inhI,
      inherentScore: inhL * inhI,
      treatmentOption: treatSet.has(String(d.treatmentOption))
        ? (d.treatmentOption as Iso27005RiskRecord["treatmentOption"])
        : "MODIFY",
      residualLikelihood: resL,
      residualImpact: resI,
      residualScore: resL * resI,
      owner: cleanStr(d.owner, 120),
      dueDate: cleanDate(d.dueDate),
      acceptanceStatus: accSet.has(String(d.acceptanceStatus))
        ? (d.acceptanceStatus as Iso27005RiskRecord["acceptanceStatus"])
        : "DRAFT",
      updatedAt: now,
    };
    rf.iso27005Risks.unshift(rec);
    created = rec;
    targetRef = refCode;
  } else if (body.collection === "biaRecords") {
    const processName = cleanStr(d.processName, 180);
    if (!processName) {
      return NextResponse.json({ message: "Banking process / service name is required." }, { status: 400 });
    }
    const mtpdHours = Math.max(0.5, Number(d.mtpdHours) || 4);
    const rtoHours = Math.max(0.25, Number(d.rtoHours) || 2);
    const rpoMinutes = Math.max(0, Math.round(Number(d.rpoMinutes) || 15));
    const tierSet = new Set(["TIER_1", "TIER_2", "TIER_3"]);
    const impSet = new Set(["LOW", "MEDIUM", "HIGH", "SEVERE"]);
    const outSet = new Set(["NOT_TESTED", "PASS", "PASS_WITH_GAPS", "FAIL"]);
    const refCode = cleanStr(d.refCode, 40) || `BIA-${String(rf.biaRecords.length + 1).padStart(3, "0")}`;
    const rec: BiaRecord = {
      id,
      refCode,
      processName,
      businessUnit: cleanStr(d.businessUnit, 140),
      tier: tierSet.has(String(d.tier)) ? (d.tier as BiaRecord["tier"]) : "TIER_1",
      mtpdHours,
      rtoHours,
      rpoMinutes,
      impact2h: impSet.has(String(d.impact2h)) ? (d.impact2h as BiaRecord["impact2h"]) : "HIGH",
      impact24h: impSet.has(String(d.impact24h)) ? (d.impact24h as BiaRecord["impact24h"]) : "SEVERE",
      impact72h: impSet.has(String(d.impact72h)) ? (d.impact72h as BiaRecord["impact72h"]) : "SEVERE",
      recoveryStrategy: cleanStr(d.recoveryStrategy, 300),
      dependencies: cleanStr(d.dependencies, 260),
      lastTestDate: cleanDate(d.lastTestDate),
      testOutcome: outSet.has(String(d.testOutcome))
        ? (d.testOutcome as BiaRecord["testOutcome"])
        : "NOT_TESTED",
      owner: cleanStr(d.owner, 120),
      updatedAt: now,
    };
    rf.biaRecords.unshift(rec);
    created = rec;
    targetRef = refCode;
  } else if (body.collection === "aiRiskRecords") {
    const systemName = cleanStr(d.systemName, 180);
    if (!systemName) {
      return NextResponse.json({ message: "AI system / use case name is required." }, { status: 400 });
    }
    const tierSet = new Set(["UNACCEPTABLE", "HIGH", "LIMITED", "MINIMAL"]);
    const stageSet = new Set(["GOVERN", "MAP", "MEASURE", "MANAGE"]);
    const resSet = new Set(["ON_PREM_ET", "APPROVED_HYBRID", "CROSS_BORDER_REVIEW", "PENDING"]);
    const hovSet = new Set(["HUMAN_IN_LOOP", "HUMAN_ON_LOOP", "HUMAN_IN_COMMAND", "NONE"]);
    const biasSet = new Set(["VERIFIED", "TESTING", "ISSUE_FOUND", "NOT_TESTED"]);
    const expSet = new Set(["DOCUMENTED", "PARTIAL", "OPAQUE", "NOT_ASSESSED"]);
    const statusSet = new Set(["ACTIVE", "PILOT", "RESTRICTED", "RETIRED"]);
    const refCode = cleanStr(d.refCode, 40) || `AIR-${String(rf.aiRiskRecords.length + 1).padStart(3, "0")}`;
    const rec: NistAiRiskRecord = {
      id,
      refCode,
      systemName,
      businessUnit: cleanStr(d.businessUnit, 140),
      vendorOrModel: cleanStr(d.vendorOrModel, 160),
      riskTier: tierSet.has(String(d.riskTier))
        ? (d.riskTier as NistAiRiskRecord["riskTier"])
        : "LIMITED",
      rmfStage: stageSet.has(String(d.rmfStage))
        ? (d.rmfStage as NistAiRiskRecord["rmfStage"])
        : "MAP",
      dataResidency: resSet.has(String(d.dataResidency))
        ? (d.dataResidency as NistAiRiskRecord["dataResidency"])
        : "PENDING",
      humanOversight: hovSet.has(String(d.humanOversight))
        ? (d.humanOversight as NistAiRiskRecord["humanOversight"])
        : "HUMAN_IN_LOOP",
      biasStatus: biasSet.has(String(d.biasStatus))
        ? (d.biasStatus as NistAiRiskRecord["biasStatus"])
        : "NOT_TESTED",
      explainabilityStatus: expSet.has(String(d.explainabilityStatus))
        ? (d.explainabilityStatus as NistAiRiskRecord["explainabilityStatus"])
        : "NOT_ASSESSED",
      owner: cleanStr(d.owner, 120),
      nextReviewDate: cleanDate(d.nextReviewDate),
      status: statusSet.has(String(d.status))
        ? (d.status as NistAiRiskRecord["status"])
        : "PILOT",
      updatedAt: now,
    };
    rf.aiRiskRecords.unshift(rec);
    created = rec;
    targetRef = refCode;
  } else if (body.collection === "iso37000Charter") {
    if (!Array.isArray(rf.iso37000Charter)) rf.iso37000Charter = [];
    const charterItem = cleanStr(d.charterItem, 300);
    if (!charterItem) {
      return NextResponse.json({ message: "Charter item title is required." }, { status: 400 });
    }
    const statusSet = new Set(["ACTIVE", "UNDER_REVIEW", "GAP", "DRAFT"]);
    const refCode = cleanStr(d.refCode, 40) || `GOV-${String(rf.iso37000Charter.length + 1).padStart(3, "0")}`;
    const rec: Iso37000CharterRecord = {
      id,
      refCode,
      principleRef: cleanStr(d.principleRef, 20) || "P1",
      bodyOrRole: cleanStr(d.bodyOrRole, 160),
      charterItem,
      decisionRights: cleanStr(d.decisionRights, 400),
      kpiMetric: cleanStr(d.kpiMetric, 200),
      status: statusSet.has(String(d.status))
        ? (d.status as Iso37000CharterRecord["status"])
        : "DRAFT",
      owner: cleanStr(d.owner, 120),
      approvalDate: cleanDate(d.approvalDate),
      updatedAt: now,
    };
    rf.iso37000Charter.unshift(rec);
    created = rec;
    targetRef = refCode;
  } else if (body.collection === "iso37301Obligations") {
    if (!Array.isArray(rf.iso37301Obligations)) rf.iso37301Obligations = [];
    const obligationTitle = cleanStr(d.obligationTitle, 300);
    if (!obligationTitle) {
      return NextResponse.json({ message: "Obligation title is required." }, { status: 400 });
    }
    const sourceSet = new Set(["LAW", "REGULATOR", "CONTRACT", "POLICY", "SHARIAH"]);
    const statusSet = new Set(["COMPLIANT", "PARTIAL", "NON_COMPLIANT", "NOT_ASSESSED"]);
    const refCode = cleanStr(d.refCode, 40) || `CMS-${String(rf.iso37301Obligations.length + 1).padStart(3, "0")}`;
    const rec: Iso37301ObligationRecord = {
      id,
      refCode,
      sourceType: sourceSet.has(String(d.sourceType))
        ? (d.sourceType as Iso37301ObligationRecord["sourceType"])
        : "REGULATOR",
      obligationTitle,
      authority: cleanStr(d.authority, 160),
      kciMetric: cleanStr(d.kciMetric, 200),
      controlRef: cleanStr(d.controlRef, 120),
      complianceStatus: statusSet.has(String(d.complianceStatus))
        ? (d.complianceStatus as Iso37301ObligationRecord["complianceStatus"])
        : "NOT_ASSESSED",
      owner: cleanStr(d.owner, 120),
      nextReviewDate: cleanDate(d.nextReviewDate),
      updatedAt: now,
    };
    rf.iso37301Obligations.unshift(rec);
    created = rec;
    targetRef = refCode;
  }

  appendRiskFrameworkAudit(rf, {
    actor: session.username,
    actorRole: session.role,
    frameworkId: fwId,
    action: "CREATED",
    targetRef,
    summary: `Added ${body.collection} record (${targetRef}).`,
  });

  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = requireRoles(
    req,
    EDIT_ROLES,
    "Only authorized risk, security, compliance, audit, or admin roles can update records."
  );
  if (session instanceof NextResponse) return session;

  const body = (await req.json().catch(() => null)) as {
    collection?: string;
    id?: number;
    data?: Record<string, unknown>;
  } | null;

  const id = Number(body?.id);
  if (!body || !isCollectionKey(body.collection) || !Number.isFinite(id) || !body.data) {
    return NextResponse.json({ message: "Valid collection, id, and data are required." }, { status: 400 });
  }

  const store = getStore();
  const rf = store.riskFrameworks;
  const list = rf[body.collection] as unknown as Array<Record<string, unknown>>;
  const item = list.find((r) => Number(r.id) === id);
  if (!item) {
    return NextResponse.json({ message: "Record not found." }, { status: 404 });
  }

  const d = body.data;
  const allowedKeys = Object.keys(item).filter((k) => k !== "id" && k !== "updatedAt");
  for (const k of allowedKeys) {
    if (d[k] !== undefined) {
      if (typeof item[k] === "number") {
        const n = Number(d[k]);
        if (Number.isFinite(n)) item[k] = n;
      } else if (typeof d[k] === "string") {
        item[k] = cleanStr(d[k], 600);
      }
    }
  }
  if (body.collection === "iso27005Risks") {
    const inhL = clamp1to5(item.inherentLikelihood, 3);
    const inhI = clamp1to5(item.inherentImpact, 3);
    const resL = clamp1to5(item.residualLikelihood, inhL);
    const resI = clamp1to5(item.residualImpact, inhI);
    item.inherentLikelihood = inhL;
    item.inherentImpact = inhI;
    item.inherentScore = inhL * inhI;
    item.residualLikelihood = resL;
    item.residualImpact = resI;
    item.residualScore = resL * resI;
  }
  item.updatedAt = new Date().toISOString();

  const targetRef = String(item.refCode || item.objCode || item.domain || id);
  appendRiskFrameworkAudit(rf, {
    actor: session.username,
    actorRole: session.role,
    frameworkId: COLLECTION_TO_FRAMEWORK[body.collection],
    action: "UPDATED",
    targetRef,
    summary: `Updated ${body.collection} record (${targetRef}).`,
  });

  return NextResponse.json({ item });
}

export async function DELETE(req: NextRequest) {
  const session = requireRoles(
    req,
    DELETE_ROLES,
    "Only GRC Admin, IT Risk Manager, or Internal Auditor can delete risk framework records."
  );
  if (session instanceof NextResponse) return session;

  const collection = req.nextUrl.searchParams.get("collection");
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!isCollectionKey(collection) || !Number.isFinite(id)) {
    return NextResponse.json(
      { message: "Valid collection and id query parameters are required." },
      { status: 400 }
    );
  }

  const store = getStore();
  const rf = store.riskFrameworks;
  const list = rf[collection] as unknown as Array<Record<string, unknown>>;
  const idx = list.findIndex((r) => Number(r.id) === id);
  if (idx === -1) {
    return NextResponse.json({ message: "Record not found." }, { status: 404 });
  }
  const [removed] = list.splice(idx, 1);
  const targetRef = String(removed.refCode || removed.objCode || removed.domain || id);

  appendRiskFrameworkAudit(rf, {
    actor: session.username,
    actorRole: session.role,
    frameworkId: COLLECTION_TO_FRAMEWORK[collection],
    action: "DELETED",
    targetRef,
    summary: `Removed ${collection} record (${targetRef}).`,
  });

  return NextResponse.json({ deleted: true, id });
}
