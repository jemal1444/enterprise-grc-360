import crypto from "node:crypto";
import zlib from "node:zlib";
import { NextRequest, NextResponse } from "next/server";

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
  created_at: string;
}

export interface ControlRecord {
  id: number;
  control_code: string;
  title: string;
  domain: string;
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

interface GrcStore {
  nextId: number;
  accessTokens: Map<string, { username: string; expiresAt: number }>;
  refreshSessions: Map<string, { username: string; expiresAt: number; revoked: boolean }>;
  workItems: WorkItem[];
  followUps: FollowUp[];
  infraDomains: InfraDomain[];
  checklistTemplates: ChecklistTemplate[];
  checklistItems: ChecklistItemRecord[];
  risks: RiskRecord[];
  controls: ControlRecord[];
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
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function createInitialStore(): GrcStore {
  const now = new Date().toISOString();
  return {
    nextId: 100,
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
        created_at: daysAgoIso(55),
      },
    ],
    controls: [
      {
        id: 1,
        control_code: "CTL-IAM-01",
        title: "Quarterly Privileged Access Recertification",
        domain: "Access Control",
        description: "Managers review and certify all privileged entitlements quarterly.",
        owner: "IAM Team",
        criticality: "HIGH",
        active: true,
      },
    ],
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
  };
}

const globalForStore = globalThis as unknown as { __grcStore?: GrcStore };

export function getStore(): GrcStore {
  if (!globalForStore.__grcStore) {
    globalForStore.__grcStore = createInitialStore();
  }
  return globalForStore.__grcStore;
}

export function issueTokens(username: string) {
  const store = getStore();
  const accessToken = crypto.randomBytes(32).toString("base64url");
  const refreshToken = crypto.randomBytes(48).toString("base64url");
  const now = Date.now();
  store.accessTokens.set(accessToken, {
    username,
    expiresAt: now + 60 * 60 * 1000,
  });
  store.refreshSessions.set(refreshToken, {
    username,
    expiresAt: now + 7 * 24 * 60 * 60 * 1000,
    revoked: false,
  });
  return { accessToken, refreshToken, username };
}

export function authenticate(req: NextRequest): string | NextResponse {
  const header = req.headers.get("authorization") || "";
  if (!header.startsWith("Bearer ")) {
    return NextResponse.json(
      { error: "unauthorized", message: "Authentication required" },
      { status: 401 }
    );
  }
  const token = header.slice(7).trim();
  const session = getStore().accessTokens.get(token);
  if (!session || session.expiresAt < Date.now()) {
    return NextResponse.json(
      { error: "unauthorized", message: "Invalid or expired token" },
      { status: 401 }
    );
  }
  return session.username;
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
