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
  AI_IS_AUDIT_CHECKLIST_ITEMS,
  AI_IS_AUDIT_DOSSIER,
  AI_IS_AUDIT_FINDINGS,
} from "./is-audit-ai-seed";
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
  active: boolean;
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
  effective_date: string | null;
  owner: string | null;
  status: string;
}

export interface VendorRecord {
  id: number;
  vendor_code: string;
  name: string;
  service_category: string | null;
  criticality: string | null;
  owner: string | null;
  status: string;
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

export type GrcRole = "GRC_ADMIN" | "INTERNAL_AUDITOR" | "EXECUTIVE_VIEWER";

export interface RolePermissions {
  canViewExecutiveDashboard: boolean;
  canEditAudit: boolean;
  canEditNonAuditGrc: boolean;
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

interface GrcStore {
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
  evidence: EvidenceRecord[];
  aiGovernanceState: AiGovernanceStoreState;
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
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
    workItems: [
      {
        id: 1,
        module: "Internal Audit",
        title: "Q4 Core Banking Access Review",
        description: "Validate privileged user access recertification across core banking systems.",
        status: "IN_PROGRESS",
        priority: "HIGH",
        owner: "Internal Audit Team",
        dueDate: "2026-12-30",
        createdAt: now,
      },
      {
        id: 2,
        module: "IT Infrastructure Assessment",
        title: "Import Bank-Approved 371-Control Catalogue",
        description: "Import and map approved infrastructure controls across the six assessment domains.",
        status: "OPEN",
        priority: "CRITICAL",
        owner: "IT Assurance Lead",
        dueDate: "2026-12-22",
        createdAt: now,
      },
      {
        id: 3,
        module: "Enterprise Risk",
        title: "Update Cyber Resilience Residual Risk Scores",
        description: "Review inherent and residual risk ratings following DR failover drill.",
        status: "OPEN",
        priority: "HIGH",
        owner: "Enterprise Risk Manager",
        dueDate: "2027-01-10",
        createdAt: now,
      },
      {
        id: 4,
        module: "Compliance",
        title: "Regulatory Reporting Attestation",
        description: "Confirm Q4 regulatory reporting deadlines and supporting evidence.",
        status: "CLOSED",
        priority: "MEDIUM",
        owner: "Compliance Officer",
        dueDate: "2026-12-05",
        createdAt: now,
      },
      {
        id: 5,
        module: "Control Management",
        title: "MFA Enforcement Control Testing",
        description: "Sample test administrative accounts for hardware-backed MFA enforcement.",
        status: "CLOSED",
        priority: "MEDIUM",
        owner: "Identity Governance",
        dueDate: "2026-12-01",
        createdAt: now,
      },
      {
        id: 6,
        module: "Third-Party Risk",
        title: "Payment Switch Vendor Annual Due Diligence",
        description: "Collect SOC 2 Type II report and business continuity test evidence.",
        status: "IN_PROGRESS",
        priority: "MEDIUM",
        owner: "Vendor Risk Team",
        dueDate: "2027-01-15",
        createdAt: now,
      },
      {
        id: 7,
        module: "Cybersecurity GRC",
        title: "Privileged Session Recording Coverage Audit",
        description: "Verify jump-host session logging across production database clusters.",
        status: "OPEN",
        priority: "HIGH",
        owner: "Internal Audit Team",
        dueDate: "2027-01-08",
        createdAt: now,
      },
      {
        id: 8,
        module: "Privacy",
        title: "Customer Data Retention Schedule Review",
        description: "Confirm annual archival and purge thresholds for inactive accounts.",
        status: "CLOSED",
        priority: "LOW",
        owner: "Compliance Officer",
        dueDate: "2026-11-28",
        createdAt: now,
      },
      {
        id: 9,
        module: "Internal Audit",
        title: "AI Usage, Awareness and Readiness IS Audit Assessment Control (FY 2026/2027)",
        description:
          "RBIA evaluation of AI governance, acceptable use, employee awareness, data protection, third-party AI providers, and ISO/IEC 42001:2023 alignment.",
        status: "IN_PROGRESS",
        priority: "HIGH",
        owner: "IS Audit Team · Internal Audit",
        dueDate: "2026-12-31",
        createdAt: now,
      },
    ],
    followUps: [
      {
        id: 1,
        findingId: 1,
        actionCode: "FUP-2026-001",
        actionTitle: "Automate dormant account disablement after 30 days",
        actionDescription: "Implement scheduled IAM deprovisioning job for inactive privileged accounts.",
        actionOwner: "IAM Operations",
        ownerEmail: null,
        dueDate: "2026-12-28",
        status: "OPEN",
        managementResponse: "Script under UAT validation.",
        verificationStatus: "PENDING",
        reminderEnabled: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 2,
        findingId: 1,
        actionCode: "FUP-2026-002",
        actionTitle: "Document DR call tree validation evidence",
        actionDescription: "Retain sign-off records for quarterly disaster recovery communication tests.",
        actionOwner: "IT Operations",
        ownerEmail: null,
        dueDate: "2026-12-10",
        status: "VERIFIED",
        managementResponse: "Signed test log uploaded.",
        verificationStatus: "VERIFIED",
        reminderEnabled: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 3,
        findingId: 6,
        actionCode: "FUP-2026-003",
        actionTitle: "Approve & operationalize Bank AI Governance Framework & RACI",
        actionDescription:
          "Establish Board/Executive AI Governance Framework, oversight reporting lines, and cross-functional responsibilities (ISO/IEC 42001 Clause 5.2 & 5.3).",
        actionOwner: "IS Security Division / CIO",
        ownerEmail: null,
        dueDate: "2027-02-28",
        status: "OPEN",
        managementResponse: "Draft AI Governance Charter initiated.",
        verificationStatus: "PENDING",
        reminderEnabled: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 4,
        findingId: 9,
        actionCode: "FUP-2026-004",
        actionTitle: "Issue AI Acceptable-Use Policy & public AI data submission prohibition",
        actionDescription:
          "Publish AI Acceptable-Use Policy defining permitted/restricted/prohibited activities and prohibit submitting confidential banking/customer data to unauthorized AI tools.",
        actionOwner: "IS Security Division / Data Protection Officer",
        ownerEmail: null,
        dueDate: "2027-02-15",
        status: "OPEN",
        managementResponse: "DLP web-egress controls and staff advisory in preparation.",
        verificationStatus: "PENDING",
        reminderEnabled: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    infraDomains: [
      {
        id: 1,
        code: "NETWORK",
        name: "Data Network",
        description: "Routers, switches, LAN, WAN/MPLS, wireless, voice and load balancing",
        control_count: 0,
      },
      {
        id: 2,
        code: "DR",
        name: "IT Disaster Recovery",
        description: "DR/NDR sites, replication, failover, call trees and recovery procedures",
        control_count: 0,
      },
      {
        id: 3,
        code: "FACILITIES",
        name: "Data Centre Facilities",
        description: "Facility design, power, cooling, fire protection, IBMS and physical security",
        control_count: 0,
      },
      {
        id: 4,
        code: "OPERATIONS",
        name: "Technology Operations",
        description: "Data centre operations, runbooks, change, incident and service reliability",
        control_count: 0,
      },
      {
        id: 5,
        code: "STORAGE",
        name: "Storage & Backup",
        description: "Storage arrays, SAN, backup platforms, capacity and storage recovery",
        control_count: 0,
      },
      {
        id: 6,
        code: "VIRTUALIZATION",
        name: "Virtualization",
        description: "Hypervisor configuration, capacity, connectivity, resilience and tooling",
        control_count: 0,
      },
    ],
    checklistTemplates: [
      {
        id: 1,
        name: "Core Banking IT General Controls Checklist",
        source_filename: "core-banking-itgc-q4.xlsx",
        created_by: "Internal Audit Team",
        created_at: "2026-11-18T09:15:00.000Z",
        item_count: 5,
        status: "COMPLETED",
        engagement_id: 1,
        completed_at: "2026-12-04T16:30:00.000Z",
        reviewed_by: "Chief Audit Executive",
      },
      {
        id: 2,
        name: "Privileged Access & IAM Assurance Checklist",
        source_filename: "iam-privileged-access-q4.xlsx",
        created_by: "Internal Audit Team",
        created_at: "2026-11-22T11:00:00.000Z",
        item_count: 4,
        status: "COMPLETED",
        engagement_id: 1,
        completed_at: "2026-12-09T14:20:00.000Z",
        reviewed_by: "Audit Manager",
      },
      {
        id: 3,
        name: "AI Usage, Awareness and Readiness IS Audit Control Checklist",
        source_filename: "ai-usage-awareness-readiness-is-audit-2026.xlsx",
        created_by: "IS Audit Team",
        created_at: "2026-11-28T10:00:00.000Z",
        item_count: AI_IS_AUDIT_CHECKLIST_ITEMS.length,
        status: "COMPLETED",
        engagement_id: 6,
        completed_at: "2026-12-10T16:45:00.000Z",
        reviewed_by: "IS Audit Team · Internal Audit Department",
      },
    ],
    checklistItems: [
      {
        id: 1,
        template_id: 1,
        item_ref: "ITGC-01",
        question: "Are production database changes approved via change management tickets prior to deployment?",
        expected_evidence: "Change advisory board approval logs and deployment tickets",
        control_id: 1,
        sort_order: 0,
        result: "PASS",
        auditor_comment: "All 25 sampled production changes carried dual sign-off.",
        tested_by: "Senior IT Auditor",
        tested_at: "2026-12-02T10:15:00.000Z",
      },
      {
        id: 2,
        template_id: 1,
        item_ref: "ITGC-02",
        question: "Are daily core banking backups encrypted and tested for restoration quarterly?",
        expected_evidence: "Backup encryption verification and Q4 restore drill report",
        control_id: 1,
        sort_order: 1,
        result: "PASS",
        auditor_comment: "Restore test completed within 2h15m against 4h RTO.",
        tested_by: "Senior IT Auditor",
        tested_at: "2026-12-03T09:40:00.000Z",
      },
      {
        id: 3,
        template_id: 1,
        item_ref: "ITGC-03",
        question: "Are failed batch job alerts escalated and resolved within SLA?",
        expected_evidence: "Incident tickets and batch scheduler alert logs",
        control_id: null,
        sort_order: 2,
        result: "PASS",
        auditor_comment: "Incident logs confirm resolution within 30-minute SLA.",
        tested_by: "Senior IT Auditor",
        tested_at: "2026-12-03T15:10:00.000Z",
      },
      {
        id: 4,
        template_id: 1,
        item_ref: "ITGC-04",
        question: "Is developer access segregated from production deployment privileges?",
        expected_evidence: "CI/CD role matrix and production server access list",
        control_id: 1,
        sort_order: 3,
        result: "FAIL",
        auditor_comment: "Two legacy deployment accounts retained direct write privileges.",
        tested_by: "Senior IT Auditor",
        tested_at: "2026-12-04T11:20:00.000Z",
      },
      {
        id: 5,
        template_id: 1,
        item_ref: "ITGC-05",
        question: "Are security patches applied to critical servers within 30 days of release?",
        expected_evidence: "Vulnerability scan report and patch compliance export",
        control_id: null,
        sort_order: 4,
        result: "PASS",
        auditor_comment: "98.6% patch compliance confirmed across core tier.",
        tested_by: "Senior IT Auditor",
        tested_at: "2026-12-04T15:50:00.000Z",
      },
      {
        id: 6,
        template_id: 2,
        item_ref: "IAM-01",
        question: "Are dormant service and user accounts disabled automatically after 30 days of inactivity?",
        expected_evidence: "IAM inactivity policy and disabled accounts extract",
        control_id: 1,
        sort_order: 0,
        result: "FAIL",
        auditor_comment: "Three non-interactive service accounts remained active past 30 days.",
        tested_by: "Lead Auditor",
        tested_at: "2026-12-07T10:05:00.000Z",
      },
      {
        id: 7,
        template_id: 2,
        item_ref: "IAM-02",
        question: "Is hardware-backed MFA enforced for all administrative console sessions?",
        expected_evidence: "IdP MFA policy configuration and admin login logs",
        control_id: 1,
        sort_order: 1,
        result: "PASS",
        auditor_comment: "100% of sampled privileged logins verified with FIDO2 MFA.",
        tested_by: "Lead Auditor",
        tested_at: "2026-12-08T11:30:00.000Z",
      },
      {
        id: 8,
        template_id: 2,
        item_ref: "IAM-03",
        question: "Are quarterly privileged access recertifications signed off by system owners?",
        expected_evidence: "Signed Q4 access recertification campaign report",
        control_id: 1,
        sort_order: 2,
        result: "PASS",
        auditor_comment: "All 14 system owners completed sign-off before deadline.",
        tested_by: "Lead Auditor",
        tested_at: "2026-12-08T16:45:00.000Z",
      },
      {
        id: 9,
        template_id: 2,
        item_ref: "IAM-04",
        question: "Are emergency break-glass credentials vaulted and audited after every use?",
        expected_evidence: "PAM vault audit log and break-glass review tickets",
        control_id: null,
        sort_order: 3,
        result: "PASS",
        auditor_comment: "Zero unapproved retrievals observed during Q4.",
        tested_by: "Lead Auditor",
        tested_at: "2026-12-09T13:15:00.000Z",
      },
      ...AI_IS_AUDIT_CHECKLIST_ITEMS.map((item, idx) => ({
        id: 10 + idx,
        template_id: 3,
        item_ref: item.itemRef,
        question: item.question,
        expected_evidence: item.expectedEvidence,
        control_id: null,
        sort_order: idx,
        result: item.result,
        auditor_comment: item.auditorComment,
        tested_by: "IS Audit Team",
        tested_at: "2026-12-09T15:30:00.000Z",
      })),
    ],
    risks: [
      {
        id: 1,
        risk_code: "RSK-001",
        title: "Unauthorized Privileged Access",
        category: "Operational",
        description: "Risk of misuse or compromise of privileged administrative credentials.",
        owner: "CISO",
        inherent_likelihood: 4,
        inherent_impact: 5,
        residual_likelihood: 2,
        residual_impact: 4,
        treatment: "MITIGATE",
        status: "OPEN",
        remediation_owner: "IAM Operations Lead",
        remediation_target_date: "2027-01-15",
        remediation_milestones: [
          {
            id: 901,
            title: "Enforce FIDO2 hardware MFA for all privileged admin consoles",
            task_owner: "IAM Operations Lead",
            target_date: "2026-12-10",
            status: "COMPLETED",
            completed_at: daysAgoIso(4),
          },
          {
            id: 902,
            title: "Automate 30-day inactive service account disablement job",
            task_owner: "Identity Engineering",
            target_date: "2026-12-28",
            status: "IN_PROGRESS",
            completed_at: null,
          },
          {
            id: 903,
            title: "Complete Q1 privileged entitlement recertification sign-off",
            task_owner: "IAM Operations Lead",
            target_date: "2027-01-15",
            status: "PENDING",
            completed_at: null,
          },
        ],
        created_at: now,
      },
      {
        id: 2,
        risk_code: "RSK-002",
        title: "Core Banking Failover Delay",
        category: "Operational",
        description: "Risk of exceeding RTO during regional data centre disruption.",
        owner: "Head of IT Infrastructure",
        inherent_likelihood: 3,
        inherent_impact: 5,
        residual_likelihood: 2,
        residual_impact: 4,
        treatment: "MITIGATE",
        status: "OPEN",
        remediation_owner: "DR & Resilience Architect",
        remediation_target_date: "2027-01-31",
        remediation_milestones: [
          {
            id: 904,
            title: "Validate synchronous database replication lag below 5s",
            task_owner: "Database Engineering",
            target_date: "2026-12-20",
            status: "COMPLETED",
            completed_at: daysAgoIso(2),
          },
          {
            id: 905,
            title: "Run unannounced core banking DR failover drill within 2h RTO",
            task_owner: "DR & Resilience Architect",
            target_date: "2027-01-31",
            status: "IN_PROGRESS",
            completed_at: null,
          },
        ],
        created_at: now,
      },
      {
        id: 3,
        risk_code: "RSK-003",
        title: "Ransomware Disruption on Payment Switch",
        category: "Operational",
        description: "Potential encryption or service outage affecting real-time card and switch clearing.",
        owner: "Chief Information Officer",
        inherent_likelihood: 5,
        inherent_impact: 5,
        residual_likelihood: 3,
        residual_impact: 4,
        treatment: "MITIGATE",
        status: "OPEN",
        remediation_owner: "SOC & Endpoint Lead",
        remediation_target_date: "2027-01-20",
        remediation_milestones: [
          {
            id: 906,
            title: "Isolate payment switch VLANs with zero-trust microsegmentation",
            task_owner: "Network Security Team",
            target_date: "2026-12-22",
            status: "IN_PROGRESS",
            completed_at: null,
          },
          {
            id: 907,
            title: "Verify immutable air-gapped snapshot recovery for switch ledger",
            task_owner: "Storage & Backup Lead",
            target_date: "2027-01-20",
            status: "PENDING",
            completed_at: null,
          },
        ],
        created_at: daysAgoIso(12),
      },
      {
        id: 4,
        risk_code: "RSK-004",
        title: "NBE Directive Reporting Delay",
        category: "Compliance",
        description: "Risk of late or incomplete periodic regulatory returns to the central bank.",
        owner: "Chief Compliance Officer",
        inherent_likelihood: 3,
        inherent_impact: 4,
        residual_likelihood: 2,
        residual_impact: 3,
        treatment: "MITIGATE",
        status: "OPEN",
        remediation_owner: "Regulatory Reporting Lead",
        remediation_target_date: "2027-01-10",
        remediation_milestones: [
          {
            id: 908,
            title: "Automate T-5 calendar alerts for all NBE monthly returns",
            task_owner: "Regulatory Reporting Lead",
            target_date: "2026-12-18",
            status: "COMPLETED",
            completed_at: daysAgoIso(1),
          },
          {
            id: 909,
            title: "Implement maker-checker pre-submission reconciliation sheet",
            task_owner: "Financial Control Team",
            target_date: "2027-01-10",
            status: "IN_PROGRESS",
            completed_at: null,
          },
        ],
        created_at: daysAgoIso(19),
      },
      {
        id: 5,
        risk_code: "RSK-005",
        title: "Third-Party Cloud Subprocessor Concentration",
        category: "Strategic",
        description: "Over-reliance on a single hosting vendor for digital onboarding and API gateway workloads.",
        owner: "Vendor Risk Manager",
        inherent_likelihood: 4,
        inherent_impact: 3,
        residual_likelihood: 3,
        residual_impact: 3,
        treatment: "TRANSFER",
        status: "OPEN",
        remediation_owner: "Cloud Governance Lead",
        remediation_target_date: "2027-02-28",
        remediation_milestones: [
          {
            id: 910,
            title: "Document fourth-party subprocessor dependency map and SLA exit clauses",
            task_owner: "Vendor Risk Manager",
            target_date: "2027-01-15",
            status: "IN_PROGRESS",
            completed_at: null,
          },
          {
            id: 911,
            title: "Validate secondary region container portability runbook",
            task_owner: "Cloud Governance Lead",
            target_date: "2027-02-28",
            status: "PENDING",
            completed_at: null,
          },
        ],
        created_at: daysAgoIso(25),
      },
      {
        id: 6,
        risk_code: "RSK-006",
        title: "Intraday Liquidity Buffer Compression",
        category: "Financial",
        description: "Unexpected settlement outflows tightening intraday clearing liquidity ratios.",
        owner: "Head of Treasury",
        inherent_likelihood: 2,
        inherent_impact: 4,
        residual_likelihood: 2,
        residual_impact: 3,
        treatment: "MITIGATE",
        status: "MONITORING",
        remediation_owner: "Treasury Liquidity Desk",
        remediation_target_date: "2027-01-12",
        remediation_milestones: [
          {
            id: 912,
            title: "Deploy real-time clearing buffer threshold alerts at 110% floor",
            task_owner: "Treasury Liquidity Desk",
            target_date: "2026-12-05",
            status: "COMPLETED",
            completed_at: daysAgoIso(8),
          },
        ],
        created_at: daysAgoIso(32),
      },
      {
        id: 7,
        risk_code: "RSK-007",
        title: "Manual Branch Cash Reconciliation Variance",
        category: "Financial",
        description: "Minor end-of-day cash balancing discrepancies caused by manual branch ledger entry.",
        owner: "Retail Branch Operations",
        inherent_likelihood: 3,
        inherent_impact: 2,
        residual_likelihood: 2,
        residual_impact: 2,
        treatment: "MITIGATE",
        status: "OPEN",
        remediation_owner: "Branch Controls Supervisor",
        remediation_target_date: "2027-01-25",
        remediation_milestones: [
          {
            id: 913,
            title: "Roll out standardized dual-custody cash count template to all branches",
            task_owner: "Branch Controls Supervisor",
            target_date: "2027-01-25",
            status: "IN_PROGRESS",
            completed_at: null,
          },
        ],
        created_at: daysAgoIso(40),
      },
      {
        id: 8,
        risk_code: "RSK-008",
        title: "Legacy Marketing Archive Format Obsolescence",
        category: "Compliance",
        description: "Low-impact archival records stored on legacy optical media prior to cloud migration.",
        owner: "Records Manager",
        inherent_likelihood: 2,
        inherent_impact: 1,
        residual_likelihood: 1,
        residual_impact: 1,
        treatment: "ACCEPT",
        status: "CLOSED",
        remediation_owner: "Records Manager",
        remediation_target_date: "2026-11-30",
        remediation_milestones: [
          {
            id: 914,
            title: "Decommission optical media archive after retention check",
            task_owner: "Records Manager",
            target_date: "2026-11-25",
            status: "COMPLETED",
            completed_at: daysAgoIso(20),
          },
        ],
        created_at: daysAgoIso(55),
      },
    ],
    controlDomains: CONTROL_DOMAINS_SEED.map((d) => ({ ...d })),
    controls: seededControls,
    grcFrameworks: seededFrameworks,
    frameworkMappings: seededMappings,
    findings: [
      {
        id: 1,
        finding_code: "FND-2026-01",
        title: "Delayed deprovisioning of dormant service accounts",
        description: "Three non-interactive accounts remained active beyond 30 days.",
        severity: "HIGH",
        root_cause: "Manual offboarding handoff",
        recommendation: "Enforce automated 30-day inactivity lock.",
        engagement_id: 1,
        status: "OPEN",
        owner: "IAM Operations",
        created_at: daysAgoIso(18),
        due_date: "2026-12-28",
        management_response: "Automated deprovisioning job under UAT validation.",
        action_plan: "Deploy scheduled IAM inactivity job and enforce manager alert.",
        escalated: false,
        verification_status: "PENDING",
        verified_by: null,
        reopen_reason: null,
      },
      {
        id: 2,
        finding_code: "FND-2026-02",
        title: "Segregation of duties gap on legacy deployment accounts",
        description: "Two legacy pipeline service accounts retain direct write access to production runtime hosts.",
        severity: "CRITICAL",
        root_cause: "Legacy CI/CD role migration incomplete",
        recommendation: "Migrate deployments to ephemeral OIDC runners and revoke static write credentials.",
        engagement_id: 1,
        status: "IN_PROGRESS",
        owner: "Platform Engineering",
        created_at: daysAgoIso(47),
        due_date: "2026-12-01",
        management_response: "OIDC runner migration at 70% completion across core tier.",
        action_plan: "Decommission static SSH keys and enable Ephemeral Runner policy.",
        escalated: true,
        verification_status: "PENDING",
        verified_by: null,
        reopen_reason: null,
      },
      {
        id: 3,
        finding_code: "FND-2026-03",
        title: "Incomplete quarterly DR call tree sign-off archival",
        description: "DR communication test logs were stored locally rather than in the central evidence repository.",
        severity: "MEDIUM",
        root_cause: "Absence of centralized archival step in runbook",
        recommendation: "Update DR runbook to mandate upload of signed test logs within 48 hours.",
        engagement_id: 1,
        status: "VERIFIED",
        owner: "IT Operations",
        created_at: daysAgoIso(74),
        due_date: "2026-12-10",
        management_response: "Signed DR call tree log uploaded and runbook revised.",
        action_plan: "Centralize DR evidence retention in GRC repository.",
        escalated: false,
        verification_status: "VERIFIED",
        verified_by: "Chief Audit Executive",
        reopen_reason: null,
      },
      {
        id: 4,
        finding_code: "FND-2026-04",
        title: "Treasury FX limit override approvals missing secondary audit trail",
        description: "Exception limit overrides in the treasury module lacked dual timestamp verification logs.",
        severity: "HIGH",
        root_cause: "Workflow notification bypass during emergency window",
        recommendation: "Enforce mandatory dual-approval workflow and immutable audit log capture.",
        engagement_id: 2,
        status: "OPEN",
        owner: "Treasury Operations",
        created_at: daysAgoIso(104),
        due_date: "2026-11-15",
        management_response: "Change request submitted to core treasury vendor.",
        action_plan: "Activate dual-control threshold lock for all FX limit overrides.",
        escalated: true,
        verification_status: "PENDING",
        verified_by: null,
        reopen_reason: null,
      },
      {
        id: 5,
        finding_code: "FND-2026-05",
        title: "Branch cash vault dual-custody log formatting inconsistency",
        description: "Two regional branches used legacy paper registers instead of the standardized sign-off sheet.",
        severity: "LOW",
        root_cause: "Delayed branch rollout of updated vault template",
        recommendation: "Distribute standardized register and confirm compliance during spot checks.",
        engagement_id: 3,
        status: "SUBMITTED_FOR_VERIFICATION",
        owner: "Branch Operations",
        created_at: daysAgoIso(24),
        due_date: "2026-12-20",
        management_response: "Updated vault registers deployed to all regional branches.",
        action_plan: "Collect signed confirmation from all branch managers.",
        escalated: false,
        verification_status: "SUBMITTED",
        verified_by: null,
        reopen_reason: null,
      },
      ...AI_IS_AUDIT_FINDINGS.map((item, idx) => ({
        id: 6 + idx,
        finding_code: item.findingCode,
        title: item.title,
        description: item.findingStatement,
        severity: item.severity,
        root_cause: item.rootCause,
        recommendation: item.recommendation,
        engagement_id: 6,
        status: "OPEN",
        owner: item.owner,
        created_at: daysAgoIso(10),
        due_date: item.dueDate,
        criteria: `${item.criteria} | NBE Standards: ${item.nbeRequirements.join("; ")}`,
        iso_42001_clauses: item.iso42001Clauses,
        nbe_requirements: item.nbeRequirements,
        iso_27001_refs: item.iso27001Refs,
        linked_control_refs: item.linkedControlRefs,
        threat: item.threat,
        vulnerability: item.vulnerability,
        impact: item.impact,
        management_response: item.managementResponse,
        action_plan: item.actionPlan,
        escalated: false,
        verification_status: "PENDING" as const,
        verified_by: null,
        reopen_reason: null,
      })),
    ],
    engagements: [
      {
        id: 1,
        audit_code: "AUD-2026-Q4",
        title: "Core Banking & IT General Controls Audit",
        audit_type: "IT Audit",
        entity_name: "Core Banking Platform",
        risk_rating: "HIGH",
        scope: "Access management, change control, and backup operations",
        objectives: "Assess design and operating effectiveness of ITGCs supporting core banking ledgers.",
        audit_program: "1. Privileged IAM walkthrough\n2. Change management ticket sampling (25 changes)\n3. Quarterly backup restore verification",
        lead_auditor: "Chief Audit Executive",
        start_date: "2026-10-01",
        end_date: "2026-12-31",
        status: "IN_PROGRESS",
        overall_rating: "NEEDS_IMPROVEMENT",
        updated_at: now,
      },
      {
        id: 2,
        audit_code: "AUD-2026-Q3",
        title: "Retail Lending Operation Audit",
        audit_type: "Operational Audit",
        entity_name: "Retail Lending Operations",
        risk_rating: "HIGH",
        scope: "Credit origination, collateral valuation, and limit exception approvals",
        objectives: "Verify credit underwriting controls and regulatory exposure limits.",
        audit_program: "1. Loan file walkthrough\n2. Credit committee approval sampling\n3. Collateral lien verification",
        lead_auditor: "Senior Audit Manager",
        start_date: "2026-07-01",
        end_date: "2026-09-30",
        status: "COMPLETED",
        overall_rating: "SATISFACTORY",
        updated_at: daysAgoIso(14),
      },
      {
        id: 3,
        audit_code: "AUD-2026-Q2",
        title: "Digital Banking & Payment Switch Audit",
        audit_type: "Cyber & IT Audit",
        entity_name: "Digital Channels & Switch",
        risk_rating: "CRITICAL",
        scope: "Mobile banking APIs, payment switch reconciliation, and session controls",
        objectives: "Evaluate authentication resilience, fraud monitoring, and reconciliation integrity.",
        audit_program: "1. API gateway security review\n2. Payment switch settlement sampling\n3. Incident escalation walkthrough",
        lead_auditor: "Lead IT Auditor",
        start_date: "2026-04-01",
        end_date: "2026-06-30",
        status: "COMPLETED",
        overall_rating: "SATISFACTORY",
        updated_at: daysAgoIso(45),
      },
      {
        id: 4,
        audit_code: "AUD-2027-01",
        title: "Treasury Operations & Liquidity Audit",
        audit_type: "Financial & Compliance Audit",
        entity_name: "Treasury Operations",
        risk_rating: "CRITICAL",
        scope: "FX dealing limits, ALM reporting, and Nostro reconciliation",
        objectives: "Assess compliance with NBE liquidity reserve directives and counterparty limit controls.",
        audit_program: "1. Dealing room walkthrough\n2. FX override exception testing\n3. Nostro break aging review",
        lead_auditor: "Principal Financial Auditor",
        start_date: "2027-01-15",
        end_date: "2027-03-15",
        status: "PLANNED",
        overall_rating: "UNRATED",
        updated_at: now,
      },
      {
        id: 5,
        audit_code: "AUD-2027-02",
        title: "AML / CFT Transaction Monitoring Audit",
        audit_type: "Compliance Audit",
        entity_name: "Financial Crime Compliance",
        risk_rating: "HIGH",
        scope: "Sanctions screening, CTR/STR alert tuning, and KYC periodic review",
        objectives: "Evaluate alert disposition timeliness and regulatory reporting completeness.",
        audit_program: "1. Rule threshold calibration review\n2. STR filing timeliness sample\n3. High-risk KYC refresh testing",
        lead_auditor: "Compliance Audit Lead",
        start_date: "2027-02-01",
        end_date: "2027-04-10",
        status: "PLANNED",
        overall_rating: "UNRATED",
        updated_at: now,
      },
      {
        id: 6,
        audit_code: AI_IS_AUDIT_DOSSIER.assessmentCode,
        title: AI_IS_AUDIT_DOSSIER.title,
        audit_type: "IS Audit (RBIA)",
        entity_name: "AI Usage, Governance & Readiness",
        risk_rating: "HIGH",
        scope:
          "AI governance & oversight, AI application inventory, acceptable-use policy, application review & approval, employee awareness, confidential data protection, third-party AI providers, AI risk assessment, human oversight, adoption readiness, post-implementation monitoring, business continuity, and NBE / ISO/IEC 42001:2023 / 27001 / 27002 alignment.",
        objectives: AI_IS_AUDIT_DOSSIER.objectiveIntro,
        audit_program:
          "1. AI Governance, Policy & Roles Review (ISO/IEC 42001 Clauses 5.2 & 5.3)\n2. AI Application Inventory & Public AI Tool Usage Assessment (Annex A.4 & A.9)\n3. Employee AI Awareness, Data Protection & DLP Review (Clauses 7.2, 7.3 & Annex A.7)\n4. Third-Party AI Provider, Risk Methodology & Adoption Readiness Evaluation (Clauses 4.1, 6.1, 6.2, 8.1–8.3 & Annex A.10)",
        lead_auditor: "IS Audit Team · Internal Audit",
        start_date: "2026-11-01",
        end_date: "2026-12-31",
        status: "REPORTING",
        overall_rating: "NEEDS_IMPROVEMENT",
        updated_at: now,
      },
    ],
    auditUniverse: [
      {
        id: 1,
        entity_code: "UNI-01",
        name: "Core Banking Platform",
        business_unit: "Information Technology",
        risk_rating: "CRITICAL",
        inherent_score: 20,
        last_audit_date: "2026-10-01",
        audit_frequency: "Annual",
        coverage_status: "IN_PROGRESS",
        owner: "CIO",
      },
      {
        id: 2,
        entity_code: "UNI-02",
        name: "Treasury Operations",
        business_unit: "Treasury & Markets",
        risk_rating: "CRITICAL",
        inherent_score: 22,
        last_audit_date: "2025-11-12",
        audit_frequency: "Annual",
        coverage_status: "DUE",
        owner: "Head of Treasury",
      },
      {
        id: 3,
        entity_code: "UNI-03",
        name: "Digital Channels & Switch",
        business_unit: "Digital Banking",
        risk_rating: "CRITICAL",
        inherent_score: 19,
        last_audit_date: "2026-06-30",
        audit_frequency: "Annual",
        coverage_status: "COVERED",
        owner: "Head of Digital Banking",
      },
      {
        id: 4,
        entity_code: "UNI-04",
        name: "Retail Lending Operations",
        business_unit: "Retail & Credit",
        risk_rating: "HIGH",
        inherent_score: 16,
        last_audit_date: "2026-09-30",
        audit_frequency: "Annual",
        coverage_status: "COVERED",
        owner: "Chief Credit Officer",
      },
      {
        id: 5,
        entity_code: "UNI-05",
        name: "Financial Crime Compliance",
        business_unit: "Compliance & AML",
        risk_rating: "HIGH",
        inherent_score: 18,
        last_audit_date: "2025-10-20",
        audit_frequency: "Annual",
        coverage_status: "DUE",
        owner: "MLRO",
      },
      {
        id: 6,
        entity_code: "UNI-06",
        name: "Branch Cash & Vault Operations",
        business_unit: "Branch Banking",
        risk_rating: "MEDIUM",
        inherent_score: 12,
        last_audit_date: "2026-08-15",
        audit_frequency: "18 Months",
        coverage_status: "COVERED",
        owner: "Head of Branch Network",
      },
      {
        id: 7,
        entity_code: "UNI-07",
        name: "Vendor & Outsourcing Governance",
        business_unit: "Procurement & Risk",
        risk_rating: "MEDIUM",
        inherent_score: 11,
        last_audit_date: null,
        audit_frequency: "Biennial",
        coverage_status: "UNAUDITED",
        owner: "Vendor Risk Manager",
      },
      {
        id: 8,
        entity_code: "UNI-08",
        name: "AI Usage, Governance & Readiness",
        business_unit: "Information Technology & IS Security",
        risk_rating: "HIGH",
        inherent_score: 16,
        last_audit_date: "2026-11-30",
        audit_frequency: "Annual",
        coverage_status: "IN_PROGRESS",
        owner: "IS Security Division / CIO",
      },
    ],
    workingPapers: [
      {
        id: 1,
        engagement_id: 1,
        wp_code: "WP-2026-01",
        title: "Core Banking Privileged IAM Walkthrough",
        procedure_type: "WALKTHROUGH",
        sample_size: "End-to-end process",
        testing_summary: "Walked through onboarding, quarterly recertification, and offboarding handoffs with IAM team. Identified manual service account handoff gap.",
        reviewer_notes: "Well documented; ensure Finding FND-2026-01 cross-references ticket sample.",
        status: "APPROVED",
        prepared_by: "Senior IT Auditor",
        reviewed_by: "Chief Audit Executive",
        updated_at: daysAgoIso(6),
      },
      {
        id: 2,
        engagement_id: 1,
        wp_code: "WP-2026-02",
        title: "Production Change Management Ticket Sampling",
        procedure_type: "SAMPLING",
        sample_size: "25 of 142 changes",
        testing_summary: "Selected 25 production changes across Q4. All 25 changes carried CAB approval and post-implementation verification.",
        reviewer_notes: "Pending final attachment of Q4 emergency change log.",
        status: "IN_REVIEW",
        prepared_by: "Senior IT Auditor",
        reviewed_by: null,
        updated_at: daysAgoIso(2),
      },
      {
        id: 3,
        engagement_id: 6,
        wp_code: "WP-2026-AI-01",
        title: "AI Governance, Acceptable-Use & ISO/IEC 42001:2023 Gap Walkthrough",
        procedure_type: "WALKTHROUGH",
        sample_size: "All 12 AI Control Areas",
        testing_summary:
          "Evaluated governance charters, acceptable-use policies, application approval workflows, and third-party AI vendor criteria with IS Security Division and responsible units against ISO/IEC 42001:2023, ISO/IEC 27001/27002, and NBE requirements.",
        reviewer_notes:
          "Preliminary IS Audit report compiled; 9 High and 1 Medium findings validated for management response.",
        status: "APPROVED",
        prepared_by: "IS Audit Team",
        reviewed_by: "Chief Audit Executive",
        updated_at: daysAgoIso(3),
      },
      {
        id: 4,
        engagement_id: 6,
        wp_code: "WP-2026-AI-02",
        title: "Employee AI Awareness Survey & Public AI Data Protection Review",
        procedure_type: "CONTROL_TEST",
        sample_size: "Nov–Dec 2026 Bank-wide Assessment",
        testing_summary:
          "Assessed employee understanding of responsible AI usage, output verification, public AI platform usage, and confidential banking/customer data submission safeguards.",
        reviewer_notes:
          "Supports Findings FND-2026-AI-03, FND-2026-AI-06, and FND-2026-AI-07.",
        status: "IN_REVIEW",
        prepared_by: "IS Audit Team",
        reviewed_by: null,
        updated_at: daysAgoIso(1),
      },
    ],
    nbeChecklistImported: false,
    nbeChecklistFilename: null,
    nbeChecklistImportedAt: null,
    nbeRequirements: [],
    nbeExamRequests: [],
    nbeSubmissions: [],
    nbeFollowUps: [
      {
        id: 1,
        observation_ref: "NBE-OBS-2026-01",
        requirement_ref: "NBE/RISK/2024 Art. 14",
        title: "Automate dormant privileged account suspension across core banking",
        action_owner: "IAM Operations",
        due_date: "2026-12-28",
        milestones: "1. Script UAT sign-off (Dec 18)\n2. Production scheduler cutover (Dec 24)\n3. Verification extract (Dec 28)",
        management_response: "Deprovisioning script is under UAT validation with IAM Operations.",
        reminder_schedule: "Weekly on Mondays",
        reminder_enabled: true,
        escalated: false,
        escalation_note: "",
        status: "IN_PROGRESS",
        verification_notes: "",
        verified_by: null,
        reopen_reason: "",
        created_at: daysAgoIso(12),
        updated_at: daysAgoIso(2),
      },
      {
        id: 2,
        observation_ref: "NBE-OBS-2026-02",
        requirement_ref: "NBE/BCM/2023 Sec. 6",
        title: "Submit quarterly DR call tree validation sign-off evidence",
        action_owner: "IT Operations",
        due_date: "2026-12-10",
        milestones: "1. Conduct Q4 call tree drill\n2. Upload signed attestation pack",
        management_response: "Signed Q4 DR communication test log uploaded to evidence register.",
        reminder_schedule: "Disabled on closure",
        reminder_enabled: false,
        escalated: false,
        escalation_note: "",
        status: "VERIFIED",
        verification_notes: "Independently verified signed drill log and participant roster.",
        verified_by: "Chief Audit Executive",
        reopen_reason: "",
        created_at: daysAgoIso(35),
        updated_at: daysAgoIso(5),
      },
    ],
    obligations: [
      {
        id: 1,
        reference_code: "NBE-RISK-01",
        title: "Annual IT Risk & Business Continuity Review",
        source: "Banking Supervision Directive",
        effective_date: "2026-01-01",
        owner: "Compliance Officer",
        status: "COMPLIANT",
      },
    ],
    vendors: [
      {
        id: 1,
        vendor_code: "VND-001",
        name: "National Payment Switch Provider",
        service_category: "Payment Infrastructure",
        criticality: "CRITICAL",
        owner: "Vendor Risk Manager",
        status: "ACTIVE",
      },
    ],
    evidence: [],
    riskAuditLogs: [
      {
        id: 1,
        risk_id: 1,
        risk_code: "RSK-001",
        risk_title: "Unauthorized Privileged Access",
        event_type: "SCORE_CHANGE",
        field_label: "Residual Risk Score",
        old_value: "L3×I5 (15 · High)",
        new_value: "L2×I4 (8 · Moderate)",
        changed_by: "CISO",
        actor_role: "GRC_ADMIN",
        reason: "FIDO2 MFA and privileged session recording enforced across core tier",
        created_at: daysAgoIso(3),
      },
      {
        id: 2,
        risk_id: 3,
        risk_code: "RSK-003",
        risk_title: "Ransomware Disruption on Payment Switch",
        event_type: "SCORE_CHANGE",
        field_label: "Inherent Risk Score",
        old_value: "L4×I5 (20 · Critical)",
        new_value: "L5×I5 (25 · Critical)",
        changed_by: "Enterprise Risk Manager",
        actor_role: "GRC_ADMIN",
        reason: "Elevated sector ransomware threat advisory for real-time clearing networks",
        created_at: daysAgoIso(6),
      },
      {
        id: 3,
        risk_id: 2,
        risk_code: "RSK-002",
        risk_title: "Core Banking Failover Delay",
        event_type: "OWNER_CHANGE",
        field_label: "Risk Owner",
        old_value: "IT Operations",
        new_value: "Head of IT Infrastructure",
        changed_by: "Chief Audit Executive",
        actor_role: "INTERNAL_AUDITOR",
        reason: "Audit recommendation aligned DR resilience accountability under Infrastructure leadership",
        created_at: daysAgoIso(9),
      },
      {
        id: 7,
        risk_id: 4,
        risk_code: "RSK-004",
        risk_title: "NBE Directive Reporting Delay",
        event_type: "REMEDIATION_UPDATE",
        field_label: "Audit Challenge Note",
        old_value: "Manual reporting check",
        new_value: "Automated NBE sign-off gate verified",
        changed_by: "Senior Internal Auditor",
        actor_role: "INTERNAL_AUDITOR",
        reason: "Internal Audit follow-up review tagged remediation evidence for Q4 NBE cycle",
        created_at: daysAgoIso(11),
      },
      {
        id: 4,
        risk_id: 6,
        risk_code: "RSK-006",
        risk_title: "Intraday Liquidity Buffer Compression",
        event_type: "STATUS_CHANGE",
        field_label: "Mitigation Status",
        old_value: "OPEN",
        new_value: "MONITORING",
        changed_by: "Head of Treasury",
        actor_role: "GRC_ADMIN",
        reason: "Automated intraday buffer alerts deployed; monitoring over Q4",
        created_at: daysAgoIso(14),
      },
      {
        id: 5,
        risk_id: 5,
        risk_code: "RSK-005",
        risk_title: "Third-Party Cloud Subprocessor Concentration",
        event_type: "OWNER_CHANGE",
        field_label: "Risk Owner",
        old_value: "IT Procurement",
        new_value: "Vendor Risk Manager",
        changed_by: "Chief Compliance Officer",
        actor_role: "GRC_ADMIN",
        reason: "Transferred oversight to Third-Party Risk Management function",
        created_at: daysAgoIso(18),
      },
      {
        id: 6,
        risk_id: 8,
        risk_code: "RSK-008",
        risk_title: "Legacy Marketing Archive Format Obsolescence",
        event_type: "STATUS_CHANGE",
        field_label: "Mitigation Status",
        old_value: "OPEN",
        new_value: "CLOSED",
        changed_by: "Records Manager",
        actor_role: "GRC_ADMIN",
        reason: "Risk accepted and legacy optical archive decommissioned",
        created_at: daysAgoIso(22),
      },
    ],
    aiGovernanceState: {
      rules: AUP_RULES_SEED.map((r) => ({ ...r })),
      platforms: AI_PLATFORM_CLASSIFICATIONS_SEED.map((p) => ({ ...p })),
      attestations: AUP_ATTESTATION_UNITS_SEED.map((a) => ({ ...a })),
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
      updatedBy: "IS Audit Seed",
    },
  };
}

const globalForStore = globalThis as unknown as { __grcStore?: GrcStore };

export function getStore(): GrcStore {
  if (!globalForStore.__grcStore) {
    globalForStore.__grcStore = createInitialStore();
  } else {
    const s = globalForStore.__grcStore;
    if (!s.users) {
      s.users = [];
    }
    if (!s.riskAuditLogs) {
      s.riskAuditLogs = createInitialStore().riskAuditLogs;
    }
    if (!s.aiGovernanceState) {
      s.aiGovernanceState = createInitialStore().aiGovernanceState;
    }
    if (!s.controlDomains || s.controlDomains.length < 13 || !s.grcFrameworks || s.controls.length < 104) {
      const fresh = createInitialStore();
      s.controlDomains = fresh.controlDomains;
      s.controls = fresh.controls;
      s.grcFrameworks = fresh.grcFrameworks;
      s.frameworkMappings = fresh.frameworkMappings;
      if (s.nextId < 6000) s.nextId = 6000;
    }
    if (!s.engagements.some((e) => e.audit_code === AI_IS_AUDIT_DOSSIER.assessmentCode)) {
      const fresh = createInitialStore();
      const aiEng = fresh.engagements.find((e) => e.audit_code === AI_IS_AUDIT_DOSSIER.assessmentCode);
      if (aiEng) s.engagements.push(aiEng);
      const aiUni = fresh.auditUniverse.find((u) => u.entity_code === "UNI-08");
      if (aiUni && !s.auditUniverse.some((u) => u.entity_code === "UNI-08")) {
        s.auditUniverse.push(aiUni);
      }
      const aiTmpl = fresh.checklistTemplates.find((t) => t.engagement_id === 6);
      if (aiTmpl && !s.checklistTemplates.some((t) => t.id === aiTmpl.id)) {
        s.checklistTemplates.push(aiTmpl);
        for (const ci of fresh.checklistItems.filter((c) => c.template_id === aiTmpl.id)) {
          if (!s.checklistItems.some((existing) => existing.id === ci.id)) {
            s.checklistItems.push(ci);
          }
        }
      }
      for (const wp of fresh.workingPapers.filter((w) => w.engagement_id === 6)) {
        if (!s.workingPapers.some((existing) => existing.wp_code === wp.wp_code)) {
          s.workingPapers.push(wp);
        }
      }
      for (const f of fresh.findings.filter((x) => x.engagement_id === 6)) {
        if (!s.findings.some((existing) => existing.finding_code === f.finding_code)) {
          s.findings.push(f);
        }
      }
    }
    const aiEngId =
      s.engagements.find((e) => e.audit_code === AI_IS_AUDIT_DOSSIER.assessmentCode)?.id ?? 6;
    let maxFindingId = s.findings.reduce((m, f) => Math.max(m, f.id), 0);
    for (const seed of AI_IS_AUDIT_FINDINGS) {
      const combinedCriteria = `${seed.criteria} | NBE Standards: ${seed.nbeRequirements.join("; ")}`;
      const existing = s.findings.find((f) => f.finding_code === seed.findingCode);
      if (!existing) {
        maxFindingId += 1;
        s.findings.push({
          id: maxFindingId,
          finding_code: seed.findingCode,
          title: seed.title,
          description: seed.findingStatement,
          severity: seed.severity,
          root_cause: seed.rootCause,
          recommendation: seed.recommendation,
          engagement_id: aiEngId,
          status: "OPEN",
          owner: seed.owner,
          created_at: daysAgoIso(10),
          due_date: seed.dueDate,
          criteria: combinedCriteria,
          iso_42001_clauses: seed.iso42001Clauses,
          nbe_requirements: seed.nbeRequirements,
          iso_27001_refs: seed.iso27001Refs,
          linked_control_refs: seed.linkedControlRefs,
          threat: seed.threat,
          vulnerability: seed.vulnerability,
          impact: seed.impact,
          management_response: seed.managementResponse,
          action_plan: seed.actionPlan,
          escalated: false,
          verification_status: "PENDING",
          verified_by: null,
          reopen_reason: null,
        });
        if (s.nextId <= maxFindingId) s.nextId = maxFindingId + 1;
      } else {
        if (!existing.nbe_requirements || existing.nbe_requirements.length === 0) {
          existing.nbe_requirements = seed.nbeRequirements;
        }
        if (!existing.iso_42001_clauses || existing.iso_42001_clauses.length === 0) {
          existing.iso_42001_clauses = seed.iso42001Clauses;
        }
        if (!existing.iso_27001_refs || existing.iso_27001_refs.length === 0) {
          existing.iso_27001_refs = seed.iso27001Refs;
        }
        if (!existing.linked_control_refs || existing.linked_control_refs.length === 0) {
          existing.linked_control_refs = seed.linkedControlRefs;
        }
        if (!existing.criteria || !existing.criteria.includes("NBE Standards:")) {
          existing.criteria = combinedCriteria;
        }
        if (!existing.threat) existing.threat = seed.threat;
        if (!existing.vulnerability) existing.vulnerability = seed.vulnerability;
        if (!existing.impact) existing.impact = seed.impact;
      }
    }
    const aiTmpl = s.checklistTemplates.find(
      (t) => t.engagement_id === 6 || t.name.includes("AI Usage, Awareness and Readiness")
    );
    if (aiTmpl) {
      let maxItemId = s.checklistItems.reduce((m, c) => Math.max(m, c.id), 0);
      for (let idx = 0; idx < AI_IS_AUDIT_CHECKLIST_ITEMS.length; idx++) {
        const seedItem = AI_IS_AUDIT_CHECKLIST_ITEMS[idx];
        const exists = s.checklistItems.some(
          (ci) => ci.template_id === aiTmpl.id && ci.item_ref === seedItem.itemRef
        );
        if (!exists) {
          maxItemId += 1;
          s.checklistItems.push({
            id: maxItemId,
            template_id: aiTmpl.id,
            item_ref: seedItem.itemRef,
            question: seedItem.question,
            expected_evidence: seedItem.expectedEvidence,
            control_id: null,
            sort_order: idx,
            result: seedItem.result,
            auditor_comment: seedItem.auditorComment,
            tested_by: seedItem.result === "PENDING" ? null : "IS Audit Team",
            tested_at: seedItem.result === "PENDING" ? null : "2026-12-18T09:00:00.000Z",
          });
          if (s.nextId <= maxItemId) s.nextId = maxItemId + 1;
        }
      }
      aiTmpl.item_count = s.checklistItems.filter((ci) => ci.template_id === aiTmpl.id).length;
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
  return AUDIT_EVIDENCE_ENTITY_TYPES.has((entityType || "").trim().toUpperCase());
}

export function getRolePermissions(role: GrcRole): RolePermissions {
  if (role === "GRC_ADMIN") {
    return {
      canViewExecutiveDashboard: true,
      canEditAudit: true,
      canEditNonAuditGrc: true,
      canManageUsersAndConfig: true,
      editableWorkItemModules: "ALL",
    };
  }
  if (role === "INTERNAL_AUDITOR") {
    return {
      canViewExecutiveDashboard: true,
      canEditAudit: true,
      canEditNonAuditGrc: false,
      canManageUsersAndConfig: false,
      editableWorkItemModules: ["Internal Audit", "NBE Audit"],
    };
  }
  return {
    canViewExecutiveDashboard: true,
    canEditAudit: false,
    canEditNonAuditGrc: false,
    canManageUsersAndConfig: false,
    editableWorkItemModules: [],
  };
}

export function getRoleLabel(role: GrcRole): string {
  if (role === "GRC_ADMIN") return "GRC Administrator";
  if (role === "INTERNAL_AUDITOR") return "Internal Auditor";
  return "Executive Viewer";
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

export function authenticateSession(req: NextRequest): AuthSession | NextResponse {
  const { token, viaCookie } = extractBearerOrCookieToken(req);
  if (!token) {
    return NextResponse.json(
      { error: "unauthorized", message: "Authentication required" },
      { status: 401 }
    );
  }
  if (viaCookie && !["GET", "HEAD", "OPTIONS"].includes(req.method.toUpperCase())) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
    if (origin && host) {
      try {
        if (new URL(origin).host !== host) {
          return NextResponse.json(
            { error: "forbidden", message: "Cross-origin state-changing request rejected" },
            { status: 403 }
          );
        }
      } catch {
        return NextResponse.json(
          { error: "forbidden", message: "Invalid request origin" },
          { status: 403 }
        );
      }
    }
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
