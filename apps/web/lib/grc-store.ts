import crypto from "node:crypto";
import zlib from "node:zlib";
import { NextRequest, NextResponse } from "next/server";
import {
  buildCatalogControlsSeed,
  buildInitialMappingsSeed,
  CONTROL_DOMAINS_SEED,
  GRC_FRAMEWORKS_SEED,
  type ControlDomainRecord,
  type ControlFrequency,
  type ControlType,
  type FrameworkControlMappingRecord,
  type GrcFrameworkRecord,
} from "./ifb-catalog-seed";
import {
  AI_APPROVAL_GATES_SEED,
  AI_OVERSIGHT_BODIES_SEED,
  AI_PLATFORM_CLASSIFICATIONS_SEED,
  AI_RACI_MATRIX_SEED,
  AUP_ATTESTATION_UNITS_SEED,
  AUP_RULES_SEED,
  ETHICAL_AI_PRINCIPLES_SEED,
  type AiAccountabilityGate,
  type AiAupRule,
  type AiOversightBody,
  type AiPlatformClassification,
  type AiRaciRow,
  type AupAttestationUnit,
  type EthicalAiPrinciple,
} from "./ai-aup-governance-seed";
import { createInitialItGrcState, type ItGrcStoreState } from "./it-grc-data";
import {
  createInitialCyberLandscapeState,
  type CyberLandscapeState,
} from "./cyber-landscape-data";
import {
  createInitialRiskFrameworksState,
  type RiskFrameworksStoreState,
} from "./risk-frameworks-data";
import {
  createInitialIntegratedGrcState,
  type IntegratedGrcStoreState,
} from "./integrated-grc-data";
import {
  createInitialKpiAlertState,
  type KpiAlertsStoreState,
} from "./kpi-alerts";

export interface WorkItem {
  id: number;
  module: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  owner?: string;
  dueDate?: string;
  createdAt: string;
}

export interface FollowUp {
  id: number;
  findingId: number | null;
  actionCode: string | null;
  actionTitle: string;
  actionDescription: string | null;
  actionOwner: string;
  ownerEmail: string | null;
  dueDate: string | null;
  status: string;
  managementResponse: string | null;
  verificationStatus: string;
  reminderEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InfraDomain {
  id: number;
  code: string;
  name: string;
  description: string;
  control_count: number;
}

export interface ChecklistTemplate {
  id: number;
  name: string;
  source_filename: string;
  created_by: string;
  created_at: string;
  item_count: number;
  status: "COMPLETED" | "IN_PROGRESS";
  engagement_id: number | null;
  completed_at: string | null;
  reviewed_by: string | null;
}

export interface ChecklistItemRecord {
  id: number;
  template_id: number;
  item_ref: string | null;
  question: string;
  expected_evidence: string | null;
  control_id: number | null;
  sort_order: number;
  result: "PASS" | "FAIL" | "N/A" | "PENDING";
  auditor_comment: string | null;
  tested_by: string | null;
  tested_at: string | null;
}

export interface RiskMilestone {
  id: number;
  title: string;
  task_owner: string;
  target_date: string;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  completed_at?: string | null;
}

export interface RiskRecord {
  id: number;
  risk_code: string;
  title: string;
  category: string | null;
  description: string | null;
  owner: string | null;
  inherent_likelihood: number | null;
  inherent_impact: number | null;
  residual_likelihood: number | null;
  residual_impact: number | null;
  treatment: string;
  status: string;
  remediation_owner?: string | null;
  remediation_target_date?: string | null;
  remediation_milestones?: RiskMilestone[];
  created_at: string;
}

export type RiskAuditEventType =
  | "CREATED"
  | "SCORE_CHANGE"
  | "OWNER_CHANGE"
  | "STATUS_CHANGE"
  | "TREATMENT_CHANGE"
  | "REMEDIATION_UPDATE"
  | "DETAILS_UPDATE";

export interface RiskAuditLogRecord {
  id: number;
  risk_id: number;
  risk_code: string;
  risk_title: string;
  event_type: RiskAuditEventType;
  field_label: string;
  old_value: string | null;
  new_value: string;
  changed_by: string;
  actor_role?: GrcRole;
  reason: string | null;
  created_at: string;
}

export interface ControlRecord {
  id: number;
  control_code: string;
  title: string;
  domain: string;
  domain_code?: string;
  control_objective?: string;
  control_type?: ControlType;
  review_frequency?: ControlFrequency;
  evidence_expectations?: string;
  shariah_relevant?: boolean;
  description: string | null;
  owner: string | null;
  criticality: string;
  risk_weight?: number;
  active: boolean;
}

export type ControlLinkTargetType = "RISK" | "FINDING" | "EVIDENCE";

export interface ControlLinkRecord {
  id: number;
  control_id: number;
  control_code: string;
  target_type: ControlLinkTargetType;
  target_id: number;
  target_ref: string;
  target_title: string;
  link_note: string | null;
  created_by: string;
  created_at: string;
}

export type ControlAuditEventType =
  | "WEIGHT_UPDATE"
  | "BULK_WEIGHT_UPDATE"
  | "DETAILS_UPDATE"
  | "LINK_ADDED"
  | "LINK_REMOVED";

export interface ControlAuditLogRecord {
  id: number;
  control_id: number;
  control_code: string;
  control_title: string;
  event_type: ControlAuditEventType;
  field_label: string;
  old_value: string | null;
  new_value: string;
  changed_by: string;
  actor_role?: GrcRole;
  reason: string | null;
  created_at: string;
}

export interface FindingRecord {
  id: number;
  finding_code: string;
  title: string;
  description: string | null;
  severity: string;
  root_cause: string | null;
  recommendation: string | null;
  engagement_id: number | null;
  status: string;
  owner: string | null;
  created_at: string;
  due_date: string | null;
  criteria?: string | null;
  iso_42001_clauses?: string[];
  nbe_requirements?: string[];
  iso_27001_refs?: string[];
  linked_control_refs?: string[];
  threat?: string | null;
  vulnerability?: string | null;
  impact?: string | null;
  management_response: string | null;
  action_plan: string | null;
  escalated: boolean;
  verification_status: "PENDING" | "SUBMITTED" | "VERIFIED" | "REOPENED";
  verified_by: string | null;
  reopen_reason: string | null;
}

export interface AuditEngagementRecord {
  id: number;
  audit_code: string;
  title: string;
  audit_type: string | null;
  entity_name: string | null;
  risk_rating: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  scope: string | null;
  objectives: string | null;
  audit_program: string | null;
  lead_auditor: string | null;
  start_date: string | null;
  end_date: string | null;
  status: string;
  overall_rating: "SATISFACTORY" | "NEEDS_IMPROVEMENT" | "UNSATISFACTORY" | "UNRATED";
  updated_at: string;
}

export interface AuditUniverseEntity {
  id: number;
  entity_code: string;
  name: string;
  business_unit: string;
  risk_rating: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  inherent_score: number;
  last_audit_date: string | null;
  audit_frequency: string;
  coverage_status: "COVERED" | "IN_PROGRESS" | "DUE" | "UNAUDITED";
  owner: string;
}

export interface WorkingPaperRecord {
  id: number;
  engagement_id: number;
  wp_code: string;
  title: string;
  procedure_type: "WALKTHROUGH" | "SAMPLING" | "CONTROL_TEST" | "SUBSTANTIVE";
  sample_size: string | null;
  testing_summary: string;
  reviewer_notes: string | null;
  status: "DRAFT" | "IN_REVIEW" | "APPROVED";
  prepared_by: string;
  reviewed_by: string | null;
  updated_at: string;
}

export interface NbeRequirementRecord {
  id: number;
  clause_ref: string;
  directive_name: string;
  category: string;
  requirement_text: string;
  mapped_policy: string;
  mapped_control: string;
  applicability: "APPLICABLE" | "PARTIAL" | "NOT_APPLICABLE" | "UNASSESSED";
  compliance_status: "COMPLIANT" | "PARTIALLY_COMPLIANT" | "NON_COMPLIANT" | "UNASSESSED";
  gap_classification: "NONE" | "MINOR" | "MODERATE" | "MAJOR" | "CRITICAL";
  management_response: string;
  evidence_version: string;
  exam_request_ref: string;
  attestation_status: "PENDING" | "ATTESTED";
  updated_at: string;
}

export interface NbeExamRequestRecord {
  id: number;
  request_code: string;
  subject: string;
  examiner_ref: string;
  requested_date: string;
  due_date: string;
  owner: string;
  status: "OPEN" | "PREPARING" | "SUBMITTED" | "CLOSED";
  response_summary: string;
}

export interface NbeSubmissionPackRecord {
  id: number;
  pack_code: string;
  title: string;
  period: string;
  pack_type: "SUBMISSION_PACK" | "CORRESPONDENCE" | "PERIODIC_ATTESTATION";
  status: "DRAFT" | "READY" | "SUBMITTED" | "ATTESTED";
  submitted_by: string;
  submitted_at: string | null;
  notes: string;
}

export interface NbeFollowUpRecord {
  id: number;
  observation_ref: string;
  requirement_ref: string;
  title: string;
  action_owner: string;
  due_date: string;
  milestones: string;
  management_response: string;
  reminder_schedule: string;
  reminder_enabled: boolean;
  escalated: boolean;
  escalation_note: string;
  status: "OPEN" | "IN_PROGRESS" | "SUBMITTED_FOR_VERIFICATION" | "VERIFIED" | "REOPENED";
  verification_notes: string;
  verified_by: string | null;
  reopen_reason: string;
  created_at: string;
  updated_at: string;
}

export interface ObligationRecord {
  id: number;
  reference_code: string | null;
  title: string;
  source: string | null;
  framework_code: string | null;
  jurisdiction: string | null;
  effective_date: string | null;
  due_date: string | null;
  owner: string | null;
  status: string;
  compliance_status: string;
  linked_control_code: string | null;
  assessment_notes: string | null;
  updated_at: string;
}

export interface VendorRecord {
  id: number;
  vendor_code: string;
  name: string;
  service_category: string | null;
  criticality: string | null;
  owner: string | null;
  status: string;
  api_integration: string | null;
  shariah_compliant: boolean;
  tls_cert_expiry: string | null;
  sla_status: string;
  last_assessment_date: string | null;
  next_review_date: string | null;
  risk_score: number;
  exit_plan_status: string;
  assessment_notes: string | null;
  updated_at: string;
}

export interface PolicyRecord {
  id: number;
  policy_code: string;
  title: string;
  version: string;
  owner: string | null;
  status: string;
  effective_date: string | null;
  review_date: string | null;
  category: string;
  shariah_reviewed: boolean;
  acknowledgement_pct: number;
  summary: string | null;
  updated_at: string;
}

export interface ShariahRulingRecord {
  id: number;
  ruling_code: string;
  title: string;
  product_code: string | null;
  contract_type: string;
  ssb_scholar_chair: string;
  aaoifi_ref: string | null;
  nbe_ref: string | null;
  effective_date: string | null;
  status: string;
  ruling_summary: string | null;
  updated_at: string;
}

export interface IfbProductRecord {
  id: number;
  product_code: string;
  name: string;
  contract_type: string;
  ruling_code: string | null;
  cbs_ledger_code: string | null;
  profit_sharing_ratio: string | null;
  per_irr_reserve_policy: string | null;
  security_cleared: boolean;
  status: string;
  owner: string | null;
  updated_at: string;
}

export interface PurificationLedgerRecord {
  id: number;
  entry_code: string;
  source_type: string;
  product_code: string | null;
  amount_etb: number;
  currency: string;
  charity_account: string;
  disbursement_status: string;
  ssb_approval_ref: string | null;
  recorded_date: string | null;
  notes: string | null;
  updated_at: string;
}

export interface GovernanceResolutionRecord {
  id: number;
  resolution_code: string;
  committee_name: string;
  meeting_date: string | null;
  title: string;
  owner: string;
  due_date: string | null;
  status: string;
  decision_summary: string | null;
  updated_at: string;
}

export interface ChangeRequestRecord {
  id: number;
  rfc_code: string;
  title: string;
  change_type: string;
  system_tier: string;
  risk_score: number;
  security_clearance: string;
  shariah_impact_required: boolean;
  shariah_clearance: string;
  shariah_referral_ref?: string | null;
  shariah_referred_to?: string | null;
  shariah_referral_date?: string | null;
  shariah_decision_date?: string | null;
  shariah_referral_notes?: string | null;
  cab_status: string;
  owner: string | null;
  target_date: string | null;
  rollback_plan: string | null;
  pir_notes: string | null;
  updated_at: string;
}

export interface IncidentRecord {
  id: number;
  incident_code: string;
  title: string;
  category: string;
  severity: string;
  occurred_at: string;
  reported_by: string | null;
  owner: string | null;
  status: string;
  root_cause: string | null;
  financial_impact: number;
  non_permissible_amount: number;
  charity_ledger_ref: string | null;
  capa_action: string | null;
  due_date: string | null;
  updated_at: string;
}

export interface IndicatorRecord {
  id: number;
  code: string;
  name: string;
  indicator_type: string;
  domain: string;
  threshold: number;
  current_value: number;
  target_value: number;
  direction: "LOWER_IS_BETTER" | "HIGHER_IS_BETTER";
  unit: string | null;
  owner: string | null;
  status: string;
  breach_status: "GREEN" | "AMBER" | "RED";
  escalation_note: string | null;
  last_measured_at: string;
}

export interface PrivacyProcessingRecord {
  id: number;
  activity_name: string;
  purpose: string | null;
  data_categories: string | null;
  lawful_basis: string | null;
  owner: string | null;
  retention_period: string | null;
  risk_level: string;
  classification: string;
  cross_border_transfer: boolean;
  dpia_status: string;
  status: string;
  last_reviewed_at: string | null;
}

export interface ProgramInitiativeRecord {
  id: number;
  code: string;
  title: string;
  release_phase: string;
  domain: string;
  owner: string | null;
  start_date: string | null;
  target_date: string | null;
  status: string;
  progress: number;
  budget_status: string;
  milestones_notes: string | null;
  updated_at: string;
}

export interface InfraControlRecord {
  id: number;
  domain_id: number;
  domain_code: string;
  control_ref: string;
  title: string;
  pillar: string;
  criticality: string;
  guidance: string | null;
}

export interface InfraAssessmentRecord {
  id: number;
  name: string;
  assessor: string | null;
  assessment_date: string;
  status: string;
}

export interface InfraResponseRecord {
  id: number;
  assessment_id: number;
  control_id: number;
  answer: "YES" | "NO" | "PARTIAL" | "NA" | "UNANSWERED";
  evidence_note: string | null;
  gap: string | null;
  recommendation: string | null;
  owner: string | null;
  target_date: string | null;
  status: string;
}

export interface WorkspaceConfigRecord {
  id: number;
  organization_name: string;
  ifb_operating_model: string;
  default_review_cadence: string;
  risk_appetite_threshold: number;
  overdue_escalation_days: number;
  evidence_freshness_days: number;
  enforce_shariah_launch_gate: boolean;
  updated_by: string;
  updated_at: string;
}

export interface EvidenceRecord {
  id: number;
  entity_type: string;
  entity_id: number;
  original_filename: string;
  content_type: string;
  byte_size: number;
  sha256: string;
  classification: string;
  version_label?: string;
  uploaded_by: string;
  uploaded_at: string;
  data: Buffer;
}

export type GrcRole =
  | "GRC_ADMIN"
  | "INTERNAL_AUDITOR"
  | "IT_RISK_MANAGER"
  | "IS_SECURITY_OFFICER"
  | "COMPLIANCE_OFFICER"
  | "IT_CONTROL_OWNER"
  | "EXECUTIVE_VIEWER";

export interface RolePermissions {
  canViewExecutiveDashboard: boolean;
  canEditAudit: boolean;
  canEditNonAuditGrc: boolean;
  canEditItGrc: boolean;
  canManageUsersAndConfig: boolean;
  editableWorkItemModules: "ALL" | string[];
}

export interface UserAccountRecord {
  id: number;
  username: string;
  displayName: string;
  email: string;
  department: string;
  role: GrcRole;
  passwordHash: string;
  enabled: boolean;
  locked: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface PublicUserAccount {
  id: number;
  username: string;
  displayName: string;
  email: string;
  department: string;
  role: GrcRole;
  enabled: boolean;
  locked: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AuthSession {
  userId: number;
  username: string;
  displayName: string;
  role: GrcRole;
  permissions: RolePermissions;
}

export interface AiGovernanceStoreState {
  rules: AiAupRule[];
  platforms: AiPlatformClassification[];
  attestations: AupAttestationUnit[];
  oversightBodies: AiOversightBody[];
  ethicalPrinciples: EthicalAiPrinciple[];
  raciMatrix: AiRaciRow[];
  approvalGates: AiAccountabilityGate[];
  updatedAt: string;
  updatedBy: string;
}

export type ApprovalEntityType =
  | "CONTROL"
  | "RISK"
  | "POLICY"
  | "MAPPING"
  | "FINDING"
  | "NBE_REQUIREMENT";
export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface ApprovalRequestRecord {
  id: number;
  entity_type: ApprovalEntityType;
  entity_id: number;
  entity_code: string;
  entity_title: string;
  action_summary: string;
  proposed_change: string;
  proposed_payload?: Record<string, unknown> | null;
  synced_to_source?: boolean;
  maker_username: string;
  maker_role: string;
  checker_username: string | null;
  checker_role: string | null;
  checker_comment: string | null;
  status: ApprovalStatus;
  due_date: string | null;
  created_at: string;
  decided_at: string | null;
}

export interface GrcStore {
  nextId: number;
  users: UserAccountRecord[];
  accessTokens: Map<string, { userId: number; username: string; role: GrcRole; expiresAt: number }>;
  refreshSessions: Map<
    string,
    { userId: number; username: string; role: GrcRole; expiresAt: number; revoked: boolean }
  >;
  workItems: WorkItem[];
  followUps: FollowUp[];
  infraDomains: InfraDomain[];
  checklistTemplates: ChecklistTemplate[];
  checklistItems: ChecklistItemRecord[];
  risks: RiskRecord[];
  riskAuditLogs: RiskAuditLogRecord[];
  controlDomains: ControlDomainRecord[];
  controls: ControlRecord[];
  controlLinks: ControlLinkRecord[];
  controlAuditLogs: ControlAuditLogRecord[];
  approvalRequests: ApprovalRequestRecord[];
  grcFrameworks: GrcFrameworkRecord[];
  frameworkMappings: FrameworkControlMappingRecord[];
  findings: FindingRecord[];
  engagements: AuditEngagementRecord[];
  auditUniverse: AuditUniverseEntity[];
  workingPapers: WorkingPaperRecord[];
  nbeChecklistImported: boolean;
  nbeChecklistFilename: string | null;
  nbeChecklistImportedAt: string | null;
  nbeRequirements: NbeRequirementRecord[];
  nbeExamRequests: NbeExamRequestRecord[];
  nbeSubmissions: NbeSubmissionPackRecord[];
  nbeFollowUps: NbeFollowUpRecord[];
  obligations: ObligationRecord[];
  vendors: VendorRecord[];
  policies: PolicyRecord[];
  shariahRulings: ShariahRulingRecord[];
  ifbProducts: IfbProductRecord[];
  purificationLedger: PurificationLedgerRecord[];
  governanceResolutions: GovernanceResolutionRecord[];
  changeRequests: ChangeRequestRecord[];
  incidents: IncidentRecord[];
  indicators: IndicatorRecord[];
  privacyProcessing: PrivacyProcessingRecord[];
  programInitiatives: ProgramInitiativeRecord[];
  infraControls: InfraControlRecord[];
  infraAssessments: InfraAssessmentRecord[];
  infraResponses: InfraResponseRecord[];
  workspaceConfig: WorkspaceConfigRecord;
  evidence: EvidenceRecord[];
  aiGovernanceState: AiGovernanceStoreState;
  itGrc: ItGrcStoreState;
  cyberLandscape: CyberLandscapeState;
  riskFrameworks: RiskFrameworksStoreState;
  integratedGrc: IntegratedGrcStoreState;
  kpiAlerts: KpiAlertsStoreState;
  acknowledgedAlertIds: string[];
}

function createInitialStore(): GrcStore {
  const now = new Date().toISOString();
  const seededControls = buildCatalogControlsSeed();
  const seededFrameworks = GRC_FRAMEWORKS_SEED.map((f) => ({ ...f }));
  const seededMappings = buildInitialMappingsSeed(seededControls, seededFrameworks);
  return {
    nextId: 6000,
    users: [],
    accessTokens: new Map(),
    refreshSessions: new Map(),
    workItems: [],
    followUps: [],
    infraDomains: [
      {
        id: 1,
        code: "NETWORK",
        name: "Data Network",
        description: "Routers, switches, LAN, WAN/MPLS, wireless, voice and load balancing",
        control_count: 3,
      },
      {
        id: 2,
        code: "DR",
        name: "IT Disaster Recovery",
        description: "DR/NDR sites, replication, failover, call trees and recovery procedures",
        control_count: 2,
      },
      {
        id: 3,
        code: "FACILITIES",
        name: "Data Centre Facilities",
        description: "Facility design, power, cooling, fire protection, IBMS and physical security",
        control_count: 2,
      },
      {
        id: 4,
        code: "OPERATIONS",
        name: "Technology Operations",
        description: "Data centre operations, runbooks, change, incident and service reliability",
        control_count: 2,
      },
      {
        id: 5,
        code: "STORAGE",
        name: "Storage & Backup",
        description: "Storage arrays, SAN, backup platforms, capacity and storage recovery",
        control_count: 2,
      },
      {
        id: 6,
        code: "VIRTUALIZATION",
        name: "Virtualization",
        description: "Hypervisor configuration, capacity, connectivity, resilience and tooling",
        control_count: 2,
      },
    ],
    checklistTemplates: [],
    checklistItems: [],
    risks: [],
    controlDomains: CONTROL_DOMAINS_SEED.map((d) => ({ ...d })),
    controls: seededControls,
    controlLinks: [],
    controlAuditLogs: [],
    approvalRequests: [],
    grcFrameworks: seededFrameworks,
    frameworkMappings: seededMappings,
    findings: [],
    engagements: [],
    auditUniverse: [],
    workingPapers: [],
    nbeChecklistImported: false,
    nbeChecklistFilename: null,
    nbeChecklistImportedAt: null,
    nbeRequirements: [],
    nbeExamRequests: [],
    nbeSubmissions: [],
    nbeFollowUps: [],
    obligations: [],
    vendors: [],
    policies: [],
    shariahRulings: [],
    ifbProducts: [],
    purificationLedger: [],
    governanceResolutions: [],
    changeRequests: [],
    incidents: [],
    indicators: [],
    privacyProcessing: [],
    programInitiatives: [],
    infraControls: [
      { id: 1, domain_id: 1, domain_code: "NETWORK", control_ref: "INF-NET-01", title: "Isolated DMZ Segmentation Between Public APIs and IFB Core DB", pillar: "AVAILABILITY", criticality: "CRITICAL", guidance: "Verify firewall ACLs block direct external routing to internal IFB ledger tiers." },
      { id: 2, domain_id: 1, domain_code: "NETWORK", control_ref: "INF-NET-02", title: "Redundant Core Switch & WAN/MPLS Failover Links", pillar: "RELIABILITY", criticality: "CRITICAL", guidance: "Confirm dual-carrier BGP/MPLS paths pass quarterly failover drill." },
      { id: 3, domain_id: 1, domain_code: "NETWORK", control_ref: "INF-NET-03", title: "NetFlow & IDS/IPS Inspection on East-West Data Center Traffic", pillar: "OBSERVABILITY", criticality: "HIGH", guidance: "Ensure SIEM ingests north-south and east-west firewall deny logs continuously." },
      { id: 4, domain_id: 2, domain_code: "DR", control_ref: "INF-DR-01", title: "Active-Passive Core Banking & IFB Ledger Replication (RPO <= 15m)", pillar: "RELIABILITY", criticality: "CRITICAL", guidance: "Validate synchronous/near-sync database log shipping lag remains below RPO." },
      { id: 5, domain_id: 2, domain_code: "DR", control_ref: "INF-DR-02", title: "Semi-Annual Live DR Failover & Call Tree Attestation", pillar: "AVAILABILITY", criticality: "CRITICAL", guidance: "Confirm production workloads cut over to NDR within 2-hour RTO." },
      { id: 6, domain_id: 3, domain_code: "FACILITIES", control_ref: "INF-FAC-01", title: "Dual N+1 UPS, ATS & Diesel Generator Power Autonomy (>= 72 hrs)", pillar: "AVAILABILITY", criticality: "CRITICAL", guidance: "Verify automated transfer switch load test logs and fuel reserve minimums." },
      { id: 7, domain_id: 3, domain_code: "FACILITIES", control_ref: "INF-FAC-02", title: "Biometric Dual-Factor Server Room Access & Environmental IBMS", pillar: "OBSERVABILITY", criticality: "HIGH", guidance: "Review badge access logs and FM-200 fire suppression inspection records." },
      { id: 8, domain_id: 4, domain_code: "OPERATIONS", control_ref: "INF-OPS-01", title: "CAB Pre-Production Change Approval & Rollback Verification", pillar: "RELIABILITY", criticality: "CRITICAL", guidance: "Confirm 100% of production changes carry CAB/ECAB ticket and verified rollback plan." },
      { id: 9, domain_id: 4, domain_code: "OPERATIONS", control_ref: "INF-OPS-02", title: "24/7 NOC/SOC Escalation Runbooks & Batch SLA Monitoring", pillar: "PERFORMANCE", criticality: "HIGH", guidance: "Verify EOD IFB profit distribution batch completion alerts and SLA metrics." },
      { id: 10, domain_id: 5, domain_code: "STORAGE", control_ref: "INF-STR-01", title: "Immutable Air-Gapped Encrypted Backups for IFB Financial Ledgers", pillar: "RELIABILITY", criticality: "CRITICAL", guidance: "Test immutable backup lock policy and quarterly restore integrity checksums." },
      { id: 11, domain_id: 5, domain_code: "STORAGE", control_ref: "INF-STR-02", title: "SAN Storage Multipath & Capacity Headroom Threshold (> 25% free)", pillar: "SCALABILITY", criticality: "HIGH", guidance: "Confirm automated alerts fire before pool utilization crosses 75%." },
      { id: 12, domain_id: 6, domain_code: "VIRTUALIZATION", control_ref: "INF-VRT-01", title: "Hypervisor Hardening, Microsegmentation & Patch Compliance", pillar: "RELIABILITY", criticality: "CRITICAL", guidance: "Verify ESXi/KVM management plane isolation and monthly security patch currency." },
      { id: 13, domain_id: 6, domain_code: "VIRTUALIZATION", control_ref: "INF-VRT-02", title: "N+1 Cluster HA Admission Control & Live Migration Readiness", pillar: "SCALABILITY", criticality: "HIGH", guidance: "Validate compute failover capacity holds under single-host outage simulation." },
    ],
    infraAssessments: [],
    infraResponses: [],
    workspaceConfig: {
      id: 1,
      organization_name: "Hijra Bank · Technology GRC Platform",
      ifb_operating_model: "FULL_FLEDGED_IFB",
      default_review_cadence: "Quarterly",
      risk_appetite_threshold: 12,
      overdue_escalation_days: 7,
      evidence_freshness_days: 90,
      enforce_shariah_launch_gate: true,
      updated_by: "admin",
      updated_at: now,
    },
    evidence: [],
    riskAuditLogs: [],
    aiGovernanceState: {
      rules: AUP_RULES_SEED.map((r) => ({ ...r })),
      platforms: AI_PLATFORM_CLASSIFICATIONS_SEED.map((p) => ({ ...p })),
      attestations: AUP_ATTESTATION_UNITS_SEED.map((a) => ({
        ...a,
        attested: 0,
        trained: 0,
        lastCampaign: "",
      })),
      oversightBodies: AI_OVERSIGHT_BODIES_SEED.map((b) => ({ ...b })),
      ethicalPrinciples: ETHICAL_AI_PRINCIPLES_SEED.map((p) => ({
        ...p,
        requiredSafeguards: [...p.requiredSafeguards],
        linkedControls: [...p.linkedControls],
      })),
      raciMatrix: AI_RACI_MATRIX_SEED.map((r) => ({ ...r, roles: { ...r.roles } })),
      approvalGates: AI_APPROVAL_GATES_SEED.map((g) => ({
        ...g,
        mandatoryArtifacts: [...g.mandatoryArtifacts],
        linkedFindings: [...g.linkedFindings],
      })),
      updatedAt: now,
      updatedBy: "System",
    },
    itGrc: createInitialItGrcState(),
    cyberLandscape: createInitialCyberLandscapeState(),
    riskFrameworks: createInitialRiskFrameworksState(),
    integratedGrc: createInitialIntegratedGrcState(),
    kpiAlerts: createInitialKpiAlertState(),
    acknowledgedAlertIds: [],
  };
}

const globalForStore = globalThis as unknown as { __grcStore?: GrcStore };

export function getStore(): GrcStore {
  if (!globalForStore.__grcStore) {
    globalForStore.__grcStore = createInitialStore();
  } else {
    const s = globalForStore.__grcStore;
    if (!s.users) s.users = [];
    if (!s.riskAuditLogs) s.riskAuditLogs = [];
    if (!s.aiGovernanceState) s.aiGovernanceState = createInitialStore().aiGovernanceState;
    if (!s.itGrc) s.itGrc = createInitialItGrcState();
    if (!s.cyberLandscape) s.cyberLandscape = createInitialCyberLandscapeState();
    if (!s.riskFrameworks) s.riskFrameworks = createInitialRiskFrameworksState();
    if (!s.integratedGrc) s.integratedGrc = createInitialIntegratedGrcState();
    if (!s.kpiAlerts) s.kpiAlerts = createInitialKpiAlertState();
    if (!Array.isArray(s.acknowledgedAlertIds)) s.acknowledgedAlertIds = [];
    if (!s.controlDomains || s.controlDomains.length < 13 || !s.grcFrameworks || s.grcFrameworks.length < 25 || s.controls.length < 119) {
      const fresh = createInitialStore();
      s.controlDomains = fresh.controlDomains;
      s.controls = fresh.controls;
      s.grcFrameworks = fresh.grcFrameworks;
      s.frameworkMappings = fresh.frameworkMappings;
      if (s.nextId < 6000) s.nextId = 6000;
    }
    for (const ctrl of s.controls) {
      if (
        typeof ctrl.risk_weight !== "number" ||
        !Number.isInteger(ctrl.risk_weight) ||
        ctrl.risk_weight < 1 ||
        ctrl.risk_weight > 10
      ) {
        const crit = String(ctrl.criticality || "MEDIUM").toUpperCase();
        ctrl.risk_weight =
          crit === "CRITICAL" ? 9 : crit === "HIGH" ? 7 : crit === "LOW" ? 3 : 5;
      }
    }
    if (!Array.isArray(s.controlLinks)) s.controlLinks = [];
    if (!Array.isArray(s.controlAuditLogs)) s.controlAuditLogs = [];
    if (!Array.isArray(s.approvalRequests)) s.approvalRequests = [];
    if (!Array.isArray(s.obligations)) s.obligations = [];
    if (!Array.isArray(s.vendors)) s.vendors = [];
    if (!Array.isArray(s.policies)) s.policies = [];
    if (!Array.isArray(s.shariahRulings)) s.shariahRulings = [];
    if (!Array.isArray(s.ifbProducts)) s.ifbProducts = [];
    if (!Array.isArray(s.purificationLedger)) s.purificationLedger = [];
    if (!Array.isArray(s.governanceResolutions)) s.governanceResolutions = [];
    if (!Array.isArray(s.changeRequests)) s.changeRequests = [];
    if (!Array.isArray(s.incidents)) s.incidents = [];
    if (!Array.isArray(s.indicators)) s.indicators = [];
    if (!Array.isArray(s.privacyProcessing)) s.privacyProcessing = [];
    if (!Array.isArray(s.programInitiatives)) s.programInitiatives = [];
    if (!Array.isArray(s.infraAssessments)) s.infraAssessments = [];
    if (!Array.isArray(s.infraResponses)) s.infraResponses = [];
    if (!s.infraDomains || !s.infraControls || !s.workspaceConfig) {
      const fresh = createInitialStore();
      if (!s.infraDomains) s.infraDomains = fresh.infraDomains;
      if (!s.infraControls) s.infraControls = fresh.infraControls;
      if (!s.workspaceConfig) s.workspaceConfig = fresh.workspaceConfig;
    }
  }
  syncEnvUsers(globalForStore.__grcStore);
  return globalForStore.__grcStore;
}

export const AUDIT_WORK_ITEM_MODULES = new Set(["internal audit", "nbe audit"]);

export const AUDIT_EVIDENCE_ENTITY_TYPES = new Set([
  "AUDIT_ENGAGEMENT",
  "WORKING_PAPER",
  "CHECKLIST_ITEM",
  "FINDING",
  "FOLLOW_UP",
  "NBE_REQUIREMENT",
  "NBE_FOLLOW_UP",
  "NBE_EXAM_REQUEST",
  "NBE_SUBMISSION_PACK",
]);

export function isAuditWorkItemModule(moduleName: string | null | undefined): boolean {
  return AUDIT_WORK_ITEM_MODULES.has((moduleName || "").trim().toLowerCase());
}

export function isAuditEvidenceEntity(entityType: string | null | undefined): boolean {
  const normalized = (entityType || "").trim().toUpperCase();
  return AUDIT_EVIDENCE_ENTITY_TYPES.has(normalized) || normalized.startsWith("IT_GRC_");
}

export function getRolePermissions(role: GrcRole): RolePermissions {
  if (role === "GRC_ADMIN") {
    return {
      canViewExecutiveDashboard: true,
      canEditAudit: true,
      canEditNonAuditGrc: true,
      canEditItGrc: true,
      canManageUsersAndConfig: true,
      editableWorkItemModules: "ALL",
    };
  }
  if (role === "INTERNAL_AUDITOR") {
    return {
      canViewExecutiveDashboard: true,
      canEditAudit: true,
      canEditNonAuditGrc: false,
      canEditItGrc: true,
      canManageUsersAndConfig: false,
      editableWorkItemModules: ["Internal Audit", "NBE Audit"],
    };
  }
  if (role === "IT_RISK_MANAGER") {
    return {
      canViewExecutiveDashboard: true,
      canEditAudit: false,
      canEditNonAuditGrc: true,
      canEditItGrc: true,
      canManageUsersAndConfig: false,
      editableWorkItemModules: ["Enterprise Risk", "Cybersecurity GRC", "IT Infrastructure Assessment", "Third-Party Risk"],
    };
  }
  if (role === "IS_SECURITY_OFFICER") {
    return {
      canViewExecutiveDashboard: true,
      canEditAudit: false,
      canEditNonAuditGrc: true,
      canEditItGrc: true,
      canManageUsersAndConfig: false,
      editableWorkItemModules: ["Cybersecurity GRC", "Incident & Issue Management", "IT Infrastructure Assessment"],
    };
  }
  if (role === "COMPLIANCE_OFFICER") {
    return {
      canViewExecutiveDashboard: true,
      canEditAudit: false,
      canEditNonAuditGrc: true,
      canEditItGrc: true,
      canManageUsersAndConfig: false,
      editableWorkItemModules: ["Compliance", "Control Management", "Privacy", "Governance"],
    };
  }
  if (role === "IT_CONTROL_OWNER") {
    return {
      canViewExecutiveDashboard: true,
      canEditAudit: false,
      canEditNonAuditGrc: false,
      canEditItGrc: true,
      canManageUsersAndConfig: false,
      editableWorkItemModules: ["Control Management", "IT Infrastructure Assessment"],
    };
  }
  return {
    canViewExecutiveDashboard: true,
    canEditAudit: false,
    canEditNonAuditGrc: false,
    canEditItGrc: false,
    canManageUsersAndConfig: false,
    editableWorkItemModules: [],
  };
}

export function getRoleLabel(role: GrcRole): string {
  switch (role) {
    case "GRC_ADMIN":
      return "GRC Administrator";
    case "INTERNAL_AUDITOR":
      return "Internal Auditor";
    case "IT_RISK_MANAGER":
      return "IT Risk Manager";
    case "IS_SECURITY_OFFICER":
      return "IS Security Officer";
    case "COMPLIANCE_OFFICER":
      return "Compliance Officer";
    case "IT_CONTROL_OWNER":
      return "IT Control Owner";
    default:
      return "Executive Viewer";
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function toPublicUser(u: UserAccountRecord): PublicUserAccount {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    email: u.email,
    department: u.department,
    role: u.role,
    enabled: u.enabled,
    locked: u.locked,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt,
  };
}

function syncEnvUsers(store: GrcStore) {
  const envAdminPass = process.env.GRC_ADMIN_PASSWORD?.trim();
  const envAuditorPass = process.env.GRC_AUDITOR_PASSWORD?.trim();
  const now = new Date().toISOString();

  if (envAdminPass) {
    const existing = store.users.find((u) => u.username.toLowerCase() === "admin");
    if (!existing) {
      store.users.push({
        id: ++store.nextId,
        username: "admin",
        displayName: "GRC System Administrator",
        email: "grc-admin@hijrabank.et",
        department: "Enterprise GRC Administration",
        role: "GRC_ADMIN",
        passwordHash: hashPassword(envAdminPass),
        enabled: true,
        locked: false,
        createdAt: now,
        lastLoginAt: null,
      });
    } else if (!verifyPassword(envAdminPass, existing.passwordHash)) {
      existing.passwordHash = hashPassword(envAdminPass);
      existing.role = "GRC_ADMIN";
      existing.enabled = true;
      existing.locked = false;
    }
  }

  if (envAuditorPass) {
    const existing = store.users.find((u) => u.username.toLowerCase() === "auditor");
    if (!existing) {
      store.users.push({
        id: ++store.nextId,
        username: "auditor",
        displayName: "Senior Internal Auditor",
        email: "internal-audit@hijrabank.et",
        department: "Internal Audit",
        role: "INTERNAL_AUDITOR",
        passwordHash: hashPassword(envAuditorPass),
        enabled: true,
        locked: false,
        createdAt: now,
        lastLoginAt: null,
      });
    } else if (!verifyPassword(envAuditorPass, existing.passwordHash)) {
      existing.passwordHash = hashPassword(envAuditorPass);
    }
  }
}

export function isSetupRequired(): boolean {
  const store = getStore();
  if (process.env.GRC_ADMIN_PASSWORD?.trim()) return false;
  return store.users.length === 0;
}

export function bootstrapWorkspaceAccounts(input: {
  adminUsername: string;
  adminPassword: string;
  adminDisplayName?: string;
  auditorUsername?: string;
  auditorPassword?: string;
  auditorDisplayName?: string;
}): { admin: UserAccountRecord; auditor?: UserAccountRecord } {
  const store = getStore();
  if (store.users.length > 0 || process.env.GRC_ADMIN_PASSWORD?.trim()) {
    throw new Error("Workspace security is already initialized");
  }
  const now = new Date().toISOString();
  const cleanAdminUser = input.adminUsername.trim();
  const admin: UserAccountRecord = {
    id: nextId(),
    username: cleanAdminUser,
    displayName: input.adminDisplayName?.trim() || "GRC Administrator",
    email: `${cleanAdminUser.toLowerCase()}@hijrabank.et`,
    department: "Enterprise GRC Administration",
    role: "GRC_ADMIN",
    passwordHash: hashPassword(input.adminPassword),
    enabled: true,
    locked: false,
    createdAt: now,
    lastLoginAt: now,
  };
  store.users.push(admin);

  let auditor: UserAccountRecord | undefined;
  const cleanAuditorUser = input.auditorUsername?.trim();
  if (cleanAuditorUser && input.auditorPassword) {
    if (cleanAuditorUser.toLowerCase() !== cleanAdminUser.toLowerCase()) {
      auditor = {
        id: nextId(),
        username: cleanAuditorUser,
        displayName: input.auditorDisplayName?.trim() || "Internal Auditor",
        email: `${cleanAuditorUser.toLowerCase()}@hijrabank.et`,
        department: "Internal Audit",
        role: "INTERNAL_AUDITOR",
        passwordHash: hashPassword(input.auditorPassword),
        enabled: true,
        locked: false,
        createdAt: now,
        lastLoginAt: null,
      };
      store.users.push(auditor);
    }
  }

  return { admin, auditor };
}

export function authenticateUserCredentials(
  username: string,
  password: string
): { ok: true; user: UserAccountRecord } | { ok: false; status: number; message: string } {
  const store = getStore();
  const clean = username.trim().toLowerCase();
  const user = store.users.find((u) => u.username.trim().toLowerCase() === clean);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { ok: false, status: 401, message: "Invalid username or password" };
  }
  if (!user.enabled) {
    return { ok: false, status: 403, message: "Account is disabled by GRC Administrator" };
  }
  if (user.locked) {
    return { ok: false, status: 403, message: "Account is locked. Contact GRC Administrator." };
  }
  user.lastLoginAt = new Date().toISOString();
  return { ok: true, user };
}

export function formatRiskScoreLabel(likelihood: number | null, impact: number | null): string {
  const l = Math.min(5, Math.max(1, Math.round(likelihood ?? 3)));
  const i = Math.min(5, Math.max(1, Math.round(impact ?? 3)));
  const score = l * i;
  const band = score >= 17 ? "Critical" : score >= 10 ? "High" : score >= 5 ? "Moderate" : "Low";
  return `L${l}×I${i} (${score} · ${band})`;
}

export function resolveAuditActorRole(
  entry: Pick<RiskAuditLogRecord, "changed_by" | "actor_role">
): GrcRole {
  if (entry.actor_role) return entry.actor_role;
  const store = getStore();
  const matched = store.users.find(
    (u) => u.username.toLowerCase() === (entry.changed_by || "").trim().toLowerCase()
  );
  if (matched) return matched.role;
  if (/audit|auditor/i.test(entry.changed_by || "")) return "INTERNAL_AUDITOR";
  return "GRC_ADMIN";
}

export function appendRiskAuditLog(entry: Omit<RiskAuditLogRecord, "id" | "created_at">): RiskAuditLogRecord {
  const store = getStore();
  const record: RiskAuditLogRecord = {
    id: nextId(),
    created_at: new Date().toISOString(),
    ...entry,
    actor_role: entry.actor_role || resolveAuditActorRole({ changed_by: entry.changed_by }),
  };
  store.riskAuditLogs.unshift(record);
  return record;
}

export function issueTokens(user: UserAccountRecord) {
  const store = getStore();
  const accessToken = crypto.randomBytes(32).toString("base64url");
  const refreshToken = crypto.randomBytes(48).toString("base64url");
  const now = Date.now();
  store.accessTokens.set(accessToken, {
    userId: user.id,
    username: user.username,
    role: user.role,
    expiresAt: now + 60 * 60 * 1000,
  });
  store.refreshSessions.set(refreshToken, {
    userId: user.id,
    username: user.username,
    role: user.role,
    expiresAt: now + 7 * 24 * 60 * 60 * 1000,
    revoked: false,
  });
  return {
    accessToken,
    refreshToken,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    permissions: getRolePermissions(user.role),
  };
}

export const AUTH_COOKIE_NAME = "grc360_access";

export function extractBearerOrCookieToken(req: NextRequest): {
  token: string;
  viaCookie: boolean;
} {
  const header = req.headers.get("authorization") || "";
  if (header.startsWith("Bearer ")) {
    return { token: header.slice(7).trim(), viaCookie: false };
  }
  const cookieToken = req.cookies.get(AUTH_COOKIE_NAME)?.value?.trim() || "";
  return { token: cookieToken, viaCookie: Boolean(cookieToken) };
}

export function isCrossOriginCookieRequest(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  const rawHost = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  const host = rawHost.split(",")[0]?.trim().toLowerCase() || "";
  if (!origin || !host) return false;
  try {
    const originUrl = new URL(origin);
    const originHost = originUrl.host.toLowerCase();
    if (originHost === host) return false;
    // Nginx sets `X-Forwarded-Host $host` (without port), so local proxy requests on :8080 arrive with `127.0.0.1` or `localhost`
    const isLoopbackHost =
      !host.includes(":") && (host === "127.0.0.1" || host === "localhost" || host === "[::1]");
    if (isLoopbackHost && originUrl.hostname.toLowerCase() === host) {
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

export function authenticateSession(req: NextRequest): AuthSession | NextResponse {
  const { token, viaCookie } = extractBearerOrCookieToken(req);
  if (!token) {
    return NextResponse.json(
      { error: "unauthorized", message: "Authentication required" },
      { status: 401 }
    );
  }
  if (
    viaCookie &&
    !["GET", "HEAD", "OPTIONS"].includes(req.method.toUpperCase()) &&
    isCrossOriginCookieRequest(req)
  ) {
    return NextResponse.json(
      { error: "forbidden", message: "Cross-origin state-changing request rejected" },
      { status: 403 }
    );
  }
  const store = getStore();
  const session = store.accessTokens.get(token);
  if (!session || session.expiresAt < Date.now()) {
    return NextResponse.json(
      { error: "unauthorized", message: "Invalid or expired token" },
      { status: 401 }
    );
  }
  const user = store.users.find((u) => u.id === session.userId);
  if (!user || !user.enabled || user.locked) {
    store.accessTokens.delete(token);
    return NextResponse.json(
      { error: "unauthorized", message: "Account disabled, locked, or missing" },
      { status: 401 }
    );
  }
  return {
    userId: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    permissions: getRolePermissions(user.role),
  };
}

export function authenticate(req: NextRequest): string | NextResponse {
  const session = authenticateSession(req);
  if (session instanceof NextResponse) return session;
  return session.username;
}

export function requireRoles(
  req: NextRequest,
  allowedRoles: GrcRole[],
  deniedMessage?: string
): AuthSession | NextResponse {
  const session = authenticateSession(req);
  if (session instanceof NextResponse) return session;
  if (!allowedRoles.includes(session.role)) {
    return NextResponse.json(
      {
        error: "forbidden",
        message:
          deniedMessage ||
          `Access denied for role ${getRoleLabel(session.role)}. Required role: ${allowedRoles.join(" or ")}.`,
      },
      { status: 403 }
    );
  }
  return session;
}

export function nextId(): number {
  const store = getStore();
  store.nextId += 1;
  return store.nextId;
}

export function parseXlsxChecklist(buffer: Buffer): {
  rows: Array<{ ref: string | null; question: string; expectedEvidence: string | null; controlId: number | null }>;
  rejected: number;
} {
  const entries = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 <= buffer.length) {
    if (buffer.readUInt32LE(offset) !== 0x04034b50) break;
    const method = buffer.readUInt16LE(offset + 8);
    const compSize = buffer.readUInt32LE(offset + 18);
    const nameLen = buffer.readUInt16LE(offset + 26);
    const extraLen = buffer.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    const fileName = buffer.subarray(nameStart, nameStart + nameLen).toString("utf8");
    const compressed = buffer.subarray(dataStart, dataStart + compSize);
    let content: Buffer | null = null;
    try {
      if (method === 0) content = compressed;
      else if (method === 8) content = zlib.inflateRawSync(compressed);
    } catch {
      content = null;
    }
    if (content) entries.set(fileName, content);
    offset = dataStart + compSize;
  }

  const sharedStrings: string[] = [];
  const sstBuf = entries.get("xl/sharedStrings.xml");
  if (sstBuf) {
    const sstXml = sstBuf.toString("utf8");
    const siMatches = sstXml.match(/<si>[\s\S]*?<\/si>/g) || [];
    for (const si of siMatches) {
      const tMatches = si.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || [];
      const text = tMatches
        .map((t) => t.replace(/<[^>]+>/g, ""))
        .join("")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");
      sharedStrings.push(text);
    }
  }

  const sheetBuf =
    entries.get("xl/worksheets/sheet1.xml") ||
    Array.from(entries.entries()).find(([k]) => k.startsWith("xl/worksheets/sheet"))?.[1];
  if (!sheetBuf) {
    return { rows: [], rejected: 0 };
  }

  const sheetXml = sheetBuf.toString("utf8");
  const rowMatches = sheetXml.match(/<row\b[^>]*>[\s\S]*?<\/row>/g) || [];
  const store = getStore();
  const parsedRows: Array<{
    ref: string | null;
    question: string;
    expectedEvidence: string | null;
    controlId: number | null;
  }> = [];
  let rejected = 0;

  rowMatches.forEach((rowXml, idx) => {
    if (idx === 0) return; // header row
    const cols: string[] = ["", "", "", ""];
    const cellMatches = rowXml.match(/<c\b[^>]*>[\s\S]*?<\/c>/g) || [];
    for (const cellXml of cellMatches) {
      const refMatch = cellXml.match(/\br="([A-Z]+)\d+"/);
      const colLetters = refMatch?.[1] || "";
      const colIdx =
        colLetters === "A" ? 0 : colLetters === "B" ? 1 : colLetters === "C" ? 2 : colLetters === "D" ? 3 : -1;
      if (colIdx < 0) continue;
      const typeMatch = cellXml.match(/\bt="([^"]+)"/);
      const cellType = typeMatch?.[1] || "";
      const vMatch = cellXml.match(/<v>([\s\S]*?)<\/v>/);
      const isMatch = cellXml.match(/<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>[\s\S]*?<\/is>/);
      let val = "";
      if (cellType === "s" && vMatch) {
        val = sharedStrings[Number(vMatch[1])] ?? "";
      } else if (isMatch) {
        val = isMatch[1];
      } else if (vMatch) {
        val = vMatch[1];
      }
      cols[colIdx] = val.trim();
    }
    const [ref, question, expectedEvidence, control] = cols;
    if (!question) {
      if (ref || expectedEvidence) rejected += 1;
      return;
    }
    let controlId: number | null = null;
    if (control) {
      const candidate = Number(control);
      if (Number.isInteger(candidate) && store.controls.some((c) => c.id === candidate)) {
        controlId = candidate;
      } else {
        rejected += 1;
      }
    }
    parsedRows.push({
      ref: ref || null,
      question,
      expectedEvidence: expectedEvidence || null,
      controlId,
    });
  });

  return { rows: parsedRows, rejected };
}

export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  const clean = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else if (ch !== "\r") {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((v) => v.length > 0)) rows.push(row);
  }
  return rows;
}

export function parseSpreadsheetRows(filename: string, buffer: Buffer): string[][] {
  if (filename.toLowerCase().endsWith(".csv")) {
    return parseCsvRows(buffer.toString("utf8"));
  }

  const entries = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 <= buffer.length) {
    if (buffer.readUInt32LE(offset) !== 0x04034b50) break;
    const method = buffer.readUInt16LE(offset + 8);
    const compSize = buffer.readUInt32LE(offset + 18);
    const nameLen = buffer.readUInt16LE(offset + 26);
    const extraLen = buffer.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    const fileName = buffer.subarray(nameStart, nameStart + nameLen).toString("utf8");
    const compressed = buffer.subarray(dataStart, dataStart + compSize);
    let content: Buffer | null = null;
    try {
      if (method === 0) content = compressed;
      else if (method === 8) content = zlib.inflateRawSync(compressed);
    } catch {
      content = null;
    }
    if (content) entries.set(fileName, content);
    offset = dataStart + compSize;
  }

  const sharedStrings: string[] = [];
  const sstBuf = entries.get("xl/sharedStrings.xml");
  if (sstBuf) {
    const sstXml = sstBuf.toString("utf8");
    const siMatches = sstXml.match(/<si>[\s\S]*?<\/si>/g) || [];
    for (const si of siMatches) {
      const tMatches = si.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || [];
      const text = tMatches
        .map((t) => t.replace(/<[^>]+>/g, ""))
        .join("")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");
      sharedStrings.push(text);
    }
  }

  const sheetBuf =
    entries.get("xl/worksheets/sheet1.xml") ||
    Array.from(entries.entries()).find(([k]) => k.startsWith("xl/worksheets/sheet"))?.[1];
  if (!sheetBuf) return [];

  const colIndexFromLetters = (letters: string): number => {
    let idx = 0;
    for (let i = 0; i < letters.length; i += 1) {
      idx = idx * 26 + (letters.charCodeAt(i) - 64);
    }
    return idx - 1;
  };

  const sheetXml = sheetBuf.toString("utf8");
  const rowMatches = sheetXml.match(/<row\b[^>]*>[\s\S]*?<\/row>/g) || [];
  const rows: string[][] = [];

  for (const rowXml of rowMatches) {
    const cols: string[] = [];
    const cellMatches = rowXml.match(/<c\b[^>]*>[\s\S]*?<\/c>/g) || [];
    for (const cellXml of cellMatches) {
      const refMatch = cellXml.match(/\br="([A-Z]+)\d+"/);
      const colLetters = refMatch?.[1] || "";
      if (!colLetters) continue;
      const colIdx = colIndexFromLetters(colLetters);
      if (colIdx < 0 || colIdx > 25) continue;
      const typeMatch = cellXml.match(/\bt="([^"]+)"/);
      const cellType = typeMatch?.[1] || "";
      const vMatch = cellXml.match(/<v>([\s\S]*?)<\/v>/);
      const isMatch = cellXml.match(/<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>[\s\S]*?<\/is>/);
      let val = "";
      if (cellType === "s" && vMatch) {
        val = sharedStrings[Number(vMatch[1])] ?? "";
      } else if (isMatch) {
        val = isMatch[1];
      } else if (vMatch) {
        val = vMatch[1];
      }
      cols[colIdx] = val.trim();
    }
    if (cols.some((c) => Boolean(c))) {
      rows.push(cols.map((c) => c || ""));
    }
  }
  return rows;
}

export function computeBreachStatus(
  currentValue: number,
  threshold: number,
  direction: string | null | undefined
): "GREEN" | "AMBER" | "RED" {
  const dir = (direction || "LOWER_IS_BETTER").toUpperCase();
  if (dir === "HIGHER_IS_BETTER") {
    if (currentValue < threshold * 0.9) return "RED";
    if (currentValue < threshold) return "AMBER";
    return "GREEN";
  }
  if (threshold <= 0) {
    return currentValue > 0 ? "RED" : "GREEN";
  }
  if (currentValue > threshold) return "RED";
  if (currentValue >= threshold * 0.5) return "AMBER";
  return "GREEN";
}
