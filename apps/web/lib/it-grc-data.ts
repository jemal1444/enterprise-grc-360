export type ItGrcDomainKey =
  | "OVERVIEW"
  | "GOVERNANCE_RISK"
  | "INFOSEC"
  | "INFRASTRUCTURE"
  | "IT_OPERATIONS"
  | "DIGITAL_THIRD_PARTY"
  | "RESILIENCE"
  | "AUDIT_INTELLIGENCE";

export type ItGrcViewKey =
  | "IT GRC Dashboard"
  | "IT Risk Heatmap"
  | "Tech Compliance Dashboard"
  | "IT Governance"
  | "IT Policies & Standards"
  | "IT Program & Projects"
  | "IT Risk Register"
  | "IT RCSA / CSA"
  | "IT Control Library"
  | "IT Control Testing"
  | "ISMS / ISO 27001"
  | "Cybersecurity GRC"
  | "Vulnerability & Patch"
  | "SOC & Security Assurance"
  | "IAM & Access Governance"
  | "IT Infra Risk Assessment"
  | "Network, DMZ & Firewall"
  | "Data Center & Database"
  | "IT Asset & CMDB"
  | "Change & CAB Management"
  | "IT Service Management"
  | "Tech Incident Management"
  | "Digital Banking & API"
  | "Third-Party IT Risk"
  | "BCP & Disaster Recovery"
  | "Technology Resilience"
  | "IT Audit & Remediation"
  | "IT GRC Analytics";

export interface ItGrcNavGroup {
  domain: ItGrcDomainKey;
  label: string;
  items: Array<{ key: ItGrcViewKey; label: string }>;
}

export const IT_GRC_NAV_GROUPS: ItGrcNavGroup[] = [
  {
    domain: "OVERVIEW",
    label: "OVERVIEW",
    items: [
      { key: "IT GRC Dashboard", label: "Technology GRC Dashboard" },
      { key: "IT Risk Heatmap", label: "IT Risk Heatmap" },
      { key: "Tech Compliance Dashboard", label: "Compliance Dashboard" },
    ],
  },
  {
    domain: "GOVERNANCE_RISK",
    label: "GOVERNANCE & RISK",
    items: [
      { key: "IT Governance", label: "IT Governance" },
      { key: "IT Policies & Standards", label: "IT Policies & Standards" },
      { key: "IT Program & Projects", label: "IT Program & Projects" },
      { key: "IT Risk Register", label: "IT Risk Register" },
      { key: "IT RCSA / CSA", label: "IT RCSA / CSA" },
      { key: "IT Control Library", label: "IT Control Library" },
      { key: "IT Control Testing", label: "Control Testing" },
    ],
  },
  {
    domain: "INFOSEC",
    label: "INFORMATION SECURITY",
    items: [
      { key: "ISMS / ISO 27001", label: "ISMS / ISO 27001" },
      { key: "Cybersecurity GRC", label: "Cybersecurity GRC" },
      { key: "Vulnerability & Patch", label: "Vulnerability & Patch" },
      { key: "SOC & Security Assurance", label: "SOC & Security Assurance" },
      { key: "IAM & Access Governance", label: "IAM & SoD Governance" },
    ],
  },
  {
    domain: "INFRASTRUCTURE",
    label: "INFRASTRUCTURE",
    items: [
      { key: "IT Infra Risk Assessment", label: "Infrastructure Risk" },
      { key: "Network, DMZ & Firewall", label: "Network / DMZ / Firewall" },
      { key: "Data Center & Database", label: "Data Center & Database" },
      { key: "IT Asset & CMDB", label: "IT Asset & CMDB" },
    ],
  },
  {
    domain: "IT_OPERATIONS",
    label: "IT OPERATIONS",
    items: [
      { key: "Change & CAB Management", label: "Change & CAB Management" },
      { key: "IT Service Management", label: "IT Service Management" },
      { key: "Tech Incident Management", label: "Tech Incident Management" },
    ],
  },
  {
    domain: "DIGITAL_THIRD_PARTY",
    label: "DIGITAL & THIRD-PARTY",
    items: [
      { key: "Digital Banking & API", label: "Digital Banking & API" },
      { key: "Third-Party IT Risk", label: "Third-Party IT Risk" },
    ],
  },
  {
    domain: "RESILIENCE",
    label: "RESILIENCE",
    items: [
      { key: "BCP & Disaster Recovery", label: "BCP & Disaster Recovery" },
      { key: "Technology Resilience", label: "Technology Resilience" },
    ],
  },
  {
    domain: "AUDIT_INTELLIGENCE",
    label: "AUDIT & INTELLIGENCE",
    items: [
      { key: "IT Audit & Remediation", label: "IT Audit & Remediation" },
      { key: "IT GRC Analytics", label: "IT GRC Analytics & Reports" },
    ],
  },
];

export const IT_GRC_VIEW_KEYS = new Set<string>(
  IT_GRC_NAV_GROUPS.flatMap((g) => g.items.map((i) => i.key))
);

export type ItGrcRoleDashboard =
  | "Board IT Risk"
  | "CIO Technology Governance"
  | "CISO Cyber GRC"
  | "IT Infrastructure GRC"
  | "Digital Banking GRC"
  | "IT Audit"
  | "Compliance"
  | "Technology Risk"
  | "Vendor Risk";

export const IT_GRC_ROLE_DASHBOARDS: Array<{
  role: ItGrcRoleDashboard;
  audience: string;
  focusModules: ItGrcViewKey[];
}> = [
  { role: "Board IT Risk", audience: "Board Risk & IT Committee", focusModules: ["IT Risk Heatmap", "Tech Compliance Dashboard", "BCP & Disaster Recovery"] },
  { role: "CIO Technology Governance", audience: "Chief IS & Technology Officer", focusModules: ["IT Governance", "IT Program & Projects", "IT Service Management"] },
  { role: "CISO Cyber GRC", audience: "IS Security Manager / CISO", focusModules: ["Vulnerability & Patch", "SOC & Security Assurance", "ISMS / ISO 27001"] },
  { role: "IT Infrastructure GRC", audience: "Infrastructure management", focusModules: ["Network, DMZ & Firewall", "Data Center & Database", "IT Asset & CMDB"] },
  { role: "Digital Banking GRC", audience: "Digital banking management", focusModules: ["Digital Banking & API", "Change & CAB Management", "Technology Resilience"] },
  { role: "IT Audit", audience: "Internal IS Audit", focusModules: ["IT Audit & Remediation", "IT Control Testing", "IT Control Library"] },
  { role: "Compliance", audience: "Regulatory Compliance", focusModules: ["Tech Compliance Dashboard", "IT Policies & Standards", "ISMS / ISO 27001"] },
  { role: "Technology Risk", audience: "Enterprise Risk Management", focusModules: ["IT Risk Register", "IT RCSA / CSA", "IT Risk Heatmap"] },
  { role: "Vendor Risk", audience: "Procurement / Vendor Management", focusModules: ["Third-Party IT Risk", "Digital Banking & API", "IT Governance"] },
];

export interface ItGovDecision {
  id: number;
  code: string;
  committee: string;
  title: string;
  cobitProcess: string;
  maturityLevel: number; // 1-5
  owner: string;
  approvalDate: string;
  status: "APPROVED" | "IN_REVIEW" | "PENDING" | "IMPLEMENTED";
  investmentEtb: number;
}

export interface ItProjectRecord {
  id: number;
  code: string;
  name: string;
  stageGate: "INITIATION" | "DESIGN" | "BUILD" | "UAT" | "GO_LIVE" | "PIR";
  securityClearance: "CLEARED" | "PENDING" | "CONDITIONAL" | "REJECTED";
  architectureReview: "APPROVED" | "IN_REVIEW" | "REQUIRED";
  budgetStatus: "ON_TRACK" | "AT_RISK" | "OVER_BUDGET";
  milestonePct: number;
  vendorDependency: string;
  owner: string;
  targetGoLive: string;
  status: "ACTIVE" | "HOLD" | "COMPLETED";
}

export interface ItRcsaRecord {
  id: number;
  code: string;
  scopeType: "DEPARTMENT" | "APPLICATION" | "SERVER" | "DATABASE" | "NETWORK" | "CYBER";
  title: string;
  owner: string;
  inherentScore: number; // 1-25
  residualScore: number; // 1-25
  controlEffectiveness: "EFFECTIVE" | "PARTIAL" | "INEFFECTIVE";
  attestationStatus: "ATTESTED" | "PENDING" | "OVERDUE";
  deficiencyCount: number;
  reassessmentDate: string;
}

export interface ItControlTestRecord {
  id: number;
  controlCode: string;
  controlTitle: string;
  evidenceRef: string;
  testType: "MANUAL" | "AUTOMATED" | "HYBRID";
  designEffectiveness: "EFFECTIVE" | "DEFICIENT";
  operatingEffectiveness: "EFFECTIVE" | "PARTIAL" | "INEFFECTIVE";
  sampleSize: number;
  exceptionsFound: number;
  tester: string;
  testDate: string;
  maturityScore: number; // 1-5
  status: "PASSED" | "FAILED" | "IN_PROGRESS" | "SCHEDULED";
}

export interface IsmsSoaRecord {
  id: number;
  annexRef: string;
  domain: "ORGANIZATIONAL" | "PEOPLE" | "PHYSICAL" | "TECHNOLOGICAL";
  title: string;
  applicable: boolean;
  implementationStatus: "IMPLEMENTED" | "PARTIAL" | "PLANNED" | "NOT_APPLICABLE";
  justification: string;
  owner: string;
  lastReviewDate: string;
}

export interface ItFrameworkRecord {
  id: number;
  code: string;
  name: string;
  edition: string;
  coverage: string;
  legalStatus: "MANDATORY" | "VOLUNTARY" | "CONTRACTUAL";
  effectiveDate: string;
  mappedControls: number;
  compliancePct: number;
  owner: string;
}

export interface ItVulnerabilityRecord {
  id: number;
  cveId: string;
  title: string;
  assetName: string;
  assetCriticality: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  cvss: number;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  status: "OPEN" | "IN_PROGRESS" | "PATCHED" | "RISK_ACCEPTED" | "OVERDUE";
  slaDueDate: string;
  owner: string;
  source: "VAPT" | "SCANNER" | "ADVISORY";
  exceptionNote: string;
}

export interface SocAlertRecord {
  id: number;
  alertId: string;
  ruleName: string;
  source: "FortiSIEM" | "FortiGate" | "FortiWeb" | "EDR" | "CBS" | "IAM";
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  tactic: string;
  status: "NEW" | "TRIAGING" | "ESCALATED" | "CONTAINED" | "CLOSED";
  responseSlaMinutes: number;
  analyst: string;
  linkedControl: string;
  detectedAt: string;
}

export interface NetworkFirewallRule {
  id: number;
  ruleId: string;
  zone: "DMZ" | "CORE_BANKING" | "SWIFT" | "PARTNER_VPN" | "INTERNAL_LAN" | "CLOUD_EDGE";
  device: string;
  source: string;
  destination: string;
  portProtocol: string;
  action: "ALLOW" | "DENY";
  recertStatus: "CERTIFIED" | "DUE" | "OVERDUE" | "EXCEPTION";
  lastReviewed: string;
  expiryDate: string;
  owner: string;
}

export interface DataCenterDbRecord {
  id: number;
  code: string;
  facility: "PRIMARY_BOLE_DC" | "DR_HAWASSA_DC" | "CLOUD_HYBRID";
  assetType: "DATABASE" | "DATA_CENTER" | "BACKUP_VAULT";
  name: string;
  encryptionStatus: "AES_256" | "PARTIAL" | "PENDING";
  pamReviewStatus: "CERTIFIED" | "DUE" | "OVERDUE";
  auditLogging: "ENABLED" | "PARTIAL" | "MISSING";
  backupIntegrity: "VERIFIED" | "PENDING" | "FAILED";
  replicationStatus: "SYNCED" | "LAG_WARN" | "BROKEN";
  capacityPct: number;
  owner: string;
  lastReviewDate: string;
}

export interface ItAssetCmdbRecord {
  id: number;
  assetTag: string;
  name: string;
  category: "SERVER" | "NETWORK" | "DATABASE" | "APPLICATION" | "HARDWARE" | "SOFTWARE";
  classification: "RESTRICTED" | "CONFIDENTIAL" | "INTERNAL";
  criticality: "TIER_1" | "TIER_2" | "TIER_3";
  lifecycleStatus: "ACTIVE" | "EXTENDED_SUPPORT" | "END_OF_LIFE" | "DECOMMISSIONING";
  licenseStatus: "COMPLIANT" | "TRUE_UP_DUE" | "NON_COMPLIANT";
  linkedControl: string;
  owner: string;
  riskScore: number; // 1-25
}

export interface ItServiceRecord {
  id: number;
  serviceCode: string;
  name: string;
  tier: "MISSION_CRITICAL" | "BUSINESS_CRITICAL" | "SUPPORTING";
  slaTargetPct: number;
  slaActualPct: number;
  openIncidents: number;
  openProblems: number;
  owner: string;
  status: "HEALTHY" | "DEGRADED" | "AT_RISK";
}

export interface DigitalApiRecord {
  id: number;
  code: string;
  channel: "MOBILE" | "INTERNET" | "USSD" | "WALLET" | "PAYMENT_GATEWAY" | "CBS_API";
  name: string;
  partner: string;
  authStandard: string;
  tlsExpiry: string;
  vaptStatus: "PASSED" | "REMEDIATING" | "DUE" | "FAILED";
  rateLimiting: "ENFORCED" | "PARTIAL" | "MISSING";
  availabilityPct: number;
  riskRating: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  owner: string;
}

export interface BcpDrPlanRecord {
  id: number;
  planCode: string;
  serviceName: string;
  tier: "TIER_1" | "TIER_2" | "TIER_3";
  rtoTargetHours: number;
  rtoActualHours: number;
  rpoTargetMinutes: number;
  rpoActualMinutes: number;
  drSite: string;
  lastTestDate: string;
  testResult: "PASS" | "PASS_WITH_GAPS" | "FAIL" | "SCHEDULED";
  status: "CERTIFIED" | "GAP_REMEDIATION" | "OVERDUE";
  owner: string;
}

export interface ResilienceMetricRecord {
  id: number;
  code: string;
  systemName: string;
  layer: "CORE" | "CHANNEL" | "NETWORK" | "DATABASE" | "DATA_CENTER";
  uptimePct: number;
  capacityHeadroomPct: number;
  spofIdentified: boolean;
  concentrationRisk: "LOW" | "MEDIUM" | "HIGH";
  outagesYtd: number;
  maturityScore: number; // 1-5
  owner: string;
  status: "RESILIENT" | "WATCH" | "CRITICAL";
}

export interface IamAccessReviewRecord {
  id: number;
  reviewCode: string;
  systemName: string;
  accessType: "UAR" | "PAM" | "SOD" | "JML" | "MFA";
  userOrRole: string;
  conflictOrFinding: string;
  riskLevel: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  owner: string;
  dueDate: string;
  linkedControl: string;
  status: "CERTIFIED" | "OPEN_EXCEPTION" | "IN_REVIEW" | "OVERDUE" | "REMEDIATED";
}

export type ItGrcWorkflowStage =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "RETURNED"
  | "REJECTED";

export interface ItGrcWorkflowMeta {
  key: string; // `${collection}:${recordId}`
  collection: ItGrcCollectionKey;
  recordId: number;
  recordCode: string;
  stage: ItGrcWorkflowStage;
  makerUsername: string | null;
  makerRole: string | null;
  submittedAt: string | null;
  reviewerUsername: string | null;
  reviewerRole: string | null;
  reviewedAt: string | null;
  reviewerComment: string | null;
  approverUsername: string | null;
  approverRole: string | null;
  approvedAt: string | null;
  approverComment: string | null;
  updatedAt: string;
}

export interface ItGrcAuditDiff {
  field: string;
  before: string;
  after: string;
}

export interface ItGrcAuditEvent {
  id: number;
  collection: ItGrcCollectionKey | "SYSTEM";
  recordId: number;
  recordCode: string;
  action:
    | "CREATED"
    | "UPDATED"
    | "DELETED"
    | "SUBMITTED"
    | "REVIEWED"
    | "RETURNED"
    | "APPROVED"
    | "REJECTED"
    | "IMPORTED"
    | "RESTORED";
  actor: string;
  actorRole: string;
  comment: string;
  diffs: ItGrcAuditDiff[];
  timestamp: string;
}

export interface ItGrcThresholds {
  slaWarningDays: number;
  highRiskScoreMin: number;
  criticalRiskScoreMin: number;
  maxOpenCriticalCves: number;
  minControlEffectivenessPct: number;
  minFrameworkReadinessPct: number;
  maxOverdueCapa: number;
  minUptimePct: number;
}

export const DEFAULT_IT_GRC_THRESHOLDS: ItGrcThresholds = {
  slaWarningDays: 14,
  highRiskScoreMin: 12,
  criticalRiskScoreMin: 18,
  maxOpenCriticalCves: 1,
  minControlEffectivenessPct: 85,
  minFrameworkReadinessPct: 80,
  maxOverdueCapa: 3,
  minUptimePct: 99.5,
};

export interface EvidenceRequestRecord {
  id: number;
  reqCode: string;
  quarter: string;
  controlCode: string;
  title: string;
  framework: string;
  owner: string;
  department: string;
  dueDate: string;
  submittedAt: string | null;
  evidenceRef: string;
  status: "REQUESTED" | "SUBMITTED" | "ACCEPTED" | "OVERDUE" | "REJECTED";
  notes: string;
}

export interface PolicyAttestationRecord {
  id: number;
  attCode: string;
  policyCode: string;
  policyTitle: string;
  version: string;
  department: string;
  targetHeadcount: number;
  attestedCount: number;
  dueDate: string;
  owner: string;
  status: "ACTIVE" | "AT_RISK" | "COMPLETED" | "OVERDUE";
  lastReminderAt: string | null;
}

export interface PirTimelineMilestone {
  phase: "DETECTED" | "CONTAINED" | "NBE_NOTIFIED" | "INSA_NOTIFIED" | "RECOVERED" | "CLOSED";
  timestamp: string;
  owner: string;
  summary: string;
  completed: boolean;
}

export interface PostIncidentReviewRecord {
  id: number;
  pirCode: string;
  incidentRef: string;
  title: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  incidentDate: string;
  nbeDeadline: string;
  nbeStatus: "NOT_REQUIRED" | "PENDING" | "SUBMITTED" | "OVERDUE";
  insaDeadline: string;
  insaStatus: "NOT_REQUIRED" | "PENDING" | "SUBMITTED" | "OVERDUE";
  rootCause5Whys: string[];
  lessonsLearned: string;
  owner: string;
  status: "DRAFT" | "IN_REVIEW" | "APPROVED";
  milestones: PirTimelineMilestone[];
}

export interface ItGrcStoreState {
  govDecisions: ItGovDecision[];
  itProjects: ItProjectRecord[];
  itRcsa: ItRcsaRecord[];
  controlTests: ItControlTestRecord[];
  ismsSoa: IsmsSoaRecord[];
  itFrameworks: ItFrameworkRecord[];
  vulnerabilities: ItVulnerabilityRecord[];
  socAlerts: SocAlertRecord[];
  iamAccessReviews: IamAccessReviewRecord[];
  networkRules: NetworkFirewallRule[];
  dcDbAssurance: DataCenterDbRecord[];
  itAssets: ItAssetCmdbRecord[];
  itServices: ItServiceRecord[];
  digitalApis: DigitalApiRecord[];
  bcpDrPlans: BcpDrPlanRecord[];
  resilienceMetrics: ResilienceMetricRecord[];
  auditTrail?: ItGrcAuditEvent[];
  workflowStates?: Record<string, ItGrcWorkflowMeta>;
  thresholds?: ItGrcThresholds;
  evidenceRequests?: EvidenceRequestRecord[];
  policyAttestations?: PolicyAttestationRecord[];
  postIncidentReviews?: PostIncidentReviewRecord[];
}

export type ItGrcCollectionKey = Exclude<
  keyof ItGrcStoreState,
  | "auditTrail"
  | "workflowStates"
  | "thresholds"
  | "evidenceRequests"
  | "policyAttestations"
  | "postIncidentReviews"
>;

export const IT_GRC_COLLECTION_KEYS: ItGrcCollectionKey[] = [
  "govDecisions",
  "itProjects",
  "itRcsa",
  "controlTests",
  "ismsSoa",
  "itFrameworks",
  "vulnerabilities",
  "socAlerts",
  "iamAccessReviews",
  "networkRules",
  "dcDbAssurance",
  "itAssets",
  "itServices",
  "digitalApis",
  "bcpDrPlans",
  "resilienceMetrics",
];

export const IT_CORE_CONTROL_EXAMPLES = [
  { code: "ITG-001", title: "IT changes require approved CAB clearance", evidence: "RFC and CAB minutes" },
  { code: "ITG-002", title: "Production systems follow approved security baselines", evidence: "Hardening reports" },
  { code: "ITG-003", title: "Privileged access is controlled and reviewed", evidence: "PAM reports" },
  { code: "ITG-004", title: "Firewall rules are periodically reviewed", evidence: "Rule review records" },
  { code: "ITG-005", title: "Critical vulnerabilities are remediated within approved SLA", evidence: "Vulnerability reports" },
  { code: "ITG-006", title: "Critical systems have tested recovery arrangements", evidence: "DR test reports" },
  { code: "ITG-007", title: "Third-party connections are assessed and approved", evidence: "Vendor assessment" },
  { code: "ITG-008", title: "Security incidents are tracked and investigated", evidence: "SIEM and incident records" },
  { code: "ITG-009", title: "Information assets are classified and assigned owners", evidence: "Asset register" },
  { code: "ITG-010", title: "Digital APIs meet security requirements", evidence: "API security assessment" },
];

export function createInitialItGrcState(): ItGrcStoreState {
  return {
    govDecisions: [
      { id: 1, code: "ITGOV-2026-01", committee: "Board Risk & IT Committee", title: "Approve Hybrid DR Expansion & Hawassa Failover Architecture", cobitProcess: "EDM02 / APO02", maturityLevel: 4, owner: "Chief IS & Tech Officer", approvalDate: "2026-09-18", status: "APPROVED", investmentEtb: 48500000 },
      { id: 2, code: "ITGOV-2026-02", committee: "IT Steering Committee", title: "Standardize Privileged Access Vaulting Across CBS & DB Tier", cobitProcess: "DSS05", maturityLevel: 3, owner: "CISO", approvalDate: "2026-10-12", status: "IMPLEMENTED", investmentEtb: 14200000 },
      { id: 3, code: "ITGOV-2026-03", committee: "Architecture Review Board", title: "API Gateway Zero-Trust Token Enforcement for EthSwitch & Telebirr", cobitProcess: "BAI03 / DSS05", maturityLevel: 3, owner: "Head of Digital Banking", approvalDate: "2026-11-04", status: "IN_REVIEW", investmentEtb: 9800000 },
      { id: 4, code: "ITGOV-2026-04", committee: "IT Steering Committee", title: "AI-Assisted Fraud & SOC Correlation Charter", cobitProcess: "EDM03 / MEA01", maturityLevel: 2, owner: "SOC Manager", approvalDate: "2026-12-01", status: "PENDING", investmentEtb: 11500000 },
    ],
    itProjects: [
      { id: 1, code: "ITP-001", name: "Core Banking T24 Security Hardening R2", stageGate: "UAT", securityClearance: "CONDITIONAL", architectureReview: "APPROVED", budgetStatus: "ON_TRACK", milestonePct: 78, vendorDependency: "Temenos / Local Integrator", owner: "Core Banking Director", targetGoLive: "2027-02-15", status: "ACTIVE" },
      { id: 2, code: "ITP-002", name: "EthSwitch Instant Payment ISO 20022 Upgrade", stageGate: "BUILD", securityClearance: "PENDING", architectureReview: "APPROVED", budgetStatus: "AT_RISK", milestonePct: 54, vendorDependency: "EthSwitch", owner: "Digital Channels Head", targetGoLive: "2027-03-31", status: "ACTIVE" },
      { id: 3, code: "ITP-003", name: "FortiSIEM Automated SOC Playbook Rollout", stageGate: "GO_LIVE", securityClearance: "CLEARED", architectureReview: "APPROVED", budgetStatus: "ON_TRACK", milestonePct: 92, vendorDependency: "Fortinet Partner ET", owner: "IS Security Manager", targetGoLive: "2027-01-10", status: "ACTIVE" },
      { id: 4, code: "ITP-004", name: "Enterprise CMDB & Asset Discovery Deployment", stageGate: "DESIGN", securityClearance: "PENDING", architectureReview: "IN_REVIEW", budgetStatus: "ON_TRACK", milestonePct: 31, vendorDependency: "Internal IT Ops", owner: "Infrastructure Lead", targetGoLive: "2027-05-30", status: "ACTIVE" },
      { id: 5, code: "ITP-005", name: "Telebirr & Safaricom M-PESA Merchant API v3", stageGate: "PIR", securityClearance: "CLEARED", architectureReview: "APPROVED", budgetStatus: "ON_TRACK", milestonePct: 100, vendorDependency: "Ethio Telecom / Safaricom", owner: "Head of Digital Banking", targetGoLive: "2026-11-20", status: "COMPLETED" },
    ],
    itRcsa: [
      { id: 1, code: "ITRCSA-01", scopeType: "APPLICATION", title: "Core Banking IFB Financing & Deposit Ledger", owner: "Core Banking Lead", inherentScore: 20, residualScore: 9, controlEffectiveness: "EFFECTIVE", attestationStatus: "ATTESTED", deficiencyCount: 1, reassessmentDate: "2027-03-31" },
      { id: 2, code: "ITRCSA-02", scopeType: "NETWORK", title: "External DMZ, Perimeter Firewalls & VPN Gateways", owner: "Network Security Lead", inherentScore: 20, residualScore: 12, controlEffectiveness: "PARTIAL", attestationStatus: "PENDING", deficiencyCount: 3, reassessmentDate: "2027-01-31" },
      { id: 3, code: "ITRCSA-03", scopeType: "DATABASE", title: "Production Oracle / PostgreSQL Financial Clusters", owner: "DBA Manager", inherentScore: 25, residualScore: 12, controlEffectiveness: "PARTIAL", attestationStatus: "ATTESTED", deficiencyCount: 2, reassessmentDate: "2027-02-28" },
      { id: 4, code: "ITRCSA-04", scopeType: "CYBER", title: "SWIFT Alliance Access & CSP Customer Controls", owner: "IS Security Manager", inherentScore: 25, residualScore: 8, controlEffectiveness: "EFFECTIVE", attestationStatus: "ATTESTED", deficiencyCount: 0, reassessmentDate: "2027-06-30" },
      { id: 5, code: "ITRCSA-05", scopeType: "SERVER", title: "Virtualization Hypervisor & Patch Compliance", owner: "Server Infra Lead", inherentScore: 16, residualScore: 12, controlEffectiveness: "INEFFECTIVE", attestationStatus: "OVERDUE", deficiencyCount: 4, reassessmentDate: "2026-12-15" },
    ],
    controlTests: [
      { id: 1, controlCode: "ITG-001", controlTitle: "IT changes require approved CAB clearance", evidenceRef: "RFC & CAB Minutes Q4", testType: "MANUAL", designEffectiveness: "EFFECTIVE", operatingEffectiveness: "EFFECTIVE", sampleSize: 25, exceptionsFound: 0, tester: "Senior IS Auditor", testDate: "2026-11-28", maturityScore: 4, status: "PASSED" },
      { id: 2, controlCode: "ITG-002", controlTitle: "Production systems follow approved security baselines", evidenceRef: "CIS Hardening Scans", testType: "AUTOMATED", designEffectiveness: "EFFECTIVE", operatingEffectiveness: "PARTIAL", sampleSize: 40, exceptionsFound: 5, tester: "IS Assurance Analyst", testDate: "2026-12-05", maturityScore: 3, status: "FAILED" },
      { id: 3, controlCode: "ITG-003", controlTitle: "Privileged access is controlled and reviewed", evidenceRef: "PAM Quarterly Recert", testType: "HYBRID", designEffectiveness: "EFFECTIVE", operatingEffectiveness: "EFFECTIVE", sampleSize: 18, exceptionsFound: 1, tester: "Senior IS Auditor", testDate: "2026-11-19", maturityScore: 4, status: "PASSED" },
      { id: 4, controlCode: "ITG-004", controlTitle: "Firewall rules are periodically reviewed", evidenceRef: "FortiGate Rule Audit", testType: "MANUAL", designEffectiveness: "EFFECTIVE", operatingEffectiveness: "PARTIAL", sampleSize: 30, exceptionsFound: 6, tester: "Cyber Assurance Lead", testDate: "2026-12-10", maturityScore: 2, status: "FAILED" },
      { id: 5, controlCode: "ITG-005", controlTitle: "Critical vulnerabilities are remediated within SLA", evidenceRef: "VAPT Retest Summary", testType: "AUTOMATED", designEffectiveness: "EFFECTIVE", operatingEffectiveness: "INEFFECTIVE", sampleSize: 20, exceptionsFound: 4, tester: "Cyber Assurance Lead", testDate: "2026-12-14", maturityScore: 2, status: "FAILED" },
      { id: 6, controlCode: "ITG-006", controlTitle: "Critical systems have tested recovery arrangements", evidenceRef: "Hawassa DR Drill Report", testType: "MANUAL", designEffectiveness: "EFFECTIVE", operatingEffectiveness: "EFFECTIVE", sampleSize: 8, exceptionsFound: 0, tester: "Resilience Auditor", testDate: "2026-10-22", maturityScore: 4, status: "PASSED" },
      { id: 7, controlCode: "ITG-007", controlTitle: "Third-party connections are assessed and approved", evidenceRef: "EthSwitch & Telebirr DD", testType: "MANUAL", designEffectiveness: "EFFECTIVE", operatingEffectiveness: "EFFECTIVE", sampleSize: 12, exceptionsFound: 0, tester: "Vendor Risk Auditor", testDate: "2026-11-08", maturityScore: 4, status: "PASSED" },
      { id: 8, controlCode: "ITG-008", controlTitle: "Security incidents are tracked and investigated", evidenceRef: "FortiSIEM Ticket Sample", testType: "AUTOMATED", designEffectiveness: "EFFECTIVE", operatingEffectiveness: "EFFECTIVE", sampleSize: 35, exceptionsFound: 1, tester: "IS Assurance Analyst", testDate: "2026-12-03", maturityScore: 4, status: "PASSED" },
      { id: 9, controlCode: "ITG-009", controlTitle: "Information assets are classified and assigned owners", evidenceRef: "CMDB Export v2.4", testType: "MANUAL", designEffectiveness: "DEFICIENT", operatingEffectiveness: "PARTIAL", sampleSize: 50, exceptionsFound: 9, tester: "Senior IS Auditor", testDate: "2026-12-11", maturityScore: 2, status: "IN_PROGRESS" },
      { id: 10, controlCode: "ITG-010", controlTitle: "Digital APIs meet security requirements", evidenceRef: "OWASP API Top-10 VAPT", testType: "HYBRID", designEffectiveness: "EFFECTIVE", operatingEffectiveness: "EFFECTIVE", sampleSize: 15, exceptionsFound: 0, tester: "AppSec Auditor", testDate: "2026-12-01", maturityScore: 4, status: "SCHEDULED" },
    ],
    ismsSoa: [
      { id: 1, annexRef: "A.5.1", domain: "ORGANIZATIONAL", title: "Policies for information security", applicable: true, implementationStatus: "IMPLEMENTED", justification: "Required by ISO 27001 & NBE directive", owner: "CISO", lastReviewDate: "2026-11-01" },
      { id: 2, annexRef: "A.5.23", domain: "ORGANIZATIONAL", title: "Information security for use of cloud services", applicable: true, implementationStatus: "PARTIAL", justification: "Hybrid fintech partner integrations", owner: "Architecture Lead", lastReviewDate: "2026-10-15" },
      { id: 3, annexRef: "A.6.3", domain: "PEOPLE", title: "Information security awareness, education and training", applicable: true, implementationStatus: "IMPLEMENTED", justification: "Mandatory annual staff phishing/cyber program", owner: "HR & InfoSec", lastReviewDate: "2026-11-20" },
      { id: 4, annexRef: "A.7.4", domain: "PHYSICAL", title: "Physical security monitoring", applicable: true, implementationStatus: "IMPLEMENTED", justification: "Primary Bole & DR Hawassa DC CCTV/biometrics", owner: "Facilities & DC Lead", lastReviewDate: "2026-09-29" },
      { id: 5, annexRef: "A.8.2", domain: "TECHNOLOGICAL", title: "Privileged access rights", applicable: true, implementationStatus: "IMPLEMENTED", justification: "Vaulted PAM sessions for admins & DBAs", owner: "IAM Lead", lastReviewDate: "2026-12-02" },
      { id: 6, annexRef: "A.8.8", domain: "TECHNOLOGICAL", title: "Management of technical vulnerabilities", applicable: true, implementationStatus: "PARTIAL", justification: "Critical patching SLA gaps under remediation", owner: "SecOps Lead", lastReviewDate: "2026-12-10" },
      { id: 7, annexRef: "A.8.24", domain: "TECHNOLOGICAL", title: "Use of cryptography", applicable: true, implementationStatus: "IMPLEMENTED", justification: "TLS 1.3 API & AES-256 database TDE", owner: "Security Architect", lastReviewDate: "2026-11-18" },
      { id: 8, annexRef: "A.8.32", domain: "TECHNOLOGICAL", title: "Change management", applicable: true, implementationStatus: "IMPLEMENTED", justification: "Enforced CAB/ECAB approval before production", owner: "Change Manager", lastReviewDate: "2026-12-05" },
    ],
    itFrameworks: [
      { id: 1, code: "NBE-IT", name: "NBE Directives", edition: "2024–2026 Series", coverage: "Banking IT, cybersecurity, outsourcing and technology risk", legalStatus: "MANDATORY", effectiveDate: "2024-01-01", mappedControls: 48, compliancePct: 86, owner: "Regulatory Compliance" },
      { id: 2, code: "INSA", name: "INSA Requirements", edition: "National Cyber v2", coverage: "National cybersecurity and applicable critical infrastructure", legalStatus: "MANDATORY", effectiveDate: "2023-07-01", mappedControls: 32, compliancePct: 79, owner: "CISO" },
      { id: 3, code: "ISO27001", name: "ISO/IEC 27001:2022", edition: "2022", coverage: "ISMS and Annex A security controls", legalStatus: "VOLUNTARY", effectiveDate: "2022-10-25", mappedControls: 93, compliancePct: 84, owner: "CISO" },
      { id: 4, code: "ISO27002", name: "ISO/IEC 27002:2022", edition: "2022", coverage: "Security control implementation guidance", legalStatus: "VOLUNTARY", effectiveDate: "2022-02-15", mappedControls: 62, compliancePct: 81, owner: "IS Security Lead" },
      { id: 5, code: "ISO22301", name: "ISO 22301", edition: "2019", coverage: "Business continuity & disaster recovery", legalStatus: "VOLUNTARY", effectiveDate: "2019-10-31", mappedControls: 28, compliancePct: 88, owner: "BCM Manager" },
      { id: 6, code: "NIST-CSF", name: "NIST CSF 2.0", edition: "2.0 (2024)", coverage: "Cybersecurity governance and risk", legalStatus: "VOLUNTARY", effectiveDate: "2024-02-26", mappedControls: 44, compliancePct: 76, owner: "CISO" },
      { id: 7, code: "NIST-800-53", name: "NIST SP 800-53", edition: "Rev. 5", coverage: "Security and privacy controls", legalStatus: "VOLUNTARY", effectiveDate: "2020-09-23", mappedControls: 54, compliancePct: 72, owner: "Security Architect" },
      { id: 8, code: "NIST-800-30", name: "NIST SP 800-30", edition: "Rev. 1", coverage: "IT risk assessment methodology", legalStatus: "VOLUNTARY", effectiveDate: "2012-09-17", mappedControls: 16, compliancePct: 85, owner: "IT Risk Lead" },
      { id: 9, code: "COBIT2019", name: "COBIT 2019", edition: "2019", coverage: "IT governance and management objectives", legalStatus: "VOLUNTARY", effectiveDate: "2018-11-01", mappedControls: 40, compliancePct: 74, owner: "CIO" },
      { id: 10, code: "CIS-V8", name: "CIS Controls v8", edition: "v8.1", coverage: "Technical security baseline controls", legalStatus: "VOLUNTARY", effectiveDate: "2024-06-25", mappedControls: 38, compliancePct: 70, owner: "SecOps Lead" },
      { id: 11, code: "SWIFT-CSP", name: "SWIFT CSP", edition: "CSCF v2026", coverage: "SWIFT security assurance & attestation", legalStatus: "MANDATORY", effectiveDate: "2026-07-01", mappedControls: 24, compliancePct: 95, owner: "SWIFT Security Officer" },
      { id: 12, code: "PCI-DSS", name: "PCI DSS", edition: "v4.0.1", coverage: "Payment card data security", legalStatus: "CONTRACTUAL", effectiveDate: "2025-03-31", mappedControls: 36, compliancePct: 77, owner: "Card & Switch Ops" },
      { id: 13, code: "ITIL4", name: "ITIL 4", edition: "4th Ed.", coverage: "IT service management practices", legalStatus: "VOLUNTARY", effectiveDate: "2019-02-18", mappedControls: 22, compliancePct: 82, owner: "IT Service Manager" },
      { id: 14, code: "ISO31000", name: "ISO 31000", edition: "2018", coverage: "Risk management principles & framework", legalStatus: "VOLUNTARY", effectiveDate: "2018-02-15", mappedControls: 14, compliancePct: 90, owner: "Chief Risk Officer" },
      { id: 15, code: "ISO20000", name: "ISO 20000-1", edition: "2018", coverage: "IT service management system", legalStatus: "VOLUNTARY", effectiveDate: "2018-09-15", mappedControls: 20, compliancePct: 73, owner: "IT Service Manager" },
    ],
    vulnerabilities: [
      { id: 1, cveId: "CVE-2025-49112", title: "OpenSSL Memory Handling Flaw on Legacy API Node", assetName: "DMZ-API-GW-02", assetCriticality: "CRITICAL", cvss: 9.1, severity: "CRITICAL", status: "OVERDUE", slaDueDate: "2026-12-10", owner: "Infrastructure Lead", source: "VAPT", exceptionNote: "Awaiting maintenance window" },
      { id: 2, cveId: "CVE-2026-21445", title: "FortiOS Web Admin Privilege Escalation Patch", assetName: "FW-BOLE-EDGE-01", assetCriticality: "CRITICAL", cvss: 8.8, severity: "HIGH", status: "IN_PROGRESS", slaDueDate: "2026-12-30", owner: "Network Security Lead", source: "ADVISORY", exceptionNote: "" },
      { id: 3, cveId: "CVE-2026-18830", title: "Unsupported Windows Server 2012 R2 Host", assetName: "RPT-LEGACY-04", assetCriticality: "MEDIUM", cvss: 7.5, severity: "HIGH", status: "OPEN", slaDueDate: "2027-01-15", owner: "Server Infra Lead", source: "SCANNER", exceptionNote: "Migration scheduled R2" },
      { id: 4, cveId: "CVE-2026-10294", title: "Missing HTTP Strict-Transport-Security Header", assetName: "IBANK-PORTAL-01", assetCriticality: "HIGH", cvss: 5.4, severity: "MEDIUM", status: "PATCHED", slaDueDate: "2026-11-30", owner: "Digital Channels Head", source: "VAPT", exceptionNote: "" },
      { id: 5, cveId: "CVE-2026-08421", title: "Oracle DB Listener Weak Cipher Suite", assetName: "CBS-ORA-PROD-01", assetCriticality: "CRITICAL", cvss: 6.8, severity: "MEDIUM", status: "IN_PROGRESS", slaDueDate: "2027-01-08", owner: "DBA Manager", source: "SCANNER", exceptionNote: "" },
    ],
    socAlerts: [
      { id: 1, alertId: "SOC-8841", ruleName: "Multiple Privileged Login Failures on Core DB", source: "FortiSIEM", severity: "HIGH", tactic: "Credential Access", status: "ESCALATED", responseSlaMinutes: 15, analyst: "SOC Tier-2", linkedControl: "ITG-003", detectedAt: "2026-12-23T22:14:00Z" },
      { id: 2, alertId: "SOC-8842", ruleName: "WAF SQLi Probe Blocked on Mobile Banking API", source: "FortiWeb", severity: "MEDIUM", tactic: "Initial Access", status: "CONTAINED", responseSlaMinutes: 30, analyst: "SOC Tier-1", linkedControl: "ITG-010", detectedAt: "2026-12-24T01:05:00Z" },
      { id: 3, alertId: "SOC-8843", ruleName: "Abnormal Outbound TLS Burst to Unknown ASN", source: "FortiGate", severity: "CRITICAL", tactic: "Exfiltration", status: "TRIAGING", responseSlaMinutes: 10, analyst: "SOC Lead", linkedControl: "ITG-008", detectedAt: "2026-12-24T02:40:00Z" },
      { id: 4, alertId: "SOC-8835", ruleName: "Endpoint AV Agent Heartbeat Lost (30m)", source: "EDR", severity: "LOW", tactic: "Defense Evasion", status: "CLOSED", responseSlaMinutes: 60, analyst: "SOC Tier-1", linkedControl: "ITG-002", detectedAt: "2026-12-22T14:20:00Z" },
    ],
    iamAccessReviews: [
      { id: 1, reviewCode: "IAM-UAR-001", systemName: "CBS", accessType: "UAR", userOrRole: "CBS_BRANCH_SUPERVISOR (42 users)", conflictOrFinding: "3 transferred staff retained elevated approval role past 30 days", riskLevel: "HIGH", owner: "IAM Lead", dueDate: "2027-01-12", linkedControl: "ITG-003", status: "IN_REVIEW" },
      { id: 2, reviewCode: "IAM-PAM-002", systemName: "Oracle DB", accessType: "PAM", userOrRole: "SYSDBA / CBS_ADMIN Vaulted Accounts", conflictOrFinding: "Quarterly session recording review completed; 1 break-glass ticket verified", riskLevel: "MEDIUM", owner: "DBA Manager", dueDate: "2027-03-31", linkedControl: "ITG-003", status: "CERTIFIED" },
      { id: 3, reviewCode: "IAM-SOD-003", systemName: "SWIFT Alliance", accessType: "SOD", userOrRole: "MT103 Creator vs. Verifier", conflictOrFinding: "Zero dual-role conflicts detected after Q4 maker-checker enforcement", riskLevel: "LOW", owner: "SWIFT Security Officer", dueDate: "2027-03-15", linkedControl: "ITG-003", status: "CERTIFIED" },
      { id: 4, reviewCode: "IAM-SOD-004", systemName: "CBS", accessType: "SOD", userOrRole: "IFB Murabaha Entry vs. Profit Posting", conflictOrFinding: "Dual-entitlement conflict flagged for 2 senior operations analysts", riskLevel: "CRITICAL", owner: "Core Banking Director", dueDate: "2026-12-18", linkedControl: "ITG-003", status: "OVERDUE" },
      { id: 5, reviewCode: "IAM-JML-005", systemName: "Active Directory", accessType: "JML", userOrRole: "Q4 Leaver De-provisioning Cohort (19 staff)", conflictOrFinding: "1 contractor account disabled 48h after HR exit date (SLA breach)", riskLevel: "HIGH", owner: "HR & IT Ops", dueDate: "2027-01-05", linkedControl: "ITG-003", status: "OPEN_EXCEPTION" },
      { id: 6, reviewCode: "IAM-MFA-006", systemName: "Firewall", accessType: "MFA", userOrRole: "FortiGate SSL-VPN & Admin Consoles", conflictOrFinding: "MFA enforced on 100% of external admin logins; hardware tokens synced", riskLevel: "LOW", owner: "Network Security Lead", dueDate: "2027-06-30", linkedControl: "ITG-002", status: "CERTIFIED" },
      { id: 7, reviewCode: "IAM-MFA-007", systemName: "API Gateway", accessType: "MFA", userOrRole: "Partner Service Accounts (EthSwitch / Telebirr)", conflictOrFinding: "Legacy non-expiring API token pending migration to mTLS + OAuth2 rotation", riskLevel: "HIGH", owner: "API Platform Lead", dueDate: "2027-01-20", linkedControl: "ITG-010", status: "IN_REVIEW" },
    ],
    networkRules: [
      { id: 1, ruleId: "FW-104", zone: "DMZ", device: "FW-BOLE-EDGE-01", source: "EthSwitch Peer Subnet", destination: "API-GW-01", portProtocol: "443/TCP", action: "ALLOW", recertStatus: "CERTIFIED", lastReviewed: "2026-11-12", expiryDate: "2027-05-12", owner: "Network Security Lead" },
      { id: 2, ruleId: "FW-219", zone: "CORE_BANKING", device: "FW-CORE-INT-02", source: "Admin Jump Host", destination: "CBS-ORA-PROD-01", portProtocol: "1521/TCP", action: "ALLOW", recertStatus: "OVERDUE", lastReviewed: "2025-11-04", expiryDate: "2026-11-04", owner: "DBA Manager" },
      { id: 3, ruleId: "FW-308", zone: "SWIFT", device: "FW-SWIFT-SEG-01", source: "SWIFT Operator VLAN", destination: "Alliance Access", portProtocol: "443/TCP", action: "ALLOW", recertStatus: "CERTIFIED", lastReviewed: "2026-12-01", expiryDate: "2027-06-01", owner: "SWIFT Security Officer" },
      { id: 4, ruleId: "FW-412", zone: "PARTNER_VPN", device: "FW-BOLE-EDGE-01", source: "Any-Legacy-Vendor", destination: "DMZ-STAGING", portProtocol: "22/TCP", action: "ALLOW", recertStatus: "EXCEPTION", lastReviewed: "2026-08-19", expiryDate: "2027-01-19", owner: "Network Security Lead" },
      { id: 5, ruleId: "FW-501", zone: "DMZ", device: "FW-BOLE-EDGE-01", source: "0.0.0.0/0", destination: "Internal-LAN", portProtocol: "ANY", action: "DENY", recertStatus: "CERTIFIED", lastReviewed: "2026-12-01", expiryDate: "2027-12-01", owner: "Network Security Lead" },
    ],
    dcDbAssurance: [
      { id: 1, code: "DB-001", facility: "PRIMARY_BOLE_DC", assetType: "DATABASE", name: "Core Banking Production Cluster (CBS-ORA-PROD-01)", encryptionStatus: "AES_256", pamReviewStatus: "CERTIFIED", auditLogging: "ENABLED", backupIntegrity: "VERIFIED", replicationStatus: "SYNCED", capacityPct: 68, owner: "DBA Manager", lastReviewDate: "2026-12-04" },
      { id: 2, code: "DB-002", facility: "DR_HAWASSA_DC", assetType: "DATABASE", name: "DR Standby Replica Cluster (CBS-ORA-DR-01)", encryptionStatus: "AES_256", pamReviewStatus: "CERTIFIED", auditLogging: "ENABLED", backupIntegrity: "VERIFIED", replicationStatus: "LAG_WARN", capacityPct: 66, owner: "DBA Manager", lastReviewDate: "2026-11-26" },
      { id: 3, code: "DC-001", facility: "PRIMARY_BOLE_DC", assetType: "DATA_CENTER", name: "Addis Ababa Primary Tier-III Facility", encryptionStatus: "AES_256", pamReviewStatus: "DUE", auditLogging: "ENABLED", backupIntegrity: "VERIFIED", replicationStatus: "SYNCED", capacityPct: 74, owner: "Facilities & DC Lead", lastReviewDate: "2026-10-18" },
      { id: 4, code: "BKP-001", facility: "DR_HAWASSA_DC", assetType: "BACKUP_VAULT", name: "Immutable Air-Gapped Backup Vault", encryptionStatus: "AES_256", pamReviewStatus: "CERTIFIED", auditLogging: "ENABLED", backupIntegrity: "VERIFIED", replicationStatus: "SYNCED", capacityPct: 59, owner: "Storage & Backup Lead", lastReviewDate: "2026-12-12" },
    ],
    itAssets: [
      { id: 1, assetTag: "AST-SRV-001", name: "CBS Application Cluster (Primary)", category: "SERVER", classification: "RESTRICTED", criticality: "TIER_1", lifecycleStatus: "ACTIVE", licenseStatus: "COMPLIANT", linkedControl: "ITG-002", owner: "Infrastructure Lead", riskScore: 15 },
      { id: 2, assetTag: "AST-NET-014", name: "FortiGate Perimeter HA Pair", category: "NETWORK", classification: "RESTRICTED", criticality: "TIER_1", lifecycleStatus: "ACTIVE", licenseStatus: "COMPLIANT", linkedControl: "ITG-004", owner: "Network Security Lead", riskScore: 12 },
      { id: 3, assetTag: "AST-DB-003", name: "IFB Profit & Murabaha Ledger DB", category: "DATABASE", classification: "RESTRICTED", criticality: "TIER_1", lifecycleStatus: "ACTIVE", licenseStatus: "TRUE_UP_DUE", linkedControl: "ITG-003", owner: "DBA Manager", riskScore: 16 },
      { id: 4, assetTag: "AST-APP-021", name: "Hijra Mobile Banking Platform", category: "APPLICATION", classification: "CONFIDENTIAL", criticality: "TIER_1", lifecycleStatus: "ACTIVE", licenseStatus: "COMPLIANT", linkedControl: "ITG-010", owner: "Head of Digital Banking", riskScore: 14 },
      { id: 5, assetTag: "AST-SRV-089", name: "Legacy Branch Reporting Host (Win2012R2)", category: "SERVER", classification: "INTERNAL", criticality: "TIER_3", lifecycleStatus: "END_OF_LIFE", licenseStatus: "NON_COMPLIANT", linkedControl: "ITG-009", owner: "Server Infra Lead", riskScore: 20 },
    ],
    itServices: [
      { id: 1, serviceCode: "SVC-001", name: "IFB Core Banking Processing", tier: "MISSION_CRITICAL", slaTargetPct: 99.95, slaActualPct: 99.92, openIncidents: 1, openProblems: 1, owner: "Core Banking Director", status: "HEALTHY" },
      { id: 2, serviceCode: "SVC-002", name: "Mobile & Internet Banking Channels", tier: "MISSION_CRITICAL", slaTargetPct: 99.9, slaActualPct: 99.64, openIncidents: 2, openProblems: 2, owner: "Head of Digital Banking", status: "AT_RISK" },
      { id: 3, serviceCode: "SVC-003", name: "EthSwitch & Instant Interbank Payments", tier: "MISSION_CRITICAL", slaTargetPct: 99.9, slaActualPct: 99.88, openIncidents: 0, openProblems: 1, owner: "Card & Switch Ops", status: "HEALTHY" },
      { id: 4, serviceCode: "SVC-004", name: "ATM / POS Acquiring & Settlement", tier: "BUSINESS_CRITICAL", slaTargetPct: 99.5, slaActualPct: 99.12, openIncidents: 3, openProblems: 1, owner: "Branch IT Support", status: "DEGRADED" },
    ],
    digitalApis: [
      { id: 1, code: "API-ETH-01", channel: "PAYMENT_GATEWAY", name: "EthSwitch National Switch Integration", partner: "EthSwitch", authStandard: "mTLS + OAuth2", tlsExpiry: "2027-04-18", vaptStatus: "PASSED", rateLimiting: "ENFORCED", availabilityPct: 99.91, riskRating: "MEDIUM", owner: "Digital Channels Head" },
      { id: 2, code: "API-TEL-02", channel: "WALLET", name: "Telebirr SuperApp Wallet Bridge", partner: "Ethio Telecom (Telebirr)", authStandard: "OAuth2 + Signed JWT", tlsExpiry: "2027-02-04", vaptStatus: "PASSED", rateLimiting: "ENFORCED", availabilityPct: 99.84, riskRating: "MEDIUM", owner: "Digital Channels Head" },
      { id: 3, code: "API-SAF-03", channel: "WALLET", name: "Safaricom M-PESA Partner API", partner: "Safaricom Ethiopia", authStandard: "mTLS + API Key", tlsExpiry: "2027-01-22", vaptStatus: "REMEDIATING", rateLimiting: "PARTIAL", availabilityPct: 99.55, riskRating: "HIGH", owner: "API Platform Lead" },
      { id: 4, code: "API-MOB-04", channel: "MOBILE", name: "Hijra Mobile Banking App API", partner: "Internal", authStandard: "OIDC + Device Binding", tlsExpiry: "2027-06-30", vaptStatus: "PASSED", rateLimiting: "ENFORCED", availabilityPct: 99.78, riskRating: "MEDIUM", owner: "AppSec Lead" },
      { id: 5, code: "API-USD-05", channel: "USSD", name: "USSD *XXX# Banking Gateway", partner: "Ethio Telecom", authStandard: "IPsec VPN + PIN", tlsExpiry: "2026-12-31", vaptStatus: "DUE", rateLimiting: "PARTIAL", availabilityPct: 99.42, riskRating: "HIGH", owner: "Digital Channels Head" },
      { id: 6, code: "API-CBS-06", channel: "CBS_API", name: "Core Banking Integration ESB", partner: "Internal CBS", authStandard: "mTLS Internal CA", tlsExpiry: "2027-08-15", vaptStatus: "PASSED", rateLimiting: "ENFORCED", availabilityPct: 99.96, riskRating: "LOW", owner: "Core Banking Director" },
    ],
    bcpDrPlans: [
      { id: 1, planCode: "DR-CBS-01", serviceName: "IFB Core Banking (T24 + Oracle)", tier: "TIER_1", rtoTargetHours: 2, rtoActualHours: 1.8, rpoTargetMinutes: 15, rpoActualMinutes: 12, drSite: "Hawassa DR DC", lastTestDate: "2026-10-22", testResult: "PASS", status: "CERTIFIED", owner: "BCM Manager" },
      { id: 2, planCode: "DR-DIG-02", serviceName: "Mobile & Internet Banking Stack", tier: "TIER_1", rtoTargetHours: 4, rtoActualHours: 5.2, rpoTargetMinutes: 30, rpoActualMinutes: 45, drSite: "Hawassa DR DC", lastTestDate: "2026-11-05", testResult: "PASS_WITH_GAPS", status: "GAP_REMEDIATION", owner: "Head of Digital Banking" },
      { id: 3, planCode: "DR-SWF-03", serviceName: "SWIFT Alliance & Treasury Payments", tier: "TIER_1", rtoTargetHours: 2, rtoActualHours: 1.5, rpoTargetMinutes: 10, rpoActualMinutes: 8, drSite: "Hawassa DR DC", lastTestDate: "2026-09-14", testResult: "PASS", status: "CERTIFIED", owner: "SWIFT Security Officer" },
      { id: 4, planCode: "DR-EAI-04", serviceName: "API Gateway & EthSwitch/Telebirr Hub", tier: "TIER_2", rtoTargetHours: 4, rtoActualHours: 0, rpoTargetMinutes: 30, rpoActualMinutes: 0, drSite: "Hawassa DR DC", lastTestDate: "2025-11-28", testResult: "SCHEDULED", status: "OVERDUE", owner: "Infrastructure Lead" },
    ],
    resilienceMetrics: [
      { id: 1, code: "RES-01", systemName: "CBS Core Banking Cluster", layer: "CORE", uptimePct: 99.94, capacityHeadroomPct: 32, spofIdentified: false, concentrationRisk: "HIGH", outagesYtd: 1, maturityScore: 4, owner: "Core Banking Director", status: "RESILIENT" },
      { id: 2, code: "RES-02", systemName: "Digital Banking API Gateway", layer: "CHANNEL", uptimePct: 99.68, capacityHeadroomPct: 21, spofIdentified: true, concentrationRisk: "HIGH", outagesYtd: 3, maturityScore: 3, owner: "Head of Digital Banking", status: "WATCH" },
      { id: 3, code: "RES-03", systemName: "Addis–Hawassa Fiber Backbone", layer: "NETWORK", uptimePct: 99.51, capacityHeadroomPct: 18, spofIdentified: true, concentrationRisk: "HIGH", outagesYtd: 4, maturityScore: 2, owner: "Network Security Lead", status: "CRITICAL" },
      { id: 4, code: "RES-04", systemName: "Production Oracle DB Replication", layer: "DATABASE", uptimePct: 99.97, capacityHeadroomPct: 34, spofIdentified: false, concentrationRisk: "MEDIUM", outagesYtd: 0, maturityScore: 4, owner: "DBA Manager", status: "RESILIENT" },
      { id: 5, code: "RES-05", systemName: "Primary Bole Data Center Power/UPS", layer: "DATA_CENTER", uptimePct: 99.99, capacityHeadroomPct: 28, spofIdentified: false, concentrationRisk: "LOW", outagesYtd: 0, maturityScore: 4, owner: "Facilities & DC Lead", status: "RESILIENT" },
    ],
    workflowStates: {
      "vulnerabilities:1": {
        key: "vulnerabilities:1",
        collection: "vulnerabilities",
        recordId: 1,
        recordCode: "CVE-2025-49112",
        stage: "PENDING_REVIEW",
        makerUsername: "secops.lead",
        makerRole: "IS_SECURITY_OFFICER",
        submittedAt: "2026-12-20T09:15:00Z",
        reviewerUsername: null,
        reviewerRole: null,
        reviewedAt: null,
        reviewerComment: null,
        approverUsername: null,
        approverRole: null,
        approvedAt: null,
        approverComment: null,
        updatedAt: "2026-12-20T09:15:00Z",
      },
      "bcpDrPlans:2": {
        key: "bcpDrPlans:2",
        collection: "bcpDrPlans",
        recordId: 2,
        recordCode: "DR-DIG-02",
        stage: "PENDING_APPROVAL",
        makerUsername: "bcm.manager",
        makerRole: "IT_CONTROL_OWNER",
        submittedAt: "2026-12-18T11:30:00Z",
        reviewerUsername: "it.risk.lead",
        reviewerRole: "IT_RISK_MANAGER",
        reviewedAt: "2026-12-21T14:20:00Z",
        reviewerComment: "Reviewed Hawassa failover telemetry; recommend conditional approval pending API gateway rerun.",
        approverUsername: null,
        approverRole: null,
        approvedAt: null,
        approverComment: null,
        updatedAt: "2026-12-21T14:20:00Z",
      },
      "iamAccessReviews:4": {
        key: "iamAccessReviews:4",
        collection: "iamAccessReviews",
        recordId: 4,
        recordCode: "IAM-SOD-004",
        stage: "PENDING_REVIEW",
        makerUsername: "iam.lead",
        makerRole: "IS_SECURITY_OFFICER",
        submittedAt: "2026-12-22T08:40:00Z",
        reviewerUsername: null,
        reviewerRole: null,
        reviewedAt: null,
        reviewerComment: null,
        approverUsername: null,
        approverRole: null,
        approvedAt: null,
        approverComment: null,
        updatedAt: "2026-12-22T08:40:00Z",
      },
    },
    auditTrail: [
      {
        id: 9001,
        collection: "vulnerabilities",
        recordId: 1,
        recordCode: "CVE-2025-49112",
        action: "SUBMITTED",
        actor: "secops.lead",
        actorRole: "IS_SECURITY_OFFICER",
        comment: "Submitted compensating WAF rule & exception justification for independent review.",
        diffs: [{ field: "workflowStage", before: "DRAFT", after: "PENDING_REVIEW" }],
        timestamp: "2026-12-20T09:15:00Z",
      },
      {
        id: 9002,
        collection: "bcpDrPlans",
        recordId: 2,
        recordCode: "DR-DIG-02",
        action: "REVIEWED",
        actor: "it.risk.lead",
        actorRole: "IT_RISK_MANAGER",
        comment: "Reviewed Hawassa failover telemetry; recommend conditional approval pending API gateway rerun.",
        diffs: [{ field: "workflowStage", before: "PENDING_REVIEW", after: "PENDING_APPROVAL" }],
        timestamp: "2026-12-21T14:20:00Z",
      },
      {
        id: 9003,
        collection: "iamAccessReviews",
        recordId: 4,
        recordCode: "IAM-SOD-004",
        action: "SUBMITTED",
        actor: "iam.lead",
        actorRole: "IS_SECURITY_OFFICER",
        comment: "Escalated dual-entitlement conflict on IFB Murabaha Entry vs. Profit Posting for SoD sign-off.",
        diffs: [{ field: "status", before: "IN_REVIEW", after: "OVERDUE" }],
        timestamp: "2026-12-22T08:40:00Z",
      },
    ],
    thresholds: { ...DEFAULT_IT_GRC_THRESHOLDS },
    evidenceRequests: [
      {
        id: 7101,
        reqCode: "EVR-2026Q4-01",
        quarter: "2026-Q4",
        controlCode: "ITG-003",
        title: "PAM Session Recording & Quarterly Privileged Account Recertification",
        framework: "NBE-IT / ISO 27001",
        owner: "iam.lead",
        department: "Identity & Access Management",
        dueDate: "2026-12-20",
        submittedAt: null,
        evidenceRef: "",
        status: "OVERDUE",
        notes: "Pending export of CyberArk vault session audit log for Core Banking DBA group.",
      },
      {
        id: 7102,
        reqCode: "EVR-2026Q4-02",
        quarter: "2026-Q4",
        controlCode: "ITG-004",
        title: "Core & DMZ Firewall Rulebase Review Sign-off",
        framework: "PCI-DSS / SWIFT-CSP",
        owner: "netsec.lead",
        department: "Network Security",
        dueDate: "2027-01-05",
        submittedAt: "2026-12-23T09:15:00Z",
        evidenceRef: "FW-REVIEW-2026Q4.pdf",
        status: "SUBMITTED",
        notes: "Uploaded signed rulebase cleanup pack; 2 legacy rules marked for decommission.",
      },
      {
        id: 7103,
        reqCode: "EVR-2026Q4-03",
        quarter: "2026-Q4",
        controlCode: "ITG-005",
        title: "Production Server Patching Compliance Report (Critical & High CVEs)",
        framework: "INSA / ISO 27001",
        owner: "secops.lead",
        department: "SecOps & Vulnerability Mgmt",
        dueDate: "2027-01-10",
        submittedAt: "2026-12-24T11:30:00Z",
        evidenceRef: "PATCH-COMPLIANCE-Q4.xlsx",
        status: "ACCEPTED",
        notes: "Verified by Internal Audit; 94% patch SLA compliance.",
      },
      {
        id: 7104,
        reqCode: "EVR-2026Q4-04",
        quarter: "2026-Q4",
        controlCode: "ITG-006",
        title: "DR Failover Test Attendance, Timings & Application Validation Log",
        framework: "NBE-IT / ISO 22301",
        owner: "dr.coordinator",
        department: "Infrastructure & DR",
        dueDate: "2027-01-08",
        submittedAt: null,
        evidenceRef: "",
        status: "REQUESTED",
        notes: "Awaiting Hawassa DR site API gateway rerun sign-off.",
      },
      {
        id: 7105,
        reqCode: "EVR-2026Q4-05",
        quarter: "2026-Q4",
        controlCode: "ITG-001",
        title: "CAB Minutes & Emergency Change Retrospective Pack",
        framework: "COBIT / ITIL",
        owner: "change.manager",
        department: "IT Service Delivery",
        dueDate: "2026-12-30",
        submittedAt: null,
        evidenceRef: "",
        status: "REQUESTED",
        notes: "Include IFB Shariah-impact referral tickets for CBS profit-distribution updates.",
      },
    ],
    policyAttestations: [
      {
        id: 7201,
        attCode: "ATT-2026-01",
        policyCode: "POL-IT-001",
        policyTitle: "Information Security & Acceptable Use Policy",
        version: "v4.2",
        department: "All Bank Staff",
        targetHeadcount: 420,
        attestedCount: 386,
        dueDate: "2027-01-15",
        owner: "CISO Office",
        status: "ACTIVE",
        lastReminderAt: "2026-12-20T08:00:00Z",
      },
      {
        id: 7202,
        attCode: "ATT-2026-02",
        policyCode: "POL-IT-004",
        policyTitle: "Privileged Access & Password Standard",
        version: "v3.1",
        department: "IT Operations & DBAs",
        targetHeadcount: 58,
        attestedCount: 41,
        dueDate: "2026-12-18",
        owner: "IAM Governance",
        status: "OVERDUE",
        lastReminderAt: "2026-12-22T07:30:00Z",
      },
      {
        id: 7203,
        attCode: "ATT-2026-03",
        policyCode: "POL-IT-007",
        policyTitle: "Secure SDLC, API & Change Management Policy",
        version: "v2.5",
        department: "Digital Banking & Engineering",
        targetHeadcount: 44,
        attestedCount: 44,
        dueDate: "2026-12-15",
        owner: "Head of Digital Engineering",
        status: "COMPLETED",
        lastReminderAt: null,
      },
      {
        id: 7204,
        attCode: "ATT-2026-04",
        policyCode: "POL-IT-011",
        policyTitle: "Cyber Incident Reporting & Regulatory Escalation Policy",
        version: "v2.0",
        department: "SOC, Risk & Compliance",
        targetHeadcount: 36,
        attestedCount: 27,
        dueDate: "2026-12-31",
        owner: "IT Risk Manager",
        status: "AT_RISK",
        lastReminderAt: "2026-12-24T10:00:00Z",
      },
    ],
    postIncidentReviews: [
      {
        id: 7301,
        pirCode: "PIR-2026-01",
        incidentRef: "INC-2026-014",
        title: "Mobile Banking API Gateway Latency Spike During Peak Salary Window",
        severity: "HIGH",
        incidentDate: "2026-12-14",
        nbeDeadline: "2026-12-16",
        nbeStatus: "SUBMITTED",
        insaDeadline: "2026-12-15",
        insaStatus: "NOT_REQUIRED",
        rootCause5Whys: [
          "1. Mobile API gateway exceeded p95 latency SLA for 47 minutes.",
          "2. Worker pool saturated due to slow downstream CBS balance inquiry calls.",
          "3. Unindexed batch reconciliation query ran inside peak window.",
          "4. Automated DB scheduling guardrail lacked peak-hour blackout check.",
          "5. Change checklist did not require load-profile sign-off for batch jobs.",
        ],
        lessonsLearned: "Enforce peak-hour batch blackout window and add circuit-breaker throttling on CBS API adapter.",
        owner: "Head of Digital Engineering",
        status: "IN_REVIEW",
        milestones: [
          { phase: "DETECTED", timestamp: "2026-12-14 09:12 UTC", owner: "SOC / APM", summary: "Alert triggered on API gateway p95 > 4.5s", completed: true },
          { phase: "CONTAINED", timestamp: "2026-12-14 09:38 UTC", owner: "DBA Team", summary: "Terminated conflicting reconciliation query & scaled API pods", completed: true },
          { phase: "NBE_NOTIFIED", timestamp: "2026-12-15 11:05 UTC", owner: "Compliance Officer", summary: "Filed preliminary service disruption notice to NBE", completed: true },
          { phase: "INSA_NOTIFIED", timestamp: "—", owner: "CISO Office", summary: "Non-cyber operational event; INSA filing not required", completed: true },
          { phase: "RECOVERED", timestamp: "2026-12-14 09:59 UTC", owner: "IT Operations", summary: "Service latency normalized to 340ms; zero transaction loss", completed: true },
          { phase: "CLOSED", timestamp: "Pending", owner: "IT Risk Manager", summary: "Awaiting final CAB approval of permanent scheduling guardrail", completed: false },
        ],
      },
      {
        id: 7302,
        pirCode: "PIR-2026-02",
        incidentRef: "INC-2026-019",
        title: "External Credential-Stuffing Attempt Against Corporate Web Portal",
        severity: "CRITICAL",
        incidentDate: "2026-12-22",
        nbeDeadline: "2026-12-24",
        nbeStatus: "OVERDUE",
        insaDeadline: "2026-12-23",
        insaStatus: "PENDING",
        rootCause5Whys: [
          "1. Automated botnet targeted legacy portal login endpoint.",
          "2. Rate-limiting rule on secondary WAF profile was still in detect mode.",
          "3. Rule promotion checklist skipped secondary VIP after certificate renewal.",
          "4. WAF drift detection script was not wired into FortiSIEM alerts.",
          "5. Quarterly WAF policy attestation lacked VIP parity verification.",
        ],
        lessonsLearned: "Switch all WAF VIPs to block mode immediately and enable daily automated policy drift checks.",
        owner: "IS Security Officer",
        status: "DRAFT",
        milestones: [
          { phase: "DETECTED", timestamp: "2026-12-22 21:04 UTC", owner: "FortiSIEM SOC", summary: "Detected 14,800 failed login attempts from rotating IPs", completed: true },
          { phase: "CONTAINED", timestamp: "2026-12-22 21:29 UTC", owner: "NetSec Lead", summary: "Switched secondary WAF VIP to active block + geo-rate limit", completed: true },
          { phase: "NBE_NOTIFIED", timestamp: "Pending", owner: "Compliance Officer", summary: "Draft report awaiting CISO sign-off (past 48h window)", completed: false },
          { phase: "INSA_NOTIFIED", timestamp: "Pending", owner: "CISO Office", summary: "Preparing IoC package for INSA Cyber Incident Desk", completed: false },
          { phase: "RECOVERED", timestamp: "2026-12-22 22:10 UTC", owner: "SOC Lead", summary: "Confirmed zero unauthorized logins or account lockouts", completed: true },
          { phase: "CLOSED", timestamp: "Pending", owner: "IT Risk Manager", summary: "Open pending regulatory filings and drift automation", completed: false },
        ],
      },
    ],
  };
}

export function getItGrcRecordCode(
  record: Record<string, unknown>,
  fallbackCollection: string,
  fallbackId: number
): string {
  const keys = [
    "code",
    "cveId",
    "alertId",
    "reviewCode",
    "ruleId",
    "assetTag",
    "serviceCode",
    "planCode",
    "controlCode",
    "annexRef",
    "refCode",
  ];
  for (const k of keys) {
    if (record[k] !== undefined && record[k] !== null && String(record[k]).trim() !== "") {
      return String(record[k]);
    }
  }
  return `${fallbackCollection}-${fallbackId}`;
}

export function computeItGrcDiffs(
  before: Record<string, unknown>,
  after: Record<string, unknown>
): ItGrcAuditDiff[] {
  const diffs: ItGrcAuditDiff[] = [];
  const allKeys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const k of allKeys) {
    if (k === "id") continue;
    const bv = before[k] === undefined || before[k] === null ? "" : String(before[k]);
    const av = after[k] === undefined || after[k] === null ? "" : String(after[k]);
    if (bv !== av) {
      diffs.push({
        field: k,
        before: bv.length > 80 ? `${bv.slice(0, 77)}...` : bv || "—",
        after: av.length > 80 ? `${av.slice(0, 77)}...` : av || "—",
      });
    }
  }
  return diffs.slice(0, 20);
}

export function appendItGrcAuditEvent(
  state: ItGrcStoreState,
  event: Omit<ItGrcAuditEvent, "id" | "timestamp"> & { timestamp?: string }
): ItGrcAuditEvent {
  if (!Array.isArray(state.auditTrail)) {
    state.auditTrail = [];
  }
  const nextEventId =
    state.auditTrail.reduce((max, e) => (e.id > max ? e.id : max), 9100) + 1;
  const full: ItGrcAuditEvent = {
    ...event,
    id: nextEventId,
    timestamp: event.timestamp || new Date().toISOString(),
  };
  state.auditTrail.unshift(full);
  if (state.auditTrail.length > 500) {
    state.auditTrail.length = 500;
  }
  return full;
}
