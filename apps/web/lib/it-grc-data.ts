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
    govDecisions: [],
    itProjects: [],
    itRcsa: [],
    controlTests: [],
    ismsSoa: [],
    itFrameworks: [
      { id: 1, code: "NBE-IT", name: "NBE Directives", edition: "2024–2026 Series", coverage: "Banking IT, cybersecurity, outsourcing and technology risk", legalStatus: "MANDATORY", effectiveDate: "2024-01-01", mappedControls: 0, compliancePct: 0, owner: "" },
      { id: 2, code: "INSA", name: "INSA Requirements", edition: "National Cyber v2", coverage: "National cybersecurity and applicable critical infrastructure", legalStatus: "MANDATORY", effectiveDate: "2023-07-01", mappedControls: 0, compliancePct: 0, owner: "" },
      { id: 3, code: "ISO27001", name: "ISO/IEC 27001:2022", edition: "2022", coverage: "ISMS and Annex A security controls", legalStatus: "VOLUNTARY", effectiveDate: "2022-10-25", mappedControls: 0, compliancePct: 0, owner: "" },
      { id: 4, code: "ISO27002", name: "ISO/IEC 27002:2022", edition: "2022", coverage: "Security control implementation guidance", legalStatus: "VOLUNTARY", effectiveDate: "2022-02-15", mappedControls: 0, compliancePct: 0, owner: "" },
      { id: 5, code: "ISO22301", name: "ISO 22301", edition: "2019", coverage: "Business continuity & disaster recovery", legalStatus: "VOLUNTARY", effectiveDate: "2019-10-31", mappedControls: 0, compliancePct: 0, owner: "" },
      { id: 6, code: "NIST-CSF", name: "NIST CSF 2.0", edition: "2.0 (2024)", coverage: "Cybersecurity governance and risk", legalStatus: "VOLUNTARY", effectiveDate: "2024-02-26", mappedControls: 0, compliancePct: 0, owner: "" },
      { id: 7, code: "NIST-800-53", name: "NIST SP 800-53", edition: "Rev. 5", coverage: "Security and privacy controls", legalStatus: "VOLUNTARY", effectiveDate: "2020-09-23", mappedControls: 0, compliancePct: 0, owner: "" },
      { id: 8, code: "NIST-800-30", name: "NIST SP 800-30", edition: "Rev. 1", coverage: "IT risk assessment methodology", legalStatus: "VOLUNTARY", effectiveDate: "2012-09-17", mappedControls: 0, compliancePct: 0, owner: "" },
      { id: 9, code: "COBIT2019", name: "COBIT 2019", edition: "2019", coverage: "IT governance and management objectives", legalStatus: "VOLUNTARY", effectiveDate: "2018-11-01", mappedControls: 0, compliancePct: 0, owner: "" },
      { id: 10, code: "CIS-V8", name: "CIS Controls v8", edition: "v8.1", coverage: "Technical security baseline controls", legalStatus: "VOLUNTARY", effectiveDate: "2024-06-25", mappedControls: 0, compliancePct: 0, owner: "" },
      { id: 11, code: "SWIFT-CSP", name: "SWIFT CSP", edition: "CSCF v2026", coverage: "SWIFT security assurance & attestation", legalStatus: "MANDATORY", effectiveDate: "2026-07-01", mappedControls: 0, compliancePct: 0, owner: "" },
      { id: 12, code: "PCI-DSS", name: "PCI DSS", edition: "v4.0.1", coverage: "Payment card data security", legalStatus: "CONTRACTUAL", effectiveDate: "2025-03-31", mappedControls: 0, compliancePct: 0, owner: "" },
      { id: 13, code: "ITIL4", name: "ITIL 4", edition: "4th Ed.", coverage: "IT service management practices", legalStatus: "VOLUNTARY", effectiveDate: "2019-02-18", mappedControls: 0, compliancePct: 0, owner: "" },
      { id: 14, code: "ISO31000", name: "ISO 31000", edition: "2018", coverage: "Risk management principles & framework", legalStatus: "VOLUNTARY", effectiveDate: "2018-02-15", mappedControls: 0, compliancePct: 0, owner: "" },
      { id: 15, code: "ISO20000", name: "ISO 20000-1", edition: "2018", coverage: "IT service management system", legalStatus: "VOLUNTARY", effectiveDate: "2018-09-15", mappedControls: 0, compliancePct: 0, owner: "" },
    ],
    vulnerabilities: [],
    socAlerts: [],
    iamAccessReviews: [],
    networkRules: [],
    dcDbAssurance: [],
    itAssets: [],
    itServices: [],
    digitalApis: [],
    bcpDrPlans: [],
    resilienceMetrics: [],
    workflowStates: {},
    auditTrail: [],
    thresholds: { ...DEFAULT_IT_GRC_THRESHOLDS },
    evidenceRequests: [],
    policyAttestations: [],
    postIncidentReviews: [],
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
