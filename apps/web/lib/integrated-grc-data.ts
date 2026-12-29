export const INTEGRATED_GRC_VIEW_KEY = "Integrated GRC Suite";

export type IntegratedCollectionKey =
  | "regulatoryChanges"
  | "speakUpCases"
  | "assuranceMaps"
  | "raciDecisions"
  | "lossEvents";

export interface RegulatoryChangeRecord {
  id: number;
  refCode: string;
  regulator: "NBE" | "INSA" | "PCI_SSC" | "SWIFT" | "MOF" | "SHARIAH" | "INTERNAL";
  circularNumber: string;
  title: string;
  summary: string;
  issuedDate: string;
  effectiveDeadline: string;
  impactLevel: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  affectedSystems: string;
  linkedControlRef: string;
  owner: string;
  status: "NEW" | "IMPACT_REVIEW" | "IMPLEMENTING" | "COMPLIANT" | "OVERDUE" | "NOT_APPLICABLE";
  updatedAt: string;
}

export interface SpeakUpCaseRecord {
  id: number;
  caseCode: string;
  category:
    | "ETHICS"
    | "FRAUD"
    | "CYBER_BREACH"
    | "COMPLIANCE"
    | "CONFLICT_OF_INTEREST"
    | "SHARIAH"
    | "HARASSMENT";
  channel: "ANONYMOUS_PORTAL" | "EMAIL" | "HOTLINE" | "IN_PERSON" | "AUDIT_REFERRAL";
  anonymous: boolean;
  reporterRef: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  summary: string;
  nonRetaliationFlag: boolean;
  investigator: string;
  stage: "RECEIVED" | "TRIAGED" | "INVESTIGATING" | "ACTION_REQUIRED" | "CLOSED";
  receivedDate: string;
  targetCloseDate: string;
  resolutionSummary: string;
  updatedAt: string;
}

export type LineStatus = "ASSURED" | "PARTIAL" | "GAP" | "NOT_TESTED";

export interface CombinedAssuranceRecord {
  id: number;
  refCode: string;
  domainOrSystem: string;
  criticality: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  linkedRef: string;
  line1Owner: string;
  line1Status: LineStatus;
  line2Owner: string;
  line2Status: LineStatus;
  line3Owner: string;
  line3Status: LineStatus;
  lastAuditDate: string;
  notes: string;
  updatedAt: string;
}

export type RaciCode = "R" | "A" | "C" | "I" | "-";

export interface RaciDecisionRecord {
  id: number;
  refCode: string;
  domain: string;
  decisionTitle: string;
  doaTier: "BOARD" | "EXECUTIVE" | "COMMITTEE" | "DEPARTMENT";
  thresholdEtb: string;
  charterRef: string;
  boardRiskCommittee: RaciCode;
  executiveMgmt: RaciCode;
  firstLineItBiz: RaciCode;
  secondLineRiskComp: RaciCode;
  thirdLineAudit: RaciCode;
  shariahLegal: RaciCode;
  status: "APPROVED" | "UNDER_REVIEW" | "DRAFT";
  updatedAt: string;
}

export interface LossEventRecord {
  id: number;
  refCode: string;
  eventType: "ACTUAL_LOSS" | "NEAR_MISS" | "REGULATORY_FINE" | "RECOVERY";
  riskCategory: "CYBER" | "IT_OUTAGE" | "FRAUD" | "PROCESS" | "VENDOR" | "COMPLIANCE" | "SHARIAH";
  description: string;
  eventDate: string;
  grossLossEtb: number;
  recoveredEtb: number;
  netLossEtb: number;
  linkedRiskCode: string;
  rootCause: string;
  owner: string;
  status: "OPEN" | "INVESTIGATING" | "REMEDIATED" | "CLOSED";
  updatedAt: string;
}

export interface IntegratedGrcAuditEvent {
  id: number;
  timestamp: string;
  actor: string;
  actorRole: string;
  collection: IntegratedCollectionKey;
  action: "CREATED" | "UPDATED" | "DELETED";
  targetRef: string;
  summary: string;
}

export interface IntegratedGrcStoreState {
  regulatoryChanges: RegulatoryChangeRecord[];
  speakUpCases: SpeakUpCaseRecord[];
  assuranceMaps: CombinedAssuranceRecord[];
  raciDecisions: RaciDecisionRecord[];
  lossEvents: LossEventRecord[];
  auditLog: IntegratedGrcAuditEvent[];
}

export function createInitialIntegratedGrcState(): IntegratedGrcStoreState {
  return {
    regulatoryChanges: [],
    speakUpCases: [],
    assuranceMaps: [],
    raciDecisions: [],
    lossEvents: [],
    auditLog: [],
  };
}

export function countAccountableRoles(r: RaciDecisionRecord): number {
  const vals: RaciCode[] = [
    r.boardRiskCommittee,
    r.executiveMgmt,
    r.firstLineItBiz,
    r.secondLineRiskComp,
    r.thirdLineAudit,
    r.shariahLegal,
  ];
  return vals.filter((v) => v === "A").length;
}

export function hasAssuranceGap(row: CombinedAssuranceRecord): boolean {
  return row.line1Status === "GAP" || row.line2Status === "GAP" || row.line3Status === "GAP";
}

export function appendIntegratedAudit(
  state: IntegratedGrcStoreState,
  event: Omit<IntegratedGrcAuditEvent, "id" | "timestamp">
) {
  if (!Array.isArray(state.auditLog)) state.auditLog = [];
  const nextId = state.auditLog.reduce((m, e) => (e.id > m ? e.id : m), 20000) + 1;
  state.auditLog.unshift({
    id: nextId,
    timestamp: new Date().toISOString(),
    ...event,
  });
  if (state.auditLog.length > 300) state.auditLog.length = 300;
}
