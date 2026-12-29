export const RISK_FRAMEWORKS_VIEW_KEY = "Risk Frameworks Hub";

export type RiskFrameworkId =
  | "ISO_31000"
  | "IEC_31010"
  | "COSO_ERM"
  | "ISO_27005"
  | "ISO_22301"
  | "NIST_AI_RMF"
  | "ISO_37000"
  | "ISO_37301";

export type RequirementStatus =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "PARTIAL"
  | "IMPLEMENTED"
  | "GAP"
  | "NOT_APPLICABLE";

export type FrameworkCategory =
  | "GOVERNANCE"
  | "ENTERPRISE"
  | "ASSESSMENT"
  | "STRATEGY"
  | "COMPLIANCE"
  | "CYBER"
  | "RESILIENCE"
  | "AI_GOVERNANCE";

export const FRAMEWORK_CATEGORY_LABELS: Record<FrameworkCategory, string> = {
  GOVERNANCE: "Governance & Ethics",
  ENTERPRISE: "Enterprise ERM",
  ASSESSMENT: "Assessment Methods",
  STRATEGY: "Strategy & Performance",
  COMPLIANCE: "Compliance Management",
  CYBER: "Information Security",
  RESILIENCE: "Business Continuity",
  AI_GOVERNANCE: "AI Governance",
};

export interface RiskFrameworkDefinition {
  id: RiskFrameworkId;
  code: string;
  name: string;
  edition: string;
  category: FrameworkCategory;
  shortTitle: string;
  tagline: string;
  purpose: string;
  bankingScope: string;
  regulatoryAlignment: string;
  lifecyclePhases: string[];
  primaryOutputs: string[];
  keyOwnerRole: string;
  reviewCadence: string;
}

export interface RiskFrameworkRequirement {
  id: string;
  frameworkId: RiskFrameworkId;
  section: string;
  clauseRef: string;
  title: string;
  description: string;
  expectedEvidence: string;
  status: RequirementStatus;
  maturityLevel: 0 | 1 | 2 | 3 | 4 | 5;
  owner: string;
  targetDate: string;
  evidenceRef: string;
  reviewerName: string;
  notes: string;
  updatedAt: string;
  updatedBy: string;
}

export interface IecTechniqueRef {
  code: string;
  name: string;
  category: "IDENTIFICATION" | "ANALYSIS" | "EVALUATION" | "SUPPORTING";
  approach: "QUALITATIVE" | "SEMI_QUANTITATIVE" | "QUANTITATIVE" | "HYBRID";
  complexity: "LOW" | "MEDIUM" | "HIGH";
  dataNeed: "LOW" | "MEDIUM" | "HIGH";
  phases: ("IDENTIFY" | "ANALYZE" | "EVALUATE")[];
  bankingUseCases: string[];
  strength: string;
  limitation: string;
}

export interface RiskAppetiteStatement {
  id: number;
  domain: string;
  statement: string;
  metricName: string;
  toleranceLimit: string;
  escalationTrigger: string;
  currentStatus: "WITHIN_APPETITE" | "NEAR_LIMIT" | "BREACHED" | "UNDER_REVIEW";
  owner: string;
  boardApprovalDate: string;
  updatedAt: string;
}

export interface TechniqueAssessmentRecord {
  id: number;
  refCode: string;
  techniqueCode: string;
  techniqueName: string;
  targetScope: string;
  phase: "IDENTIFY" | "ANALYZE" | "EVALUATE";
  facilitator: string;
  assessmentDate: string;
  findingsCount: number;
  linkedRiskCode: string;
  summary: string;
  status: "PLANNED" | "IN_PROGRESS" | "COMPLETED" | "REVIEWED";
  updatedAt: string;
}

export interface CosoObjectiveLink {
  id: number;
  objCode: string;
  strategicObjective: string;
  cosoComponent: string;
  kpiTarget: string;
  keyRisk: string;
  toleranceBand: string;
  alignmentStatus: "ON_TRACK" | "AT_RISK" | "OFF_TRACK" | "NOT_ASSESSED";
  owner: string;
  reviewDate: string;
  updatedAt: string;
}

export interface Iso27005RiskRecord {
  id: number;
  refCode: string;
  assetName: string;
  assetCriticality: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  threatScenario: string;
  vulnerability: string;
  existingControls: string;
  inherentLikelihood: 1 | 2 | 3 | 4 | 5;
  inherentImpact: 1 | 2 | 3 | 4 | 5;
  inherentScore: number;
  treatmentOption: "MODIFY" | "RETAIN" | "AVOID" | "SHARE";
  residualLikelihood: 1 | 2 | 3 | 4 | 5;
  residualImpact: 1 | 2 | 3 | 4 | 5;
  residualScore: number;
  owner: string;
  dueDate: string;
  acceptanceStatus: "DRAFT" | "PENDING_ACCEPTANCE" | "ACCEPTED" | "MITIGATING" | "CLOSED";
  updatedAt: string;
}

export interface BiaRecord {
  id: number;
  refCode: string;
  processName: string;
  businessUnit: string;
  tier: "TIER_1" | "TIER_2" | "TIER_3";
  mtpdHours: number;
  rtoHours: number;
  rpoMinutes: number;
  impact2h: "LOW" | "MEDIUM" | "HIGH" | "SEVERE";
  impact24h: "LOW" | "MEDIUM" | "HIGH" | "SEVERE";
  impact72h: "LOW" | "MEDIUM" | "HIGH" | "SEVERE";
  recoveryStrategy: string;
  dependencies: string;
  lastTestDate: string;
  testOutcome: "NOT_TESTED" | "PASS" | "PASS_WITH_GAPS" | "FAIL";
  owner: string;
  updatedAt: string;
}

export interface NistAiRiskRecord {
  id: number;
  refCode: string;
  systemName: string;
  businessUnit: string;
  vendorOrModel: string;
  riskTier: "UNACCEPTABLE" | "HIGH" | "LIMITED" | "MINIMAL";
  rmfStage: "GOVERN" | "MAP" | "MEASURE" | "MANAGE";
  dataResidency: "ON_PREM_ET" | "APPROVED_HYBRID" | "CROSS_BORDER_REVIEW" | "PENDING";
  humanOversight: "HUMAN_IN_LOOP" | "HUMAN_ON_LOOP" | "HUMAN_IN_COMMAND" | "NONE";
  biasStatus: "VERIFIED" | "TESTING" | "ISSUE_FOUND" | "NOT_TESTED";
  explainabilityStatus: "DOCUMENTED" | "PARTIAL" | "OPAQUE" | "NOT_ASSESSED";
  owner: string;
  nextReviewDate: string;
  status: "ACTIVE" | "PILOT" | "RESTRICTED" | "RETIRED";
  updatedAt: string;
}

export interface RiskFrameworkAuditEvent {
  id: number;
  timestamp: string;
  actor: string;
  actorRole: string;
  frameworkId: RiskFrameworkId | "ALL";
  action: "ASSESSED" | "CREATED" | "UPDATED" | "DELETED";
  targetRef: string;
  summary: string;
}

export interface Iso37000CharterRecord {
  id: number;
  refCode: string;
  principleRef: string;
  bodyOrRole: string;
  charterItem: string;
  decisionRights: string;
  kpiMetric: string;
  status: "ACTIVE" | "UNDER_REVIEW" | "GAP" | "DRAFT";
  owner: string;
  approvalDate: string;
  updatedAt: string;
}

export interface Iso37301ObligationRecord {
  id: number;
  refCode: string;
  sourceType: "LAW" | "REGULATOR" | "CONTRACT" | "POLICY" | "SHARIAH";
  obligationTitle: string;
  authority: string;
  kciMetric: string;
  controlRef: string;
  complianceStatus: "COMPLIANT" | "PARTIAL" | "NON_COMPLIANT" | "NOT_ASSESSED";
  owner: string;
  nextReviewDate: string;
  updatedAt: string;
}

export interface RiskFrameworksStoreState {
  requirements: RiskFrameworkRequirement[];
  appetiteStatements: RiskAppetiteStatement[];
  techniqueAssessments: TechniqueAssessmentRecord[];
  cosoObjectives: CosoObjectiveLink[];
  iso27005Risks: Iso27005RiskRecord[];
  biaRecords: BiaRecord[];
  aiRiskRecords: NistAiRiskRecord[];
  iso37000Charter: Iso37000CharterRecord[];
  iso37301Obligations: Iso37301ObligationRecord[];
  auditLog: RiskFrameworkAuditEvent[];
}

export const RISK_FRAMEWORK_DEFINITIONS: RiskFrameworkDefinition[] = [
  {
    id: "ISO_31000",
    code: "ISO 31000",
    name: "ISO 31000:2018",
    edition: "2018 (2nd Ed.)",
    category: "ENTERPRISE",
    shortTitle: "Enterprise Risk Management",
    tagline: "Principles, governance framework, and structured risk management process.",
    purpose: "Establishes bank-wide risk vocabulary, accountability, risk appetite, and consistent decision-making across credit, liquidity, operational, IFB, and technology risks.",
    bankingScope: "Board Risk Committee, Executive Risk Management, all business lines and support divisions",
    regulatoryAlignment: "NBE Risk Management Guidelines · Basel II/III Pillar 2 · IFSB-1 (IFB Risk)",
    lifecyclePhases: ["Scope & Context", "Risk Assessment", "Risk Treatment", "Monitoring & Review", "Recording & Reporting"],
    primaryOutputs: ["Risk Management Policy", "Risk Appetite Statement", "Enterprise Risk Register", "Board Risk Reports"],
    keyOwnerRole: "Chief Risk Officer",
    reviewCadence: "Quarterly / Annual Policy Review",
  },
  {
    id: "IEC_31010",
    code: "IEC 31010",
    name: "IEC 31010:2019",
    edition: "2019 (2nd Ed.)",
    category: "ASSESSMENT",
    shortTitle: "Risk Assessment Techniques",
    tagline: "Practical toolkit of analytical techniques for identifying, analyzing, and evaluating uncertainty.",
    purpose: "Guides risk teams on selecting the right qualitative, semi-quantitative, or quantitative assessment method based on data maturity, complexity, and consequence severity.",
    bankingScope: "Operational Risk, IT Risk, Model Risk, Credit Stress Testing, BCM, Internal Audit",
    regulatoryAlignment: "Supports ISO 31000 · NBE Stress Testing · ICAAP / Scenario Analysis",
    lifecyclePhases: ["Elicit Views", "Identify Risks", "Analyze Causes & Controls", "Estimate Probability & Impact", "Evaluate & Rank"],
    primaryOutputs: ["Technique Selection Record", "Bow-Tie / FMEA / Fault Tree Studies", "Stress Scenario Inputs", "Risk Ratings"],
    keyOwnerRole: "IT & Enterprise Risk Managers",
    reviewCadence: "Per Assessment Cycle",
  },
  {
    id: "COSO_ERM",
    code: "COSO ERM",
    name: "COSO ERM (2017)",
    edition: "Integrating with Strategy & Performance",
    category: "STRATEGY",
    shortTitle: "Strategic Risk & Performance",
    tagline: "Links governance, corporate strategy, KPIs, and organizational culture to resilient performance.",
    purpose: "Embeds risk consideration directly into strategic planning, capital allocation, product launches, and performance measurement so risk informs competitive choices.",
    bankingScope: "Executive Management, Strategic Planning, Finance, Board Risk & Audit Committees",
    regulatoryAlignment: "SOX / ICFR · Corporate Governance Code · NBE Strategic Risk Oversight",
    lifecyclePhases: ["Governance & Culture", "Strategy & Objectives", "Performance", "Review & Revision", "Info & Reporting"],
    primaryOutputs: ["Strategy-Risk Alignment Matrix", "Culture & Ethics Charter", "KPI/KRI Tolerance Bands", "Performance Reviews"],
    keyOwnerRole: "Chief Executive & Risk Officer",
    reviewCadence: "Semi-Annual / Strategic Cycle",
  },
  {
    id: "ISO_27005",
    code: "ISO/IEC 27005",
    name: "ISO/IEC 27005:2022",
    edition: "2022 (4th Ed.)",
    category: "CYBER",
    shortTitle: "Information Security Risk Management",
    tagline: "Asset-threat-vulnerability risk assessment and treatment supporting ISO/IEC 27001.",
    purpose: "Provides a rigorous, repeatable method for assessing confidentiality, integrity, and availability risks across core banking, payment switches, APIs, databases, and cloud partners.",
    bankingScope: "InfoSec, Cybersecurity Operations, Core Banking, Digital Channels, Third-Party IT",
    regulatoryAlignment: "ISO/IEC 27001:2022 · NBE Cyber Security Directive · INSA · PCI DSS · SWIFT CSP",
    lifecyclePhases: ["Context", "Risk Identification", "Risk Analysis", "Risk Evaluation", "Risk Treatment", "Acceptance & Monitoring"],
    primaryOutputs: ["ATVC Risk Register", "Statement of Applicability Inputs", "Treatment Plan", "Residual Risk Acceptance Sign-offs"],
    keyOwnerRole: "CISO / IS Security Officer",
    reviewCadence: "Quarterly / Post-Change",
  },
  {
    id: "ISO_22301",
    code: "ISO 22301",
    name: "ISO 22301:2019",
    edition: "2019 (2nd Ed.)",
    category: "RESILIENCE",
    shortTitle: "Business Continuity Management",
    tagline: "End-to-end resilience, BIA, RTO/RPO targets, crisis response, and recovery testing.",
    purpose: "Ensures critical banking services—clearing, mobile banking, core ledger, branch operations, and SWIFT—withstand severe disruptions and recover within regulatory tolerances.",
    bankingScope: "BCM, IT Infrastructure & DR, Payments Ops, Branch Network, Crisis Management Team",
    regulatoryAlignment: "NBE Business Continuity Directive · Operational Resilience Standards · SWIFT CSP",
    lifecyclePhases: ["Context & Leadership", "BIA & Risk Assessment", "BC Strategies", "Plans & Crisis Response", "Exercises & Testing", "Continuous Improvement"],
    primaryOutputs: ["Business Impact Analysis (BIA)", "BCP & DR Runbooks", "Call Trees", "Test & Post-Incident Reports"],
    keyOwnerRole: "Business Continuity Manager",
    reviewCadence: "Semi-Annual / Annual Live Drill",
  },
  {
    id: "NIST_AI_RMF",
    code: "NIST AI RMF",
    name: "NIST AI RMF 1.0",
    edition: "AI 100-1 (2023)",
    category: "AI_GOVERNANCE",
    shortTitle: "AI Risk Management Framework",
    tagline: "Lifecycle governance, mapping, measurement, and management of trustworthy AI systems.",
    purpose: "Addresses model drift, credit/IFB scoring bias, hallucination, explainability, data residency, privacy, and third-party LLM exposure across banking AI initiatives.",
    bankingScope: "Data Science, Digital Banking, Model Risk Management, Compliance, DPO, IS Audit",
    regulatoryAlignment: "ISO/IEC 42001:2023 · NBE Data Protection & Outsourcing · Internal AI AUP",
    lifecyclePhases: ["GOVERN", "MAP", "MEASURE", "MANAGE"],
    primaryOutputs: ["AI System Inventory & Tiers", "Bias & Robustness Test Logs", "Human Oversight Design", "Model Incident Playbooks"],
    keyOwnerRole: "Head of Data/AI & Model Risk Lead",
    reviewCadence: "Quarterly / Model Retraining",
  },
  {
    id: "ISO_37000",
    code: "ISO 37000",
    name: "ISO 37000:2021",
    edition: "2021 (1st Ed.)",
    category: "GOVERNANCE",
    shortTitle: "Governance of Organizations",
    tagline: "11 governance principles establishing direction, oversight, accountability, and ethical stewardship.",
    purpose: "Defines Board and executive governance principles—purpose, value generation, strategy, oversight, accountability, stakeholder engagement, ethics, data & decisions, risk, sustainability, and viability—aligned to banking oversight.",
    bankingScope: "Board of Directors, Board Risk & IT Committees, Executive Management, Corporate Secretary, Shariah Board",
    regulatoryAlignment: "NBE Corporate Governance Directive · IIA Three Lines Model · IFSB-3 (IFB Governance)",
    lifecyclePhases: ["Direct (Purpose & Strategy)", "Oversee (Accountability & Risk)", "Steward (Ethics & Decisions)", "Evaluate (KPIs & Viability)"],
    primaryOutputs: ["Governance Charter", "Decision Rights & DoA Matrix", "Board Oversight Calendar", "Strategic KPI Reviews"],
    keyOwnerRole: "Board Secretary & Chief Governance Officer",
    reviewCadence: "Annual Board Evaluation / Quarterly Oversight",
  },
  {
    id: "ISO_37301",
    code: "ISO 37301",
    name: "ISO 37301:2021",
    edition: "2021 (1st Ed.)",
    category: "COMPLIANCE",
    shortTitle: "Compliance Management Systems",
    tagline: "Certifiable CMS framework mapping legal/regulatory obligations, controls, KCIs, and speak-up integrity.",
    purpose: "Embeds compliance obligations from NBE, INSA, PCI DSS, SWIFT, privacy laws, and Shariah rulings into daily banking controls, KCI monitoring, regulatory change reviews, and non-retaliation concerns management.",
    bankingScope: "Compliance Function, Legal, IT Compliance, AML/CFT, DPO, Shariah Compliance, All Control Owners",
    regulatoryAlignment: "NBE Directives · ISO 37002 (Whistleblowing) · INSA · PCI DSS · SWIFT CSP · AML/CFT",
    lifecyclePhases: ["Context & Obligations", "Leadership & Culture", "Planning & Controls", "Operation & Speak-Up", "KCI Evaluation", "Improvement"],
    primaryOutputs: ["Compliance Obligations Register", "Control Effectiveness (KCI) Reports", "Regulatory Change Log", "Investigation Case Records"],
    keyOwnerRole: "Chief Compliance Officer",
    reviewCadence: "Continuous / Quarterly Regulatory Review",
  },
];

export interface Iso31000GuidelineItem {
  ref: string;
  title: string;
  guidance: string;
  bankingCheckpoint: string;
}

export interface Iso31000ReferenceNote {
  code: string;
  title: string;
  role: string;
  detail: string;
}

export const ISO_31000_GUIDELINES = {
  standardHeader: {
    designation: "ISO 31000:2018 (2nd Edition)",
    title: "Risk management — Guidelines",
    statusNote: "Guidance standard (non-certifiable) · Supersedes ISO 31000:2009",
    corePrinciple:
      "Creating and protecting value is the primary purpose of risk management. Risk is defined as the effect of uncertainty on objectives — positive, negative, or both.",
    scopeNote:
      "Applies across all banking activities, including Board decision-making, credit, liquidity, operational, Shariah/IFB compliance, cybersecurity, and third-party oversight.",
    threeLinesNote:
      "Integrates with the Three Lines of Defense: business units own risk (1st line), Enterprise/IT Risk & Compliance set policy and challenge (2nd line), and Internal Audit provides independent assurance (3rd line).",
  },
  principles: [
    {
      ref: "4.a",
      title: "Integrated",
      guidance: "Risk management is an integral part of all organizational activities, not a standalone compliance exercise.",
      bankingCheckpoint: "Embed risk sign-off into credit committees, CAB changes, product launches, and vendor onboarding.",
    },
    {
      ref: "4.b",
      title: "Structured and comprehensive",
      guidance: "A systematic, repeatable approach yields consistent and comparable results across business lines.",
      bankingCheckpoint: "Use a single enterprise 5×5 likelihood/impact rating scale and standardized risk taxonomy.",
    },
    {
      ref: "4.c",
      title: "Customized",
      guidance: "The framework and process are proportionate to the bank's external/internal context and objectives.",
      bankingCheckpoint: "Calibrate risk appetite thresholds separately for core banking, digital channels, and IFB windows.",
    },
    {
      ref: "4.d",
      title: "Inclusive",
      guidance: "Appropriate, timely involvement of stakeholders enables their knowledge and views to be considered.",
      bankingCheckpoint: "Involve Finance, IT Ops, Legal, Shariah Board, and branch representatives in RCSA workshops.",
    },
    {
      ref: "4.e",
      title: "Dynamic",
      guidance: "Risks emerge, change, or disappear as external and internal context evolves; anticipate and respond promptly.",
      bankingCheckpoint: "Trigger out-of-cycle reassessments after NBE circular updates, cyber alerts, or major outages.",
    },
    {
      ref: "4.f",
      title: "Best available information",
      guidance: "Inputs draw on historical data, current experience, forecasts, and expert judgment while stating limitations.",
      bankingCheckpoint: "Pair loss/incident logs and KRI trends with documented data-quality caveats for Board packs.",
    },
    {
      ref: "4.g",
      title: "Human and cultural factors",
      guidance: "Behavior, incentives, and risk culture significantly influence risk management at every level.",
      bankingCheckpoint: "Link performance scorecards to control adherence and encourage blame-free incident escalation.",
    },
    {
      ref: "4.h",
      title: "Continual improvement",
      guidance: "Risk management improves continuously through learning, experience, and periodic maturity reviews.",
      bankingCheckpoint: "Run annual ERM effectiveness reviews and feed PIR lessons learned back into policy updates.",
    },
  ] as Iso31000GuidelineItem[],
  frameworkElements: [
    {
      ref: "5.2",
      title: "Leadership and commitment",
      guidance: "Top management and oversight bodies ensure risk management is integrated, funded, and clearly assigned.",
      bankingCheckpoint: "Board Risk Committee approves the Risk Management Charter and annual Risk Appetite Statement.",
    },
    {
      ref: "5.3",
      title: "Integration",
      guidance: "Embed risk accountability into governance structures, reporting lines, and organizational roles.",
      bankingCheckpoint: "Publish the Three Lines of Defense mandate and escalation thresholds in policy.",
    },
    {
      ref: "5.4",
      title: "Design",
      guidance: "Understand internal/external context, articulate commitment, assign authorities, allocate resources, and establish communication.",
      bankingCheckpoint: "Document regulatory obligations (NBE, INSA, PCI, SWIFT) and fund risk tooling and staffing.",
    },
    {
      ref: "5.5",
      title: "Implementation",
      guidance: "Execute an explicit rollout plan identifying where, when, and how risk decisions are made and reviewed.",
      bankingCheckpoint: "Cascade RCSA templates, KRI dashboards, and treatment workflows across divisions.",
    },
    {
      ref: "5.6",
      title: "Evaluation",
      guidance: "Periodically measure framework performance against its purpose, indicators, and expected behaviors.",
      bankingCheckpoint: "Report KRI breach trends, overdue CAPAs, and assessment completion rates quarterly.",
    },
    {
      ref: "5.7",
      title: "Improvement",
      guidance: "Adapt and enhance the framework continuously as context, strategy, or maturity gaps shift.",
      bankingCheckpoint: "Track annual framework maturity upgrades and update methodologies following audits.",
    },
  ] as Iso31000GuidelineItem[],
  processStages: [
    {
      ref: "6.2",
      title: "Communication and consultation",
      guidance: "Ongoing two-way dialogue throughout every stage to build shared understanding of risk and decisions.",
      bankingCheckpoint: "Hold quarterly risk forum sessions with business heads, IT, Compliance, and Audit.",
    },
    {
      ref: "6.3",
      title: "Scope, context and criteria",
      guidance: "Define boundaries, internal/external drivers, and risk evaluation criteria before starting assessment.",
      bankingCheckpoint: "Approve risk appetite limits, financial impact bands, and regulatory tolerance ceilings.",
    },
    {
      ref: "6.4",
      title: "Risk assessment (Identify · Analyze · Evaluate)",
      guidance: "Find and describe risks (6.4.2), quantify causes/likelihood/impact/controls (6.4.3), and prioritize vs. criteria (6.4.4).",
      bankingCheckpoint: "Select fit-for-purpose IEC 31010 methods (heatmap, Bow-Tie, FMEA, scenario analysis).",
    },
    {
      ref: "6.5",
      title: "Risk treatment",
      guidance: "Select and implement options to avoid, pursue, remove source, change likelihood/impact, share, or retain risk.",
      bankingCheckpoint: "Assign named owners, budgets, target dates, and obtain executive sign-off for retained risk.",
    },
    {
      ref: "6.6",
      title: "Monitoring and review",
      guidance: "Continuous checking of risk levels, control effectiveness, and treatment plan execution.",
      bankingCheckpoint: "Track automated KRI threshold breaches and perform scheduled control testing.",
    },
    {
      ref: "6.7",
      title: "Recording and reporting",
      guidance: "Document methods, assumptions, decisions, and outcomes to provide transparency and auditability.",
      bankingCheckpoint: "Maintain immutable register audit logs and submit quarterly Board Risk Packs.",
    },
  ] as Iso31000GuidelineItem[],
  referenceNotes: [
    {
      code: "ISO Guide 73",
      title: "Risk management — Vocabulary",
      role: "Terminology companion",
      detail: "Defines core terms referenced by ISO 31000:2018 including risk source, event, consequence, likelihood, control, residual risk, and risk owner.",
    },
    {
      code: "IEC 31010:2019",
      title: "Risk assessment techniques",
      role: "Analytical companion",
      detail: "Provides selection guidance for 40+ qualitative, semi-quantitative, and quantitative techniques supporting Clause 6.4 risk assessment.",
    },
    {
      code: "ISO/IEC 27005:2022",
      title: "Information security risk management",
      role: "Domain specialization",
      detail: "Applies ISO 31000 principles specifically to CIA threats, vulnerabilities, and controls supporting ISO/IEC 27001 ISMS compliance.",
    },
    {
      code: "ISO 22301:2019",
      title: "Business continuity management",
      role: "Resilience specialization",
      detail: "Extends risk treatment and monitoring into BIA, MTPD/RTO/RPO targets, crisis response, and live DR exercises.",
    },
    {
      code: "NBE Risk Guidelines",
      title: "National Bank of Ethiopia supervisory alignment",
      role: "Regulatory baseline",
      detail: "Aligns Board risk governance, Risk Appetite Statement, internal control adequacy, and periodic risk reporting with NBE expectations.",
    },
    {
      code: "IFSB-1 / Basel Pillar 2",
      title: "Banking & Interest-Free Banking risk principles",
      role: "Prudential reference",
      detail: "Covers enterprise risk identification across credit, liquidity, operational, Shariah non-compliance, rate-of-return, and technology risks.",
    },
  ] as Iso31000ReferenceNote[],
};

export const ISO_37000_PRINCIPLES: Iso31000GuidelineItem[] = [
  { ref: "P1", title: "Purpose", guidance: "Establish a clear organizational purpose defining why the bank exists and the value it intends to deliver.", bankingCheckpoint: "Board-approved mission charter aligning commercial and IFB ethical banking mandates." },
  { ref: "P2", title: "Value generation", guidance: "Define value creation outcomes across financial stability, customer fairness, trust, and stakeholder equity.", bankingCheckpoint: "Balanced strategic KPIs measuring sustainable growth, resilience, and service availability." },
  { ref: "P3", title: "Strategy", guidance: "Direct the bank through coherent strategies aligned to purpose, risk appetite, and capital capacity.", bankingCheckpoint: "Annual IT & Digital Banking strategy approved alongside enterprise risk appetite limits." },
  { ref: "P4", title: "Oversight", guidance: "Assure that strategy, risk controls, and compliance perform effectively through objective challenge.", bankingCheckpoint: "Independent Board Risk & Audit Committee review of quarterly KRI/KCI/KPI packs." },
  { ref: "P5", title: "Accountability", guidance: "Ensure clear delegation of authority, decision rights, and answerability for outcomes at every tier.", bankingCheckpoint: "Published bank-wide RACI & DoA matrix linking committees, executives, and 3LoD." },
  { ref: "P6", title: "Stakeholder engagement", guidance: "Engage regulators, depositors, staff, shareholders, and partners transparently and responsibly.", bankingCheckpoint: "Structured NBE/INSA reporting cadence and customer grievance escalation channels." },
  { ref: "P7", title: "Leadership", guidance: "Model ethical tone-at-the-top, integrity, inclusiveness, and sound risk culture across leadership.", bankingCheckpoint: "Executive attestation to Code of Conduct and Shariah governance principles." },
  { ref: "P8", title: "Data and decisions", guidance: "Ground governance decisions in accurate, timely, secure, and transparent enterprise data.", bankingCheckpoint: "Data quality governance, model/AI oversight gates, and immutable audit trails." },
  { ref: "P9", title: "Risk governance", guidance: "Integrate uncertainty management into strategic choices and safeguard enterprise resilience.", bankingCheckpoint: "Approve enterprise Risk Appetite Statement and monitor ISO 31000 escalations." },
  { ref: "P10", title: "Social responsibility", guidance: "Operate responsibly toward communities, environment, fair finance, and privacy rights.", bankingCheckpoint: "Ethical financing, data protection (RoPA), and responsible AI policies." },
  { ref: "P11", title: "Viability and performance over time", guidance: "Protect long-term operational continuity, solvency, and adaptability against disruption.", bankingCheckpoint: "Annual DR failover assurance, capital stress tests, and succession plans." },
];

export const ISO_37301_GUIDELINES: Iso31000GuidelineItem[] = [
  { ref: "Cl. 4.5", title: "Compliance obligations inventory", guidance: "Systematically identify, document, and monitor applicable laws, regulations, directives, and voluntary commitments.", bankingCheckpoint: "Maintain a live register covering NBE, INSA, PCI DSS, SWIFT, privacy, and Shariah rulings." },
  { ref: "Cl. 4.6", title: "Compliance risk assessment", guidance: "Link obligations to failure scenarios, assess likelihood/impact, and prioritize preventive controls.", bankingCheckpoint: "Map high-impact regulatory obligations directly to IT controls and KRIs/KCIs." },
  { ref: "Cl. 5", title: "Leadership & compliance culture", guidance: "Board and management uphold independence of compliance, resource adequacy, and ethical tone.", bankingCheckpoint: "Ensure CCO direct reporting line to Board Risk/Audit Committee with zero conflict." },
  { ref: "Cl. 8.1–8.2", title: "Operational controls & third parties", guidance: "Embed automated/manual controls across internal systems and outsourced banking vendors.", bankingCheckpoint: "Enforce Maker/Checker SoD, DLP/IAM checks, and third-party SLA compliance clauses." },
  { ref: "Cl. 8.3", title: "Raising concerns (Speak-Up)", guidance: "Provide confidential, anonymous, non-retaliatory channels to report suspected non-compliance or misconduct.", bankingCheckpoint: "Operate a protected whistleblowing intake & triage ledger (aligned to ISO 37002)." },
  { ref: "Cl. 8.4", title: "Investigation processes", guidance: "Investigate reported concerns promptly, objectively, and independently with root-cause documentation.", bankingCheckpoint: "Track investigation SLA, investigator independence, evidence preservation, and corrective actions." },
  { ref: "Cl. 9.1", title: "Monitoring, measurement & KCIs", guidance: "Evaluate compliance performance using verifiable indicators, control testing, and audit evidence.", bankingCheckpoint: "Track Key Control Indicators (KCIs) with GREEN/AMBER/RED automated thresholds." },
  { ref: "Cl. 10", title: "Nonconformity & continual improvement", guidance: "Remediate breaches systematically, track regulatory change impacts, and refine the CMS continuously.", bankingCheckpoint: "Close NBE/Audit findings with CAPA verification and periodic regulatory circular reviews." },
];

export const IEC_31010_TECHNIQUES: IecTechniqueRef[] = [
  {
    code: "B-1",
    name: "Structured Brainstorming",
    category: "IDENTIFICATION",
    approach: "QUALITATIVE",
    complexity: "LOW",
    dataNeed: "LOW",
    phases: ["IDENTIFY"],
    bankingUseCases: ["New IFB product launch", "Annual RCSA workshop", "Emerging cyber risk discovery"],
    strength: "Rapidly surfaces cross-functional viewpoints with minimal tooling.",
    limitation: "Susceptible to groupthink without skilled facilitation.",
  },
  {
    code: "B-2",
    name: "Delphi Technique",
    category: "IDENTIFICATION",
    approach: "QUALITATIVE",
    complexity: "MEDIUM",
    dataNeed: "LOW",
    phases: ["IDENTIFY", "ANALYZE"],
    bankingUseCases: ["Macroeconomic risk ranking", "Geopolitical & FX disruption outlook", "Board risk prioritization"],
    strength: "Reduces peer pressure via anonymous iterative expert rounds.",
    limitation: "Time-consuming across senior leadership schedules.",
  },
  {
    code: "B-4",
    name: "SWIFT (Structured What-If)",
    category: "IDENTIFICATION",
    approach: "QUALITATIVE",
    complexity: "MEDIUM",
    dataNeed: "LOW",
    phases: ["IDENTIFY", "ANALYZE"],
    bankingUseCases: ["Core banking migration", "EthSwitch/Telebirr API upgrade", "Data center failover review"],
    strength: "Efficient system-level walkthrough using structured prompt words.",
    limitation: "Depends heavily on domain experience of participants.",
  },
  {
    code: "B-5",
    name: "Scenario Analysis",
    category: "ANALYSIS",
    approach: "HYBRID",
    complexity: "MEDIUM",
    dataNeed: "MEDIUM",
    phases: ["IDENTIFY", "ANALYZE", "EVALUATE"],
    bankingUseCases: ["Ransomware payout/downtime stress", "Liquidity run modeling", "Severe power/fiber outage"],
    strength: "Explores plausible tail events without requiring full historical loss data.",
    limitation: "Scenarios may miss unprecedented combinations or carry narrative bias.",
  },
  {
    code: "B-6",
    name: "Business Impact Analysis (BIA)",
    category: "ANALYSIS",
    approach: "SEMI_QUANTITATIVE",
    complexity: "MEDIUM",
    dataNeed: "MEDIUM",
    phases: ["ANALYZE", "EVALUATE"],
    bankingUseCases: ["ISO 22301 MTPD/RTO/RPO setting", "SWIFT & clearing criticality", "Vendor exit impact"],
    strength: "Directly links service downtime to financial, regulatory, and customer impact.",
    limitation: "Requires accurate upstream dependency mapping.",
  },
  {
    code: "B-7",
    name: "Root Cause Analysis (5-Whys / Fishbone)",
    category: "ANALYSIS",
    approach: "QUALITATIVE",
    complexity: "LOW",
    dataNeed: "MEDIUM",
    phases: ["ANALYZE"],
    bankingUseCases: ["Post-incident reviews (PIR)", "Recurring payment settlement failures", "Audit finding remediation"],
    strength: "Prevents repeat incidents by isolating systemic control failures.",
    limitation: "Can oversimplify multi-causal failures if stopped too early.",
  },
  {
    code: "B-8",
    name: "FMEA / FMECA",
    category: "ANALYSIS",
    approach: "SEMI_QUANTITATIVE",
    complexity: "MEDIUM",
    dataNeed: "MEDIUM",
    phases: ["IDENTIFY", "ANALYZE", "EVALUATE"],
    bankingUseCases: ["ATM/POS hardware lifecycle", "Batch EOD profit distribution", "API gateway failure modes"],
    strength: "Systematically ranks failure modes by severity, occurrence, and detectability.",
    limitation: "Less suited to modeling cascading multi-component failures.",
  },
  {
    code: "B-9",
    name: "Fault Tree Analysis (FTA)",
    category: "ANALYSIS",
    approach: "QUANTITATIVE",
    complexity: "HIGH",
    dataNeed: "HIGH",
    phases: ["ANALYZE"],
    bankingUseCases: ["CBS complete outage probability", "Single-point-of-failure discovery", "Power/UPS redundancy audit"],
    strength: "Visually maps logical AND/OR combinations leading to a top event.",
    limitation: "Requires component failure probabilities for quantitative output.",
  },
  {
    code: "B-10",
    name: "Event Tree Analysis (ETA)",
    category: "ANALYSIS",
    approach: "QUANTITATIVE",
    complexity: "MEDIUM",
    dataNeed: "MEDIUM",
    phases: ["ANALYZE"],
    bankingUseCases: ["Cyber breach containment outcomes", "Fire/UPS transfer sequence", "Fraud alert escalation paths"],
    strength: "Evaluates success/failure branching of preventive and detective controls.",
    limitation: "Branches grow rapidly for complex multi-stage incidents.",
  },
  {
    code: "B-12",
    name: "Bow-Tie Analysis",
    category: "ANALYSIS",
    approach: "SEMI_QUANTITATIVE",
    complexity: "MEDIUM",
    dataNeed: "MEDIUM",
    phases: ["IDENTIFY", "ANALYZE", "EVALUATE"],
    bankingUseCases: ["Credential compromise to CBS breach", "Third-party cloud outage", "Shariah non-compliance event"],
    strength: "Clear executive visual linking causes, preventive barriers, top event, and recovery barriers.",
    limitation: "Qualitative unless paired with barrier effectiveness scoring.",
  },
  {
    code: "B-17",
    name: "Monte Carlo Simulation",
    category: "ANALYSIS",
    approach: "QUANTITATIVE",
    complexity: "HIGH",
    dataNeed: "HIGH",
    phases: ["ANALYZE", "EVALUATE"],
    bankingUseCases: ["Operational loss VaR (OpRisk capital)", "Credit portfolio tail loss", "FX & liquidity stress testing"],
    strength: "Produces full probability distributions and confidence intervals.",
    limitation: "Sensitive to garbage-in assumptions and tail correlation errors.",
  },
  {
    code: "B-18",
    name: "Bayesian Networks & Influence Diagrams",
    category: "ANALYSIS",
    approach: "QUANTITATIVE",
    complexity: "HIGH",
    dataNeed: "HIGH",
    phases: ["ANALYZE"],
    bankingUseCases: ["Fraud detection false-positive tuning", "Interconnected cyber-liquidity risk", "AI model uncertainty"],
    strength: "Updates risk estimates dynamically as new incident evidence arrives.",
    limitation: "Requires specialist statistical capability and calibration data.",
  },
  {
    code: "B-20",
    name: "Consequence / Probability Matrix",
    category: "EVALUATION",
    approach: "SEMI_QUANTITATIVE",
    complexity: "LOW",
    dataNeed: "LOW",
    phases: ["ANALYZE", "EVALUATE"],
    bankingUseCases: ["Enterprise 5x5 risk heatmap", "RCSA inherent vs residual scoring", "Audit finding rating"],
    strength: "Intuitive, standardized executive communication across all bank units.",
    limitation: "Risk of scale compression and inconsistent subjective calibration.",
  },
  {
    code: "B-21",
    name: "Checklists & Taxonomy Libraries",
    category: "IDENTIFICATION",
    approach: "QUALITATIVE",
    complexity: "LOW",
    dataNeed: "LOW",
    phases: ["IDENTIFY"],
    bankingUseCases: ["NBE inspection readiness", "Vendor security due diligence", "Pre-go-live CAB clearance"],
    strength: "Ensures baseline repeatability so known hazards are never overlooked.",
    limitation: "Does not detect novel or emergent risks outside the checklist.",
  },
];

type ReqTemplate = Omit<
  RiskFrameworkRequirement,
  "status" | "maturityLevel" | "owner" | "targetDate" | "evidenceRef" | "reviewerName" | "notes" | "updatedAt" | "updatedBy"
>;

const REQUIREMENT_TEMPLATES: ReqTemplate[] = [
  // ISO 31000:2018
  { id: "iso31-p1", frameworkId: "ISO_31000", section: "Principles (Cl. 4)", clauseRef: "4.a–4.h", title: "Integrated, structured, customized, and inclusive risk principles", description: "Embed risk principles across governance, decision-making, stakeholder input, best available information, human/cultural factors, and continual improvement.", expectedEvidence: "Board-approved Risk Charter & Risk Management Policy" },
  { id: "iso31-f1", frameworkId: "ISO_31000", section: "Framework (Cl. 5)", clauseRef: "5.2", title: "Leadership and commitment", description: "Ensure Board and executive management define risk oversight accountability, allocate resources, and issue a clear risk appetite statement.", expectedEvidence: "Board Risk Committee charter, minutes & approved RAS" },
  { id: "iso31-f2", frameworkId: "ISO_31000", section: "Framework (Cl. 5)", clauseRef: "5.3–5.4", title: "Integration & framework design", description: "Align risk governance with bank structure, Three Lines of Defense model, internal/external context, and reporting lines.", expectedEvidence: "3LoD mandate, org chart & escalation matrix" },
  { id: "iso31-f3", frameworkId: "ISO_31000", section: "Framework (Cl. 5)", clauseRef: "5.5–5.7", title: "Implementation, evaluation & improvement", description: "Roll out risk procedures across business units, track KPI effectiveness, and adapt the framework annually.", expectedEvidence: "Annual ERM effectiveness review & action tracker" },
  { id: "iso31-pr1", frameworkId: "ISO_31000", section: "Process (Cl. 6)", clauseRef: "6.2–6.3", title: "Communication, consultation, scope, context & criteria", description: "Define risk rating scales (1–5 likelihood/impact), risk appetite thresholds, and stakeholder engagement workflows.", expectedEvidence: "Risk Rating Methodology & stakeholder plan" },
  { id: "iso31-pr2", frameworkId: "ISO_31000", section: "Process (Cl. 6)", clauseRef: "6.4", title: "Risk assessment (identification, analysis & evaluation)", description: "Identify sources/events, analyze likelihood, consequences, and control effectiveness, and prioritize against criteria.", expectedEvidence: "Enterprise Risk Register & RCSA outputs" },
  { id: "iso31-pr3", frameworkId: "ISO_31000", section: "Process (Cl. 6)", clauseRef: "6.5", title: "Risk treatment plans", description: "Select treatment options (avoid, mitigate, transfer, accept), assign action owners, budgets, and target dates.", expectedEvidence: "Approved treatment plans & residual risk sign-off" },
  { id: "iso31-pr4", frameworkId: "ISO_31000", section: "Process (Cl. 6)", clauseRef: "6.6–6.7", title: "Monitoring, review, recording & reporting", description: "Conduct continuous KRI monitoring, periodic reassessments, and auditable Board/regulatory risk reporting.", expectedEvidence: "Quarterly Board Risk Pack & audit log" },

  // IEC 31010:2019
  { id: "iec-01", frameworkId: "IEC_31010", section: "Governance & Planning", clauseRef: "Cl. 4–5", title: "Assessment planning & stakeholder framing", description: "Define objectives, decision needs, scope boundaries, time horizon, and competence requirements before picking a technique.", expectedEvidence: "Assessment Terms of Reference (ToR)" },
  { id: "iec-02", frameworkId: "IEC_31010", section: "Technique Selection", clauseRef: "Cl. 6", title: "Documented selection criteria", description: "Match risk assessment techniques to data availability, uncertainty type, system complexity, and quantitative rigor required.", expectedEvidence: "Technique Selection Rationale matrix" },
  { id: "iec-03", frameworkId: "IEC_31010", section: "Qualitative & Workshop", clauseRef: "Annex B.1–B.4", title: "Structured elicitation (Brainstorming, Delphi, SWIFT)", description: "Run repeatable facilitated workshops with bias-mitigation controls for operational, product, and emerging risks.", expectedEvidence: "Facilitated workshop minutes & sign-off sheets" },
  { id: "iec-04", frameworkId: "IEC_31010", section: "Causal & Barrier Analysis", clauseRef: "Annex B.7–B.12", title: "Root cause, FMEA, Fault Tree & Bow-Tie adoption", description: "Apply barrier and causal methods to critical banking processes, CBS outages, cyber threats, and recurring incidents.", expectedEvidence: "Completed Bow-Tie / FMEA / FTA workpapers" },
  { id: "iec-05", frameworkId: "IEC_31010", section: "Quantitative Modeling", clauseRef: "Annex B.17–B.18", title: "Scenario, Monte Carlo & probabilistic modeling", description: "Quantify tail-risk exposure for capital adequacy, liquidity stress, and major cyber/operational loss scenarios.", expectedEvidence: "Model validation docs & stress-test outputs" },
  { id: "iec-06", frameworkId: "IEC_31010", section: "Evaluation & Quality", clauseRef: "Cl. 6.4 / B.20", title: "Calibration, sensitivity checks & peer review", description: "Independently review matrix calibration, model assumptions, and data limitations before presenting results to committees.", expectedEvidence: "2nd-line validation sign-off & assumption log" },

  // COSO ERM (2017)
  { id: "coso-g1", frameworkId: "COSO_ERM", section: "1. Governance & Culture", clauseRef: "P1–P2", title: "Board risk oversight & operating structures", description: "Establish independent Board Risk Committee oversight, authority delegation, and clear 3LoD reporting structures.", expectedEvidence: "Board Charter & governance structure policy" },
  { id: "coso-g2", frameworkId: "COSO_ERM", section: "1. Governance & Culture", clauseRef: "P3–P5", title: "Desired culture, core values & talent", description: "Reinforce ethical conduct, whistleblowing protection, incentive alignment, and risk competency development.", expectedEvidence: "Code of Conduct, training records & KPI review" },
  { id: "coso-s1", frameworkId: "COSO_ERM", section: "2. Strategy & Objective-Setting", clauseRef: "P6–P7", title: "Business context & risk appetite definition", description: "Analyze macroeconomic, regulatory, digital, and IFB market context; codify approved risk appetite by strategic pillar.", expectedEvidence: "Annual Strategy Paper & Risk Appetite Statement" },
  { id: "coso-s2", frameworkId: "COSO_ERM", section: "2. Strategy & Objective-Setting", clauseRef: "P8–P9", title: "Alternative strategies & business objectives", description: "Stress-test strategic initiatives and set measurable, risk-aligned KPIs and tolerance bands.", expectedEvidence: "Strategic Plan risk impact assessment" },
  { id: "coso-p1", frameworkId: "COSO_ERM", section: "3. Performance", clauseRef: "P10–P12", title: "Risk identification, severity & prioritization", description: "Identify risks affecting strategic objectives, assess inherent/residual severity, and prioritize across the portfolio.", expectedEvidence: "Portfolio Risk Register & ranking criteria" },
  { id: "coso-p2", frameworkId: "COSO_ERM", section: "3. Performance", clauseRef: "P13–P14", title: "Risk responses & portfolio view", description: "Select cost-benefit risk responses and aggregate correlated exposures into a unified bank-wide portfolio view.", expectedEvidence: "Consolidated Portfolio Risk Dashboard" },
  { id: "coso-r1", frameworkId: "COSO_ERM", section: "4. Review & Revision", clauseRef: "P15–P17", title: "Substantial change, review & continuous ERM improvement", description: "Reassess risk posture after major market/system changes and drive maturity improvements in ERM capabilities.", expectedEvidence: "Trigger-based reassessment log & ERM roadmap" },
  { id: "coso-i1", frameworkId: "COSO_ERM", section: "5. Info, Comm. & Reporting", clauseRef: "P18–P20", title: "Risk information systems, communication & reporting", description: "Leverage reliable data pipelines to deliver timely risk reporting to Board, executives, staff, and regulators.", expectedEvidence: "Automated KRI/Board reporting packs" },

  // ISO/IEC 27005:2022
  { id: "iso27005-01", frameworkId: "ISO_27005", section: "Context & Criteria", clauseRef: "Cl. 5", title: "Information security risk criteria & scope", description: "Define risk acceptance criteria, CIA impact scales, asset classification tiers, and ISMS scope boundaries.", expectedEvidence: "ISRM Methodology & Asset Classification Standard" },
  { id: "iso27005-02", frameworkId: "ISO_27005", section: "Risk Identification", clauseRef: "Cl. 6.2", title: "Asset, threat & vulnerability identification", description: "Maintain current inventories of critical IT assets, threat catalogs, known CVEs, and control weaknesses.", expectedEvidence: "CMDB Asset Inventory, VAPT & threat register" },
  { id: "iso27005-03", frameworkId: "ISO_27005", section: "Risk Analysis", clauseRef: "Cl. 6.3", title: "Consequence & likelihood analysis", description: "Assess CIA consequences and threat likelihood considering existing technical and organizational controls.", expectedEvidence: "ATVC Risk Register with control scoring" },
  { id: "iso27005-04", frameworkId: "ISO_27005", section: "Risk Evaluation", clauseRef: "Cl. 6.4", title: "Risk evaluation & prioritization", description: "Compare analyzed scores against bank acceptance criteria to flag high/critical cyber exposures.", expectedEvidence: "Prioritized cyber risk treatment backlog" },
  { id: "iso27005-05", frameworkId: "ISO_27005", section: "Risk Treatment", clauseRef: "Cl. 7", title: "Treatment selection & Annex A control mapping", description: "Map treatment controls to ISO 27001:2022 Annex A, NBE/INSA requirements, PCI DSS, and SWIFT CSP.", expectedEvidence: "Statement of Applicability (SoA) & CAPA tracker" },
  { id: "iso27005-06", frameworkId: "ISO_27005", section: "Acceptance & Monitoring", clauseRef: "Cl. 7.3–9", title: "Residual risk acceptance & continuous review", description: "Obtain formal executive sign-off for retained residual risks and re-evaluate upon major changes or incidents.", expectedEvidence: "Signed Risk Acceptance Forms & quarterly review logs" },

  // ISO 22301:2019
  { id: "iso22301-01", frameworkId: "ISO_22301", section: "Context & Leadership", clauseRef: "Cl. 4–5", title: "BCMS scope, policy & crisis authority", description: "Establish BCMS scope covering critical banking channels, Board-approved BCM policy, and named Crisis Management Team.", expectedEvidence: "BCM Policy, Scope Statement & CMT Charter" },
  { id: "iso22301-02", frameworkId: "ISO_22301", section: "Planning & Support", clauseRef: "Cl. 6–7", title: "Continuity objectives, resources & competence", description: "Set measurable recovery objectives, budget DR infrastructure, and ensure trained alternate staff.", expectedEvidence: "BCM Annual Plan, budget & staff awareness logs" },
  { id: "iso22301-03", frameworkId: "ISO_22301", section: "BIA & Risk", clauseRef: "Cl. 8.2", title: "Business Impact Analysis (MTPD, RTO, RPO)", description: "Quantify disruption impacts over time and define validated MTPD, RTO, and RPO targets for all critical banking services.", expectedEvidence: "Approved BIA Register signed by business owners" },
  { id: "iso22301-04", frameworkId: "ISO_22301", section: "BC Strategies", clauseRef: "Cl. 8.3", title: "Continuity strategies & alternate site readiness", description: "Implement redundant infrastructure, DR failover capacity, remote work capability, and vendor contingencies.", expectedEvidence: "DR Architecture spec & SLA contracts" },
  { id: "iso22301-05", frameworkId: "ISO_22301", section: "Plans & Response", clauseRef: "Cl. 8.4", title: "Incident response, BCP, DR runbooks & call trees", description: "Maintain current, offline-accessible recovery runbooks, escalation protocols, and NBE/customer comms templates.", expectedEvidence: "BCP/DR Plans & Crisis Comms Playbook" },
  { id: "iso22301-06", frameworkId: "ISO_22301", section: "Testing & Improvement", clauseRef: "Cl. 8.5–10", title: "Exercises, live drills, PIR & continual improvement", description: "Execute scheduled tabletop and live DR failover drills, track gaps to closure, and conduct management reviews.", expectedEvidence: "Annual DR Test Report & corrective action tracker" },

  // NIST AI RMF 1.0
  { id: "nistai-g1", frameworkId: "NIST_AI_RMF", section: "GOVERN", clauseRef: "GV-1 to GV-2", title: "AI governance policies, legal compliance & accountability", description: "Align AI policies with NBE rules, data protection, IFB/Shariah ethics, and assign clear executive accountability.", expectedEvidence: "AI Governance Charter & Acceptable Use Policy" },
  { id: "nistai-g2", frameworkId: "NIST_AI_RMF", section: "GOVERN", clauseRef: "GV-3 to GV-6", title: "AI culture, workforce competency & third-party oversight", description: "Train staff on safe AI usage, establish risk-tiered review boards, and govern external AI/LLM vendors contractually.", expectedEvidence: "AI vendor due diligence checklist & training stats" },
  { id: "nistai-m1", frameworkId: "NIST_AI_RMF", section: "MAP", clauseRef: "MP-1 to MP-3", title: "AI context, intended use & stakeholder impacts", description: "Catalog every AI system, business purpose, data residency, customer exposure, and potential harms before deployment.", expectedEvidence: "Enterprise AI Inventory & Impact Assessment" },
  { id: "nistai-m2", frameworkId: "NIST_AI_RMF", section: "MAP", clauseRef: "MP-4 to MP-5", title: "Scientific/model limits & third-party component mapping", description: "Document training/data lineage, known failure boundaries, prompt-injection/drift threats, and external API dependencies.", expectedEvidence: "Model Cards & data lineage documentation" },
  { id: "nistai-me1", frameworkId: "NIST_AI_RMF", section: "MEASURE", clauseRef: "MS-1 to MS-2", title: "Metrics for trustworthiness, bias, robustness & privacy", description: "Evaluate validity, fairness/bias across segments, explainability, cybersecurity resilience, and data leakage risk.", expectedEvidence: "Independent Model Validation & bias test reports" },
  { id: "nistai-me2", frameworkId: "NIST_AI_RMF", section: "MEASURE", clauseRef: "MS-3 to MS-4", title: "Continuous production tracking & feedback loops", description: "Monitor live accuracy drift, override rates, false positives, and customer complaints with defined alert thresholds.", expectedEvidence: "Model monitoring dashboard & drift alert logs" },
  { id: "nistai-ma1", frameworkId: "NIST_AI_RMF", section: "MANAGE", clauseRef: "MG-1 to MG-2", title: "Risk prioritization, human oversight & fallback controls", description: "Implement human-in-the-loop checkpoints, kill-switches, manual fallbacks, and proportional treatment plans.", expectedEvidence: "Human oversight SOP & fallback test evidence" },
  { id: "nistai-ma2", frameworkId: "NIST_AI_RMF", section: "MANAGE", clauseRef: "MG-3 to MG-4", title: "Incident response, decommissioning & post-deployment review", description: "Maintain AI incident escalation playbooks, third-party exit plans, and scheduled lifecycle re-certifications.", expectedEvidence: "AI Incident Playbook & periodic review records" },

  // ISO 37000:2021 (Governance of Organizations)
  { id: "iso37000-01", frameworkId: "ISO_37000", section: "Purpose & Strategy", clauseRef: "P1–P3", title: "Organizational purpose, value model & strategic direction", description: "Define Board-approved purpose, value-generation outcomes, and technology strategy aligned to risk appetite.", expectedEvidence: "Board Charter, IT Strategy & KPI scorecard" },
  { id: "iso37000-02", frameworkId: "ISO_37000", section: "Oversight & Accountability", clauseRef: "P4–P5", title: "Independent oversight & bank-wide decision rights", description: "Establish formal committee charters, Three Lines oversight, and clear DoA / RACI accountability.", expectedEvidence: "Approved RACI & Delegation of Authority Matrix" },
  { id: "iso37000-03", frameworkId: "ISO_37000", section: "Stakeholders & Leadership", clauseRef: "P6–P7", title: "Stakeholder engagement, ethics & leadership tone", description: "Document transparent regulator/customer engagement and ethical conduct expectations across management.", expectedEvidence: "Code of Conduct, ethics attestations & stakeholder log" },
  { id: "iso37000-04", frameworkId: "ISO_37000", section: "Data & Decisions", clauseRef: "P8", title: "Reliable data, AI oversight & auditable decisions", description: "Ensure Board and executive decisions rely on validated, timely data with auditable approval trails.", expectedEvidence: "Data governance policy & immutable decision logs" },
  { id: "iso37000-05", frameworkId: "ISO_37000", section: "Risk & Resilience", clauseRef: "P9 & P11", title: "Risk governance & long-term viability", description: "Integrate ISO 31000 risk appetite and ISO 22301 resilience assurance into governing-body reviews.", expectedEvidence: "Quarterly Board Risk Pack & DR viability report" },
  { id: "iso37000-06", frameworkId: "ISO_37000", section: "Social Responsibility", clauseRef: "P10", title: "Sustainability, privacy & ethical banking conduct", description: "Embed data privacy, IFB/Shariah ethics, and responsible digital banking into governance oversight.", expectedEvidence: "Privacy RoPA review & Shariah compliance report" },

  // ISO 37301:2021 (Compliance Management Systems)
  { id: "iso37301-01", frameworkId: "ISO_37301", section: "Context & Obligations", clauseRef: "Cl. 4.1–4.5", title: "Obligations register & regulatory horizon scanning", description: "Identify and maintain all applicable legal, NBE, INSA, PCI, SWIFT, contractual, and Shariah obligations.", expectedEvidence: "Live Obligations Register & Circular Tracker" },
  { id: "iso37301-02", frameworkId: "ISO_37301", section: "Compliance Risk", clauseRef: "Cl. 4.6", title: "Obligation-to-risk mapping & prioritization", description: "Assess compliance breach risks across IT systems, channels, and outsourced vendors.", expectedEvidence: "Compliance Risk Assessment Matrix" },
  { id: "iso37301-03", frameworkId: "ISO_37301", section: "Leadership & Culture", clauseRef: "Cl. 5 & 7", title: "Compliance independence, policy & awareness", description: "Guarantee CCO reporting independence, annual training, and role-based compliance attestations.", expectedEvidence: "Compliance Charter & attestation completion log" },
  { id: "iso37301-04", frameworkId: "ISO_37301", section: "Controls & Operation", clauseRef: "Cl. 8.1–8.2", title: "Preventive/detective controls & third-party compliance", description: "Operationalize controls with assigned owners, evidence schedules, and vendor compliance clauses.", expectedEvidence: "Control matrix, SoD rules & vendor SLA reviews" },
  { id: "iso37301-05", frameworkId: "ISO_37301", section: "Speak-Up & Investigations", clauseRef: "Cl. 8.3–8.4", title: "Confidential concerns intake & independent investigation", description: "Maintain anonymous whistleblowing channels, non-retaliation safeguards, and formal breach investigations.", expectedEvidence: "Speak-Up SOP & confidential case resolution log" },
  { id: "iso37301-06", frameworkId: "ISO_37301", section: "Evaluation & Improvement", clauseRef: "Cl. 9–10", title: "KCI monitoring, internal audits & CAPA improvement", description: "Track control effectiveness via KCIs, independent reviews, management reviews, and corrective actions.", expectedEvidence: "KCI dashboard, audit reports & CAPA closure tracker" },
];

export function createInitialRiskFrameworksState(): RiskFrameworksStoreState {
  return {
    requirements: REQUIREMENT_TEMPLATES.map((t) => ({
      ...t,
      status: "NOT_STARTED",
      maturityLevel: 0,
      owner: "",
      targetDate: "",
      evidenceRef: "",
      reviewerName: "",
      notes: "",
      updatedAt: "",
      updatedBy: "",
    })),
    appetiteStatements: [],
    techniqueAssessments: [],
    cosoObjectives: [],
    iso27005Risks: [],
    biaRecords: [],
    aiRiskRecords: [],
    iso37000Charter: [],
    iso37301Obligations: [],
    auditLog: [],
  };
}

export function computeRiskRatingLabel(score: number): "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" {
  if (score >= 15) return "CRITICAL";
  if (score >= 10) return "HIGH";
  if (score >= 5) return "MEDIUM";
  return "LOW";
}

export function computeFrameworkSummary(
  state: RiskFrameworksStoreState,
  frameworkId: RiskFrameworkId
) {
  const reqs = state.requirements.filter((r) => r.frameworkId === frameworkId);
  const applicable = reqs.filter((r) => r.status !== "NOT_APPLICABLE");
  const implemented = applicable.filter((r) => r.status === "IMPLEMENTED").length;
  const partial = applicable.filter((r) => r.status === "PARTIAL").length;
  const inProgress = applicable.filter((r) => r.status === "IN_PROGRESS").length;
  const gaps = applicable.filter((r) => r.status === "GAP").length;
  const notStarted = applicable.filter((r) => r.status === "NOT_STARTED").length;
  const assessed = applicable.filter((r) => r.status !== "NOT_STARTED").length;
  const readinessPct =
    applicable.length > 0
      ? Math.round(((implemented + partial * 0.5) / applicable.length) * 100)
      : 0;
  const maturityDenom = applicable.filter((r) => r.maturityLevel > 0);
  const avgMaturity =
    maturityDenom.length > 0
      ? Number(
          (
            maturityDenom.reduce((sum, r) => sum + r.maturityLevel, 0) /
            maturityDenom.length
          ).toFixed(1)
        )
      : 0;

  let registerCount = 0;
  if (frameworkId === "ISO_31000") registerCount = state.appetiteStatements.length;
  else if (frameworkId === "IEC_31010") registerCount = state.techniqueAssessments.length;
  else if (frameworkId === "COSO_ERM") registerCount = state.cosoObjectives.length;
  else if (frameworkId === "ISO_27005") registerCount = state.iso27005Risks.length;
  else if (frameworkId === "ISO_22301") registerCount = state.biaRecords.length;
  else if (frameworkId === "NIST_AI_RMF") registerCount = state.aiRiskRecords.length;
  else if (frameworkId === "ISO_37000") registerCount = state.iso37000Charter?.length ?? 0;
  else if (frameworkId === "ISO_37301") registerCount = state.iso37301Obligations?.length ?? 0;

  return {
    frameworkId,
    totalRequirements: reqs.length,
    applicableCount: applicable.length,
    assessedCount: assessed,
    implementedCount: implemented,
    partialCount: partial,
    inProgressCount: inProgress,
    gapCount: gaps,
    notStartedCount: notStarted,
    readinessPct,
    avgMaturity,
    registerCount,
  };
}

export function appendRiskFrameworkAudit(
  state: RiskFrameworksStoreState,
  event: Omit<RiskFrameworkAuditEvent, "id" | "timestamp">
) {
  if (!Array.isArray(state.auditLog)) state.auditLog = [];
  const nextAuditId = state.auditLog.reduce((m, e) => (e.id > m ? e.id : m), 10000) + 1;
  state.auditLog.unshift({
    id: nextAuditId,
    timestamp: new Date().toISOString(),
    ...event,
  });
  if (state.auditLog.length > 300) state.auditLog.length = 300;
}
