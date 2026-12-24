export type ControlType = "Preventive" | "Detective" | "Corrective" | "Directive";
export type ControlFrequency =
  | "Continuous"
  | "Per-Transaction"
  | "Monthly"
  | "Quarterly"
  | "Semi-Annual"
  | "Annual";
export type CriticalityLevel = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export type FrameworkCategory = "CORE_STANDARD" | "CONDITIONAL_REGULATION" | "IFB_REFERENCE";
export type FrameworkApplicabilityStatus =
  | "APPLICABLE"
  | "ASSESSMENT_REQUIRED"
  | "SELECTED_EDITIONS"
  | "NOT_APPLICABLE";

export type MappingApprovalStatus = "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
export type IndependentReviewStatus = "NOT_STARTED" | "IN_REVIEW" | "VERIFIED" | "CHALLENGED";

export interface ControlDomainRecord {
  id: number;
  code: string;
  sort_order: number;
  name: string;
  description: string;
  is_ifb_specific: boolean;
  lead_role: string;
}

export interface GrcFrameworkRecord {
  id: number;
  code: string;
  name: string;
  purpose: string;
  category: FrameworkCategory;
  conditional: boolean;
  additional_reference: boolean;
  applicability_status: FrameworkApplicabilityStatus;
  applicability_note: string;
  selected_edition: string;
  jurisdiction_scope: string;
}

export interface CatalogControlSeed {
  id: number;
  control_code: string;
  domain_code: string;
  domain: string;
  title: string;
  control_objective: string;
  description: string;
  control_type: ControlType;
  review_frequency: ControlFrequency;
  evidence_expectations: string;
  criticality: CriticalityLevel;
  risk_weight: number;
  shariah_relevant: boolean;
  owner: string;
  active: boolean;
}

export interface FrameworkControlMappingRecord {
  id: number;
  framework_id: number;
  framework_code: string;
  framework_name: string;
  control_id: number;
  control_code: string;
  control_title: string;
  domain_code: string;
  clause_reference: string;
  mapping_rationale: string;
  mapping_status: MappingApprovalStatus;
  maker_username: string;
  checker_username: string | null;
  checker_notes: string | null;
  checked_at: string | null;
  independent_review_status: IndependentReviewStatus;
  independent_reviewer: string | null;
  independent_review_notes: string | null;
  independent_reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export const CONTROL_DOMAINS_SEED: ControlDomainRecord[] = [
  {
    id: 1,
    code: "GOV",
    sort_order: 1,
    name: "Governance & Strategy",
    description:
      "Board charter, authority delegation, policy lifecycle, ethics, and strategic GRC alignment.",
    is_ifb_specific: false,
    lead_role: "Chief GRC Officer",
  },
  {
    id: 2,
    code: "ERM",
    sort_order: 2,
    name: "Enterprise Risk",
    description:
      "Risk appetite statements, identification, scoring, key risk indicators, stress testing, and escalation.",
    is_ifb_specific: false,
    lead_role: "Enterprise Risk Manager",
  },
  {
    id: 3,
    code: "CMP",
    sort_order: 3,
    name: "Regulatory Compliance",
    description:
      "Regulatory horizon scanning, obligation mapping, AML/CFT compliance, and supervisory reporting.",
    is_ifb_specific: false,
    lead_role: "Chief Compliance Officer",
  },
  {
    id: 4,
    code: "IC",
    sort_order: 4,
    name: "Internal Controls",
    description:
      "COSO internal control design, segregation of duties, maker-checker enforcement, and financial reconciliations.",
    is_ifb_specific: false,
    lead_role: "Enterprise GRC Manager",
  },
  {
    id: 5,
    code: "CYB",
    sort_order: 5,
    name: "Cyber & Resilience",
    description:
      "Privileged access, vulnerability management, encryption, incident response, and operational continuity.",
    is_ifb_specific: false,
    lead_role: "CISO",
  },
  {
    id: 6,
    code: "TPRM",
    sort_order: 6,
    name: "Third-Party Risk",
    description:
      "Vendor due diligence, concentration monitoring, SLA enforcement, subcontractor oversight, and exit plans.",
    is_ifb_specific: false,
    lead_role: "Vendor Risk Manager",
  },
  {
    id: 7,
    code: "AIG",
    sort_order: 7,
    name: "AI Governance",
    description:
      "AI model inventory, bias and explainability testing, human-in-the-loop oversight, and EU AI Act readiness.",
    is_ifb_specific: false,
    lead_role: "Chief GRC Officer",
  },
  {
    id: 8,
    code: "DATA",
    sort_order: 8,
    name: "Data & Privacy",
    description:
      "Data classification, consent and lawful basis, retention schedules, cross-border transfers, and breach notice.",
    is_ifb_specific: false,
    lead_role: "Data Protection Officer",
  },
  {
    id: 9,
    code: "CLD",
    sort_order: 9,
    name: "Cloud & Technology",
    description:
      "Cloud landing-zone posture, infrastructure-as-code security, change management, and backup recoverability.",
    is_ifb_specific: false,
    lead_role: "Head of IT Infrastructure",
  },
  {
    id: 10,
    code: "CONT",
    sort_order: 10,
    name: "Continuous Assurance",
    description:
      "Automated control telemetry, audit universe coverage, control self-assessments, and remediation verification.",
    is_ifb_specific: false,
    lead_role: "Chief Audit Executive",
  },
  {
    id: 11,
    code: "REP",
    sort_order: 11,
    name: "Reporting & Culture",
    description:
      "Board risk packs, speak-up whistleblowing channels, risk culture training, and mandatory attestations.",
    is_ifb_specific: false,
    lead_role: "Enterprise GRC Manager",
  },
  {
    id: 12,
    code: "ESG",
    sort_order: 12,
    name: "ESG & Conduct",
    description:
      "Fair customer outcomes, anti-bribery controls, sustainable finance screening, and climate disclosure readiness.",
    is_ifb_specific: false,
    lead_role: "Chief Compliance Officer",
  },
  {
    id: 13,
    code: "IFB",
    sort_order: 13,
    name: "Islamic Finance & Shariah Governance",
    description:
      "IFB-specific Shariah governance, Supervisory Board oversight, product fatwa approval, contract sequence, and purification controls.",
    is_ifb_specific: true,
    lead_role: "Head of Shariah Governance",
  },
];

export const GRC_FRAMEWORKS_SEED: GrcFrameworkRecord[] = [
  {
    id: 1,
    code: "ISO-37000",
    name: "ISO 37000",
    purpose: "Organizational governance",
    category: "CORE_STANDARD",
    conditional: false,
    additional_reference: false,
    applicability_status: "APPLICABLE",
    applicability_note: "Core organizational governance principles adopted across Board and executive committees.",
    selected_edition: "ISO 37000:2021",
    jurisdiction_scope: "Enterprise-wide",
  },
  {
    id: 2,
    code: "G20-OECD",
    name: "G20/OECD Principles",
    purpose: "Corporate governance",
    category: "CORE_STANDARD",
    conditional: false,
    additional_reference: false,
    applicability_status: "APPLICABLE",
    applicability_note: "Baseline corporate governance, shareholder/stakeholder fairness, and Board accountability.",
    selected_edition: "2023 Revised Edition",
    jurisdiction_scope: "Enterprise-wide",
  },
  {
    id: 3,
    code: "COSO-ERM",
    name: "COSO ERM",
    purpose: "Enterprise risk",
    category: "CORE_STANDARD",
    conditional: false,
    additional_reference: false,
    applicability_status: "APPLICABLE",
    applicability_note: "Integrating enterprise risk management with strategy and performance.",
    selected_edition: "2017 Framework",
    jurisdiction_scope: "Enterprise-wide",
  },
  {
    id: 4,
    code: "COSO-IC",
    name: "COSO Internal Control",
    purpose: "Internal control system",
    category: "CORE_STANDARD",
    conditional: false,
    additional_reference: false,
    applicability_status: "APPLICABLE",
    applicability_note: "Five-component, 17-principle internal control baseline across financial and operational processes.",
    selected_edition: "2013 Integrated Framework",
    jurisdiction_scope: "Enterprise-wide",
  },
  {
    id: 5,
    code: "ISO-31000",
    name: "ISO 31000",
    purpose: "Risk management",
    category: "CORE_STANDARD",
    conditional: false,
    additional_reference: false,
    applicability_status: "APPLICABLE",
    applicability_note: "Principles, framework, and process for enterprise and operational risk assessments.",
    selected_edition: "ISO 31000:2018",
    jurisdiction_scope: "Enterprise-wide",
  },
  {
    id: 6,
    code: "ISO-37301",
    name: "ISO 37301",
    purpose: "Compliance management",
    category: "CORE_STANDARD",
    conditional: false,
    additional_reference: false,
    applicability_status: "APPLICABLE",
    applicability_note: "Compliance management system for regulatory, statutory, and policy obligations.",
    selected_edition: "ISO 37301:2021",
    jurisdiction_scope: "Enterprise-wide",
  },
  {
    id: 7,
    code: "ISO-37001",
    name: "ISO 37001",
    purpose: "Anti-bribery management",
    category: "CORE_STANDARD",
    conditional: false,
    additional_reference: false,
    applicability_status: "APPLICABLE",
    applicability_note: "Anti-bribery, gift/hospitality controls, and third-party integrity due diligence.",
    selected_edition: "ISO 37001:2016",
    jurisdiction_scope: "Enterprise-wide",
  },
  {
    id: 8,
    code: "ISO-37002",
    name: "ISO 37002",
    purpose: "Whistleblowing",
    category: "CORE_STANDARD",
    conditional: false,
    additional_reference: false,
    applicability_status: "APPLICABLE",
    applicability_note: "Confidential speak-up channels, intake triage, and non-retaliation protections.",
    selected_edition: "ISO 37002:2021",
    jurisdiction_scope: "Enterprise-wide",
  },
  {
    id: 9,
    code: "IIA-GIAS",
    name: "Global Internal Audit Standards",
    purpose: "Internal audit",
    category: "CORE_STANDARD",
    conditional: false,
    additional_reference: false,
    applicability_status: "APPLICABLE",
    applicability_note: "IIA Global Internal Audit Standards governing independence, audit charter, and quality assurance.",
    selected_edition: "GIAS 2024",
    jurisdiction_scope: "Internal Audit Function",
  },
  {
    id: 10,
    code: "DORA",
    name: "DORA",
    purpose: "Digital operational resilience",
    category: "CONDITIONAL_REGULATION",
    conditional: true,
    additional_reference: false,
    applicability_status: "ASSESSMENT_REQUIRED",
    applicability_note:
      "Conditional: applicability must be assessed against the Bank's jurisdiction, cross-border EU activities, ICT third-party obligations, and local supervisory adoption.",
    selected_edition: "Regulation (EU) 2022/2554 (Pending Local Assessment)",
    jurisdiction_scope: "Conditional — Jurisdiction & ICT Dependency Assessment",
  },
  {
    id: 11,
    code: "NIS2",
    name: "NIS2",
    purpose: "Cybersecurity governance",
    category: "CONDITIONAL_REGULATION",
    conditional: true,
    additional_reference: false,
    applicability_status: "ASSESSMENT_REQUIRED",
    applicability_note:
      "Conditional: applicability must be assessed against the Bank's jurisdiction, entity classification, critical service designations, and local transposition.",
    selected_edition: "Directive (EU) 2022/2555 (Pending Local Assessment)",
    jurisdiction_scope: "Conditional — Jurisdiction & Entity Classification",
  },
  {
    id: 12,
    code: "EU-AI-ACT",
    name: "EU AI Act",
    purpose: "AI regulatory compliance",
    category: "CONDITIONAL_REGULATION",
    conditional: true,
    additional_reference: false,
    applicability_status: "ASSESSMENT_REQUIRED",
    applicability_note:
      "Conditional: applicability must be assessed against credit-scoring/biometric AI use cases, cross-border reach, and national legal equivalents.",
    selected_edition: "Regulation (EU) 2024/1689 (Pending Use-Case Scoping)",
    jurisdiction_scope: "Conditional — High-Risk AI Use Cases & Jurisdiction",
  },
  {
    id: 13,
    code: "ISO-42001",
    name: "ISO/IEC 42001",
    purpose: "AI management",
    category: "CORE_STANDARD",
    conditional: false,
    additional_reference: false,
    applicability_status: "APPLICABLE",
    applicability_note: "Voluntary management system standard guiding responsible AI lifecycle governance.",
    selected_edition: "ISO/IEC 42001:2023",
    jurisdiction_scope: "AI & Analytics Operations",
  },
  {
    id: 14,
    code: "IFRS-S1-S2",
    name: "IFRS S1/S2",
    purpose: "Sustainability disclosure",
    category: "CONDITIONAL_REGULATION",
    conditional: true,
    additional_reference: false,
    applicability_status: "ASSESSMENT_REQUIRED",
    applicability_note:
      "Conditional: applicability must be assessed against national financial reporting adoption timelines and regulatory sustainability disclosure mandates.",
    selected_edition: "ISSB S1 & S2 (2023) — Adoption Assessment",
    jurisdiction_scope: "Conditional — Local Regulatory Adoption",
  },
  {
    id: 15,
    code: "AAOIFI-SHARIAH",
    name: "AAOIFI Shariah Standards",
    purpose: "Islamic finance Shariah alignment",
    category: "IFB_REFERENCE",
    conditional: false,
    additional_reference: true,
    applicability_status: "SELECTED_EDITIONS",
    applicability_note:
      "Additional IFB reference: Bank must formally select and approve applicable Shariah Standards and editions via the Shariah Supervisory Board.",
    selected_edition: "AAOIFI Shariah Standards (Selected Applicable Standards)",
    jurisdiction_scope: "Islamic Financial Banking Operations",
  },
  {
    id: 16,
    code: "IFSB",
    name: "IFSB Standards",
    purpose: "Islamic financial services prudential and governance alignment",
    category: "IFB_REFERENCE",
    conditional: false,
    additional_reference: true,
    applicability_status: "SELECTED_EDITIONS",
    applicability_note:
      "Additional IFB reference: Bank must select applicable IFSB governance, capital adequacy, risk management, and Shariah governance standards (e.g., IFSB-10, IFSB-16).",
    selected_edition: "IFSB-10 / IFSB-1 / IFSB-17 (Selected Standards)",
    jurisdiction_scope: "Islamic Financial Banking Operations",
  },
  {
    id: 17,
    code: "NBE-IFB",
    name: "National Bank of Ethiopia (NBE)",
    purpose: "Licensing, IFB governance, risk management, cyber, outsourcing, reporting and supervision",
    category: "CORE_STANDARD",
    conditional: false,
    additional_reference: false,
    applicability_status: "APPLICABLE",
    applicability_note:
      "Binding Ethiopian regulatory directives including NBE SBB/94/2025 (IFB) and Banking Business Proclamation No. 1360/2025.",
    selected_edition: "SBB/94/2025 & Proc. 1360/2025",
    jurisdiction_scope: "Ethiopia — National Bank of Ethiopia",
  },
  {
    id: 18,
    code: "ISO-27001",
    name: "ISO/IEC 27001:2022",
    purpose: "Information security management system and Annex A controls",
    category: "CORE_STANDARD",
    conditional: false,
    additional_reference: false,
    applicability_status: "APPLICABLE",
    applicability_note:
      "Applicable reference edition for the Bank Information Security Management System (ISMS).",
    selected_edition: "ISO/IEC 27001:2022",
    jurisdiction_scope: "Enterprise-wide ISMS",
  },
  {
    id: 19,
    code: "AAOIFI-GOV",
    name: "AAOIFI Governance Standards",
    purpose: "Shariah governance, SSB, Shariah compliance and audit",
    category: "IFB_REFERENCE",
    conditional: false,
    additional_reference: true,
    applicability_status: "SELECTED_EDITIONS",
    applicability_note:
      "AAOIFI GS 1 (Revised 2024, effective Jan 1, 2026) and GS 11 (superseding GS 3 for internal Shariah audit).",
    selected_edition: "GS 1 Rev. 2024 & GS 11",
    jurisdiction_scope: "Islamic Financial Banking Operations",
  },
  {
    id: 20,
    code: "AAOIFI-ACC",
    name: "AAOIFI Accounting Standards",
    purpose: "IFB accounting, financial reporting and investment accounts",
    category: "IFB_REFERENCE",
    conditional: false,
    additional_reference: true,
    applicability_status: "SELECTED_EDITIONS",
    applicability_note:
      "IFB accounting standards covering FAS-2 (Murabaha), FAS-6 (PSIA equity, PER, IRR) and separate IFB ledger reporting.",
    selected_edition: "FAS 2024/2026 Edition",
    jurisdiction_scope: "IFB Financial Reporting",
  },
  {
    id: 21,
    code: "INSA",
    name: "INSA Cybersecurity Requirements",
    purpose: "National cybersecurity and critical financial infrastructure controls",
    category: "CORE_STANDARD",
    conditional: false,
    additional_reference: false,
    applicability_status: "APPLICABLE",
    applicability_note:
      "Ethiopian Information Network Security Administration baseline controls for critical banking infrastructure.",
    selected_edition: "INSA Baseline 2025",
    jurisdiction_scope: "Ethiopia — National Cyber",
  },
  {
    id: 22,
    code: "NIST-CSF",
    name: "NIST Cybersecurity Framework",
    purpose: "Cybersecurity governance, identification, protection, detection, response and recovery",
    category: "CORE_STANDARD",
    conditional: false,
    additional_reference: false,
    applicability_status: "APPLICABLE",
    applicability_note:
      "Structured cyber resilience alignment across SOC, VAPT, and incident response.",
    selected_edition: "NIST CSF 2.0",
    jurisdiction_scope: "Enterprise IT & Cyber",
  },
  {
    id: 23,
    code: "SWIFT-CSP",
    name: "SWIFT CSP",
    purpose: "SWIFT messaging environment security control assurance",
    category: "CONDITIONAL_REGULATION",
    conditional: true,
    additional_reference: false,
    applicability_status: "APPLICABLE",
    applicability_note:
      "Mandatory annual attestation for SWIFT Customer Security Programme controls.",
    selected_edition: "CSCF v2025/2026",
    jurisdiction_scope: "SWIFT Messaging Infrastructure",
  },
  {
    id: 24,
    code: "PCI-DSS",
    name: "PCI DSS",
    purpose: "Payment cardholder data security requirements",
    category: "CONDITIONAL_REGULATION",
    conditional: true,
    additional_reference: false,
    applicability_status: "ASSESSMENT_REQUIRED",
    applicability_note:
      "Applicable across card issuing, ATM switch, and cardholder data environments.",
    selected_edition: "PCI DSS v4.0.1",
    jurisdiction_scope: "Card & Switch Operations",
  },
  {
    id: 25,
    code: "COBIT",
    name: "COBIT 2019",
    purpose: "Enterprise IT governance, change assurance and service delivery processes",
    category: "CORE_STANDARD",
    conditional: false,
    additional_reference: false,
    applicability_status: "APPLICABLE",
    applicability_note:
      "Supports IT change management, CAB clearance, and segregation of duties.",
    selected_edition: "COBIT 2019",
    jurisdiction_scope: "IT Governance",
  },
];

type RawControlDef = {
  code: string;
  title: string;
  objective: string;
  type: ControlType;
  freq: ControlFrequency;
  evidence: string;
  crit: CriticalityLevel;
  shariah: boolean;
  owner: string;
};

const RAW_CONTROLS_BY_DOMAIN: Record<string, RawControlDef[]> = {
  GOV: [
    {
      code: "CTL-GOV-01",
      title: "Board & Committee Governance Charter Review",
      objective: "Ensure Board, Audit, Risk, and Shariah committees operate under clear, annually approved mandates.",
      type: "Directive",
      freq: "Annual",
      evidence: "Signed Board committee charters, attendance records, and annual charter approval minutes.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Chief GRC Officer",
    },
    {
      code: "CTL-GOV-02",
      title: "Enterprise Delegation of Authority Matrix",
      objective: "Prevent unauthorized financial, credit, or contractual commitments through enforced authority limits.",
      type: "Preventive",
      freq: "Annual",
      evidence: "Approved DoA schedule, core banking limit configuration export, and periodic exception review.",
      crit: "CRITICAL",
      shariah: false,
      owner: "Company Secretary",
    },
    {
      code: "CTL-GOV-03",
      title: "Enterprise Policy Lifecycle & Version Control",
      objective: "Ensure all governance, risk, and banking policies are reviewed, approved, and attested on schedule.",
      type: "Directive",
      freq: "Annual",
      evidence: "Policy register showing version history, policy owner sign-off, and employee acknowledgement rates.",
      crit: "HIGH",
      shariah: true,
      owner: "Enterprise GRC Manager",
    },
    {
      code: "CTL-GOV-04",
      title: "Three Lines Model Role & Mandate Separation",
      objective: "Maintain clear accountability and independence across 1st Line business, 2nd Line Risk/Compliance, and 3rd Line Audit.",
      type: "Directive",
      freq: "Annual",
      evidence: "RACI accountability matrix, org chart reporting lines, and annual independence confirmations.",
      crit: "HIGH",
      shariah: true,
      owner: "Chief GRC Officer",
    },
    {
      code: "CTL-GOV-05",
      title: "Conflict of Interest & Related-Party Disclosure",
      objective: "Identify and mitigate personal or Board conflicts of interest before decisions or lending approvals.",
      type: "Preventive",
      freq: "Annual",
      evidence: "Completed annual conflict declarations, recusal logs in committee minutes, and related-party register.",
      crit: "HIGH",
      shariah: false,
      owner: "Chief Compliance Officer",
    },
    {
      code: "CTL-GOV-06",
      title: "Strategic Initiative & New Product Risk Gate",
      objective: "Require formal GRC, operational, and Shariah sign-off prior to launching strategic initiatives or new products.",
      type: "Preventive",
      freq: "Per-Transaction",
      evidence: "New Product Committee pack, risk assessment memo, and dual Risk/Shariah approval signatures.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Enterprise GRC Manager",
    },
    {
      code: "CTL-GOV-07",
      title: "Executive Decision & Action Traceability",
      objective: "Ensure material Board and Risk Committee directives are logged with owners, target dates, and closure proof.",
      type: "Detective",
      freq: "Monthly",
      evidence: "Board/ExCo action tracker, status updates, and verified closure packs.",
      crit: "MEDIUM",
      shariah: false,
      owner: "GRC Operations Specialist",
    },
    {
      code: "CTL-GOV-08",
      title: "Organizational Structure & Key Role Succession",
      objective: "Safeguard continuity of critical control functions including Risk, Compliance, Audit, and Shariah.",
      type: "Directive",
      freq: "Annual",
      evidence: "Approved succession plan for key control roles and regulator fit-and-proper filings.",
      crit: "MEDIUM",
      shariah: false,
      owner: "Chief Human Resources Officer",
    },
  ],
  ERM: [
    {
      code: "CTL-ERM-01",
      title: "Board-Approved Risk Appetite Statement & Thresholds",
      objective: "Define quantitative risk appetite limits and tolerance triggers across credit, liquidity, operational, and Shariah risks.",
      type: "Directive",
      freq: "Annual",
      evidence: "Board-approved Risk Appetite Statement (RAS) and quarterly RAS threshold monitoring dashboard.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Enterprise Risk Manager",
    },
    {
      code: "CTL-ERM-02",
      title: "Enterprise Risk Register Scoring & Refresh",
      objective: "Maintain accurate inherent and residual likelihood/impact scores across all enterprise risks.",
      type: "Detective",
      freq: "Quarterly",
      evidence: "Quarterly risk register review sign-offs and score-change audit logs.",
      crit: "HIGH",
      shariah: false,
      owner: "Enterprise Risk Manager",
    },
    {
      code: "CTL-ERM-03",
      title: "Key Risk Indicator (KRI) Breach Escalation",
      objective: "Detect emerging risk deterioration early and escalate threshold breaches within defined SLA.",
      type: "Detective",
      freq: "Monthly",
      evidence: "Monthly KRI pack, red/amber threshold breach notices, and Risk Committee escalation minutes.",
      crit: "HIGH",
      shariah: false,
      owner: "Enterprise Risk Manager",
    },
    {
      code: "CTL-ERM-04",
      title: "Risk & Control Self-Assessment (RCSA) Execution",
      objective: "Validate business-line ownership of operational risks and control effectiveness through structured RCSA workshops.",
      type: "Detective",
      freq: "Semi-Annual",
      evidence: "Completed RCSA workbooks, workshop attendance sheets, and 2nd Line challenge notes.",
      crit: "HIGH",
      shariah: false,
      owner: "Operational Risk Lead",
    },
    {
      code: "CTL-ERM-05",
      title: "Enterprise Stress Testing & Scenario Analysis",
      objective: "Assess capital, liquidity, and operational resilience under severe but plausible macroeconomic and cyber scenarios.",
      type: "Detective",
      freq: "Semi-Annual",
      evidence: "Stress test methodology, scenario model outputs, and ALCO/Board Risk Committee review pack.",
      crit: "CRITICAL",
      shariah: false,
      owner: "Head of Risk Analytics",
    },
    {
      code: "CTL-ERM-06",
      title: "Operational Loss & Near-Miss Event Capture",
      objective: "Capture internal loss events and near misses promptly to identify root causes and control gaps.",
      type: "Corrective",
      freq: "Monthly",
      evidence: "Operational loss event database, GL reconciliation, and root-cause corrective action logs.",
      crit: "HIGH",
      shariah: true,
      owner: "Operational Risk Lead",
    },
    {
      code: "CTL-ERM-07",
      title: "Risk Treatment & Exception Approval Governance",
      objective: "Ensure risk acceptance or mitigation extensions above appetite receive formal senior executive approval.",
      type: "Preventive",
      freq: "Quarterly",
      evidence: "Signed risk acceptance memos with expiry dates and Risk Committee ratification records.",
      crit: "HIGH",
      shariah: false,
      owner: "Chief GRC Officer",
    },
    {
      code: "CTL-ERM-08",
      title: "Emerging Risk & Horizon Threat Briefing",
      objective: "Systematically evaluate geopolitical, technological, regulatory, and climate trends impacting the Bank.",
      type: "Directive",
      freq: "Quarterly",
      evidence: "Quarterly emerging risk radar report and leadership briefing minutes.",
      crit: "MEDIUM",
      shariah: false,
      owner: "Enterprise Risk Manager",
    },
  ],
  CMP: [
    {
      code: "CTL-CMP-01",
      title: "Regulatory Horizon Scanning & Obligation Mapping",
      objective: "Capture new central bank directives and statutory obligations and assign accountable owners within 10 business days.",
      type: "Detective",
      freq: "Monthly",
      evidence: "Regulatory change register, impact assessments, and owner assignment acknowledgements.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Chief Compliance Officer",
    },
    {
      code: "CTL-CMP-02",
      title: "NBE Directive & Supervisory Return Timeliness",
      objective: "Ensure accurate, reconciled, and on-time submission of all statutory Central Bank returns.",
      type: "Preventive",
      freq: "Monthly",
      evidence: "Regulatory reporting calendar, dual sign-off checklists, and supervisory portal submission receipts.",
      crit: "CRITICAL",
      shariah: false,
      owner: "Regulatory Reporting Lead",
    },
    {
      code: "CTL-CMP-03",
      title: "AML/CFT Sanctions & PEP Screening Calibration",
      objective: "Verify real-time customer and payment screening against official sanctions and PEP lists without blind spots.",
      type: "Preventive",
      freq: "Quarterly",
      evidence: "List update ingestion logs, screening tuning effectiveness test results, and alert disposition audit trail.",
      crit: "CRITICAL",
      shariah: false,
      owner: "MLRO",
    },
    {
      code: "CTL-CMP-04",
      title: "Suspicious Transaction Reporting (STR) Timeliness",
      objective: "Investigate AML alerts and file statutory STRs within mandated regulatory deadlines.",
      type: "Detective",
      freq: "Monthly",
      evidence: "AML case management aging report, escalation sign-offs, and FIU filing confirmation log.",
      crit: "CRITICAL",
      shariah: false,
      owner: "MLRO",
    },
    {
      code: "CTL-CMP-05",
      title: "High-Risk Customer KYC / EDD Periodic Refresh",
      objective: "Maintain current customer due diligence and source-of-wealth verification for high-risk relationships.",
      type: "Detective",
      freq: "Quarterly",
      evidence: "EDD refresh completion metrics, sampled customer KYC files, and overdue restriction logs.",
      crit: "HIGH",
      shariah: false,
      owner: "Financial Crime Compliance",
    },
    {
      code: "CTL-CMP-06",
      title: "Independent Compliance Monitoring Plan Execution",
      objective: "Test adherence to key regulatory obligations through risk-based second-line compliance reviews.",
      type: "Detective",
      freq: "Quarterly",
      evidence: "Annual compliance monitoring plan, review reports, and remediation tracking table.",
      crit: "HIGH",
      shariah: true,
      owner: "Chief Compliance Officer",
    },
    {
      code: "CTL-CMP-07",
      title: "Regulatory Examination & Observation Tracking",
      objective: "Track all supervisory examination requests and follow-up commitments through verified closure.",
      type: "Corrective",
      freq: "Monthly",
      evidence: "Supervisory observation tracker, management responses, and independent closure evidence packs.",
      crit: "HIGH",
      shariah: false,
      owner: "Chief Compliance Officer",
    },
    {
      code: "CTL-CMP-08",
      title: "Marketing & Product Communication Compliance Check",
      objective: "Ensure product disclosures and public marketing materials accurately reflect terms and regulatory rules.",
      type: "Preventive",
      freq: "Per-Transaction",
      evidence: "Pre-publication Compliance and Shariah sign-off logs for campaigns and product brochures.",
      crit: "MEDIUM",
      shariah: true,
      owner: "Compliance Officer",
    },
  ],
  IC: [
    {
      code: "CTL-IC-01",
      title: "Core Banking Segregation of Duties (SoD) Ruleset",
      objective: "Prevent conflicting system privileges that enable unauthorized transaction initiation and approval by the same user.",
      type: "Preventive",
      freq: "Quarterly",
      evidence: "SoD conflict matrix, user entitlement scan export, and approved mitigating control logs.",
      crit: "CRITICAL",
      shariah: false,
      owner: "Enterprise GRC Manager",
    },
    {
      code: "CTL-IC-02",
      title: "Dual Control (Maker-Checker) Enforcement",
      objective: "Enforce independent checker verification for high-value payments, journal entries, and parameter changes.",
      type: "Preventive",
      freq: "Continuous",
      evidence: "System workflow configuration screenshots and automated exception log showing zero self-approvals.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Head of Banking Operations",
    },
    {
      code: "CTL-IC-03",
      title: "Daily Nostro, Clearing & Suspense Reconciliations",
      objective: "Detect and clear settlement breaks and aged suspense balances promptly to protect ledger integrity.",
      type: "Detective",
      freq: "Monthly",
      evidence: "Daily reconciliation certification logs, aged break report (>5 days), and supervisor sign-offs.",
      crit: "CRITICAL",
      shariah: false,
      owner: "Financial Controller",
    },
    {
      code: "CTL-IC-04",
      title: "Manual Journal Entry Review & Supporting Proof",
      objective: "Ensure all manual general ledger postings are authorized and backed by verifiable source documentation.",
      type: "Preventive",
      freq: "Monthly",
      evidence: "Manual journal listing, voucher approval logs, and Finance Controller monthly review sign-off.",
      crit: "HIGH",
      shariah: false,
      owner: "Financial Controller",
    },
    {
      code: "CTL-IC-05",
      title: "Branch Vault & Dual-Custody Cash Controls",
      objective: "Safeguard physical cash holdings via dual custody, surprise counts, and standardized vault logs.",
      type: "Preventive",
      freq: "Monthly",
      evidence: "Dual-custody access register, surprise cash count sheets, and branch manager attestations.",
      crit: "HIGH",
      shariah: false,
      owner: "Head of Branch Network",
    },
    {
      code: "CTL-IC-06",
      title: "End-User Computing (EUC) Spreadsheet Governance",
      objective: "Control high-risk financial and regulatory spreadsheets with version locks, formula protection, and peer review.",
      type: "Preventive",
      freq: "Semi-Annual",
      evidence: "EUC inventory, change logs, and independent calculation validation records.",
      crit: "MEDIUM",
      shariah: false,
      owner: "Financial Controller",
    },
    {
      code: "CTL-IC-07",
      title: "Dormant Account Reactivation Control",
      objective: "Require heightened customer re-verification and supervisor approval before reactivating dormant accounts.",
      type: "Preventive",
      freq: "Monthly",
      evidence: "Dormant reactivation log, biometric/KYC re-verification proof, and supervisor authorization records.",
      crit: "HIGH",
      shariah: false,
      owner: "Head of Banking Operations",
    },
    {
      code: "CTL-IC-08",
      title: "Internal Control Deficiency Remediation Workflow",
      objective: "Track control design or operating failures to root-cause remediation and re-testing sign-off.",
      type: "Corrective",
      freq: "Monthly",
      evidence: "Control deficiency register, remediation evidence artifacts, and closure re-test workpapers.",
      crit: "HIGH",
      shariah: false,
      owner: "Enterprise GRC Manager",
    },
  ],
  CYB: [
    {
      code: "CTL-CYB-01",
      title: "Quarterly Privileged Access Recertification",
      objective: "Verify that administrative and root entitlements across core systems remain justified and least-privilege.",
      type: "Detective",
      freq: "Quarterly",
      evidence: "Signed access recertification campaign report and immediate revocation tickets for stale access.",
      crit: "CRITICAL",
      shariah: false,
      owner: "CISO",
    },
    {
      code: "CTL-CYB-02",
      title: "Hardware-Backed MFA for Privileged & Remote Access",
      objective: "Prevent credential compromise by enforcing phishing-resistant MFA on all administrative and VPN logins.",
      type: "Preventive",
      freq: "Continuous",
      evidence: "Identity provider MFA policy configuration and authentication audit log confirming zero exemptions.",
      crit: "CRITICAL",
      shariah: false,
      owner: "IAM Operations",
    },
    {
      code: "CTL-CYB-03",
      title: "Automated Dormant Account & Offboarding Lock",
      objective: "Disable user and service accounts immediately upon termination or after 30 days of inactivity.",
      type: "Preventive",
      freq: "Monthly",
      evidence: "HR-to-IAM termination reconciliation and automated 30-day inactivity disablement script logs.",
      crit: "HIGH",
      shariah: false,
      owner: "IAM Operations",
    },
    {
      code: "CTL-CYB-04",
      title: "Critical Vulnerability Patching SLA Enforcement",
      objective: "Remediate critical CVEs within 14 days and high vulnerabilities within 30 days across production assets.",
      type: "Corrective",
      freq: "Monthly",
      evidence: "Authenticated vulnerability scan trends, patch deployment reports, and approved compensating control waivers.",
      crit: "CRITICAL",
      shariah: false,
      owner: "Head of Cybersecurity Operations",
    },
    {
      code: "CTL-CYB-05",
      title: "24/7 SIEM Telemetry & Privileged Session Recording",
      objective: "Monitor security events centrally and record privileged sessions on core banking and database tiers.",
      type: "Detective",
      freq: "Continuous",
      evidence: "SIEM log ingestion health report, PAM session recordings, and SOC alert triage metrics.",
      crit: "HIGH",
      shariah: false,
      owner: "SOC Lead",
    },
    {
      code: "CTL-CYB-06",
      title: "Data-at-Rest & In-Transit Cryptographic Standards",
      objective: "Protect sensitive banking data with approved TLS 1.2+/1.3 and AES-256 encryption and HSM key rotation.",
      type: "Preventive",
      freq: "Semi-Annual",
      evidence: "TLS cipher scan reports, KMS/HSM key rotation logs, and database encryption status checks.",
      crit: "HIGH",
      shariah: false,
      owner: "CISO",
    },
    {
      code: "CTL-CYB-07",
      title: "Disaster Recovery Failover & RTO/RPO Drill",
      objective: "Prove capability to fail over critical payment and core banking services within approved RTO/RPO targets.",
      type: "Corrective",
      freq: "Semi-Annual",
      evidence: "Signed DR drill execution report, measured failover timings, and post-drill remediation list.",
      crit: "CRITICAL",
      shariah: false,
      owner: "Head of IT Infrastructure",
    },
    {
      code: "CTL-CYB-08",
      title: "Cyber Incident Response & Tabletop Simulation",
      objective: "Maintain readiness to contain ransomware or data incidents and notify regulators within statutory timelines.",
      type: "Corrective",
      freq: "Semi-Annual",
      evidence: "Incident response playbook, annual ransomware tabletop lessons-learned report, and escalation tree.",
      crit: "HIGH",
      shariah: false,
      owner: "CISO",
    },
    {
      code: "ITG-02",
      title: "Pre-Production System Security & Shariah Clearance",
      objective:
        "New applications and servers must pass hardening checks, VAPT, and Shariah logic verification prior to production cutover.",
      type: "Preventive",
      freq: "Per-Transaction",
      evidence:
        "Signed Security Clearance Certificate, VAPT closure pack, and linked SSB Fatwa ID.",
      crit: "CRITICAL",
      shariah: true,
      owner: "CISO",
    },
    {
      code: "ITG-03",
      title: "Network & DMZ Segmentation Enforcement",
      objective:
        "Public-facing services and external payment gateways must reside in an isolated DMZ, separated from internal IFB core databases.",
      type: "Preventive",
      freq: "Quarterly",
      evidence:
        "Firewall rule review logs, FortiGate/FortiWeb policy exports, and verified DMZ architecture diagram.",
      crit: "CRITICAL",
      shariah: false,
      owner: "Head of Cybersecurity Operations",
    },
    {
      code: "ITG-04",
      title: "Core IFB Privileged Access (PAM) & SoD Control",
      objective:
        "Privileged access to core IFB databases and profit-distribution engines enforces hardware MFA, session recording, and Segregation of Duties.",
      type: "Preventive",
      freq: "Quarterly",
      evidence:
        "PAM session logs, quarterly access recertification records, and zero-SoD-conflict confirmation.",
      crit: "CRITICAL",
      shariah: true,
      owner: "IAM Operations",
    },
  ],
  TPRM: [
    {
      code: "CTL-TPRM-01",
      title: "Pre-Contract Vendor Inherent Risk & Security Due Diligence",
      objective: "Assess cybersecurity, financial viability, and compliance posture before onboarding critical or high-risk vendors.",
      type: "Preventive",
      freq: "Per-Transaction",
      evidence: "Vendor risk assessment questionnaire, SOC 2/ISO 27001 review memo, and TPRM sign-off.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Vendor Risk Manager",
    },
    {
      code: "CTL-TPRM-02",
      title: "Critical Outsourcing Contract & Right-to-Audit Clauses",
      objective: "Mandate regulatory access, audit rights, breach notification SLAs, and data ownership in vendor contracts.",
      type: "Preventive",
      freq: "Per-Transaction",
      evidence: "Legal contract review checklist confirming mandatory regulatory and audit clauses.",
      crit: "HIGH",
      shariah: false,
      owner: "Head of Legal",
    },
    {
      code: "CTL-TPRM-03",
      title: "Annual Critical Vendor Assurance & SOC 2 Review",
      objective: "Re-evaluate ongoing control effectiveness and financial stability of tier-1 third-party service providers.",
      type: "Detective",
      freq: "Annual",
      evidence: "Annual SOC 2 Type II bridge letters, CUEC mapping, and vendor performance scorecards.",
      crit: "HIGH",
      shariah: false,
      owner: "Vendor Risk Manager",
    },
    {
      code: "CTL-TPRM-04",
      title: "Third-Party & Subprocessor Concentration Monitoring",
      objective: "Identify single points of failure across critical cloud, payment switch, and fourth-party dependencies.",
      type: "Detective",
      freq: "Quarterly",
      evidence: "Fourth-party dependency map, concentration risk report, and Board Risk Committee summary.",
      crit: "HIGH",
      shariah: false,
      owner: "Vendor Risk Manager",
    },
    {
      code: "CTL-TPRM-05",
      title: "Critical Supplier Exit & Substitution Contingency Plans",
      objective: "Maintain tested exit strategies for critical outsourced services to avoid operational lock-in.",
      type: "Corrective",
      freq: "Annual",
      evidence: "Documented exit plan per critical vendor, transition timeline, and annual desktop validation.",
      crit: "MEDIUM",
      shariah: false,
      owner: "Vendor Risk Manager",
    },
    {
      code: "CTL-TPRM-06",
      title: "Third-Party Access Scoping & Least-Privilege Termination",
      objective: "Restrict vendor remote access to time-bound, monitored sessions and revoke immediately upon contract end.",
      type: "Preventive",
      freq: "Quarterly",
      evidence: "Vendor PAM access logs, expiring account policy, and offboarding revocation checklist.",
      crit: "HIGH",
      shariah: false,
      owner: "IAM Operations",
    },
    {
      code: "CTL-TPRM-07",
      title: "Vendor SLA & Operational Incident Tracking",
      objective: "Monitor supplier service availability against contractual SLAs and enforce service credits or remediation.",
      type: "Detective",
      freq: "Monthly",
      evidence: "Monthly vendor SLA scorecard and supplier incident post-mortem reviews.",
      crit: "MEDIUM",
      shariah: false,
      owner: "IT Operations",
    },
    {
      code: "CTL-TPRM-08",
      title: "Anti-Bribery & Sanctions Screening for Suppliers",
      objective: "Ensure third-party agents and suppliers pass integrity, PEP, and sanctions screening prior to payment.",
      type: "Preventive",
      freq: "Annual",
      evidence: "Vendor sanctions screening certificates and signed anti-bribery code of conduct.",
      crit: "HIGH",
      shariah: true,
      owner: "Chief Compliance Officer",
    },
    {
      code: "TPR-01",
      title: "Fintech & Payment Processor Onboarding Due Diligence",
      objective:
        "Third-party payment processors and fintech partners undergo cybersecurity, SLA, and Shariah compliance assessment before onboarding.",
      type: "Preventive",
      freq: "Per-Transaction",
      evidence:
        "Completed Vendor Risk Assessment, signed NDA/SLA, and Shariah compliance review sign-off.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Vendor Risk Manager",
    },
    {
      code: "TPR-02",
      title: "DMZ API Gateway mTLS, Certificate & Rate-Limit Controls",
      objective:
        "External APIs (EthSwitch, Telebirr, Safaricom) enforce mTLS/OAuth2, strong TLS encryption, rate limiting, and payload validation in the DMZ.",
      type: "Preventive",
      freq: "Continuous",
      evidence:
        "API gateway policy config, SSL/TLS OV/EV certificate expiry inventory, and WAF payload validation rules.",
      crit: "CRITICAL",
      shariah: false,
      owner: "Head of Digital Banking",
    },
    {
      code: "TPR-03",
      title: "Continuous Vendor SLA, TLS & Shariah Monitoring",
      objective:
        "Vendor SLA breaches, expired security certificates, or non-Shariah revenue triggers are tracked and escalated automatically.",
      type: "Detective",
      freq: "Monthly",
      evidence:
        "Certificate expiry alerts, monthly vendor SLA breach logs, and annual vendor audit scorecard.",
      crit: "HIGH",
      shariah: true,
      owner: "Vendor Risk Manager",
    },
  ],
  AIG: [
    {
      code: "CTL-AIG-01",
      title: "Enterprise AI & Automated Decision Inventory",
      objective: "Maintain a complete register of internal and vendor-embedded AI/ML models, use cases, and risk classifications.",
      type: "Directive",
      freq: "Quarterly",
      evidence: "Central AI model register with risk tiering, owner, data sources, and deployment status.",
      crit: "HIGH",
      shariah: true,
      owner: "Chief GRC Officer",
    },
    {
      code: "CTL-AIG-02",
      title: "AI Use-Case Risk & EU AI Act Classification Gate",
      objective: "Assess AI initiatives for prohibited/high-risk impacts (credit scoring, biometrics, AML) before build or procurement.",
      type: "Preventive",
      freq: "Per-Transaction",
      evidence: "Completed AI Impact Assessment (AIIA) and Model Risk Committee pre-deployment sign-off.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Enterprise Risk Manager",
    },
    {
      code: "CTL-AIG-03",
      title: "Model Explainability & Fairness Bias Testing",
      objective: "Validate that credit, fraud, and customer models do not produce discriminatory or unexplainable outcomes.",
      type: "Detective",
      freq: "Semi-Annual",
      evidence: "Bias & fairness metric test pack, SHAP/feature attribution logs, and model validation report.",
      crit: "HIGH",
      shariah: true,
      owner: "Head of Risk Analytics",
    },
    {
      code: "CTL-AIG-04",
      title: "Human-in-the-Loop Override & Escalation Control",
      objective: "Ensure material customer credit, AML, or Shariah-sensitive automated outputs remain subject to human review.",
      type: "Preventive",
      freq: "Quarterly",
      evidence: "UI override workflow documentation and sampled human review audit trail for adverse decisions.",
      crit: "HIGH",
      shariah: true,
      owner: "Chief Compliance Officer",
    },
    {
      code: "CTL-AIG-05",
      title: "Training Data Lineage & Privacy Guardrails",
      objective: "Prevent unauthorized PII leakage, copyrighted contamination, or poisoned datasets in model training and RAG.",
      type: "Preventive",
      freq: "Semi-Annual",
      evidence: "Data lineage documentation, PII redaction verification, and DPO dataset sign-off.",
      crit: "HIGH",
      shariah: false,
      owner: "Data Protection Officer",
    },
    {
      code: "CTL-AIG-06",
      title: "Generative AI Prompt Security & Output Guardrails",
      objective: "Mitigate prompt injection, hallucination, and confidential data exfiltration across internal and customer GenAI tools.",
      type: "Preventive",
      freq: "Quarterly",
      evidence: "Red-team test report, DLP/guardrail policy rules, and permitted-model allowlist.",
      crit: "HIGH",
      shariah: false,
      owner: "CISO",
    },
    {
      code: "CTL-AIG-07",
      title: "Model Drift & Performance Degradation Monitoring",
      objective: "Detect statistical drift or accuracy drops in production models and trigger recalibration or fallback.",
      type: "Detective",
      freq: "Monthly",
      evidence: "Monthly PSI/accuracy monitoring dashboards and automated drift alert logs.",
      crit: "MEDIUM",
      shariah: false,
      owner: "Head of Risk Analytics",
    },
    {
      code: "CTL-AIG-08",
      title: "Third-Party AI Vendor Transparency & Assurance",
      objective: "Require AI vendors to disclose model cards, sub-models, training boundaries, and incident notification terms.",
      type: "Preventive",
      freq: "Annual",
      evidence: "Vendor model cards, ISO/IEC 42001 attestations, and AI addendum clauses.",
      crit: "MEDIUM",
      shariah: false,
      owner: "Vendor Risk Manager",
    },
  ],
  DATA: [
    {
      code: "CTL-DATA-01",
      title: "Enterprise Data Classification & Labeling Standard",
      objective: "Ensure sensitive customer, financial, and Shariah records are tagged and handled by confidentiality tier.",
      type: "Directive",
      freq: "Annual",
      evidence: "Data classification policy, DLP label adoption metrics, and repository tagging scans.",
      crit: "HIGH",
      shariah: false,
      owner: "Data Protection Officer",
    },
    {
      code: "CTL-DATA-02",
      title: "Record of Processing Activities (RoPA) & Lawful Basis",
      objective: "Maintain an up-to-date inventory of personal data processing activities, purposes, and consent/lawful basis.",
      type: "Directive",
      freq: "Semi-Annual",
      evidence: "Approved RoPA register and sampled customer consent records.",
      crit: "HIGH",
      shariah: false,
      owner: "Data Protection Officer",
    },
    {
      code: "CTL-DATA-03",
      title: "Data Retention, Archival & Secure Purge Enforcement",
      objective: "Retain banking and audit records for statutory minimums while securely purging expired personal data.",
      type: "Corrective",
      freq: "Quarterly",
      evidence: "Retention schedule matrix, automated purge job logs, and media sanitization certificates.",
      crit: "MEDIUM",
      shariah: false,
      owner: "Records Manager",
    },
    {
      code: "CTL-DATA-04",
      title: "Data Loss Prevention (DLP) & Egress Monitoring",
      objective: "Block or alert on unauthorized exfiltration of customer PAN, national IDs, or bulk extracts via email/web/USB.",
      type: "Preventive",
      freq: "Continuous",
      evidence: "DLP policy rule configuration, blocked egress reports, and weekly incident triage logs.",
      crit: "CRITICAL",
      shariah: false,
      owner: "CISO",
    },
    {
      code: "CTL-DATA-05",
      title: "Production Data Masking in Non-Production Environments",
      objective: "Prohibit unmasked customer personal data inside UAT, QA, and development databases.",
      type: "Preventive",
      freq: "Quarterly",
      evidence: "Database cloning masking scripts and quarterly PII discovery scans on non-prod tiers.",
      crit: "HIGH",
      shariah: false,
      owner: "Head of IT Infrastructure",
    },
    {
      code: "CTL-DATA-06",
      title: "Data Subject Access & Rectification SLA Control",
      objective: "Fulfill customer privacy rights requests within statutory timeframes with verified identity checks.",
      type: "Corrective",
      freq: "Monthly",
      evidence: "Privacy request log, identity verification trail, and SLA compliance rate report.",
      crit: "MEDIUM",
      shariah: false,
      owner: "Data Protection Officer",
    },
    {
      code: "CTL-DATA-07",
      title: "Cross-Border Data Transfer & Residency Safeguards",
      objective: "Ensure international data transfers comply with national banking data residency and contractual safeguards.",
      type: "Preventive",
      freq: "Semi-Annual",
      evidence: "Transfer Impact Assessments (TIAs), hosting location attestation, and regulatory approvals.",
      crit: "HIGH",
      shariah: false,
      owner: "Data Protection Officer",
    },
    {
      code: "CTL-DATA-08",
      title: "Personal Data Breach Assessment & 72-Hour Notification",
      objective: "Evaluate suspected data incidents immediately and notify supervisory authorities and customers within required windows.",
      type: "Corrective",
      freq: "Annual",
      evidence: "Breach notification playbook, tabletop exercise log, and statutory incident register.",
      crit: "CRITICAL",
      shariah: false,
      owner: "Data Protection Officer",
    },
  ],
  CLD: [
    {
      code: "CTL-CLD-01",
      title: "Production Change Management & CAB Approval Gate",
      objective: "Ensure all infrastructure, core banking, and cloud changes are tested, peer-reviewed, and authorized prior to release.",
      type: "Preventive",
      freq: "Monthly",
      evidence: "CAB approval logs, CI/CD pull request approvals, and production change reconciliation.",
      crit: "CRITICAL",
      shariah: false,
      owner: "Head of IT Infrastructure",
    },
    {
      code: "CTL-CLD-02",
      title: "CI/CD Developer-to-Production Segregation",
      objective: "Prevent software developers from directly modifying production servers, databases, or deployment pipelines.",
      type: "Preventive",
      freq: "Quarterly",
      evidence: "IAM role matrix, production SSH/console restriction list, and ephemeral deployment logs.",
      crit: "CRITICAL",
      shariah: false,
      owner: "Platform Engineering",
    },
    {
      code: "CTL-CLD-03",
      title: "Cloud Security Posture & Baseline Hardening",
      objective: "Continuously monitor cloud and virtualized workloads against CIS benchmarks and remediate misconfigurations.",
      type: "Detective",
      freq: "Continuous",
      evidence: "CSPM compliance scorecards, CIS hardening audit logs, and public-bucket block verification.",
      crit: "HIGH",
      shariah: false,
      owner: "Head of IT Infrastructure",
    },
    {
      code: "CTL-CLD-04",
      title: "Immutable Encrypted Backups & Quarterly Restore Tests",
      objective: "Maintain air-gapped/immutable encrypted backups and prove data recoverability each quarter.",
      type: "Corrective",
      freq: "Quarterly",
      evidence: "Backup encryption status logs, immutability lock configs, and signed Q4 restore drill sheets.",
      crit: "CRITICAL",
      shariah: false,
      owner: "IT Operations",
    },
    {
      code: "CTL-CLD-05",
      title: "API Gateway Authentication, Throttling & Schema Validation",
      objective: "Protect digital banking and open APIs against broken authorization, abuse, and injection attacks.",
      type: "Preventive",
      freq: "Continuous",
      evidence: "API gateway mTLS/OAuth2 policies, rate-limit rules, and annual API penetration test report.",
      crit: "HIGH",
      shariah: false,
      owner: "Head of Digital Banking",
    },
    {
      code: "CTL-CLD-06",
      title: "IT Asset Inventory & End-of-Support Lifecycle Control",
      objective: "Track all hardware, OS, hypervisors, and software dependencies and decommission unsupported systems.",
      type: "Detective",
      freq: "Quarterly",
      evidence: "CMDB completeness report and end-of-life remediation roadmap.",
      crit: "MEDIUM",
      shariah: false,
      owner: "IT Operations",
    },
    {
      code: "CTL-CLD-07",
      title: "Capacity, Performance & Batch Job SLA Monitoring",
      objective: "Prevent core banking and settlement slowdowns via automated threshold alerts and capacity planning.",
      type: "Detective",
      freq: "Monthly",
      evidence: "Batch SLA compliance report, compute/storage headroom forecasts, and alert escalation tickets.",
      crit: "MEDIUM",
      shariah: false,
      owner: "IT Operations",
    },
    {
      code: "CTL-CLD-08",
      title: "Emergency Break-Glass Access Vaulting & Audit",
      objective: "Secure emergency administrative credentials in PAM vaults and audit every retrieval within 24 hours.",
      type: "Detective",
      freq: "Monthly",
      evidence: "PAM break-glass retrieval alerts and post-incident ticket reconciliation sign-off.",
      crit: "HIGH",
      shariah: false,
      owner: "IAM Operations",
    },
    {
      code: "ITG-01",
      title: "Change & CAB Clearance Governance",
      objective:
        "All core banking, IFB ledger, and DMZ infrastructure changes require risk scoring, security clearance, and CAB/ECAB approval before deployment.",
      type: "Preventive",
      freq: "Per-Transaction",
      evidence:
        "Approved RFC ticket ID, CAB minutes, security clearance sign-off, and PIR verification.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Head of IT Infrastructure",
    },
  ],
  CONT: [
    {
      code: "CTL-CONT-01",
      title: "Risk-Based Annual Internal Audit Plan & Universe Coverage",
      objective: "Align internal audit capacity to highest-risk auditable entities across banking, IT, and Shariah operations.",
      type: "Directive",
      freq: "Annual",
      evidence: "Audit universe risk scoring sheet, Audit Committee-approved annual audit plan, and coverage tracking.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Chief Audit Executive",
    },
    {
      code: "CTL-CONT-02",
      title: "Independent Control Testing & Working Paper Review",
      objective: "Verify design and operating effectiveness of key controls with supervisory quality review of working papers.",
      type: "Detective",
      freq: "Quarterly",
      evidence: "Approved audit working papers, sampling evidence, and supervisory review sign-offs.",
      crit: "HIGH",
      shariah: false,
      owner: "Chief Audit Executive",
    },
    {
      code: "CTL-CONT-03",
      title: "Automated Continuous Control Monitoring (CCM) Rules",
      objective: "Replace point-in-time manual sampling with automated daily/weekly exception queries where feasible.",
      type: "Detective",
      freq: "Continuous",
      evidence: "CCM rule catalogue, automated exception dashboard outputs, and exception clearance SLAs.",
      crit: "HIGH",
      shariah: false,
      owner: "Enterprise GRC Manager",
    },
    {
      code: "CTL-CONT-04",
      title: "Audit & Regulatory Finding Verification Gate",
      objective: "Require independent evidence verification before any Internal Audit or NBE finding can be closed.",
      type: "Preventive",
      freq: "Monthly",
      evidence: "Finding closure verification checklist, uploaded proof, and CAE independent sign-off.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Chief Audit Executive",
    },
    {
      code: "CTL-CONT-05",
      title: "Overdue Remediation Escalation Protocol",
      objective: "Escalate overdue high/critical remediation actions automatically to ExCo and the Audit Committee.",
      type: "Corrective",
      freq: "Monthly",
      evidence: "Overdue action aging schedule and ExCo/Audit Committee escalation memos.",
      crit: "HIGH",
      shariah: false,
      owner: "GRC Operations Specialist",
    },
    {
      code: "CTL-CONT-06",
      title: "Control Self-Assessment (CSA) Evidence Attestation",
      objective: "Ensure control owners attach current supporting artifacts during periodic self-assessments.",
      type: "Detective",
      freq: "Quarterly",
      evidence: "CSA completion tracker, attached evidence hashes, and 2nd Line QA sampling results.",
      crit: "MEDIUM",
      shariah: false,
      owner: "Enterprise GRC Manager",
    },
    {
      code: "CTL-CONT-07",
      title: "Internal Audit Quality Assurance & Improvement Program",
      objective: "Maintain conformance with Global Internal Audit Standards through internal and external quality assessments.",
      type: "Detective",
      freq: "Annual",
      evidence: "Annual QAIP self-assessment report and quinquennial external quality assessment (EQA).",
      crit: "MEDIUM",
      shariah: false,
      owner: "Chief Audit Executive",
    },
    {
      code: "CTL-CONT-08",
      title: "Combined Assurance Mapping Across 2nd & 3rd Lines",
      objective: "Coordinate Compliance, Risk, Shariah Audit, and Internal Audit testing to eliminate assurance gaps or duplication.",
      type: "Directive",
      freq: "Semi-Annual",
      evidence: "Combined assurance coverage matrix presented jointly to the Audit Committee.",
      crit: "HIGH",
      shariah: true,
      owner: "Chief GRC Officer",
    },
    {
      code: "AUD-01",
      title: "Dual IT/IS & Shariah Annual Audit Universe Planning",
      objective:
        "Annual audit plan covers both IT/Information Security controls and Shariah compliance across all IFB branches and digital channels.",
      type: "Directive",
      freq: "Annual",
      evidence:
        "Board Audit Committee & SSB approved Annual Audit Plan and risk-scored audit universe.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Chief Audit Executive",
    },
    {
      code: "AUD-03",
      title: "Unified Audit Gap & Regulatory CAPA Closure Gate",
      objective:
        "All NBE inspection findings, ISO non-conformities, and Shariah audit gaps are tracked with owner deadlines and independent evidence validation.",
      type: "Corrective",
      freq: "Monthly",
      evidence:
        "CAPA closure tickets, verified remediation artifacts, and independent CAE/Shariah Audit sign-off.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Chief Audit Executive",
    },
  ],
  REP: [
    {
      code: "CTL-REP-01",
      title: "Board Audit & Risk Committee Quarterly Reporting Pack",
      objective: "Deliver timely, decision-ready metrics on risk appetite, compliance gaps, control health, and overdue issues.",
      type: "Directive",
      freq: "Quarterly",
      evidence: "Distributed Board Risk & Audit Committee packs and recorded Board feedback minutes.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Chief GRC Officer",
    },
    {
      code: "CTL-REP-02",
      title: "Confidential Whistleblowing & Speak-Up Channel",
      objective: "Provide accessible, anonymous reporting channels for ethics, fraud, or Shariah concerns without retaliation.",
      type: "Detective",
      freq: "Continuous",
      evidence: "Speak-up portal availability test, intake triage log, and non-retaliation follow-up checks.",
      crit: "HIGH",
      shariah: true,
      owner: "Chief Compliance Officer",
    },
    {
      code: "CTL-REP-03",
      title: "Mandatory Annual GRC, AML & Shariah Training",
      objective: "Ensure 100% of staff complete annual awareness training covering ethics, AML, cyber, privacy, and Shariah principles.",
      type: "Preventive",
      freq: "Annual",
      evidence: "LMS completion report (>=98% target), assessment pass scores, and delinquency escalation.",
      crit: "HIGH",
      shariah: true,
      owner: "GRC Operations Specialist",
    },
    {
      code: "CTL-REP-04",
      title: "Code of Conduct & Policy Annual Attestation",
      objective: "Obtain documented annual sign-off from all staff and directors confirming adherence to ethical standards.",
      type: "Preventive",
      freq: "Annual",
      evidence: "Signed digital attestation register and HR onboarding compliance checklist.",
      crit: "HIGH",
      shariah: false,
      owner: "GRC Operations Specialist",
    },
    {
      code: "CTL-REP-05",
      title: "Risk Culture & Conduct Indicator Survey",
      objective: "Measure organizational risk awareness, speak-up confidence, and accountability tone across business units.",
      type: "Detective",
      freq: "Annual",
      evidence: "Annual risk culture survey analytics and targeted leadership action plans.",
      crit: "MEDIUM",
      shariah: false,
      owner: "Chief GRC Officer",
    },
    {
      code: "CTL-REP-06",
      title: "Evidence Integrity & Audit Trail Retention Control",
      objective: "Protect GRC records, approvals, and uploaded evidence with immutable timestamps and SHA-256 checksums.",
      type: "Preventive",
      freq: "Continuous",
      evidence: "SHA-256 evidence digest logs and role-based tamper-protection settings.",
      crit: "HIGH",
      shariah: false,
      owner: "GRC Operations Specialist",
    },
    {
      code: "CTL-REP-07",
      title: "KPI/KRI Data Quality & Formula Governance",
      objective: "Ensure executive dashboard metrics apply consistent denominators, reporting periods, and reconciled source data.",
      type: "Detective",
      freq: "Quarterly",
      evidence: "GRC KPI dictionary, data lineage sign-off, and reconciliation against source registers.",
      crit: "MEDIUM",
      shariah: false,
      owner: "Enterprise GRC Manager",
    },
    {
      code: "CTL-REP-08",
      title: "Executive Consequence Management & Accountability",
      objective: "Link material control failures, overdue remediation, or conduct breaches to formal performance accountability.",
      type: "Corrective",
      freq: "Annual",
      evidence: "Remuneration/Consequence Committee review pack and documented accountability outcomes.",
      crit: "MEDIUM",
      shariah: false,
      owner: "Chief Human Resources Officer",
    },
  ],
  ESG: [
    {
      code: "CTL-ESG-01",
      title: "Anti-Bribery, Corruption & Gift Register Control",
      objective: "Prevent improper inducements through strict gift/hospitality thresholds and pre-approval workflows.",
      type: "Preventive",
      freq: "Quarterly",
      evidence: "Gift & hospitality register, approval logs, and ISO 37001 compliance review.",
      crit: "HIGH",
      shariah: true,
      owner: "Chief Compliance Officer",
    },
    {
      code: "CTL-ESG-02",
      title: "Fair Customer Treatment & Product Suitability Review",
      objective: "Ensure retail and SME financing products are transparent, suitable, and free from predatory terms.",
      type: "Preventive",
      freq: "Semi-Annual",
      evidence: "Conduct risk mystery-shopping results, complaint root-cause analysis, and suitability checklists.",
      crit: "HIGH",
      shariah: true,
      owner: "Chief Compliance Officer",
    },
    {
      code: "CTL-ESG-03",
      title: "Customer Complaint Escalation & Root-Cause Closure",
      objective: "Resolve customer grievances within SLA and feed systemic conduct themes back into product governance.",
      type: "Corrective",
      freq: "Monthly",
      evidence: "Complaint SLA dashboard, ombudsman escalation log, and quarterly conduct committee pack.",
      crit: "MEDIUM",
      shariah: false,
      owner: "Head of Customer Experience",
    },
    {
      code: "CTL-ESG-04",
      title: "ESG & Ethical Financing Exclusion Screening",
      objective: "Screen corporate financing and investments against environmental, social, and Shariah-ethical exclusion lists.",
      type: "Preventive",
      freq: "Per-Transaction",
      evidence: "Completed ESG/ethical financing checklist inside commercial credit origination files.",
      crit: "HIGH",
      shariah: true,
      owner: "Head of Corporate Credit",
    },
    {
      code: "CTL-ESG-05",
      title: "Climate & Sustainability Financial Risk Assessment",
      objective: "Evaluate physical and transition climate exposures across lending portfolios and branch operations.",
      type: "Detective",
      freq: "Annual",
      evidence: "Portfolio climate exposure heatmap and Board Risk Committee sustainability briefing.",
      crit: "MEDIUM",
      shariah: false,
      owner: "Enterprise Risk Manager",
    },
    {
      code: "CTL-ESG-06",
      title: "IFRS S1/S2 Sustainability Disclosure Readiness",
      objective: "Assess jurisdiction applicability and data readiness for governance, strategy, and climate metrics disclosures.",
      type: "Directive",
      freq: "Annual",
      evidence: "IFRS S1/S2 gap assessment memo and ESG data collection control matrix.",
      crit: "MEDIUM",
      shariah: false,
      owner: "Financial Controller",
    },
    {
      code: "CTL-ESG-07",
      title: "Market Conduct & Insider Information Controls",
      objective: "Enforce information barriers and restricted trading lists to prevent misuse of confidential client or market data.",
      type: "Preventive",
      freq: "Quarterly",
      evidence: "Restricted list maintenance log, wall-crossing approvals, and surveillance alerts.",
      crit: "HIGH",
      shariah: false,
      owner: "Chief Compliance Officer",
    },
    {
      code: "CTL-ESG-08",
      title: "Community Zakat, Charity & Social Impact Governance",
      objective: "Ensure transparent distribution, recipient due diligence, and auditability of social and charitable funds.",
      type: "Detective",
      freq: "Quarterly",
      evidence: "Charity/purification disbursement ledger, recipient vetting files, and Shariah Board sign-off.",
      crit: "HIGH",
      shariah: true,
      owner: "Head of Shariah Governance",
    },
  ],
  IFB: [
    {
      code: "CTL-IFB-01",
      title: "Shariah Governance Framework & Board Oversight",
      objective:
        "Maintain an independent Shariah Supervisory Board (SSB) and clear Board governance charter governing all Islamic banking activities.",
      type: "Directive",
      freq: "Annual",
      evidence:
        "Board-approved Shariah Governance Framework, SSB terms of reference, independence declarations, and SSB/Board joint minutes.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Head of Shariah Governance",
    },
    {
      code: "CTL-IFB-02",
      title: "Shariah Review of Product Design & Approval",
      objective:
        "Require formal Shariah review, fatwa issuance, and legal contract sign-off prior to launching or modifying any Islamic banking product.",
      type: "Preventive",
      freq: "Per-Transaction",
      evidence:
        "Signed SSB fatwa/resolution, approved product structure memo, standard contract templates, and system parameter sign-off.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Shariah Review Officer",
    },
    {
      code: "CTL-IFB-03",
      title: "Shariah Compliance Monitoring & Independent Review",
      objective:
        "Perform continuous Shariah compliance monitoring and periodic independent Shariah audit across financing, treasury, and deposit pools.",
      type: "Detective",
      freq: "Quarterly",
      evidence:
        "Quarterly Shariah compliance monitoring reports, independent Shariah audit working papers, and exception logs submitted to SSB.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Internal Shariah Audit Lead",
    },
    {
      code: "CTL-IFB-04",
      title: "Islamic Contract Execution Sequence & Documentation",
      objective:
        "Enforce valid chronological sequencing (offer, acceptance, constructive/actual possession, agency) and complete documentation for Murabaha, Ijarah, Salam, Istisna, and Mudarabah contracts.",
      type: "Preventive",
      freq: "Per-Transaction",
      evidence:
        "Timestamped contract execution checklist, vendor purchase invoices, possession/agency proofs, and pre-disbursement Shariah gate approval.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Islamic Financing Operations",
    },
    {
      code: "CTL-IFB-05",
      title: "Profit, Fees & Customer Disclosure Transparency",
      objective:
        "Ensure profit-sharing ratios, Mudarabah investment account weightages, mark-up rates, early settlement rebates, and late-payment charity terms are transparently disclosed.",
      type: "Preventive",
      freq: "Quarterly",
      evidence:
        "Published profit distribution methodology, sample customer key fact statements, and fee schedule alignment review.",
      crit: "HIGH",
      shariah: true,
      owner: "Head of Shariah Governance",
    },
    {
      code: "CTL-IFB-06",
      title: "Non-Compliant Income Identification & Purification Governance",
      objective:
        "Segregate, quantify, and channel any Shariah non-compliant income or late-payment charity fees strictly to SSB-approved charitable accounts without benefiting Bank P&L.",
      type: "Corrective",
      freq: "Quarterly",
      evidence:
        "Purification GL account reconciliation, non-compliant income identification schedule, and SSB-approved charity disbursement receipts.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Financial Controller",
    },
    {
      code: "CTL-IFB-07",
      title: "Shariah-Compliant Investment & Asset Screening",
      objective:
        "Screen Sukuk, treasury placements, equities, and underlying collateral against SSB-approved qualitative and financial Shariah screening criteria.",
      type: "Preventive",
      freq: "Monthly",
      evidence:
        "Pre-trade Shariah screening approvals, approved counterparty/Sukuk whitelist, and monthly portfolio compliance checks.",
      crit: "HIGH",
      shariah: true,
      owner: "Head of Islamic Treasury",
    },
    {
      code: "CTL-IFB-08",
      title: "Shariah Findings, Remediation & Annual Attestation",
      objective:
        "Track Shariah review and audit observations to verified remediation and publish the annual SSB Shariah Compliance Report.",
      type: "Corrective",
      freq: "Annual",
      evidence:
        "Shariah remediation tracker, verified closure proofs, and signed Annual Shariah Supervisory Board Compliance Attestation.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Head of Shariah Governance",
    },
    {
      code: "AUD-02",
      title: "Automated Murabaha & Contract Sequencing Audit",
      objective:
        "Continuous audit rules flag core banking transactions where sale execution precedes bank asset ownership (Murabaha sequence breach).",
      type: "Detective",
      freq: "Continuous",
      evidence:
        "Core banking exception logs and timestamped purchase-ownership-sale contract audit trail.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Head of Shariah Audit",
    },
    {
      code: "SNC-01",
      title: "Mandatory SSB Fatwa Linkage Prior to IFB Activation",
      objective:
        "No IFB product, contract template, or core banking calculation formula can be activated without a linked SSB Fatwa approval.",
      type: "Preventive",
      freq: "Per-Transaction",
      evidence:
        "Digital SSB Fatwa ID linked directly to Core Banking Product Code and contract template version.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Head of Shariah Governance",
    },
    {
      code: "SNC-02",
      title: "Non-Permissible Income Isolation & Charity Purification",
      objective:
        "Non-permissible income (e.g., late payment penalties) is automatically isolated into a Charity Fund account and blocked from Bank P&L.",
      type: "Corrective",
      freq: "Quarterly",
      evidence:
        "GL Charity Account reconciliation report, non-permissible income schedule, and SSB disbursement receipts.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Financial Controller",
    },
    {
      code: "SNC-03",
      title: "PSIA Profit Distribution, PER & IRR Reserve Lock",
      objective:
        "Mudarabah/Wakalah profit-sharing ratios, PER, and IRR calculations are locked against unauthorized manual overrides.",
      type: "Preventive",
      freq: "Monthly",
      evidence:
        "Profit distribution calculation audit logs, DB integrity checksums, and Mudarabah/Wakalah weightage proofs.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Head of Islamic Finance Operations",
    },
    {
      code: "IFB-01",
      title: "Segregated IFB Books & Separate Ledger Accounting",
      objective:
        "Maintain complete accounting separation between IFB funds, ledgers, and conventional operations without commingling.",
      type: "Preventive",
      freq: "Monthly",
      evidence:
        "Chart-of-accounts segregation verification, daily IFB trial balance reconciliation, and NBE return proof.",
      crit: "CRITICAL",
      shariah: true,
      owner: "Financial Controller",
    },
    {
      code: "IFB-02",
      title: "IFB Product Transaction & Accounting Assurance",
      objective:
        "Validate Ijarah asset possession, Mudarabah capital deployment, and Musharakah equity sharing against AAOIFI FAS & Shariah standards.",
      type: "Detective",
      freq: "Quarterly",
      evidence:
        "Sampled CBS contract execution files, AAOIFI accounting policy checklist, and Shariah compliance report.",
      crit: "HIGH",
      shariah: true,
      owner: "Head of Shariah Governance",
    },
  ],
};

export function defaultRiskWeightForCriticality(criticality: string | null | undefined): number {
  switch (String(criticality || "MEDIUM").trim().toUpperCase()) {
    case "CRITICAL":
      return 9;
    case "HIGH":
      return 7;
    case "LOW":
      return 3;
    default:
      return 5;
  }
}

export function buildCatalogControlsSeed(): CatalogControlSeed[] {
  const result: CatalogControlSeed[] = [];
  let seq = 1;
  for (const domain of CONTROL_DOMAINS_SEED) {
    const items = RAW_CONTROLS_BY_DOMAIN[domain.code] || [];
    for (const item of items) {
      result.push({
        id: seq,
        control_code: item.code,
        domain_code: domain.code,
        domain: domain.name,
        title: item.title,
        control_objective: item.objective,
        description: item.objective,
        control_type: item.type,
        review_frequency: item.freq,
        evidence_expectations: item.evidence,
        criticality: item.crit,
        risk_weight: defaultRiskWeightForCriticality(item.crit),
        shariah_relevant: item.shariah,
        owner: item.owner,
        active: true,
      });
      seq += 1;
    }
  }
  return result;
}

export function buildInitialMappingsSeed(
  controls: CatalogControlSeed[],
  frameworks: GrcFrameworkRecord[]
): FrameworkControlMappingRecord[] {
  const fwByCode = new Map(frameworks.map((f) => [f.code, f]));
  const ctrlByCode = new Map(controls.map((c) => [c.control_code, c]));
  const now = new Date().toISOString();

  const domainToFrameworkMap: Record<string, { fwCode: string; clause: string }> = {
    GOV: { fwCode: "ISO-37000", clause: "Principle 4 & 5 · Governance & Accountability" },
    ERM: { fwCode: "COSO-ERM", clause: "Component 3 · Performance & Risk Assessment" },
    CMP: { fwCode: "ISO-37301", clause: "Clause 4.5 & 8 · Compliance Obligations" },
    IC: { fwCode: "COSO-IC", clause: "Principle 10–12 · Control Activities" },
    CYB: { fwCode: "DORA", clause: "Chapter II · ICT Risk Management (Conditional)" },
    TPRM: { fwCode: "ISO-31000", clause: "Clause 6.4 · External Risk Treatment" },
    AIG: { fwCode: "ISO-42001", clause: "Clause 6 & 8 · AI Impact Assessment" },
    DATA: { fwCode: "ISO-37301", clause: "Clause 8.2 · Privacy & Data Obligations" },
    CLD: { fwCode: "NIS2", clause: "Article 21 · Technical Security Measures (Conditional)" },
    CONT: { fwCode: "IIA-GIAS", clause: "Domain III & IV · Audit Execution & Quality" },
    REP: { fwCode: "ISO-37002", clause: "Clause 8 · Speak-Up & Reporting Operations" },
    ESG: { fwCode: "ISO-37001", clause: "Clause 8.3–8.7 · Anti-Bribery & Conduct" },
    IFB: { fwCode: "AAOIFI-SHARIAH", clause: "GSIFI No. 1–3 · Shariah Governance & Review" },
  };

  const mappings: FrameworkControlMappingRecord[] = [];
  let mapId = 5000;

  // Map ~84 controls (leaving ~20 controls intentionally unmapped or pending checker/independent review
  // so unmapped control identification & maker-checker workflow have rich live telemetry!)
  for (const ctrl of controls) {
    if (!ctrl.control_code.startsWith("CTL-")) continue;
    const idxInDomain = Number(ctrl.control_code.slice(-2)) || 1;
    // Leave control #8 in most domains (plus #7 in AIG, CLD, ESG) unmapped to highlight unmapped detection
    if (idxInDomain === 8 && ctrl.domain_code !== "IFB") continue;
    if (idxInDomain === 7 && ["AIG", "CLD", "ESG", "TPRM"].includes(ctrl.domain_code)) continue;

    const target = domainToFrameworkMap[ctrl.domain_code];
    const fw = target ? fwByCode.get(target.fwCode) : undefined;
    if (!fw) continue;

    let status: MappingApprovalStatus = "APPROVED";
    let checker: string | null = "Chief GRC Officer";
    let checkerNotes: string | null = "Mapping rationale validated against baseline control objective.";
    let checkedAt: string | null = now;
    let indStatus: IndependentReviewStatus = "VERIFIED";
    let indReviewer: string | null = "Chief Audit Executive";
    let indNotes: string | null = "Confirmed alignment; actual compliance remains subject to evidence testing.";
    let indAt: string | null = now;

    if (idxInDomain === 7) {
      status = "PENDING_APPROVAL";
      checker = null;
      checkerNotes = null;
      checkedAt = null;
      indStatus = "NOT_STARTED";
      indReviewer = null;
      indNotes = null;
      indAt = null;
    } else if (idxInDomain === 6 && ["CYB", "AIG", "IFB", "CMP"].includes(ctrl.domain_code)) {
      status = "APPROVED";
      indStatus = "IN_REVIEW";
      indReviewer = "Independent Assurance Lead";
      indNotes = "Under independent review for supporting evidence expectations.";
    }

    mappings.push({
      id: mapId++,
      framework_id: fw.id,
      framework_code: fw.code,
      framework_name: fw.name,
      control_id: ctrl.id,
      control_code: ctrl.control_code,
      control_title: ctrl.title,
      domain_code: ctrl.domain_code,
      clause_reference: target.clause,
      mapping_rationale: `${ctrl.title} addresses ${fw.name} (${fw.purpose}) via ${ctrl.control_type.toLowerCase()} execution and ${ctrl.review_frequency.toLowerCase()} verification.`,
      mapping_status: status,
      maker_username: "Enterprise GRC Manager",
      checker_username: checker,
      checker_notes: checkerNotes,
      checked_at: checkedAt,
      independent_review_status: indStatus,
      independent_reviewer: indReviewer,
      independent_review_notes: indNotes,
      independent_reviewed_at: indAt,
      created_at: now,
      updated_at: now,
    });
  }

  // Add secondary IFSB / G20-OECD / EU AI Act mappings for rich cross-framework traceability
  const extras: Array<{
    ctrlCode: string;
    fwCode: string;
    clause: string;
    rationale: string;
    status: MappingApprovalStatus;
    indStatus: IndependentReviewStatus;
  }> = [
    {
      ctrlCode: "CTL-IFB-01",
      fwCode: "IFSB",
      clause: "IFSB-10 · Guiding Principles on Shariah Governance",
      rationale: "Aligns Shariah Supervisory Board governance mandate and annual reporting with IFSB-10 prudential expectations.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "CTL-IFB-03",
      fwCode: "IFSB",
      clause: "IFSB-10 · Internal Shariah Compliance & Audit",
      rationale: "Connects quarterly internal Shariah compliance monitoring and independent review to IFSB assurance tiers.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "CTL-IFB-05",
      fwCode: "IFSB",
      clause: "IFSB-4 / IFSB-22 · Transparency & Profit Smoothing Disclosures",
      rationale: "Supports transparent profit-sharing disclosures and customer clarity under IFSB prudential disclosure standards.",
      status: "APPROVED",
      indStatus: "IN_REVIEW",
    },
    {
      ctrlCode: "CTL-GOV-01",
      fwCode: "G20-OECD",
      clause: "Principle VI · Responsibilities of the Board",
      rationale: "Board and committee governance charters satisfy corporate governance oversight duties.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "CTL-AIG-02",
      fwCode: "EU-AI-ACT",
      clause: "Title III · High-Risk AI Risk Management (Conditional)",
      rationale: "Provides conditional readiness mapping for credit-scoring AI impact assessments pending jurisdiction scoping.",
      status: "PENDING_APPROVAL",
      indStatus: "NOT_STARTED",
    },
    {
      ctrlCode: "CTL-ESG-06",
      fwCode: "IFRS-S1-S2",
      clause: "IFRS S1/S2 · Governance & Strategy Disclosures (Conditional)",
      rationale: "Supports conditional readiness assessment for sustainability financial disclosures.",
      status: "DRAFT",
      indStatus: "NOT_STARTED",
    },
    {
      ctrlCode: "ITG-01",
      fwCode: "NBE-IFB",
      clause: "NBE Cyber Risk Mgmt Directive (Change & Release Mgmt)",
      rationale: "Enforces formal RFC, security review, and CAB/ECAB approval on core banking and DMZ changes.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "ITG-01",
      fwCode: "ISO-27001",
      clause: "Annex A.8.32 · Change Management",
      rationale: "Documents controlled testing, approval, and post-implementation review before production release.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "ITG-01",
      fwCode: "IFSB",
      clause: "IFSB-10 · IT Governance & Operational Risk",
      rationale: "Safeguards IFB ledger and operational integrity during system updates.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "ITG-01",
      fwCode: "COBIT",
      clause: "BAI06 · Managed IT Changes",
      rationale: "Aligns enterprise RFC categorization and CAB accountability.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "ITG-02",
      fwCode: "NBE-IFB",
      clause: "NBE Risk Management Guidelines (IT Systems)",
      rationale: "Requires pre-production hardening, VAPT, and Shariah logic sign-off.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "ITG-02",
      fwCode: "ISO-27001",
      clause: "Annex A.8.25 & A.8.29 · Secure SDLC & Security Testing",
      rationale: "Requires VAPT clearance certificates prior to cutover.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "ITG-02",
      fwCode: "AAOIFI-GOV",
      clause: "AAOIFI GS 1 (Rev. 2024) · Shariah Product & System Approval",
      rationale: "Links Shariah Supervisory Board Fatwa approval to system activation.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "ITG-03",
      fwCode: "NBE-IFB",
      clause: "NBE Cyber Directive (Network Security & Segmentation)",
      rationale: "Isolates external payment gateways in DMZ away from core IFB databases.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "ITG-03",
      fwCode: "ISO-27001",
      clause: "Annex A.8.20 & A.8.22 · Networks Security & Segregation",
      rationale: "Enforces firewall segmentation and periodic DMZ rule review.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "ITG-04",
      fwCode: "NBE-IFB",
      clause: "NBE Cyber Directive (Identity & Access Control)",
      rationale: "Enforces PAM MFA, session recording, and SoD on IFB core databases.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "ITG-04",
      fwCode: "ISO-27001",
      clause: "Annex A.5.15 & A.8.2 · Access Control & Privileged Rights",
      rationale: "Restricts and monitors administrative privileges.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "TPR-01",
      fwCode: "NBE-IFB",
      clause: "NBE Outsourcing & Cyber Directives (Third-Party Risk)",
      rationale: "Mandates pre-onboarding cyber, SLA, and Shariah due diligence for fintechs.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "TPR-01",
      fwCode: "ISO-27001",
      clause: "Annex A.5.19 · Information Security in Supplier Relationships",
      rationale: "Establishes supplier risk assessment and NDA/SLA enforcement.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "TPR-02",
      fwCode: "NBE-IFB",
      clause: "NBE Cyber Directive (Cryptography & API Security)",
      rationale: "Enforces mTLS/OAuth2, strong TLS, and rate limiting across payment APIs.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "TPR-02",
      fwCode: "ISO-27001",
      clause: "Annex A.8.24 & A.8.26 · Cryptography & Application Security",
      rationale: "Controls external API cryptography and payload validation.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "TPR-03",
      fwCode: "AAOIFI-GOV",
      clause: "AAOIFI GS 11 / GS 3 · Continuous Shariah Review of Suppliers",
      rationale: "Escalates supplier SLA breaks, cert expiry, and non-Shariah triggers.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "AUD-01",
      fwCode: "NBE-IFB",
      clause: "NBE Directive SBB/94/2025 · Internal & Shariah Audit Mandate",
      rationale: "Covers both IT/IS security controls and Shariah compliance in the annual audit plan.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "AUD-01",
      fwCode: "AAOIFI-GOV",
      clause: "AAOIFI GS 11 · Internal Shariah Audit",
      rationale: "Ensures independent risk-based Shariah audit universe and annual planning.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "AUD-01",
      fwCode: "ISO-27001",
      clause: "Clause 9.2 & A.5.35 · Internal Audit & Independent Review",
      rationale: "Maintains annual ISMS audit independence and coverage.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "AUD-02",
      fwCode: "AAOIFI-SHARIAH",
      clause: "AAOIFI SS-8 & FAS-2 · Murabaha Transaction Sequencing",
      rationale: "Continuously monitors CBS logs so bank asset ownership precedes client sale.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "AUD-03",
      fwCode: "ISO-27001",
      clause: "Clause 10.2 · Nonconformity and Corrective Action",
      rationale: "Tracks NBE, ISO, and Shariah gaps with verified remediation evidence.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "SNC-01",
      fwCode: "NBE-IFB",
      clause: "NBE Directive SBB/94/2025 & Proc. 1360/2025 · Shariah Advisory Committee",
      rationale: "Blocks IFB product or formula launch without a registered SSB Fatwa ID.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "SNC-01",
      fwCode: "AAOIFI-GOV",
      clause: "AAOIFI GS 1 (Rev. 2024) · SSB Rulings & Product Sign-Off",
      rationale: "Links digital Fatwa references to core banking product definitions.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "SNC-02",
      fwCode: "AAOIFI-SHARIAH",
      clause: "AAOIFI SS-8 & GS 11 · Non-Permissible Income Purification",
      rationale: "Isolates non-permissible income into a segregated Charity Fund account.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "SNC-03",
      fwCode: "AAOIFI-ACC",
      clause: "AAOIFI FAS-6 & IFSB-4 · PSIA Profit, PER & IRR Governance",
      rationale: "Locks Mudarabah/Wakalah profit distribution formulas and reserve pools.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "IFB-01",
      fwCode: "NBE-IFB",
      clause: "NBE SBB/94/2025 · Segregation of IFB Accounting Records",
      rationale: "Maintains completely separate IFB accounting ledgers and balance sheets.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
    {
      ctrlCode: "IFB-02",
      fwCode: "AAOIFI-ACC",
      clause: "AAOIFI Accounting & Shariah Transaction Standards",
      rationale: "Provides continuous assurance across Murabaha, Ijarah, Mudarabah, and Wakalah.",
      status: "APPROVED",
      indStatus: "VERIFIED",
    },
  ];

  for (const ex of extras) {
    const ctrl = ctrlByCode.get(ex.ctrlCode);
    const fw = fwByCode.get(ex.fwCode);
    if (!ctrl || !fw) continue;
    mappings.push({
      id: mapId++,
      framework_id: fw.id,
      framework_code: fw.code,
      framework_name: fw.name,
      control_id: ctrl.id,
      control_code: ctrl.control_code,
      control_title: ctrl.title,
      domain_code: ctrl.domain_code,
      clause_reference: ex.clause,
      mapping_rationale: ex.rationale,
      mapping_status: ex.status,
      maker_username: "Head of Shariah Governance",
      checker_username: ex.status === "APPROVED" ? "Chief GRC Officer" : null,
      checker_notes: ex.status === "APPROVED" ? "Approved secondary framework linkage." : null,
      checked_at: ex.status === "APPROVED" ? now : null,
      independent_review_status: ex.indStatus,
      independent_reviewer: ex.indStatus === "VERIFIED" ? "Chief Audit Executive" : null,
      independent_review_notes:
        ex.indStatus === "VERIFIED"
          ? "Verified cross-framework alignment; evidence assessment tracked separately."
          : null,
      independent_reviewed_at: ex.indStatus === "VERIFIED" ? now : null,
      created_at: now,
      updated_at: now,
    });
  }

  return mappings;
}
