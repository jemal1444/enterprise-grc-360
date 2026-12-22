export type AupTier = "PERMITTED" | "RESTRICTED" | "PROHIBITED";
export type AupPlatformScope = "APPROVED_ENTERPRISE" | "PUBLIC_AI" | "ALL_PLATFORMS";
export type PolicyRuleStatus = "ACTIVE" | "UNDER_REVIEW" | "DRAFT";

export interface AiAupRule {
  id: string;
  code: string;
  title: string;
  tier: AupTier;
  platformScope: AupPlatformScope;
  platformExamples: string;
  dataClassification: string;
  guidelineSummary: string;
  mandatorySafeguards: string;
  enforcementControl: string;
  iso42001Ref: string;
  nbeRef: string;
  linkedFinding: string;
  owner: string;
  status: PolicyRuleStatus;
}

export interface AiPlatformClassification {
  id: string;
  platformName: string;
  category: "APPROVED_ENTERPRISE" | "RESTRICTED_SANDBOX" | "PUBLIC_EXTERNAL";
  stance: AupTier;
  allowedData: string;
  technicalControl: string;
  humanReviewRequired: string;
  owner: string;
}

export interface AupAttestationUnit {
  unit: string;
  headcount: number;
  attested: number;
  trained: number;
  owner: string;
  lastCampaign: string;
}

export interface AiOversightBody {
  id: string;
  name: string;
  mandate: string;
  chair: string;
  cadence: string;
  isoClause: string;
  nbeAlignment: string;
  status: "OPERATIONAL" | "CHARTER_DRAFTED" | "ESTABLISHMENT_REQUIRED";
  linkedFinding: string;
  nextMilestone: string;
}

export interface EthicalAiPrinciple {
  id: string;
  code: string;
  title: string;
  isoRef: string;
  bankInterpretation: string;
  requiredSafeguards: string[];
  linkedControls: string[];
  maturityStatus: "ENFORCED" | "PARTIAL" | "GAP";
  owner: string;
}

export type RaciLetter = "R" | "A" | "C" | "I";

export interface AiRaciRow {
  id: string;
  domain: string;
  isoClause: string;
  linkedFinding: string;
  assignmentStatus: "ASSIGNED" | "PARTIAL" | "UNASSIGNED";
  roles: {
    boardExco: RaciLetter;
    cioItArch: RaciLetter;
    isSecurity: RaciLetter;
    enterpriseRisk: RaciLetter;
    complianceDpo: RaciLetter;
    shariahLegal: RaciLetter;
    internalAudit: RaciLetter;
  };
}

export interface AiAccountabilityGate {
  gateCode: string;
  stageName: string;
  triggerCondition: string;
  approvers: string;
  mandatoryArtifacts: string[];
  slaDays: number;
  isoRef: string;
  linkedFindings: string[];
  gateStatus: "DESIGNED" | "PILOT" | "NOT_OPERATIONAL";
}

export const AI_AUP_POLICY_META = {
  policyCode: "POL-IS-AI-AUP-2026",
  title: "Enterprise Acceptable-Use Policy for Artificial Intelligence (AI) Systems",
  version: "v1.0 (Audit Remediation Draft · Target Board Sign-Off Q1 2027)",
  effectiveTarget: "2027-02-15",
  owner: "IS Security Division & Chief Compliance Officer",
  approver: "Executive Risk Committee / CIO",
  linkedFindings: ["FND-2026-AI-04", "FND-2026-AI-07", "FND-2026-AI-05"],
  iso42001Mapping: "ISO/IEC 42001:2023 Clause 5.2 (AI Policy) · Annex A.7 · Annex A.9",
};

export const AUP_RULES_SEED: AiAupRule[] = [
  {
    id: "aup-1",
    code: "AUP-AI-01",
    title: "Internal Drafting, Summarization & Coding in Approved Enterprise Tenants",
    tier: "PERMITTED",
    platformScope: "APPROVED_ENTERPRISE",
    platformExamples: "Bank-managed Enterprise Copilot / Private Azure OpenAI Tenant",
    dataClassification: "Public & Internal Non-Restricted Banking Docs",
    guidelineSummary:
      "Employees may summarize internal policies, draft general correspondence, and generate boilerplate code within Bank-approved enterprise AI tenants with zero-data-retention agreements.",
    mandatorySafeguards:
      "Mandatory human accuracy review before official distribution; verify citations and numerical calculations independently.",
    enforcementControl: "SSO Authentication · Enterprise Tenant Audit Logging",
    iso42001Ref: "Cl. 5.2 · Annex A.9 (Use of AI Systems)",
    nbeRef: "NBE Acceptable Use of Bank IT Platforms Directive",
    linkedFinding: "FND-2026-AI-04",
    owner: "IS Security Division",
    status: "UNDER_REVIEW",
  },
  {
    id: "aup-2",
    code: "AUP-AI-02",
    title: "Public AI Use Strictly Limited to Generic Non-Confidential Queries",
    tier: "PERMITTED",
    platformScope: "PUBLIC_AI",
    platformExamples: "Public ChatGPT, Gemini, Claude, Perplexity (Web/Mobile)",
    dataClassification: "Strictly Public / Non-Bank Generic Concepts Only",
    guidelineSummary:
      "Permitted solely for generic industry research, public regulatory syntax lookups, or learning concepts containing zero Bank-identifiable facts, customer context, or internal schemas.",
    mandatorySafeguards:
      "Disable model chat-history training where possible; never treat unverified public AI answers as authoritative banking or Shariah guidance.",
    enforcementControl: "Staff AUP Attestation · DLP Keyword Inspection",
    iso42001Ref: "Cl. 5.2 · Cl. 7.3 · Annex A.9",
    nbeRef: "NBE Banking Secrecy & Staff Awareness Mandate",
    linkedFinding: "FND-2026-AI-04",
    owner: "IS Security / HR Learning",
    status: "UNDER_REVIEW",
  },
  {
    id: "aup-3",
    code: "AUP-AI-03",
    title: "Approved Marketing & Educational Content Drafting with Editorial Sign-Off",
    tier: "PERMITTED",
    platformScope: "APPROVED_ENTERPRISE",
    platformExamples: "Approved Enterprise GenAI Workspace",
    dataClassification: "Public Product Brochures & Training Drafts",
    guidelineSummary:
      "Marketing and Learning teams may draft public educational outlines and campaign concepts inside approved enterprise AI workspaces.",
    mandatorySafeguards:
      "Mandatory Compliance & Shariah review prior to publishing any customer-facing IFB product terminology or fee disclosures.",
    enforcementControl: "Pre-Publication Compliance & Shariah Sign-Off Gate",
    iso42001Ref: "Annex A.5 · Annex A.9",
    nbeRef: "NBE Marketing & Product Communication Compliance",
    linkedFinding: "FND-2026-AI-04",
    owner: "Compliance / Marketing",
    status: "UNDER_REVIEW",
  },
  {
    id: "aup-4",
    code: "AUP-AI-04",
    title: "Restricted Use of De-Identified Data in Controlled Bank AI Sandboxes",
    tier: "RESTRICTED",
    platformScope: "APPROVED_ENTERPRISE",
    platformExamples: "Isolated Bank Credit/Fraud Analytics Sandbox (No Internet Egress)",
    dataClassification: "Anonymized / Tokenized / Synthetic Datasets Only",
    guidelineSummary:
      "Analytical modeling on customer behavior or transaction trends is restricted to isolated Bank-hosted environments after verified PII masking and DPO sign-off.",
    mandatorySafeguards:
      "Formal AI Impact & Risk Assessment (Cl. 6.1.2), PII anonymization proof, and Architecture Review Board approval required before dataset load.",
    enforcementControl: "Data Masking Pipeline · RBAC · Network Egress Isolation",
    iso42001Ref: "Cl. 6.1.2, 8.1 · Annex A.7 (Data for AI)",
    nbeRef: "NBE Data Protection & Sandbox Governance Requirement",
    linkedFinding: "FND-2026-AI-07",
    owner: "Data Protection Officer / IT Architecture",
    status: "DRAFT",
  },
  {
    id: "aup-5",
    code: "AUP-AI-05",
    title: "Restricted AI-Assisted Credit, AML & Fraud Decision Support",
    tier: "RESTRICTED",
    platformScope: "APPROVED_ENTERPRISE",
    platformExamples: "Vendor-Embedded AML Tuning / Internal Risk Scoring Models",
    dataClassification: "Controlled Internal Risk & Transaction Telemetry",
    guidelineSummary:
      "AI outputs supporting credit scoring, AML alert prioritization, or customer onboarding are restricted to advisory triage only—never autonomous final adverse decisions.",
    mandatorySafeguards:
      "Mandatory Human-in-the-Loop review, explainability logging, quarterly bias/fairness validation, and named officer sign-off.",
    enforcementControl: "Maker-Checker Workflow · Model Risk Committee Sign-Off",
    iso42001Ref: "Cl. 8.1 · Annex A.5 · Annex A.9",
    nbeRef: "NBE Fair Customer Treatment & AML Governance",
    linkedFinding: "FND-2026-AI-05",
    owner: "Enterprise Risk Management / MLRO",
    status: "DRAFT",
  },
  {
    id: "aup-6",
    code: "AUP-AI-06",
    title: "Restricted Pilot Trials of New Third-Party AI SaaS Tools",
    tier: "RESTRICTED",
    platformScope: "PUBLIC_AI",
    platformExamples: "Vendor Evaluation Trials & Proof-of-Concept SaaS Tools",
    dataClassification: "Synthetic / Mock Test Data Only (Zero Real Data)",
    guidelineSummary:
      "Any trial or PoC of an external AI platform requires prior IS Security, Vendor Risk, and Legal approval with signed zero-training non-disclosure terms.",
    mandatorySafeguards:
      "Register trial in Centralized AI Inventory before activation; time-bound 30-day sandbox expiration and mandatory post-PoC data purge certificate.",
    enforcementControl: "Pre-Use AI Onboarding Gate · TPRM AI Security Addendum",
    iso42001Ref: "Cl. 7.5, 8.1 · Annex A.4.4, A.10",
    nbeRef: "NBE Outsourcing & Pre-Implementation Change Directive",
    linkedFinding: "FND-2026-AI-08",
    owner: "Vendor Risk Management / IT Change Board",
    status: "DRAFT",
  },
  {
    id: "aup-7",
    code: "AUP-AI-07",
    title: "Restricted Developer Use of Approved AI Code Assistants",
    tier: "RESTRICTED",
    platformScope: "APPROVED_ENTERPRISE",
    platformExamples: "Approved Enterprise IDE Assistant (Telemetry Opt-Out Enabled)",
    dataClassification: "Non-Secret Internal Application Source Code",
    guidelineSummary:
      "AI code suggestions are restricted to approved enterprise IDE licenses and prohibited from handling core banking secrets, HSM logic, or hardcoded credentials.",
    mandatorySafeguards:
      "Mandatory SAST/secret scanning and peer code review on all AI-assisted commits prior to CI/CD merge.",
    enforcementControl: "CI/CD SAST + Secret Scanner · CAB Change Control",
    iso42001Ref: "Cl. 8.1 · Annex A.7 · Annex A.9",
    nbeRef: "NBE Secure SDLC & Change Management Directive",
    linkedFinding: "FND-2026-AI-05",
    owner: "Platform Engineering / IS Security",
    status: "UNDER_REVIEW",
  },
  {
    id: "aup-8",
    code: "AUP-AI-08",
    title: "Prohibition of Customer PII, Account Numbers & KYC Docs in Public AI",
    tier: "PROHIBITED",
    platformScope: "PUBLIC_AI",
    platformExamples: "Public ChatGPT, Gemini, Claude, DeepSeek, Free Web Converters",
    dataClassification: "Customer PII, PAN, National IDs, KYC Files, Balances",
    guidelineSummary:
      "Strictly prohibited to paste, upload, or prompt customer identities, account balances, loan/financing files, SWIFT messages, or KYC records into any public or unapproved AI service.",
    mandatorySafeguards:
      "Zero tolerance policy breach; mandatory incident escalation to IS Security & DPO within 1 hour if accidental disclosure occurs.",
    enforcementControl: "CASB / Web Proxy DLP Block · SIEM Alerting · HR Disciplinary Policy",
    iso42001Ref: "Cl. 6.1.3, 8.1 · Annex A.7 (Data for AI)",
    nbeRef: "NBE Banking Secrecy & Customer Confidentiality Directive",
    linkedFinding: "FND-2026-AI-07",
    owner: "IS Security Division / DPO",
    status: "ACTIVE",
  },
  {
    id: "aup-9",
    code: "AUP-AI-09",
    title: "Prohibition of Credentials, API Keys, Source Code & Architecture Specs in Public AI",
    tier: "PROHIBITED",
    platformScope: "PUBLIC_AI",
    platformExamples: "Public AI Chats, Unapproved Browser Extensions & AI Note-Takers",
    dataClassification: "Secrets, Config Files, Network Diagrams, Incident Logs",
    guidelineSummary:
      "Strictly prohibited to submit passwords, JWT/API tokens, firewall configs, CBS database schemas, audit findings, or SOC incident telemetry to unapproved external AI tools.",
    mandatorySafeguards:
      "Block unapproved AI browser plug-ins and meeting transcription bots via endpoint EDR/browser policy.",
    enforcementControl: "Endpoint Browser Extension Allowlist · Proxy URL Filtering",
    iso42001Ref: "Cl. 6.1.3 · Annex A.7 · ISO 27002 8.12",
    nbeRef: "NBE Cybersecurity & Critical Infrastructure Protection",
    linkedFinding: "FND-2026-AI-07",
    owner: "IS Security / SOC",
    status: "ACTIVE",
  },
  {
    id: "aup-10",
    code: "AUP-AI-10",
    title: "Prohibition of Unapproved Shadow AI Subscriptions & API Integrations",
    tier: "PROHIBITED",
    platformScope: "ALL_PLATFORMS",
    platformExamples: "Personal Paid AI Accounts, Shadow SaaS APIs, Unvetted Plugins",
    dataClassification: "All Bank Systems & Workflows",
    guidelineSummary:
      "Strictly prohibited to procure, expense, or connect unapproved third-party AI APIs, browser add-ons, or personal AI accounts to Bank email, SharePoint, or core applications.",
    mandatorySafeguards:
      "Quarterly CASB/proxy shadow-AI discovery scans and procurement card blocking for unapproved AI vendors.",
    enforcementControl: "Procurement Gate · CASB Discovery · Expense Audit",
    iso42001Ref: "Cl. 7.5, 8.1 · Annex A.4.4, A.10",
    nbeRef: "NBE Shadow IT & Outsourcing Risk Directive",
    linkedFinding: "FND-2026-AI-03",
    owner: "IT Architecture / Vendor Risk",
    status: "ACTIVE",
  },
  {
    id: "aup-11",
    code: "AUP-AI-11",
    title: "Prohibition of Unverified AI Outputs in Official Decisions & NBE Filings",
    tier: "PROHIBITED",
    platformScope: "ALL_PLATFORMS",
    platformExamples: "All Internal & External AI Platforms",
    dataClassification: "Regulatory Returns, Legal Opinions, Shariah Rulings, Credit Memos",
    guidelineSummary:
      "Strictly prohibited to issue NBE supervisory reports, Board packs, legal interpretations, or Shariah Fatwa drafts generated by AI without documented human verification against primary sources.",
    mandatorySafeguards:
      "Independent maker-checker verification and source citation attestation required on every official bank deliverable.",
    enforcementControl: "Maker-Checker Sign-Off · Internal Audit Sampling",
    iso42001Ref: "Cl. 7.2, 7.3 · Annex A.9 (Human Oversight)",
    nbeRef: "NBE Supervisory Reporting Accuracy & Accountability",
    linkedFinding: "FND-2026-AI-06",
    owner: "Compliance / Executive Management",
    status: "UNDER_REVIEW",
  },
  {
    id: "aup-12",
    code: "AUP-AI-12",
    title: "Prohibition of Autonomous Shariah Rulings or Customer Contract Execution",
    tier: "PROHIBITED",
    platformScope: "ALL_PLATFORMS",
    platformExamples: "All GenAI & Automated Decision Tools",
    dataClassification: "IFB Murabaha, Mudarabah, Ijarah & Customer Legal Terms",
    guidelineSummary:
      "AI tools must never autonomously issue Shariah compliance rulings, alter Islamic finance contract sequences, or execute binding customer commitments without SSB/authorized officer approval.",
    mandatorySafeguards:
      "All IFB AI workflows require Shariah Supervisory Board and Legal pre-clearance.",
    enforcementControl: "Shariah Governance Gate · Product Approval Committee",
    iso42001Ref: "Annex A.5 · AAOIFI GSIFI No. 1–3",
    nbeRef: "NBE Interest-Free Banking (IFB) Shariah Governance",
    linkedFinding: "FND-2026-AI-01",
    owner: "Head of Shariah Governance",
    status: "ACTIVE",
  },
];

export const AI_PLATFORM_CLASSIFICATIONS_SEED: AiPlatformClassification[] = [
  {
    id: "plat-1",
    platformName: "Enterprise M365 / Private Azure OpenAI Tenant",
    category: "APPROVED_ENTERPRISE",
    stance: "PERMITTED",
    allowedData: "Internal Non-Restricted Documents & Approved SOPs",
    technicalControl: "SSO + Zero-Training Contractual SLA + Tenant Audit Logs",
    humanReviewRequired: "Mandatory human review before external or official banking use",
    owner: "CIO / Platform Engineering",
  },
  {
    id: "plat-2",
    platformName: "Internal Fraud & Credit Analytics Sandbox",
    category: "RESTRICTED_SANDBOX",
    stance: "RESTRICTED",
    allowedData: "Masked / Tokenized Datasets with DPO & AIIA Approval",
    technicalControl: "Air-gapped VPC · No Public Internet Egress · RBAC",
    humanReviewRequired: "Model Risk Committee + Human-in-the-Loop sign-off",
    owner: "Head of Risk Analytics",
  },
  {
    id: "plat-3",
    platformName: "Vendor-Embedded Security & AML AI Features",
    category: "RESTRICTED_SANDBOX",
    stance: "RESTRICTED",
    allowedData: "Scoped Security / Transaction Alerts under Signed DPA",
    technicalControl: "TPRM AI Addendum + Right-to-Audit + Data Residency Check",
    humanReviewRequired: "SOC Analyst / MLRO human disposition required",
    owner: "CISO / MLRO",
  },
  {
    id: "plat-4",
    platformName: "Public ChatGPT / Gemini / Claude / DeepSeek Web",
    category: "PUBLIC_EXTERNAL",
    stance: "PROHIBITED",
    allowedData: "Zero Bank/Customer Data (Generic Non-Confidential Queries Only)",
    technicalControl: "DLP Payload Inspection · Warning Banner / Conditional Proxy Block",
    humanReviewRequired: "Never rely on unverified output for bank decisions",
    owner: "IS Security Division",
  },
  {
    id: "plat-5",
    platformName: "Unapproved AI Browser Extensions & Meeting Bots",
    category: "PUBLIC_EXTERNAL",
    stance: "PROHIBITED",
    allowedData: "None — Fully Blocked on Corporate Endpoints",
    technicalControl: "Endpoint Browser Allowlist & Firewall Block",
    humanReviewRequired: "N/A (Blocked by technical policy)",
    owner: "IS Security Operations",
  },
];

export const AUP_ATTESTATION_UNITS_SEED: AupAttestationUnit[] = [
  {
    unit: "IS Security & Cybersecurity Operations",
    headcount: 28,
    attested: 24,
    trained: 22,
    owner: "CISO / Head of IS Security",
    lastCampaign: "2026-12-10",
  },
  {
    unit: "Information Technology & Digital Banking",
    headcount: 95,
    attested: 54,
    trained: 41,
    owner: "CIO / Head of Digital Banking",
    lastCampaign: "2026-12-10",
  },
  {
    unit: "Enterprise Risk, Compliance & DPO",
    headcount: 42,
    attested: 31,
    trained: 27,
    owner: "Chief Compliance Officer",
    lastCampaign: "2026-12-10",
  },
  {
    unit: "Branch Operations & Credit / IFB Financing",
    headcount: 480,
    attested: 165,
    trained: 112,
    owner: "Head of Branch Network",
    lastCampaign: "Scheduled Q1 2027",
  },
  {
    unit: "Internal Audit & Shariah Assurance",
    headcount: 24,
    attested: 24,
    trained: 21,
    owner: "Chief Audit Executive",
    lastCampaign: "2026-12-10",
  },
];

export const AI_OVERSIGHT_BODIES_SEED: AiOversightBody[] = [
  {
    id: "ov-1",
    name: "Board Risk & Audit Committee (BRAC)",
    mandate:
      "Approves Enterprise AI Governance Framework, sets AI risk appetite, and monitors quarterly closure of High-rated AI IS Audit findings.",
    chair: "Board Risk Committee Chair",
    cadence: "Quarterly",
    isoClause: "ISO/IEC 42001 Cl. 5.1, 5.2, 9.3",
    nbeAlignment: "NBE Corporate Governance & IT Strategy Oversight Directive",
    status: "CHARTER_DRAFTED",
    linkedFinding: "FND-2026-AI-01",
    nextMilestone: "Q1 2027 Formal Charter & AI Policy Ratification",
  },
  {
    id: "ov-2",
    name: "Executive AI Governance & Steering Committee",
    mandate:
      "Oversees AI adoption roadmap, cross-functional coordination across IT, IS Security, ERM, Compliance, Legal, and Business Units, and approves Tier-1 AI initiatives.",
    chair: "Chief Information Officer / Chief GRC Officer",
    cadence: "Monthly",
    isoClause: "ISO/IEC 42001 Cl. 5.3, 6.2 · Annex A.3.2",
    nbeAlignment: "NBE Three Lines of Defense Accountability Requirement",
    status: "ESTABLISHMENT_REQUIRED",
    linkedFinding: "FND-2026-AI-02",
    nextMilestone: "Publish Terms of Reference & Named Members (Due 2027-02-28)",
  },
  {
    id: "ov-3",
    name: "IT Architecture, Security & AI Onboarding Review Board",
    mandate:
      "Executes mandatory pre-use technical, DLP, privacy, vendor, and risk assessment gates prior to approving any internal or third-party AI tool.",
    chair: "Head of IS Security / Enterprise Architect",
    cadence: "Bi-Weekly / Per Request",
    isoClause: "ISO/IEC 42001 Cl. 8.1, 8.2 · Annex A.4.4, A.9",
    nbeAlignment: "NBE New Technology & Change Approval Directive",
    status: "CHARTER_DRAFTED",
    linkedFinding: "FND-2026-AI-05",
    nextMilestone: "Integrate AI Intake Checklist into CAB Workflow (Due 2027-03-15)",
  },
  {
    id: "ov-4",
    name: "Shariah Supervisory Board & Ethical AI Review Panel",
    mandate:
      "Reviews IFB-impacting AI use cases (credit screening, contract workflows, profit distribution analytics) for Shariah compliance and fair customer treatment.",
    chair: "Head of Shariah Governance",
    cadence: "Per IFB AI Use Case & Semi-Annual",
    isoClause: "ISO/IEC 42001 Annex A.5 · AAOIFI GSIFI No. 1–3",
    nbeAlignment: "NBE Interest-Free Banking (IFB) Governance Mandate",
    status: "OPERATIONAL",
    linkedFinding: "FND-2026-AI-01",
    nextMilestone: "Embed AI Impact & Shariah Alignment Gate into Product Lifecycle",
  },
];

export const ETHICAL_AI_PRINCIPLES_SEED: EthicalAiPrinciple[] = [
  {
    id: "eth-1",
    code: "ETH-AI-01",
    title: "Accountability & Human-in-the-Loop Governance",
    isoRef: "ISO/IEC 42001 Cl. 5.3 · Annex A.3.2, A.9",
    bankInterpretation:
      "Every AI-assisted output or recommendation retains an identifiable human decision owner; autonomous adverse customer decisions are prohibited.",
    requiredSafeguards: [
      "Named business & technical owner in Centralized AI Inventory",
      "Mandatory human verification prior to official banking or regulatory reliance",
    ],
    linkedControls: ["AI-CTL-02", "AI-CTL-10"],
    maturityStatus: "GAP",
    owner: "Executive Management / CIO",
  },
  {
    id: "eth-2",
    code: "ETH-AI-02",
    title: "Data Privacy, Banking Secrecy & Confidentiality",
    isoRef: "ISO/IEC 42001 Cl. 6.1.3 · Annex A.7 · NBE Banking Secrecy",
    bankInterpretation:
      "Customer PII, account records, credentials, and confidential bank documents must never leak into public AI training corpora or unvetted vendors.",
    requiredSafeguards: [
      "DLP/CASB egress blocking on public AI file uploads and sensitive prompts",
      "Zero-training contractual guarantees and NBE residency verification",
    ],
    linkedControls: ["AI-CTL-07", "AI-CTL-08"],
    maturityStatus: "GAP",
    owner: "IS Security Division / DPO",
  },
  {
    id: "eth-3",
    code: "ETH-AI-03",
    title: "Fairness, Non-Discrimination & Bias Testing",
    isoRef: "ISO/IEC 42001 Cl. 6.1.2 · Annex A.5",
    bankInterpretation:
      "Credit, financing, pricing, and fraud models must be tested to prevent unfair demographic, geographic, or socioeconomic discrimination.",
    requiredSafeguards: [
      "Pre-deployment AI Impact & Bias Assessment (AIIA)",
      "Semi-annual fairness metric drift review and challenge log",
    ],
    linkedControls: ["AI-CTL-09", "AI-CTL-13"],
    maturityStatus: "PARTIAL",
    owner: "Enterprise Risk Management / Analytics",
  },
  {
    id: "eth-4",
    code: "ETH-AI-04",
    title: "Transparency, Explainability & Output Verification",
    isoRef: "ISO/IEC 42001 Cl. 7.3 · Annex A.5, A.9",
    bankInterpretation:
      "Employees and customers must understand when AI contributes to decisions, and staff must validate AI outputs against authoritative sources to counter hallucinations.",
    requiredSafeguards: [
      "Mandatory staff AI literacy & hallucination verification training",
      "Documented explainability & feature attribution packs for decision models",
    ],
    linkedControls: ["AI-CTL-06", "AI-CTL-10"],
    maturityStatus: "GAP",
    owner: "HR Learning / IS Security",
  },
  {
    id: "eth-5",
    code: "ETH-AI-05",
    title: "Safety, Robustness & Fallback Business Continuity",
    isoRef: "ISO/IEC 42001 Cl. 8.1 · ISO 27001 BC/DR",
    bankInterpretation:
      "AI services must resist prompt injection, model poisoning, and service outages via monitored guardrails and tested manual fallback procedures.",
    requiredSafeguards: [
      "Post-implementation model performance & drift monitoring KPIs",
      "Documented manual fallback continuity procedures for critical AI workflows",
    ],
    linkedControls: ["AI-CTL-11", "AI-CTL-12"],
    maturityStatus: "PARTIAL",
    owner: "IT Operations / CISO",
  },
  {
    id: "eth-6",
    code: "ETH-AI-06",
    title: "IFB Shariah & Ethical Finance Alignment",
    isoRef: "ISO/IEC 42001 Annex A.5 · AAOIFI GSIFI No. 1–3",
    bankInterpretation:
      "AI tooling applied to Islamic financing, asset screening, or customer disclosures must preserve Shariah contract sequence, transparency, and fairness.",
    requiredSafeguards: [
      "Shariah Governance pre-clearance for IFB customer-facing or credit AI use cases",
      "Prohibition on autonomous Shariah fatwa/ruling generation",
    ],
    linkedControls: ["AI-CTL-01", "AI-CTL-13"],
    maturityStatus: "PARTIAL",
    owner: "Head of Shariah Governance",
  },
];

export const AI_RACI_MATRIX_SEED: AiRaciRow[] = [
  {
    id: "raci-1",
    domain: "Enterprise AI Governance Policy & Ethical Charter Approval",
    isoClause: "Cl. 5.2 · Annex A.2.2, A.5",
    linkedFinding: "FND-2026-AI-01",
    assignmentStatus: "PARTIAL",
    roles: {
      boardExco: "A",
      cioItArch: "C",
      isSecurity: "R",
      enterpriseRisk: "C",
      complianceDpo: "C",
      shariahLegal: "C",
      internalAudit: "I",
    },
  },
  {
    id: "raci-2",
    domain: "AI Acceptable-Use Standard & Employee Attestation Campaign",
    isoClause: "Cl. 5.2, 7.3 · Annex A.9",
    linkedFinding: "FND-2026-AI-04",
    assignmentStatus: "PARTIAL",
    roles: {
      boardExco: "A",
      cioItArch: "C",
      isSecurity: "R",
      enterpriseRisk: "I",
      complianceDpo: "R",
      shariahLegal: "C",
      internalAudit: "I",
    },
  },
  {
    id: "raci-3",
    domain: "Centralized AI Application Inventory & Shadow-AI Discovery",
    isoClause: "Cl. 7.5 · Annex A.4.2, A.4.4",
    linkedFinding: "FND-2026-AI-03",
    assignmentStatus: "UNASSIGNED",
    roles: {
      boardExco: "I",
      cioItArch: "A",
      isSecurity: "R",
      enterpriseRisk: "C",
      complianceDpo: "I",
      shariahLegal: "I",
      internalAudit: "I",
    },
  },
  {
    id: "raci-4",
    domain: "Pre-Use AI Application Review & Onboarding Approval Gate",
    isoClause: "Cl. 8.1 · Annex A.9",
    linkedFinding: "FND-2026-AI-05",
    assignmentStatus: "UNASSIGNED",
    roles: {
      boardExco: "I",
      cioItArch: "A",
      isSecurity: "R",
      enterpriseRisk: "C",
      complianceDpo: "C",
      shariahLegal: "C",
      internalAudit: "I",
    },
  },
  {
    id: "raci-5",
    domain: "Public AI Data Protection, DLP Blocking & Anonymization",
    isoClause: "Cl. 6.1.3, 8.1 · Annex A.7",
    linkedFinding: "FND-2026-AI-07",
    assignmentStatus: "PARTIAL",
    roles: {
      boardExco: "I",
      cioItArch: "C",
      isSecurity: "A",
      enterpriseRisk: "I",
      complianceDpo: "R",
      shariahLegal: "I",
      internalAudit: "I",
    },
  },
  {
    id: "raci-6",
    domain: "Third-Party AI Provider Security, Privacy & Audit Clauses",
    isoClause: "Cl. 6.1.3, 8.1 · Annex A.10",
    linkedFinding: "FND-2026-AI-08",
    assignmentStatus: "PARTIAL",
    roles: {
      boardExco: "I",
      cioItArch: "C",
      isSecurity: "R",
      enterpriseRisk: "A",
      complianceDpo: "C",
      shariahLegal: "R",
      internalAudit: "I",
    },
  },
  {
    id: "raci-7",
    domain: "AI-Specific Risk & Impact Assessment (AIIA) Execution",
    isoClause: "Cl. 6.1.2, 8.2, 8.3 · Annex A.5",
    linkedFinding: "FND-2026-AI-09",
    assignmentStatus: "UNASSIGNED",
    roles: {
      boardExco: "I",
      cioItArch: "C",
      isSecurity: "C",
      enterpriseRisk: "A",
      complianceDpo: "R",
      shariahLegal: "C",
      internalAudit: "I",
    },
  },
  {
    id: "raci-8",
    domain: "Independent Assurance & ISO/IEC 42001 Compliance Audits",
    isoClause: "Cl. 9.2 (Internal Audit)",
    linkedFinding: "FND-2026-AI-02",
    assignmentStatus: "ASSIGNED",
    roles: {
      boardExco: "I",
      cioItArch: "C",
      isSecurity: "C",
      enterpriseRisk: "C",
      complianceDpo: "C",
      shariahLegal: "C",
      internalAudit: "A",
    },
  },
];

export const AI_APPROVAL_GATES_SEED: AiAccountabilityGate[] = [
  {
    gateCode: "GATE-01",
    stageName: "Use-Case Intake, Business Readiness & Inventory Registration",
    triggerCondition: "Any new internal AI initiative, vendor AI module, or trial request",
    approvers: "Business Sponsor + IT Architecture",
    mandatoryArtifacts: [
      "Business value & operational readiness brief (Cl. 4.1 / 6.2)",
      "Draft entry in Centralized AI Application Inventory",
    ],
    slaDays: 5,
    isoRef: "Cl. 4.1, 6.2, 7.5 · Annex A.4.2",
    linkedFindings: ["FND-2026-AI-03", "FND-2026-AI-10"],
    gateStatus: "NOT_OPERATIONAL",
  },
  {
    gateCode: "GATE-02",
    stageName: "Security, DLP, Privacy & Third-Party AI Vendor Review",
    triggerCondition: "Completion of Gate-01 prior to sandbox or procurement contracting",
    approvers: "IS Security Division + DPO + Vendor Risk + Legal",
    mandatoryArtifacts: [
      "DLP & data classification check (no unmasked PII to public endpoints)",
      "Signed AI Vendor Security & Zero-Training Retention Addendum",
    ],
    slaDays: 10,
    isoRef: "Cl. 6.1.3, 8.1 · Annex A.7, A.10",
    linkedFindings: ["FND-2026-AI-07", "FND-2026-AI-08"],
    gateStatus: "DESIGNED",
  },
  {
    gateCode: "GATE-03",
    stageName: "AI Risk, Impact (AIIA), Bias & Shariah Clearance",
    triggerCondition: "High-risk, customer-facing, credit/AML, or IFB-relevant AI systems",
    approvers: "Enterprise Risk Management + Compliance + Shariah Supervisory Board",
    mandatoryArtifacts: [
      "Completed AI Risk & Impact Assessment (Cl. 6.1.2 / Annex A.5)",
      "Human-in-the-loop sign-off design & bias/fairness validation",
    ],
    slaDays: 10,
    isoRef: "Cl. 6.1.2, 8.2, 8.3 · Annex A.5, A.9",
    linkedFindings: ["FND-2026-AI-05", "FND-2026-AI-09"],
    gateStatus: "NOT_OPERATIONAL",
  },
  {
    gateCode: "GATE-04",
    stageName: "Production Release, Staff Training & Continuity Sign-Off",
    triggerCondition: "Pre-go-live CAB authorization and ongoing quarterly review",
    approvers: "IT Change & Architecture Board (CAB) + System Owner",
    mandatoryArtifacts: [
      "Verified staff AI awareness & output-verification training completion",
      "Post-implementation drift KPI baseline & manual fallback BC/DR runbook",
    ],
    slaDays: 5,
    isoRef: "Cl. 7.2, 7.3, 8.1, 9.1",
    linkedFindings: ["FND-2026-AI-05", "FND-2026-AI-06"],
    gateStatus: "NOT_OPERATIONAL",
  },
];
