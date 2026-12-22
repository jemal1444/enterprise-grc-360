export interface Iso42001ClauseMappingRow {
  clauseId: string;
  clauseTitle: string;
  clauseGroup: "MANAGEMENT_CLAUSES" | "ANNEX_A_CONTROLS";
  mappingCategory: "GOVERNANCE_POLICY" | "DATA_THIRD_PARTY" | "RISK_AWARENESS";
  requirementSummary: string;
  findingCodes: string[];
  nbeAlignment: string[];
  iso27001Alignment: string[];
  linkedControlRefs: string[];
  targetEvidence: string;
}

export interface AiGovernancePillar {
  code: string;
  title: string;
  isoClauses: string;
  nbeMandate: string;
  accountableOwner: string;
  operatingStandard: string;
  linkedFindings: string[];
  keyDeliverables: string[];
}

export interface GrcMarketCategory2026 {
  id: string;
  category: string;
  typicalUsers: string;
  strengths: string;
  limitations: string;
  examplePlatforms: string[];
}

export interface LeadingGrcPlatform {
  name: string;
  tier: "Enterprise Tier" | "Mid-Market / Flexible Tier" | "Compliance Automation Tier";
  positioning: string;
  strengths: string;
  caveat: string;
  bankAiFit: string;
}

export interface PlatformDeepDive {
  id: string;
  name: string;
  tier: string;
  bestWhen: string;
  aiGovernanceAndIso42001: string;
  multiFrameworkMapping: string;
  aiInventoryAndWorkflow: string;
  thirdPartyAiRisk: string;
  continuousMonitoring: string;
  adminOverhead: string;
  residencyAndDeployment: string;
  verdict: string;
}

export interface KeyCapabilityAuditLink {
  no: number;
  capability: string;
  description: string;
  addressesFindings: string[];
  iso42001Ref: string;
}

export interface RfiRequirementItem {
  id: string;
  domain:
    | "AI Governance & Policy"
    | "AI Risk & Inventory"
    | "Third-Party AI & Residency"
    | "Multi-Framework & Monitoring"
    | "Demo & Commercial";
  priority: "MANDATORY" | "HIGH" | "DESIRABLE";
  requirement: string;
  rfiQuestion: string;
  linkedFindings: string[];
  iso42001Ref: string;
  verificationMethod: string;
}

export interface PricingTimelineRow {
  tier: string;
  platforms: string;
  licenseModel: string;
  annualSoftwareBand: string;
  implementationEffort: string;
  typicalTimeline: string;
  dedicatedAdmins: string;
  threeYearTcoProfile: string;
}

export interface RecommendationPath {
  id: string;
  scenario: string;
  shortlist: string[];
  rationale: string;
  focusControls: string;
}

export const ISO_42001_CLAUSE_MATRIX: Iso42001ClauseMappingRow[] = [
  {
    clauseId: "Clause 4.1",
    clauseTitle: "Understanding the Organization and Its Context",
    clauseGroup: "MANAGEMENT_CLAUSES",
    mappingCategory: "RISK_AWARENESS",
    requirementSummary:
      "Determine internal and external issues, banking business processes, and operational needs relevant to AI adoption.",
    findingCodes: ["FND-2026-AI-10"],
    nbeAlignment: ["NBE Digital Banking & Financial Innovation Readiness Guideline"],
    iso27001Alignment: ["ISO/IEC 27001 Cl. 4.1"],
    linkedControlRefs: ["AI-CTL-11"],
    targetEvidence: "Documented AI adoption readiness assessment and business-case opportunity register.",
  },
  {
    clauseId: "Clause 5.2",
    clauseTitle: "AI Policy",
    clauseGroup: "MANAGEMENT_CLAUSES",
    mappingCategory: "GOVERNANCE_POLICY",
    requirementSummary:
      "Establish, approve, and communicate a formal AI Policy and acceptable-use boundaries across the Bank.",
    findingCodes: ["FND-2026-AI-01", "FND-2026-AI-04"],
    nbeAlignment: [
      "NBE Corporate Governance & IT Strategy Oversight Directive",
      "NBE Acceptable Use of Bank IT & Digital Platforms Directive",
    ],
    iso27001Alignment: ["ISO/IEC 27001 Cl. 5.2", "ISO/IEC 27002 Control 5.1 & 5.10"],
    linkedControlRefs: ["AI-CTL-01", "AI-CTL-04", "AI-CTL-13"],
    targetEvidence: "Board-approved AI Governance Policy, AI Acceptable-Use Standard, and staff attestations.",
  },
  {
    clauseId: "Clause 5.3",
    clauseTitle: "Roles, Responsibilities and Authorities",
    clauseGroup: "MANAGEMENT_CLAUSES",
    mappingCategory: "GOVERNANCE_POLICY",
    requirementSummary:
      "Assign formal oversight responsibilities, reporting lines, and decision authorities for AI governance and risk.",
    findingCodes: ["FND-2026-AI-02"],
    nbeAlignment: ["NBE IT Governance & Three Lines of Defense Accountability Requirement"],
    iso27001Alignment: ["ISO/IEC 27001 Cl. 5.3", "ISO/IEC 27002 Control 5.2"],
    linkedControlRefs: ["AI-CTL-02"],
    targetEvidence: "Signed AI Governance RACI matrix and AI Steering Committee charter.",
  },
  {
    clauseId: "Clause 6.1.2",
    clauseTitle: "AI Risk Assessment",
    clauseGroup: "MANAGEMENT_CLAUSES",
    mappingCategory: "RISK_AWARENESS",
    requirementSummary:
      "Define and apply an AI-specific risk assessment methodology addressing technical, privacy, ethical, legal, and operational risks.",
    findingCodes: ["FND-2026-AI-09"],
    nbeAlignment: ["NBE Risk Management Guidelines — IT & Emerging Technology Risk Assessment"],
    iso27001Alignment: ["ISO/IEC 27001 Cl. 6.1.2"],
    linkedControlRefs: ["AI-CTL-09"],
    targetEvidence: "Approved AI Impact & Risk Assessment methodology and completed pre-deployment risk forms.",
  },
  {
    clauseId: "Clause 6.1.3",
    clauseTitle: "AI Risk Treatment",
    clauseGroup: "MANAGEMENT_CLAUSES",
    mappingCategory: "DATA_THIRD_PARTY",
    requirementSummary:
      "Implement risk treatment controls covering application pre-approval, sensitive data restriction, and third-party AI risk.",
    findingCodes: ["FND-2026-AI-05", "FND-2026-AI-07", "FND-2026-AI-08", "FND-2026-AI-09"],
    nbeAlignment: [
      "NBE Banking Secrecy & Customer Data Confidentiality Directive",
      "NBE Outsourcing & Third-Party IT Service Provider Risk Directive",
    ],
    iso27001Alignment: ["ISO/IEC 27001 Cl. 6.1.3", "ISO/IEC 27002 Control 5.12 & 8.12"],
    linkedControlRefs: ["AI-CTL-05", "AI-CTL-07", "AI-CTL-08", "AI-CTL-09"],
    targetEvidence: "DLP proxy blocking logs, vendor risk treatment sign-offs, and pre-use approval records.",
  },
  {
    clauseId: "Clause 6.2",
    clauseTitle: "AI Objectives and Planning to Achieve Them",
    clauseGroup: "MANAGEMENT_CLAUSES",
    mappingCategory: "RISK_AWARENESS",
    requirementSummary:
      "Establish measurable AI adoption objectives aligned to business operations, risk appetite, and continuity readiness.",
    findingCodes: ["FND-2026-AI-10"],
    nbeAlignment: ["NBE Digital Banking Strategy & Operational Resilience Mandate"],
    iso27001Alignment: ["ISO/IEC 27001 Cl. 6.2"],
    linkedControlRefs: ["AI-CTL-11", "AI-CTL-12"],
    targetEvidence: "Annual AI adoption roadmap with KPIs, ownership, and fallback continuity plans.",
  },
  {
    clauseId: "Clause 7.2 & 7.3",
    clauseTitle: "Competence & Awareness",
    clauseGroup: "MANAGEMENT_CLAUSES",
    mappingCategory: "RISK_AWARENESS",
    requirementSummary:
      "Ensure personnel possess competence and periodic training on responsible AI use, hallucinations, bias, and cyber risks.",
    findingCodes: ["FND-2026-AI-06"],
    nbeAlignment: ["NBE Cyber Security Awareness & Staff Capacity Building Directive"],
    iso27001Alignment: ["ISO/IEC 27001 Cl. 7.2 & 7.3", "ISO/IEC 27002 Control 6.3"],
    linkedControlRefs: ["AI-CTL-06", "AI-CTL-10"],
    targetEvidence: "LMS AI safety curriculum, completion tracking (>=98%), and staff assessment scores.",
  },
  {
    clauseId: "Clause 7.5",
    clauseTitle: "Documented Information",
    clauseGroup: "MANAGEMENT_CLAUSES",
    mappingCategory: "GOVERNANCE_POLICY",
    requirementSummary:
      "Maintain controlled, centralized documentation of approved AI systems, public AI usage assessments, and governance records.",
    findingCodes: ["FND-2026-AI-03"],
    nbeAlignment: ["NBE IT Asset Inventory & Shadow IT Monitoring Requirement"],
    iso27001Alignment: ["ISO/IEC 27001 Cl. 7.5", "ISO/IEC 27002 Control 5.9"],
    linkedControlRefs: ["AI-CTL-03"],
    targetEvidence: "Centralized AI Application & Public-Tool Inventory register with quarterly refresh logs.",
  },
  {
    clauseId: "Clause 8.1",
    clauseTitle: "Operational Planning and Control",
    clauseGroup: "MANAGEMENT_CLAUSES",
    mappingCategory: "GOVERNANCE_POLICY",
    requirementSummary:
      "Operate lifecycle gates requiring security, privacy, and compliance validation before deploying or sourcing AI tools.",
    findingCodes: ["FND-2026-AI-05", "FND-2026-AI-07", "FND-2026-AI-08"],
    nbeAlignment: ["NBE New Technology, Product & Change Approval Directive"],
    iso27001Alignment: ["ISO/IEC 27001 Cl. 8.1", "ISO/IEC 27002 Control 8.32"],
    linkedControlRefs: ["AI-CTL-05", "AI-CTL-07", "AI-CTL-08"],
    targetEvidence: "CAB / Architecture Review Board AI intake approvals and vendor security gate records.",
  },
  {
    clauseId: "Clause 8.2 & 8.3",
    clauseTitle: "AI Risk Assessment & Treatment Execution",
    clauseGroup: "MANAGEMENT_CLAUSES",
    mappingCategory: "RISK_AWARENESS",
    requirementSummary:
      "Execute periodic and change-triggered AI risk assessments and track treatment plans to verified closure.",
    findingCodes: ["FND-2026-AI-09"],
    nbeAlignment: ["NBE Technology Risk Register & Periodic Risk Review Mandate"],
    iso27001Alignment: ["ISO/IEC 27001 Cl. 8.2 & 8.3"],
    linkedControlRefs: ["AI-CTL-09"],
    targetEvidence: "Completed AI risk assessments for new/modified systems and remediation verification logs.",
  },
  {
    clauseId: "Annex A.2.2",
    clauseTitle: "AI Policy (Reference Control)",
    clauseGroup: "ANNEX_A_CONTROLS",
    mappingCategory: "GOVERNANCE_POLICY",
    requirementSummary:
      "Document organizational policy governing internal development, procurement, and employee usage of AI systems.",
    findingCodes: ["FND-2026-AI-01"],
    nbeAlignment: ["NBE Information Security Governance & Policy Mandate"],
    iso27001Alignment: ["ISO/IEC 27002 Control 5.1"],
    linkedControlRefs: ["AI-CTL-01"],
    targetEvidence: "Published AI Policy version-controlled in the enterprise policy repository.",
  },
  {
    clauseId: "Annex A.3.2",
    clauseTitle: "AI Roles and Responsibilities",
    clauseGroup: "ANNEX_A_CONTROLS",
    mappingCategory: "GOVERNANCE_POLICY",
    requirementSummary:
      "Define and allocate AI governance, oversight, model validation, and risk monitoring roles across teams.",
    findingCodes: ["FND-2026-AI-02"],
    nbeAlignment: ["NBE Three Lines of Defense Accountability Requirement"],
    iso27001Alignment: ["ISO/IEC 27002 Control 5.2"],
    linkedControlRefs: ["AI-CTL-02"],
    targetEvidence: "Named owners across IS Security, IT, ERM, Compliance, and Business Units.",
  },
  {
    clauseId: "Annex A.4.2 & A.4.4",
    clauseTitle: "Resource Documentation & Tooling Resources",
    clauseGroup: "ANNEX_A_CONTROLS",
    mappingCategory: "GOVERNANCE_POLICY",
    requirementSummary:
      "Inventory AI tooling, models, data inputs, and publicly accessible AI platforms used across banking workflows.",
    findingCodes: ["FND-2026-AI-03"],
    nbeAlignment: ["NBE IT Asset Inventory & Shadow IT Monitoring Requirement"],
    iso27001Alignment: ["ISO/IEC 27002 Control 5.9"],
    linkedControlRefs: ["AI-CTL-03"],
    targetEvidence: "Live AI system & tool inventory linked to web-proxy telemetry and business owners.",
  },
  {
    clauseId: "Annex A.5",
    clauseTitle: "Assessing Impacts of AI Systems",
    clauseGroup: "ANNEX_A_CONTROLS",
    mappingCategory: "GOVERNANCE_POLICY",
    requirementSummary:
      "Assess societal, ethical, privacy, and fairness impacts of AI systems prior to adoption and periodically thereafter.",
    findingCodes: ["FND-2026-AI-01"],
    nbeAlignment: ["NBE Ethical Conduct & Fair Customer Treatment Mandate"],
    iso27001Alignment: ["ISO/IEC 27002 Control 5.8"],
    linkedControlRefs: ["AI-CTL-13"],
    targetEvidence: "AI System Impact Assessment (AIIA) records covering fairness, bias, and Shariah alignment.",
  },
  {
    clauseId: "Annex A.7",
    clauseTitle: "Data for AI Systems",
    clauseGroup: "ANNEX_A_CONTROLS",
    mappingCategory: "DATA_THIRD_PARTY",
    requirementSummary:
      "Protect confidential banking and customer data from unauthorized submission to public AI tools; enforce anonymization.",
    findingCodes: ["FND-2026-AI-07"],
    nbeAlignment: ["NBE Data Loss Prevention (DLP) & Banking Secrecy Directive"],
    iso27001Alignment: ["ISO/IEC 27002 Control 5.12 & 8.12"],
    linkedControlRefs: ["AI-CTL-07"],
    targetEvidence: "DLP egress policies, prompt sanitization standards, and staff non-disclosure notices.",
  },
  {
    clauseId: "Annex A.9",
    clauseTitle: "Use of AI Systems & Human Oversight",
    clauseGroup: "ANNEX_A_CONTROLS",
    mappingCategory: "GOVERNANCE_POLICY",
    requirementSummary:
      "Regulate permitted/restricted/prohibited use, pre-use approval, staff verification duties, and human-in-the-loop review.",
    findingCodes: ["FND-2026-AI-04", "FND-2026-AI-05", "FND-2026-AI-06"],
    nbeAlignment: ["NBE Acceptable Use & Pre-Implementation Sign-Off Directives"],
    iso27001Alignment: ["ISO/IEC 27002 Control 5.10, 6.3 & 8.32"],
    linkedControlRefs: ["AI-CTL-04", "AI-CTL-05", "AI-CTL-06", "AI-CTL-10"],
    targetEvidence: "AI Acceptable-Use Policy, pre-approval workflow tickets, and mandatory human sign-off logs.",
  },
  {
    clauseId: "Annex A.10",
    clauseTitle: "Third-Party and Customer Relationships",
    clauseGroup: "ANNEX_A_CONTROLS",
    mappingCategory: "DATA_THIRD_PARTY",
    requirementSummary:
      "Enforce data ownership, zero-training retention, confidentiality, security, and right-to-audit clauses on AI vendors.",
    findingCodes: ["FND-2026-AI-08"],
    nbeAlignment: ["NBE Outsourcing & Cross-Border Data Residency Requirements"],
    iso27001Alignment: ["ISO/IEC 27002 Control 5.19–5.22"],
    linkedControlRefs: ["AI-CTL-08"],
    targetEvidence: "AI vendor security questionnaire, signed AI SLA/DPA addenda, and annual vendor review.",
  },
];

export const AI_GOVERNANCE_FRAMEWORK_PILLARS: AiGovernancePillar[] = [
  {
    code: "AIGF-01",
    title: "Governance Charter, Policy & Committee Oversight",
    isoClauses: "ISO/IEC 42001 Cl. 5.2, 5.3 · Annex A.2.2, A.3.2, A.5",
    nbeMandate: "NBE Corporate Governance & IT Strategy Oversight Directive",
    accountableOwner: "CIO / IS Security Division / Board Risk Committee",
    operatingStandard:
      "Board-approved AI Governance Policy, ethical & Shariah-aligned principles, formal RACI matrix across IS Security, IT, ERM, Compliance, Legal, and Business Units, plus quarterly steering reviews.",
    linkedFindings: ["FND-2026-AI-01", "FND-2026-AI-02"],
    keyDeliverables: [
      "Board-approved Enterprise AI Governance Framework & Policy",
      "Cross-functional AI Governance RACI & AI Steering Committee ToR",
      "Annual AI policy & ethical impact review cycle",
    ],
  },
  {
    code: "AIGF-02",
    title: "Centralized AI Inventory & Acceptable-Use Boundaries",
    isoClauses: "ISO/IEC 42001 Cl. 5.2, 7.5 · Annex A.4.2, A.4.4, A.9",
    nbeMandate: "NBE IT Asset Inventory, Shadow IT & Acceptable Use Directives",
    accountableOwner: "IS Security Division / IT Architecture",
    operatingStandard:
      "Single authoritative registry of internal, vendor-embedded, and public AI tools paired with clear permitted, restricted, and prohibited banking usage rules.",
    linkedFindings: ["FND-2026-AI-03", "FND-2026-AI-04"],
    keyDeliverables: [
      "Centralized AI Application & Public Platform Register with designated owner",
      "Web-proxy / CASB shadow-AI telemetry discovery reports",
      "Bank-wide AI Acceptable-Use Standard & employee attestations",
    ],
  },
  {
    code: "AIGF-03",
    title: "Pre-Adoption Review Gate & AI Risk Methodology",
    isoClauses: "ISO/IEC 42001 Cl. 6.1.2, 6.1.3, 8.1, 8.2, 8.3 · Annex A.9",
    nbeMandate: "NBE New Technology Change Approval & Emerging Risk Directives",
    accountableOwner: "Enterprise Risk Management / IT Change & Architecture Board",
    operatingStandard:
      "Mandatory pre-use intake gate evaluating technical, privacy, ethical, bias, legal, security, and operational risks prior to onboarding or modifying any AI capability.",
    linkedFindings: ["FND-2026-AI-05", "FND-2026-AI-09"],
    keyDeliverables: [
      "Documented AI Impact & Risk Assessment Methodology (AIIA)",
      "Mandatory InfoSec, Privacy, Compliance & Risk pre-approval gate",
      "Periodic risk reassessment on model drift or scope change",
    ],
  },
  {
    code: "AIGF-04",
    title: "Confidential Data Guardrails & DLP Enforcement",
    isoClauses: "ISO/IEC 42001 Cl. 6.1.3, 8.1 · Annex A.7",
    nbeMandate: "NBE Banking Secrecy & Customer Data Confidentiality Directive",
    accountableOwner: "IS Security Division / Data Protection Officer",
    operatingStandard:
      "Strict prohibition and technical web-egress / DLP controls preventing submission of customer PII, credentials, financial ledgers, or internal documents to unauthorized public AI platforms.",
    linkedFindings: ["FND-2026-AI-07"],
    keyDeliverables: [
      "CASB / DLP blocking rules for unapproved generative AI endpoints",
      "Data anonymization & synthetic-data guidance for permitted sandboxes",
      "DLP alert triage integrated with SOC SIEM monitoring",
    ],
  },
  {
    code: "AIGF-05",
    title: "Third-Party AI Provider Risk & Contractual Assurance",
    isoClauses: "ISO/IEC 42001 Cl. 6.1.3, 8.1 · Annex A.10",
    nbeMandate: "NBE Outsourcing, Right-to-Audit & Cross-Border Residency Directive",
    accountableOwner: "Vendor Risk Management / Legal / IS Security",
    operatingStandard:
      "Structured pre-contract vendor AI due diligence mandating zero-training data guarantees, data ownership, retention limits, confidentiality, residency compliance, and right-to-audit clauses.",
    linkedFindings: ["FND-2026-AI-08"],
    keyDeliverables: [
      "AI Vendor Security & Privacy Due Diligence Questionnaire",
      "Standard AI Contractual Addendum (Zero-Training, Residency, Audit Rights)",
      "Annual Tier-1 AI vendor compliance & SOC 2 / ISO 42001 review",
    ],
  },
  {
    code: "AIGF-06",
    title: "Staff AI Awareness, Human Oversight & Continuity Readiness",
    isoClauses: "ISO/IEC 42001 Cl. 4.1, 6.2, 7.2, 7.3 · Annex A.9",
    nbeMandate: "NBE Cyber Security Awareness & Digital Banking Readiness",
    accountableOwner: "HR Learning & Development / IS Security / Business Units",
    operatingStandard:
      "Role-based AI literacy training, mandatory human-in-the-loop verification of AI outputs, business-value readiness screening, post-deployment drift monitoring, and manual fallback continuity.",
    linkedFindings: ["FND-2026-AI-06", "FND-2026-AI-10"],
    keyDeliverables: [
      "Annual mandatory AI safety, hallucination & deepfake awareness training",
      "Human-in-the-loop sign-off standards for AI-assisted banking decisions",
      "Business-area AI adoption roadmap & manual fallback BC/DR runbooks",
    ],
  },
];

export const GRC_MARKET_CATEGORIES_2026: GrcMarketCategory2026[] = [
  {
    id: "enterprise-irm",
    category: "Enterprise Integrated Risk Management (IRM) Suites",
    typicalUsers: "Large banks, multi-entity institutions",
    strengths:
      "Deep configurability, broad modules (ERM, IT/cyber risk, audit, TPRM, resilience), regulatory content libraries",
    limitations: "High cost, long implementation (6–18 months), needs dedicated admins",
    examplePlatforms: ["MetricStream", "Archer", "ServiceNow IRM", "IBM OpenPages", "SAI360"],
  },
  {
    id: "midmarket-nocode",
    category: "Configurable / No-Code Mid-Market Platforms",
    typicalUsers: "Mid-size banks, growing programs",
    strengths:
      "Faster deployment, flexible workflows, good for custom AI governance processes",
    limitations: "Less out-of-the-box banking regulatory depth than pure enterprise suites",
    examplePlatforms: ["LogicGate Risk Cloud", "Onspring", "Hyperproof", "Compyl"],
  },
  {
    id: "compliance-automation",
    category: "Compliance Automation Platforms",
    typicalUsers: "Fintechs, smaller institutions, teams focused on certifications",
    strengths: "Automated evidence collection, continuous control monitoring, fast time-to-audit",
    limitations: "Weaker on full enterprise risk quantification and complex operational risk",
    examplePlatforms: ["Vanta", "Drata", "Secureframe", "Sprinto"],
  },
  {
    id: "specialist-niche",
    category: "Specialist / Niche",
    typicalUsers: "Specific needs (privacy, board reporting, financial risk)",
    strengths: "Deep in one domain (e.g., privacy or Basel reporting)",
    limitations: "Narrower overall GRC coverage",
    examplePlatforms: [
      "OneTrust (privacy-led)",
      "Wolters Kluwer OneSumX (financial risk)",
      "Diligent (board + GRC)",
    ],
  },
];

export const LEADING_GRC_PLATFORMS: LeadingGrcPlatform[] = [
  {
    name: "MetricStream",
    tier: "Enterprise Tier",
    positioning: "Broadest connected GRC suite with strong banking and insurance regulatory footprint.",
    strengths:
      "Strong regulatory content libraries, third-party risk, internal audit, operational risk, and AI-enhanced visibility.",
    caveat: "High total cost of ownership and longer 9–18 month phased enterprise implementation.",
    bankAiFit: "Ideal for large multi-entity banks unifying ERM, Audit, TPRM, and AI governance.",
  },
  {
    name: "Archer (formerly RSA Archer)",
    tier: "Enterprise Tier",
    positioning: "Highly configurable IRM platform with a long history in financial services and government.",
    strengths:
      "Excellent for modeling complex risk taxonomies, operational risk, IT/cyber risk, and third-party risk.",
    caveat: "Heavy ongoing administration requiring dedicated Archer architects/developers.",
    bankAiFit: "Strong when bespoke banking risk schemas and heavy multi-tier taxonomies are needed.",
  },
  {
    name: "ServiceNow Integrated Risk Management (IRM)",
    tier: "Enterprise Tier",
    positioning: "Native IRM embedded directly inside the ServiceNow operational IT & security platform.",
    strengths:
      "Tight integration with ITSM, CMDB, SecOps, and workflows; high continuous monitoring potential.",
    caveat: "Less ideal as a standalone GRC purchase if ServiceNow is not already deployed.",
    bankAiFit: "Top pick if the Bank already runs ServiceNow ITSM/CMDB for change, incident, and SecOps.",
  },
  {
    name: "IBM OpenPages",
    tier: "Enterprise Tier",
    positioning: "Enterprise banking ERM/ORM suite with embedded Watsonx/AI-assisted GRC capabilities.",
    strengths:
      "AI-assisted control narrative drafting, loss-event classification, scale, and advanced risk analytics.",
    caveat: "Higher enterprise license/consulting cost suited primarily to large multi-entity banks.",
    bankAiFit: "Strong for large banks emphasizing operational loss modeling and AI-assisted GRC.",
  },
  {
    name: "LogicGate Risk Cloud",
    tier: "Mid-Market / Flexible Tier",
    positioning: "No-code/low-code modular GRC platform built for rapid workflow customization.",
    strengths:
      "Rapidly build AI governance, AI risk methodology, acceptable-use tracking, AI inventory, and third-party AI reviews without coding; supports Open FAIR quantification.",
    caveat: "Requires configuring local NBE regulatory obligations since out-of-box banking libraries are lighter.",
    bankAiFit: "Strongest agile choice to close FND-2026-AI-01..10 gaps within 8–14 weeks.",
  },
  {
    name: "Hyperproof",
    tier: "Mid-Market / Flexible Tier",
    positioning: "Multi-framework compliance operations & continuous evidence management platform.",
    strengths:
      "Collect control evidence once and cross-map simultaneously across ISO 27001, ISO 42001, NBE mandates, and internal policies.",
    caveat: "Stronger in compliance, audit readiness, and CCM than deep financial/Basel ERM.",
    bankAiFit: "Excellent for IS Security & Compliance teams proving overlapping ISO 27001/42001/NBE compliance.",
  },
  {
    name: "Compyl",
    tier: "Mid-Market / Flexible Tier",
    positioning: "All-in-one mid-size financial institution GRC emphasizing control cross-mapping.",
    strengths:
      "Cross-mapping controls across overlapping regulations, integrated TPRM, and audit evidence workflows.",
    caveat: "Smaller ecosystem compared to enterprise suites like MetricStream or ServiceNow.",
    bankAiFit: "Practical mid-market option for mid-size banks consolidating InfoSec and vendor checks.",
  },
  {
    name: "Vanta & Drata",
    tier: "Compliance Automation Tier",
    positioning: "Automated cloud/SaaS compliance monitoring for rapid certification readiness.",
    strengths:
      "Fast automated evidence collection and continuous monitoring for ISO 27001, SOC 2; Drata is expanding AI governance & risk modules.",
    caveat: "Lighter on bank-wide ERM, operational loss quantification, and complex Shariah/NBE workflows.",
    bankAiFit: "Best as a fast ISO 27001 / ISO 42001 certification accelerator layer.",
  },
];

export const GRC_PLATFORM_DEEP_DIVES: PlatformDeepDive[] = [
  {
    id: "logicgate",
    name: "LogicGate Risk Cloud",
    tier: "Configurable / No-Code Mid-Market",
    bestWhen:
      "The Bank IS Security team prioritizes speed, custom AI governance workflows, and low admin dependency.",
    aiGovernanceAndIso42001:
      "Graph-based no-code workflows let teams stand up ISO/IEC 42001 AI Impact Assessments, Acceptable-Use attestations, and pre-use approval gates rapidly.",
    multiFrameworkMapping:
      "Crosswalks one control cleanly to ISO 42001:2023, ISO 27001/27002, internal policies, and custom-uploaded NBE regulatory directives.",
    aiInventoryAndWorkflow:
      "Dedicated AI Application & Shadow-AI Inventory app linked to RACI owners, intake approval routing, and CAPA remediation tracking.",
    thirdPartyAiRisk:
      "Built-in TPRM module assesses AI providers on data retention, zero-training clauses, privacy, and audit rights prior to onboarding.",
    continuousMonitoring:
      "Integrates via API/webhooks with SIEM, IAM, and cloud tools for control exception triggers; supports Open FAIR risk quantification.",
    adminOverhead: "Low–Moderate (1–2 trained GRC analysts; no Java/scripting required).",
    residencyAndDeployment: "Multi-region SaaS hosting; confirm regional/NBE residency options during RFI.",
    verdict:
      "Top agile fit for rapidly resolving FND-2026-AI-01 through FND-2026-AI-10 without a 12-month enterprise ERP project.",
  },
  {
    id: "metricstream",
    name: "MetricStream",
    tier: "Enterprise IRM Suite",
    bestWhen:
      "The Bank wants a single enterprise system spanning ERM, Operational Risk, Internal Audit, TPRM, Regulatory Compliance, and AI Governance.",
    aiGovernanceAndIso42001:
      "Provides enterprise AI Risk & Compliance governance integrated into central Risk, Policy, and Audit Assurance modules.",
    multiFrameworkMapping:
      "Deep regulatory content libraries and structured control-to-regulation mapping across global standards and central bank rules.",
    aiInventoryAndWorkflow:
      "Tracks AI systems within enterprise IT Asset / Operational Risk taxonomies with formal Three Lines of Defense sign-off gates.",
    thirdPartyAiRisk:
      "Mature enterprise TPRM covering fourth-party concentration, vendor SLA monitoring, contract clauses, and periodic on-site/audit reviews.",
    continuousMonitoring:
      "Connected CCM telemetry and AI-assisted issue summarization across cyber, compliance, and audit registers.",
    adminOverhead: "High (requires dedicated system admins and partner implementation support).",
    residencyAndDeployment: "Cloud or dedicated enterprise hosting options; strong compliance for regulated banks.",
    verdict:
      "Benchmark enterprise banking suite when budget and a 9–18 month roadmap align with full bank-wide ERM transformation.",
  },
  {
    id: "servicenow",
    name: "ServiceNow IRM",
    tier: "Enterprise IRM Suite",
    bestWhen:
      "The Bank already operates ServiceNow ITSM, CMDB, and SecOps and wants live infrastructure-to-control telemetry.",
    aiGovernanceAndIso42001:
      "AI Control Tower / IRM Governance embeds AI risk reviews and ISO 42001 controls directly into existing IT change and project gates.",
    multiFrameworkMapping:
      "Authority Documents & Policy/Control Objectives map one control across ISO 42001, ISO 27001, NBE rules, and internal standards.",
    aiInventoryAndWorkflow:
      "Leverages ServiceNow CMDB and Software Asset Management to automatically discover approved and shadow AI tools.",
    thirdPartyAiRisk:
      "ServiceNow TPRM automates AI vendor tiering, security/privacy questionnaires, issue remediation, and contract renewal triggers.",
    continuousMonitoring:
      "Best-in-class automated control indicators pulled directly from CMDB, vulnerability scanners, SOC alerts, and change records.",
    adminOverhead: "Moderate–High (leverages existing ServiceNow platform team; steep if standalone).",
    residencyAndDeployment: "Enterprise cloud regions and sovereign partner hosting; check local banking residency.",
    verdict:
      "Clear winner if ServiceNow is already the Bank’s IT backbone; avoid as a greenfield standalone GRC buy.",
  },
  {
    id: "hyperproof",
    name: "Hyperproof",
    tier: "Mid-Market Compliance Operations",
    bestWhen:
      "Immediate priority is ISO/IEC 42001 + ISO/IEC 27001 + NBE multi-framework evidence efficiency with fast onboarding.",
    aiGovernanceAndIso42001:
      "Native ISO/IEC 42001 & ISO/IEC 27001 templates with built-in AI risk templates and gap-to-control tracking.",
    multiFrameworkMapping:
      "Signature 'collect evidence once, satisfy many frameworks' crosswalk engine ideal for overlapping NBE + ISO requirements.",
    aiInventoryAndWorkflow:
      "Lightweight register and task workflows for tracking AI tools, approvals, and remediation owners.",
    thirdPartyAiRisk:
      "Vendor risk register and questionnaire workflows covering AI privacy and security reviews.",
    continuousMonitoring:
      "70+ Hypersync connectors automate recurring evidence pulls (IAM, cloud posture, ticketing, DLP).",
    adminOverhead: "Low (fast 4–10 week rollout managed directly by IS Security & Compliance).",
    residencyAndDeployment: "SaaS cloud; verify NBE cross-border hosting & encryption key controls.",
    verdict:
      "Ideal rapid-value companion or mid-market starter when multi-framework audit evidence is the top pain point.",
  },
];

export const AI_AUDIT_CAPABILITIES_9: KeyCapabilityAuditLink[] = [
  {
    no: 1,
    capability: "AI Governance & Policy Management",
    description:
      "Ability to document AI policy, acceptable-use rules, roles/responsibilities, and link them to controls.",
    addressesFindings: ["FND-2026-AI-01", "FND-2026-AI-02", "FND-2026-AI-04"],
    iso42001Ref: "Clause 5.2, 5.3 · Annex A.2.2, A.3.2, A.9",
  },
  {
    no: 2,
    capability: "Risk Assessment Methodology",
    description:
      "Support for AI-specific risk assessment (technical, privacy, ethical, operational, third-party) and treatment tracking.",
    addressesFindings: ["FND-2026-AI-09"],
    iso42001Ref: "Clause 6.1.2, 6.1.3, 8.2, 8.3",
  },
  {
    no: 3,
    capability: "Inventory & Asset Management",
    description:
      "Centralized inventory of AI applications (internal + public tools) and usage monitoring.",
    addressesFindings: ["FND-2026-AI-03"],
    iso42001Ref: "Clause 7.5 · Annex A.4.2, A.4.4",
  },
  {
    no: 4,
    capability: "Third-Party / Vendor Risk",
    description:
      "Structured assessment of AI service providers (data ownership, retention, confidentiality, audit rights, security).",
    addressesFindings: ["FND-2026-AI-08"],
    iso42001Ref: "Clause 6.1.3, 8.1 · Annex A.10",
  },
  {
    no: 5,
    capability: "Control Library & Multi-Framework Mapping",
    description:
      "Map one control to ISO 27001, ISO 42001, NBE requirements, and internal policies.",
    addressesFindings: ["FND-2026-AI-01", "FND-2026-AI-07", "FND-2026-AI-09"],
    iso42001Ref: "All ISO/IEC 42001 Clauses + NBE Crosswalk",
  },
  {
    no: 6,
    capability: "Workflow & Accountability",
    description:
      "Clear ownership, RACI-style assignment, approval gates for new AI applications, and remediation tracking.",
    addressesFindings: ["FND-2026-AI-02", "FND-2026-AI-05"],
    iso42001Ref: "Clause 5.3, 8.1 · Annex A.3.2, A.9",
  },
  {
    no: 7,
    capability: "Awareness & Training Linkage",
    description:
      "Ability to track completion of AI awareness training and link it to policy attestation.",
    addressesFindings: ["FND-2026-AI-06"],
    iso42001Ref: "Clause 7.2, 7.3 · Annex A.9",
  },
  {
    no: 8,
    capability: "Reporting & Board Dashboards",
    description:
      "Heat maps, risk posture, open findings, and progress against the remediation plan from the audit.",
    addressesFindings: ["FND-2026-AI-01", "FND-2026-AI-10"],
    iso42001Ref: "Clause 4.1, 6.2, 9.1–9.3",
  },
  {
    no: 9,
    capability: "Continuous Monitoring / Evidence",
    description:
      "Automated or semi-automated collection of control evidence where possible.",
    addressesFindings: ["FND-2026-AI-03", "FND-2026-AI-07"],
    iso42001Ref: "Clause 9.1 · Annex A.7",
  },
];

export const RFI_REQUIREMENTS_CHECKLIST: RfiRequirementItem[] = [
  {
    id: "RFI-01",
    domain: "AI Governance & Policy",
    priority: "MANDATORY",
    requirement: "Enterprise AI Governance Policy & Acceptable-Use Lifecycle",
    rfiQuestion:
      "Demonstrate how your platform manages AI Governance & Acceptable-Use policies (permitted, restricted, prohibited activities), links policy clauses directly to controls, and tracks employee acknowledgement/attestations.",
    linkedFindings: ["FND-2026-AI-01", "FND-2026-AI-04"],
    iso42001Ref: "Cl. 5.2 · Annex A.2.2, A.9",
    verificationMethod: "Live Policy & Attestation Demo + Policy Export",
  },
  {
    id: "RFI-02",
    domain: "AI Governance & Policy",
    priority: "MANDATORY",
    requirement: "RACI Accountability & Pre-Use AI Approval Gate Workflow",
    rfiQuestion:
      "Show how RACI responsibilities are enforced across IS Security, IT, ERM, Compliance, and Business Units, including a mandatory multi-stage approval gate before any AI tool is authorized for official banking use.",
    linkedFindings: ["FND-2026-AI-02", "FND-2026-AI-05"],
    iso42001Ref: "Cl. 5.3, 8.1 · Annex A.3.2, A.9",
    verificationMethod: "Workflow Demo: AI Intake & Multi-Approver Sign-Off",
  },
  {
    id: "RFI-03",
    domain: "AI Risk & Inventory",
    priority: "MANDATORY",
    requirement: "Centralized AI Application Inventory (Internal + Public Tools)",
    rfiQuestion:
      "Demonstrate building and maintaining a centralized inventory of internally developed, vendor-embedded, and public AI tools used by staff, including named asset owners and periodic discovery integration.",
    linkedFindings: ["FND-2026-AI-03"],
    iso42001Ref: "Cl. 7.5 · Annex A.4.2, A.4.4",
    verificationMethod: "Demo Scenario 2: Building an AI Application Inventory",
  },
  {
    id: "RFI-04",
    domain: "AI Risk & Inventory",
    priority: "MANDATORY",
    requirement: "AI-Specific Risk Assessment Methodology & Treatment Tracking",
    rfiQuestion:
      "Walk through creating an AI risk assessment workflow covering technical, privacy, ethical, legal, security, and operational risks, with inherent/residual scoring and CAPA treatment tracking.",
    linkedFindings: ["FND-2026-AI-09", "FND-2026-AI-10"],
    iso42001Ref: "Cl. 4.1, 6.1.2, 6.1.3, 8.2, 8.3",
    verificationMethod: "Demo Scenario 1: Creating an AI Risk Assessment Workflow",
  },
  {
    id: "RFI-05",
    domain: "AI Governance & Policy",
    priority: "HIGH",
    requirement: "Employee AI Awareness Training & Verification Linkage",
    rfiQuestion:
      "How does the platform ingest LMS AI-awareness training completion data, correlate it with policy attestations, and enforce human-in-the-loop output validation checks?",
    linkedFindings: ["FND-2026-AI-06"],
    iso42001Ref: "Cl. 7.2, 7.3 · Annex A.9",
    verificationMethod: "LMS Integration Spec & Attestation Report",
  },
  {
    id: "RFI-06",
    domain: "Third-Party AI & Residency",
    priority: "MANDATORY",
    requirement: "Confidential Data Guardrails & Third-Party AI Provider Due Diligence",
    rfiQuestion:
      "Demonstrate assessing a third-party AI provider on data ownership, zero-training retention, confidentiality, privacy, security controls, and contractual right-to-audit clauses, plus DLP control linkage.",
    linkedFindings: ["FND-2026-AI-07", "FND-2026-AI-08"],
    iso42001Ref: "Cl. 6.1.3, 8.1 · Annex A.7, A.10",
    verificationMethod: "Demo Scenario 3: Assessing a Third-Party AI Provider",
  },
  {
    id: "RFI-07",
    domain: "Multi-Framework & Monitoring",
    priority: "MANDATORY",
    requirement: "Multi-Framework Control Crosswalk (ISO 42001 + ISO 27001 + NBE)",
    rfiQuestion:
      "Demonstrate mapping a single bank control simultaneously to ISO/IEC 42001:2023 clauses, ISO/IEC 27001/27002, NBE directives, and internal policies without duplicating evidence collection.",
    linkedFindings: ["FND-2026-AI-01", "FND-2026-AI-07", "FND-2026-AI-09"],
    iso42001Ref: "Full ISO/IEC 42001:2023 Clause Library",
    verificationMethod: "Demo Scenario 4: Mapping Controls to ISO 42001 Clauses",
  },
  {
    id: "RFI-08",
    domain: "Multi-Framework & Monitoring",
    priority: "HIGH",
    requirement: "Continuous Control Monitoring & Board Remediation Dashboards",
    rfiQuestion:
      "Detail native connectors (SIEM, DLP, IAM, CMDB) for automated evidence collection and show executive heat maps tracking audit remediation progress against target dates.",
    linkedFindings: ["FND-2026-AI-03", "FND-2026-AI-07", "FND-2026-AI-10"],
    iso42001Ref: "Cl. 9.1–9.3 · Continuous Assurance",
    verificationMethod: "Connector Catalog & Executive Board Pack Sample",
  },
  {
    id: "RFI-09",
    domain: "Third-Party AI & Residency",
    priority: "MANDATORY",
    requirement: "NBE Data Residency, Encryption & Sovereignty Options",
    rfiQuestion:
      "Confirm available deployment models (on-premises, private VPC, sovereign/in-region cloud), data residency guarantees for customer/audit records under NBE directives, and customer-managed encryption keys.",
    linkedFindings: ["FND-2026-AI-07", "FND-2026-AI-08"],
    iso42001Ref: "NBE Outsourcing & Data Residency Compliance",
    verificationMethod: "Architecture & Data Sovereignty Attestation",
  },
  {
    id: "RFI-10",
    domain: "Demo & Commercial",
    priority: "MANDATORY",
    requirement: "Transparent 3-Year TCO, Licensing & Implementation Timeline",
    rfiQuestion:
      "Provide a 3-year TCO breakdown (base platform, AI governance/TPRM modules, user licenses, implementation services, regulatory content packs, and ongoing admin FTE assumptions) plus a phased timeline.",
    linkedFindings: ["FND-2026-AI-01", "FND-2026-AI-10"],
    iso42001Ref: "Program Governance & Resource Planning",
    verificationMethod: "Commercial Pricing Matrix & Implementation SOW Sample",
  },
];

export const PRICING_TIMELINE_MATRIX: PricingTimelineRow[] = [
  {
    tier: "Enterprise IRM Suites",
    platforms: "MetricStream, Archer, ServiceNow IRM, IBM OpenPages",
    licenseModel:
      "Modular enterprise licensing (per module + named/enterprise user tiers + regulatory content feeds)",
    annualSoftwareBand: "$120K – $450K+ / year (multi-module bank scope)",
    implementationEffort: "1x – 2.5x Year-1 software spend in SI/consulting services",
    typicalTimeline: "6 – 18 months (phased: Core IRM/Audit -> TPRM -> AI Governance)",
    dedicatedAdmins: "2 – 4 FTE dedicated GRC / platform administrators",
    threeYearTcoProfile: "High ($600K – $2.0M+ over 3 years)",
  },
  {
    tier: "Configurable Mid-Market",
    platforms: "LogicGate Risk Cloud, Onspring, Hyperproof, Compyl",
    licenseModel:
      "App/workflow pack or framework count + tiered power/contributor user bundles (unlimited read-only often available)",
    annualSoftwareBand: "$40K – $140K / year",
    implementationEffort: "20% – 50% of Year-1 license (guided no-code onboarding)",
    typicalTimeline: "6 – 16 weeks for initial AI Governance + ISO 42001/27001 + TPRM",
    dedicatedAdmins: "0.5 – 1.5 FTE (managed by GRC/IS Security analysts)",
    threeYearTcoProfile: "Moderate ($150K – $480K over 3 years)",
  },
  {
    tier: "Compliance Automation",
    platforms: "Vanta, Drata, Secureframe, Sprinto",
    licenseModel:
      "Tiered by employee headcount + number of compliance frameworks (ISO 27001, ISO 42001 add-ons)",
    annualSoftwareBand: "$15K – $55K / year",
    implementationEffort: "Minimal / self-serve onboarding included or low fixed fee",
    typicalTimeline: "2 – 8 weeks to live automated evidence & framework posture",
    dedicatedAdmins: "< 0.25 FTE (part-time InfoSec / Compliance lead)",
    threeYearTcoProfile: "Low ($50K – $175K over 3 years)",
  },
];

export const RECOMMENDATION_PATHS: RecommendationPath[] = [
  {
    id: "path-enterprise",
    scenario: "Large / Multi-Entity Bank with Significant Existing GRC Complexity",
    shortlist: ["MetricStream", "Archer", "ServiceNow IRM (if ServiceNow already deployed)"],
    rationale:
      "Provides deep enterprise ERM, operational risk, regulatory change libraries, internal audit, and mature third-party risk at institutional scale.",
    focusControls: "Three Lines integration, CMDB/SecOps telemetry, formal Board/Audit Committee packs",
  },
  {
    id: "path-midmarket",
    scenario: "Priority: Faster Deployment, Flexible AI Workflows & Lower Admin Overhead",
    shortlist: ["LogicGate Risk Cloud", "Hyperproof"],
    rationale:
      "Stand up custom AI risk assessments, AI application inventory, third-party AI due diligence, and ISO 42001 / ISO 27001 / NBE cross-mapping in weeks instead of a year.",
    focusControls: "No-code AI intake gates, collect-once/map-many evidence, rapid CAPA closure",
  },
  {
    id: "path-certification",
    scenario: "Immediate Need: ISO 27001 / Emerging ISO 42001 Certification Readiness",
    shortlist: ["Drata", "Vanta"],
    rationale:
      "Fast automated evidence collection as a starting certification layer, with a planned roadmap to expand enterprise ERM & NBE workflows later.",
    focusControls: "Continuous technical evidence, automated ISO control checks, rapid audit prep",
  },
];

export const PRACTICAL_NEXT_STEPS: Array<{
  step: number;
  title: string;
  detail: string;
}> = [
  {
    step: 1,
    title: "Define Mandatory Requirements from AI Audit Findings",
    detail:
      "Lock in non-negotiables from FND-2026-AI-01..10: AI governance framework, RACI roles, AI inventory, acceptable use, AI risk methodology, third-party AI vendor controls, and staff awareness tracking.",
  },
  {
    step: 2,
    title: "Issue Focused RFI / RFP",
    detail:
      "Include the 10 tailored RFI questions covering AI governance workflows, ISO 27001 / ISO 42001 cross-mapping, and NBE banking regulatory content.",
  },
  {
    step: 3,
    title: "Require 4 Scripted Live Demos",
    detail:
      "Evaluate vendors live on: (1) Creating an AI risk assessment workflow, (2) Building an AI application inventory, (3) Assessing a third-party AI provider, and (4) Mapping controls to ISO/IEC 42001 clauses.",
  },
  {
    step: 4,
    title: "Score 3-Year Total Cost of Ownership (TCO) & Timeline",
    detail:
      "Weight annual software licenses, implementation services, ongoing admin FTE burden, and time-to-audit before selecting a finalist.",
  },
  {
    step: 5,
    title: "Validate NBE Data Residency & Sovereignty",
    detail:
      "Confirm hosting location, data isolation, encryption key control, and right-to-audit contract terms against National Bank of Ethiopia regulatory rules.",
  },
];
