export interface IsAuditScopeArea {
  code: string;
  title: string;
  description: string;
}

export interface IsAuditFindingSeed {
  no: number;
  findingCode: string;
  title: string;
  findingStatement: string;
  criteria: string;
  scopeAreaCode: string;
  iso42001Clauses: string[];
  nbeRequirements: string[];
  iso27001Refs: string[];
  linkedControlRefs: string[];
  mappingCategory: "GOVERNANCE_POLICY" | "DATA_THIRD_PARTY" | "RISK_AWARENESS";
  threat: string;
  vulnerability: string;
  impact: string;
  severity: "HIGH" | "MEDIUM";
  recommendation: string;
  owner: string;
  rootCause: string;
  dueDate: string;
  managementResponse: string;
  actionPlan: string;
}

export type ObjectivePillar = "GOVERNANCE" | "COMPLIANCE" | "AWARENESS" | "READINESS";

export interface IsAuditObjectiveTarget {
  id: string;
  pillar: ObjectivePillar;
  pillarLabel: string;
  targetArea: string;
  statement: string;
  benchmarkRef: string;
  linkedControlRefs: string[];
  expectedOutcome: string;
}

export interface IsAuditChecklistItemSeed {
  itemRef: string;
  question: string;
  expectedEvidence: string;
  result: "PASS" | "FAIL" | "N/A" | "PENDING";
  auditorComment: string;
}

export const AI_IS_AUDIT_DOSSIER = {
  assessmentCode: "AUD-2026-IS-AI",
  title: "AI Usage, Awareness and Readiness IS Audit Assessment Control",
  subtitle: "Preliminary IS Audit Report · Approved 2026/2027 Financial Year Internal Audit Plan",
  auditTeam: "IS Audit Team · Internal Audit Department",
  methodology: "Risk-Based Internal Audit (RBIA)",
  assessmentPeriod: "November – December 2026",
  auditeeUnits: "IS Security Division, Information Technology & Responsible Units",
  standards: [
    "ISO/IEC 42001:2023 (Artificial Intelligence Management System)",
    "ISO/IEC 27001 & ISO/IEC 27002",
    "National Bank of Ethiopia (NBE) InfoSec, Data Protection & IT Risk Requirements",
    "Applicable Bank Internal Policies & Procedures",
  ],
  sectionOverview: {
    executiveBackground: [
      "Commissioned under the approved 2026/2027 Financial Year Internal Audit Plan and executed in November–December 2026, this IS Audit Assessment evaluates whether the Bank’s AI governance, internal policies, employee awareness, and control arrangements support secure and responsible AI adoption.",
      "With rapid financial-sector uptake of publicly available and enterprise AI tools, unmanaged adoption exposes the Bank to unauthorized disclosure of confidential customer and banking information, unverified AI-generated outputs, third-party data retention risks, and NBE regulatory compliance gaps.",
    ],
    methodologySummary: [
      "Conducted using a Risk-Based Internal Audit (RBIA) methodology combining policy & framework inspection, walkthroughs with IS Security Division and IT units, review of AI application tracking and vendor control evidence, and employee awareness assessment analysis.",
      "Control readiness was benchmarked against ISO/IEC 42001:2023 (Artificial Intelligence Management System), ISO/IEC 27001, ISO/IEC 27002, applicable Bank internal policies, and National Bank of Ethiopia (NBE) information security, data protection, and IT risk requirements.",
    ],
    scopeHighlights: [
      {
        pillar: "Governance & Policy Control",
        areas: "AI-01, AI-02, AI-03",
        summary:
          "AI governance framework, assigned oversight accountability, centralized AI inventory & usage monitoring, acceptable-use policy, and formal application approval gates.",
      },
      {
        pillar: "Employee Awareness & Oversight",
        areas: "AI-04, AI-08",
        summary:
          "Staff awareness training on responsible AI usage and hallucination/cyber risks, output verification practices, and human-in-the-loop accountability.",
      },
      {
        pillar: "Compliance, Security & Vendor Risk",
        areas: "AI-05, AI-06, AI-07, AI-11",
        summary:
          "Confidential banking and customer data protection against public AI uploads, third-party AI provider privacy/audit clauses, AI risk methodology, and NBE/ISO alignment.",
      },
      {
        pillar: "Adoption Readiness & Continuity",
        areas: "AI-09, AI-10, AI-12",
        summary:
          "Business process AI readiness evaluation, post-implementation performance monitoring, fallback business continuity arrangements, and emerging readiness gaps.",
      },
    ],
  },
  introduction: [
    "An AI Usage, Awareness and Readiness Assessment was conducted by the IS Audit Team of the Internal Audit Department as part of the approved 2026/2027 Financial Year Internal Audit Plan, using a Risk-Based Internal Audit (RBIA) methodology. The assessment evaluated the adequacy and readiness of the Bank’s governance, policies, procedures, and control arrangements for the responsible and secure use of Artificial Intelligence (AI) technologies. It also assessed the level of employee awareness regarding AI usage, associated risks, and the protection of the Bank’s information assets that was conducted during November, 2026.",
    "The assessment covered the Bank’s existing and potential use of AI technologies, including publicly available AI platforms and future AI-based solutions. It examined key control areas, including AI governance and oversight, roles and responsibilities, AI application inventory, acceptable-use requirements, application review and approval, employee awareness and training, confidentiality and data protection, third-party AI service provider risks, AI-specific risk assessment, human oversight, and accountability. Furthermore, the assessment considered the Bank’s readiness for AI adoption, post-implementation monitoring, and business continuity arrangements relating to AI systems.",
    "The assessment was performed considering the increasing use of AI technologies in the financial sector and the associated information security, operational, privacy, ethical, legal, and regulatory risks. It considered relevant requirements and guidance under ISO/IEC 42001:2023 (Artificial Intelligence Management System), ISO/IEC 27001, ISO/IEC 27002, applicable Bank internal policies and procedures, and relevant National Bank of Ethiopia (NBE) requirements relating to information security, data protection, and IT risk management.",
    "Effective governance and responsible use of AI are essential to prevent unauthorized disclosure of confidential banking and customer information, inaccurate or misleading AI-generated outputs, inappropriate reliance on AI-assisted decisions, third-party security and privacy risks, and other emerging threats. Accordingly, the assessment provides recommendations to strengthen the Bank’s AI governance framework, establish clear accountability, improve employee awareness, implement appropriate usage and approval controls, enhance AI-related risk management, and ensure the secure, responsible, and controlled adoption of AI technologies.",
  ],
  objectiveIntro:
    "The objective of this IS Audit Assessment is to evaluate the adequacy and status of the Bank’s governance, policies, procedures, and control arrangements relating to the use of Artificial Intelligence (AI) technologies, employee awareness, and organizational readiness for secure use and responsible AI adoption. The assessment aims to identify gaps in AI governance, usage controls, information protection, risk management, and employee awareness, and ensure the Bank’s readiness to manage AI-related risks in line with applicable regulatory requirements, internal policies, and relevant standards.",
  objectives: [
    "Assess the status and adequacy of the Bank’s AI governance framework, including oversight arrangements and setting clearly defined roles and responsibilities.",
    "Assess the extent of AI usage within the Bank and the mechanisms for identifying, documenting, governing, and monitoring AI applications and related risks.",
    "Determine whether appropriate policies and procedures are established to regulate AI usage and control as well as review and approval of AI applications.",
    "Assess employee awareness and understanding for responsible AI usage, associated risks, and verification of AI-generated information.",
    "Evaluate the adequacy of controls for protecting confidential banking information, customer data, and other sensitive information when using AI platforms.",
    "Assess AI-related risk management arrangements and the security as well as privacy considerations for third-party AI service providers.",
    "Evaluate arrangements for human oversight, accountability, and validation of AI-generated outputs and AI-assisted decisions.",
    "Assess the Bank’s readiness for AI adoption, including post-implementation monitoring and business continuity arrangements.",
    "Evaluate alignment of the Bank’s IS with applicable NBE requirements, Bank policies and procedures, ISO/IEC 42001:2023, ISO/IEC 27001, ISO/IEC 27002, and other relevant standards.",
    "Provide recommendations to strengthen AI governance, employee awareness, information protection, risk management, and organizational readiness for responsible AI adoption.",
    "Ensure all other requirements and preparations were made related to AI risks on the Bank’s resources and processes.",
  ],
  objectiveTargets: [
    {
      id: "OBJ-01",
      pillar: "GOVERNANCE",
      pillarLabel: "Governance",
      targetArea: "AI Governance Framework & Accountability",
      statement:
        "Assess the status and adequacy of the Bank’s AI governance framework, including oversight arrangements and setting clearly defined roles and responsibilities.",
      benchmarkRef: "ISO/IEC 42001:2023 Cl. 5.2, 5.3 · Annex A.2.2, A.3.2, A.5",
      linkedControlRefs: ["AI-CTL-01", "AI-CTL-02", "AI-CTL-13"],
      expectedOutcome:
        "Board-approved AI governance framework, clear reporting lines, and formally assigned RACI accountability across IT, IS Security, Risk, Compliance & Business Units.",
    },
    {
      id: "OBJ-02",
      pillar: "GOVERNANCE",
      pillarLabel: "Governance",
      targetArea: "AI Application Inventory & Monitoring",
      statement:
        "Assess the extent of AI usage within the Bank and the mechanisms for identifying, documenting, governing, and monitoring AI applications and related risks.",
      benchmarkRef: "ISO/IEC 42001:2023 Cl. 7.5 · Annex A.4.2, A.4.4",
      linkedControlRefs: ["AI-CTL-03"],
      expectedOutcome:
        "Centralized inventory of approved and public AI tools used by staff, backed by periodic usage discovery and designated inventory ownership.",
    },
    {
      id: "OBJ-03",
      pillar: "GOVERNANCE",
      pillarLabel: "Governance",
      targetArea: "Acceptable-Use Policy & Pre-Use Approval",
      statement:
        "Determine whether appropriate policies and procedures are established to regulate AI usage and control as well as review and approval of AI applications.",
      benchmarkRef: "ISO/IEC 42001:2023 Cl. 5.2, 8.1 · Annex A.9",
      linkedControlRefs: ["AI-CTL-04", "AI-CTL-05"],
      expectedOutcome:
        "Approved AI acceptable-use policy (permitted/restricted/prohibited activities) and mandatory security/privacy/compliance review gate prior to adoption.",
    },
    {
      id: "OBJ-04",
      pillar: "AWARENESS",
      pillarLabel: "Employee Awareness",
      targetArea: "Responsible AI Awareness & Output Verification",
      statement:
        "Assess employee awareness and understanding for responsible AI usage, associated risks, and verification of AI-generated information.",
      benchmarkRef: "ISO/IEC 42001:2023 Cl. 7.2, 7.3 · Annex A.9",
      linkedControlRefs: ["AI-CTL-06"],
      expectedOutcome:
        "Structured bank-wide AI awareness training, staff guidance on hallucination/misinformation and cyber risks, and mandatory validation before official use.",
    },
    {
      id: "OBJ-05",
      pillar: "COMPLIANCE",
      pillarLabel: "Compliance",
      targetArea: "Confidential Data & Customer Privacy Safeguards",
      statement:
        "Evaluate the adequacy of controls for protecting confidential banking information, customer data, and other sensitive information when using AI platforms.",
      benchmarkRef: "ISO/IEC 42001:2023 Cl. 6.1.3, 8.1 · Annex A.7 · NBE Data Protection",
      linkedControlRefs: ["AI-CTL-07"],
      expectedOutcome:
        "Explicit prohibition and DLP/proxy controls blocking confidential data, customer records, and credentials from unauthorized public AI tools, plus anonymization guidance.",
    },
    {
      id: "OBJ-06",
      pillar: "COMPLIANCE",
      pillarLabel: "Compliance",
      targetArea: "AI Risk Methodology & Third-Party Provider Clauses",
      statement:
        "Assess AI-related risk management arrangements and the security as well as privacy considerations for third-party AI service providers.",
      benchmarkRef: "ISO/IEC 42001:2023 Cl. 6.1.2, 8.2 · Annex A.10",
      linkedControlRefs: ["AI-CTL-08", "AI-CTL-09"],
      expectedOutcome:
        "Documented AI-specific risk assessment methodology and enforceable vendor clauses covering data ownership, retention, confidentiality, privacy, and audit rights.",
    },
    {
      id: "OBJ-07",
      pillar: "AWARENESS",
      pillarLabel: "Employee Awareness",
      targetArea: "Human Oversight & Decision Accountability",
      statement:
        "Evaluate arrangements for human oversight, accountability, and validation of AI-generated outputs and AI-assisted decisions.",
      benchmarkRef: "ISO/IEC 42001:2023 Annex A.9 · Human-in-the-Loop Controls",
      linkedControlRefs: ["AI-CTL-10"],
      expectedOutcome:
        "Mandatory human review, explainability documentation, and named decision accountability before relying on AI outputs in banking workflows.",
    },
    {
      id: "OBJ-08",
      pillar: "READINESS",
      pillarLabel: "Readiness",
      targetArea: "AI Adoption Readiness, Monitoring & Continuity",
      statement:
        "Assess the Bank’s readiness for AI adoption, including post-implementation monitoring and business continuity arrangements.",
      benchmarkRef: "ISO/IEC 42001:2023 Cl. 4.1, 6.2 · BC/DR Resilience",
      linkedControlRefs: ["AI-CTL-11", "AI-CTL-12"],
      expectedOutcome:
        "Formal assessment of business processes suitable for AI adoption, post-deployment drift/performance monitoring KPIs, and contingency fallback procedures.",
    },
    {
      id: "OBJ-09",
      pillar: "COMPLIANCE",
      pillarLabel: "Compliance",
      targetArea: "NBE Regulatory, Policy & ISO Standards Alignment",
      statement:
        "Evaluate alignment of the Bank’s IS with applicable NBE requirements, Bank policies and procedures, ISO/IEC 42001:2023, ISO/IEC 27001, ISO/IEC 27002, and other relevant standards.",
      benchmarkRef: "NBE InfoSec/IT Risk Directives · ISO/IEC 42001 · ISO/IEC 27001/27002",
      linkedControlRefs: ["AI-CTL-01", "AI-CTL-07", "AI-CTL-08", "AI-CTL-12", "AI-CTL-13"],
      expectedOutcome:
        "Verified compliance mapping ensuring AI controls satisfy NBE regulatory expectations, Bank internal policies, and international IS/AI management standards.",
    },
    {
      id: "OBJ-10",
      pillar: "READINESS",
      pillarLabel: "Readiness",
      targetArea: "Actionable Governance & Awareness Recommendations",
      statement:
        "Provide recommendations to strengthen AI governance, employee awareness, information protection, risk management, and organizational readiness for responsible AI adoption.",
      benchmarkRef: "RBIA Remediation Roadmap · Findings FND-2026-AI-01 to 10",
      linkedControlRefs: ["AI-CTL-01", "AI-CTL-06", "AI-CTL-07", "AI-CTL-09"],
      expectedOutcome:
        "Prioritized CAPA action plan with executive owners and target dates addressing all 10 preliminary High and Medium audit findings.",
    },
    {
      id: "OBJ-11",
      pillar: "READINESS",
      pillarLabel: "Readiness",
      targetArea: "Bank-Wide Resource & Process AI Risk Preparedness",
      statement:
        "Ensure all other requirements and preparations were made related to AI risks on the Bank’s resources and processes.",
      benchmarkRef: "FY 2026/2027 RBIA Plan · Enterprise AI Readiness",
      linkedControlRefs: ["AI-CTL-03", "AI-CTL-09", "AI-CTL-12"],
      expectedOutcome:
        "Assurance that supporting technology infrastructure, operational workflows, and emerging AI risk preparations safeguard Bank resources.",
    },
  ] satisfies IsAuditObjectiveTarget[],
  scopeIntro:
    "The assessment focused on assessing the adequacy and status of the Bank’s governance, policies, procedures, and control arrangements relating to Artificial Intelligence (AI) usage, employee awareness, and organizational readiness for the secure and responsible adoption of AI technologies. The assessment covered AI governance and oversight, AI application usage, employee awareness, information security, data protection, AI-related risk management, and compliance with applicable NBE requirements, Bank policies and procedures, and relevant information security and AI governance standards starting from the Bank’s business operation. The assessment formed part of the approved 2026/2027 Financial Year Internal Audit Plan and covered the available information, documentation, employee assessment responses, and control arrangements relating to AI usage and readiness during the assessment period.",
  scopeAreas: [
    {
      code: "AI-01",
      title: "AI Governance and Oversight",
      description:
        "Status of the Bank’s AI governance framework, AI-related policies, ethical principles, oversight arrangements, and assignment of roles and responsibilities.",
    },
    {
      code: "AI-02",
      title: "AI Application Inventory and Usage Monitoring",
      description:
        "Identification, documentation, and monitoring of AI applications and publicly available AI platforms used by employees for official banking activities.",
    },
    {
      code: "AI-03",
      title: "AI Acceptable-Use Policy and Application Approval",
      description:
        "Availability of requirements governing permitted, restricted, and prohibited AI usage, and procedures for reviewing and approving AI applications before official use.",
    },
    {
      code: "AI-04",
      title: "Employee Awareness and Responsible AI Usage",
      description:
        "Employee awareness, training, and guidance regarding responsible AI usage, associated risks, and verification and validation of AI-generated information.",
    },
    {
      code: "AI-05",
      title: "Information Security and Data Protection",
      description:
        "Controls for protecting confidential banking information, customer data, credentials, and other sensitive information from unauthorized disclosure through public or unauthorized AI platforms.",
    },
    {
      code: "AI-06",
      title: "Third-Party AI Service Provider Management",
      description:
        "Security, confidentiality, privacy, data ownership, information retention, and audit requirements relating to third-party AI service providers.",
    },
    {
      code: "AI-07",
      title: "AI Risk Assessment and Treatment",
      description:
        "Arrangements for identifying, assessing, and addressing information security, operational, privacy, ethical, legal, and other risks associated with AI usage and adoption.",
    },
    {
      code: "AI-08",
      title: "Human Oversight and Accountability",
      description:
        "Requirements for human review, validation, accountability, and explainability of AI-generated outputs and AI-assisted decisions.",
    },
    {
      code: "AI-09",
      title: "AI Adoption Readiness",
      description:
        "Assessment of potential business areas and opportunities for AI adoption in line with the Bank’s operational requirements and risk considerations.",
    },
    {
      code: "AI-10",
      title: "Post-Implementation Monitoring and Business Continuity",
      description:
        "Arrangements for monitoring AI system performance, identifying emerging risks, evaluating effectiveness, and addressing potential service disruptions through continuity and contingency arrangements.",
    },
    {
      code: "AI-11",
      title: "Regulatory and Standards Alignment",
      description:
        "Alignment of the Bank’s AI-related governance and control arrangements with applicable NBE requirements, Bank policies and procedures, ISO/IEC 42001:2023, ISO/IEC 27001, ISO/IEC 27002, and other relevant standards.",
    },
    {
      code: "AI-12",
      title: "Other AI Usage & Readiness Issues",
      description:
        "Other issues relating to AI usage, employee awareness, and organizational readiness identified during the assessment and documented accordingly.",
    },
  ] satisfies IsAuditScopeArea[],
  executiveSummaryIntro: [
    "An AI Usage, Awareness and Readiness Assessment was conducted in November–December 2026 by the IS Audit Team of the Internal Audit Department as part of the approved 2026/2027 Financial Year Internal Audit Plan, utilizing a Risk-Based Internal Audit (RBIA) methodology. The assessment aimed to evaluate the adequacy of the Bank’s AI governance, control arrangements, employee awareness, and organizational readiness for the secure and responsible adoption of Artificial Intelligence (AI) technologies. The assessment covered AI governance and oversight, AI application usage and monitoring, acceptable-use requirements, employee awareness, information security and data protection, third-party AI service provider management, AI risk assessment, human oversight, adoption readiness, and post-implementation monitoring and business continuity. It also considered applicable NBE requirements, Bank policies and procedures, and relevant ISO standards.",
    "The assessment identified gaps in AI governance, assigned responsibilities, application inventory, acceptable-use requirements, employee awareness, information protection, risk management, and readiness arrangements. If not addressed, these gaps may expose the Bank to information disclosure, operational, security, privacy, regulatory, and reputational risks. Accordingly, recommendations have been provided to strengthen AI governance, improve employee awareness, enhance risk management, and support the secure and responsible adoption of AI technologies.",
  ],
  executiveKeyGaps: [
    "The Bank has not fully established and operationalized an AI governance framework.",
    "The Bank has not formally assigned responsibilities for overseeing AI usage, monitoring AI-related risks, and coordinating AI adoption initiatives, resulting in unclear accountability for AI governance.",
    "The Bank has not established a centralized inventory of AI applications or assessed employees' use of publicly available AI tools, limiting its ability to identify and monitor AI usage across the Bank.",
    "The Bank has not established an acceptable-use policy defining permitted, restricted, and prohibited use of publicly available and internally approved AI applications for official banking activities.",
    "The Bank has not established a formal procedure for reviewing, evaluating, and approving AI applications before their use in official banking activities.",
    "The Bank has not established structured AI awareness training and documented guidance covering responsible AI usage, associated risks, and verification of AI-generated information before official use.",
    "The Bank has not established adequate restrictions and employee guidance prohibiting the submission of confidential banking information, customer data, credentials, and internal documents to unauthorized public AI platforms.",
    "The Bank has only partially considered security, confidentiality, data ownership, privacy, and audit requirements for future AI service providers, while adequate information protection controls for approved AI platforms have not been evidenced.",
    "The Bank has not established a documented AI-specific risk assessment methodology for evaluating new or significantly modified AI systems and risks associated with employees' use of public AI platforms.",
    "The Bank has not formally assessed potential business areas where AI technologies could be adopted to improve operational efficiency and service delivery.",
  ],
  acknowledgement:
    "Finally, we would like to appreciate the cooperation and support provided by the concerned IS Security Division and responsible units throughout the assessment process.",
};

export const AI_IS_AUDIT_FINDINGS: IsAuditFindingSeed[] = [
  {
    no: 1,
    findingCode: "FND-2026-AI-01",
    title: "The Bank has not fully established and operationalized an AI governance framework.",
    findingStatement:
      "The Bank has not fully established and operationalized an AI governance framework.",
    criteria:
      "ISO/IEC 42001:2023 Clause 5.2 – AI Policy; Annex A.2.2 – AI Policy: The organization shall document a policy for the development or use of AI systems.",
    scopeAreaCode: "AI-01",
    iso42001Clauses: ["Clause 5.2 (AI Policy)", "Annex A.2.2 (AI Policy)", "Annex A.5 (Impact & Ethical Principles)"],
    nbeRequirements: [
      "NBE Corporate Governance & IT Strategy Oversight Directive",
      "NBE Information Security Governance & Policy Mandate",
    ],
    iso27001Refs: ["ISO/IEC 27001 Cl. 5.2", "ISO/IEC 27002 Control 5.1"],
    linkedControlRefs: ["AI-CTL-01", "AI-CTL-13"],
    mappingCategory: "GOVERNANCE_POLICY",
    threat:
      "Inadequate oversight of AI-related risks and activities; uncontrolled and inconsistent adoption of AI technologies.",
    vulnerability: "Lack of an approved and implemented AI governance framework.",
    impact: "Increased regulatory, operational, reputational, and compliance risks.",
    severity: "HIGH",
    recommendation:
      "Formally approve and implement a comprehensive AI governance framework. Establish mechanisms for periodic review and improvement of the framework.",
    owner: "IS Security Division / CIO",
    rootCause: "Lack of an approved and implemented AI governance framework",
    dueDate: "2027-02-28",
    managementResponse:
      "Draft AI Governance Policy charter initiated with IS Security, Risk Management, and Compliance.",
    actionPlan:
      "Submit comprehensive AI governance framework for Executive Risk Committee and Board approval with annual review cadence.",
  },
  {
    no: 2,
    findingCode: "FND-2026-AI-02",
    title:
      "The Bank has not formally assigned responsibilities for overseeing AI usage, monitoring AI-related risks, and coordinating AI adoption initiatives.",
    findingStatement:
      "The Bank has not formally assigned responsibilities for overseeing AI usage, monitoring AI-related risks, and coordinating AI adoption initiatives, resulting in unclear accountability for AI governance.",
    criteria:
      "ISO/IEC 42001:2023 Clause 5.3 – Roles, Responsibilities and Authorities; Annex A.3.2 – AI Roles and Responsibilities: Roles and responsibilities for AI shall be defined and allocated according to the needs of the organization.",
    scopeAreaCode: "AI-01",
    iso42001Clauses: ["Clause 5.3 (Roles & Authorities)", "Annex A.3.2 (AI Roles & Responsibilities)"],
    nbeRequirements: [
      "NBE IT Governance & Three Lines of Defense Accountability Requirement",
      "NBE Risk Management Committee Oversight Charter",
    ],
    iso27001Refs: ["ISO/IEC 27001 Cl. 5.3", "ISO/IEC 27002 Control 5.2"],
    linkedControlRefs: ["AI-CTL-02"],
    mappingCategory: "GOVERNANCE_POLICY",
    threat:
      "Uncoordinated AI-related activities and inadequate management oversight; delayed identification and management of AI-related risks.",
    vulnerability:
      "Lack of formally assigned AI governance responsibilities and accountability.",
    impact:
      "Unclear accountability for AI-related decisions and ineffective coordination and management of AI risks.",
    severity: "HIGH",
    recommendation:
      "Formally assign AI governance roles and responsibilities to relevant departments. Define accountability, reporting lines, and oversight responsibilities. Establish coordination mechanisms among IT, Information Security, Risk Management, Compliance, and business units.",
    owner: "Executive Management / CIO",
    rootCause: "Lack of formally assigned AI governance responsibilities and accountability",
    dueDate: "2027-02-28",
    managementResponse:
      "RACI matrix under preparation across IT, Information Security, Enterprise Risk, Compliance, and business functions.",
    actionPlan:
      "Publish formal AI Governance RACI, oversight reporting lines, and cross-functional AI steering committee terms of reference.",
  },
  {
    no: 3,
    findingCode: "FND-2026-AI-03",
    title:
      "The Bank has not established a centralized inventory of AI applications or assessed employees' use of publicly available AI tools.",
    findingStatement:
      "The Bank has not established a centralized inventory of AI applications or assessed employees' use of publicly available AI tools, limiting its ability to identify and monitor AI usage across the Bank.",
    criteria:
      "ISO/IEC 42001:2023 Annex A.4.2 – Resource Documentation; A.4.4 – Tooling Resources; Clause 7.5 – Documented Information: The organization shall identify and document relevant resources required for the activities at given AI system life cycle stages and other AI-related activities relevant for the organization.",
    scopeAreaCode: "AI-02",
    iso42001Clauses: ["Clause 7.5 (Documented Information)", "Annex A.4.2 (Resource Documentation)", "Annex A.4.4 (Tooling Resources)"],
    nbeRequirements: [
      "NBE IT Asset Inventory & Shadow IT Monitoring Requirement",
      "NBE Technology Risk Register & Application Control Standard",
    ],
    iso27001Refs: ["ISO/IEC 27002 Control 5.9 (Inventory of Information & Assets)"],
    linkedControlRefs: ["AI-CTL-03"],
    mappingCategory: "GOVERNANCE_POLICY",
    threat:
      "Unauthorized or uncontrolled use of AI applications, and exposure to unassessed AI-related security and privacy risks.",
    vulnerability: "Lack of mechanisms to identify and monitor employee AI usage.",
    impact:
      "Unauthorized disclosure of sensitive information, and limited visibility and control over AI applications used across the Bank.",
    severity: "HIGH",
    recommendation:
      "Establish and maintain a centralized inventory of approved and identified AI applications. Periodically assess and monitor employee usage of publicly available AI platforms. Assign responsibility for maintaining and updating the inventory.",
    owner: "IS Security Division / IT Architecture",
    rootCause: "Lack of mechanisms to identify and monitor employee AI usage",
    dueDate: "2027-02-15",
    managementResponse:
      "IS Security is initiating a baseline discovery survey and web-proxy telemetry review of public AI platforms.",
    actionPlan:
      "Deploy a centralized AI Application & Tooling Register and assign quarterly attestation ownership to IT Architecture.",
  },
  {
    no: 4,
    findingCode: "FND-2026-AI-04",
    title:
      "The Bank has not established an acceptable-use policy defining permitted, restricted, and prohibited AI use.",
    findingStatement:
      "The Bank has not established an acceptable-use policy defining permitted, restricted, and prohibited use of publicly available and internally approved AI applications for official banking activities.",
    criteria: "ISO/IEC 42001:2023 Clause 5.2 – AI Policy; Annex A.9 – Use of AI Systems.",
    scopeAreaCode: "AI-03",
    iso42001Clauses: ["Clause 5.2 (AI Policy)", "Annex A.9 (Use of AI Systems)"],
    nbeRequirements: [
      "NBE Acceptable Use of Bank IT & Digital Platforms Directive",
      "NBE Operational Conduct & Information Handling Policy Mandate",
    ],
    iso27001Refs: ["ISO/IEC 27002 Control 5.10 (Acceptable Use of Assets)"],
    linkedControlRefs: ["AI-CTL-04"],
    mappingCategory: "GOVERNANCE_POLICY",
    threat:
      "Inappropriate or unauthorized use of AI applications by employees, and misuse of AI technologies in official banking activities.",
    vulnerability:
      "Lack of documented acceptable-use requirements, and absence of clearly defined permitted, restricted, and prohibited AI activities.",
    impact:
      "Inconsistent employee practices and increased information security, privacy, compliance, and operational risks.",
    severity: "HIGH",
    recommendation:
      "Develop and approve an AI acceptable-use policy. Clearly define permitted, restricted, and prohibited AI activities. Communicate the policy to all employees and periodically review its implementation.",
    owner: "IS Security Division / Compliance",
    rootCause: "Lack of documented acceptable-use requirements for AI technologies",
    dueDate: "2027-02-15",
    managementResponse:
      "Draft AI Acceptable-Use Standard being aligned with the Bank’s Information Security Acceptable-Use Policy.",
    actionPlan:
      "Approve AI Acceptable-Use Policy defining permitted/restricted/prohibited activities and distribute bank-wide with sign-off.",
  },
  {
    no: 5,
    findingCode: "FND-2026-AI-05",
    title:
      "The Bank has not established a formal procedure for reviewing, evaluating, and approving AI applications before official use.",
    findingStatement:
      "The Bank has not established a formal procedure for reviewing, evaluating, and approving AI applications before their use in official banking activities.",
    criteria:
      "ISO/IEC 42001:2023 Clause 8.1 – Operational Planning and Control; Clause 6.1.3 – AI Risk Treatment; Annex A.9 – Use of AI Systems.",
    scopeAreaCode: "AI-03",
    iso42001Clauses: ["Clause 8.1 (Operational Control)", "Clause 6.1.3 (Risk Treatment)", "Annex A.9 (Use of AI Systems)"],
    nbeRequirements: [
      "NBE New Technology, Product & Change Approval Directive",
      "NBE Pre-Implementation Security & Compliance Sign-Off Requirement",
    ],
    iso27001Refs: ["ISO/IEC 27002 Control 8.32 (Change Management)", "Control 5.8"],
    linkedControlRefs: ["AI-CTL-05"],
    mappingCategory: "GOVERNANCE_POLICY",
    threat:
      "Adoption of insecure, unreliable, or unsuitable AI applications, and introduction of applications that may expose the Bank to security and privacy risks.",
    vulnerability:
      "Lack of a formal AI application assessment and approval procedure, and absence of documented authorization requirements before official use.",
    impact:
      "Increased exposure to security vulnerabilities and data leakage, and use of AI applications that do not meet the Bank's requirements.",
    severity: "HIGH",
    recommendation:
      "Establish a formal AI application review and approval procedure. Require security, privacy, operational, and compliance assessments before approving AI applications.",
    owner: "IT Change & Architecture Board / IS Security",
    rootCause: "Lack of a formal AI application assessment and approval procedure",
    dueDate: "2027-03-15",
    managementResponse:
      "Proposed AI onboarding gate is being added to the IT Architecture & Security Review Board intake workflow.",
    actionPlan:
      "Operationalize pre-approval checklist covering InfoSec, Data Privacy, Legal/Compliance, and Operational validation.",
  },
  {
    no: 6,
    findingCode: "FND-2026-AI-06",
    title:
      "The Bank has not established structured AI awareness training and documented guidance on responsible AI usage.",
    findingStatement:
      "The Bank has not established structured AI awareness training and documented guidance covering responsible AI usage, associated risks, and verification of AI-generated information before official use.",
    criteria:
      "ISO/IEC 42001:2023 Clause 7.2 – Competence; Clause 7.3 – Awareness; Annex A.9 – Use of AI Systems.",
    scopeAreaCode: "AI-04",
    iso42001Clauses: ["Clause 7.2 (Competence)", "Clause 7.3 (Awareness)", "Annex A.9 (Use of AI Systems)"],
    nbeRequirements: [
      "NBE Cyber Security Awareness & Staff Capacity Building Directive",
      "NBE Fraud Prevention & Emerging Social-Engineering Training Mandate",
    ],
    iso27001Refs: ["ISO/IEC 27001 Cl. 7.2 & 7.3", "ISO/IEC 27002 Control 6.3"],
    linkedControlRefs: ["AI-CTL-06", "AI-CTL-10"],
    mappingCategory: "RISK_AWARENESS",
    threat:
      "Employee reliance on inaccurate or misleading AI-generated information, unintentional misuse of AI applications, and exposure to AI-enabled cyber threats.",
    vulnerability: "Lack of structured AI awareness and responsible-use training.",
    impact:
      "Incorrect business decisions and operational errors, increased susceptibility to AI-related fraud and security incidents, and potential reputational and financial losses.",
    severity: "HIGH",
    recommendation:
      "Develop and implement periodic AI awareness and responsible-use training. Educate employees about AI-related risks, including inaccurate outputs, misinformation, and cyber threats.",
    owner: "Human Resources / IS Security Division",
    rootCause: "Lack of structured AI awareness and responsible-use training",
    dueDate: "2027-03-15",
    managementResponse:
      "IS Security and HR Learning & Development are incorporating an AI safety module into mandatory InfoSec awareness training.",
    actionPlan:
      "Launch mandatory employee AI awareness campaign covering hallucinations, output verification, phishing/deepfake risks, and safe prompting.",
  },
  {
    no: 7,
    findingCode: "FND-2026-AI-07",
    title:
      "Adequate restrictions and guidance prohibiting submission of confidential bank/customer data to unauthorized public AI platforms are missing.",
    findingStatement:
      "The Bank has not established adequate restrictions and employee guidance prohibiting the submission of confidential banking information, customer data, credentials, and internal documents to unauthorized public AI platforms.",
    criteria:
      "ISO/IEC 42001:2023 Clause 6.1.3 – AI Risk Treatment; Clause 8.1 – Operational Planning and Control; Annex A.7 – Data for AI Systems.",
    scopeAreaCode: "AI-05",
    iso42001Clauses: ["Clause 6.1.3 (Risk Treatment)", "Clause 8.1 (Operational Control)", "Annex A.7 (Data for AI Systems)"],
    nbeRequirements: [
      "NBE Banking Secrecy & Customer Data Confidentiality Directive",
      "NBE Data Loss Prevention (DLP) & Information Classification Standard",
    ],
    iso27001Refs: ["ISO/IEC 27002 Control 5.12 & 8.12 (Data Leakage Prevention)"],
    linkedControlRefs: ["AI-CTL-07"],
    mappingCategory: "DATA_THIRD_PARTY",
    threat:
      "Unauthorized disclosure or exposure of confidential banking and customer information, and misuse of sensitive information by external AI service providers or unauthorized parties.",
    vulnerability:
      "Absence of documented restrictions on submitting confidential information to unauthorized public AI platforms, and lack of employee guidance on using anonymized or non-sensitive information.",
    impact:
      "Breach of customer confidentiality and data privacy, regulatory and legal consequences, and financial and reputational damage to the Bank.",
    severity: "HIGH",
    recommendation:
      "Establish and communicate restrictions prohibiting submission of confidential banking information, customer data, credentials, and internal documents to unauthorized AI platforms. Provide guidance on anonymization and the use of non-sensitive information.",
    owner: "IS Security Division / Data Protection Officer",
    rootCause:
      "Absence of documented restrictions and DLP guardrails on submitting sensitive data to public AI tools",
    dueDate: "2027-02-15",
    managementResponse:
      "DLP web-egress rule review and immediate staff advisory notice planned with Data Protection Officer.",
    actionPlan:
      "Enforce DLP/proxy controls blocking unauthorized AI uploads, issue prohibition notice, and publish anonymization guidelines.",
  },
  {
    no: 8,
    findingCode: "FND-2026-AI-08",
    title:
      "Third-party AI service provider security, privacy, and audit requirements are only partially considered; controls for approved platforms are not evidenced.",
    findingStatement:
      "The Bank has only partially considered security, confidentiality, data ownership, privacy, and audit requirements for future AI service providers, while adequate information protection controls for approved AI platforms have not been evidenced.",
    criteria:
      "ISO/IEC 42001:2023 Clause 6.1.3 – AI Risk Treatment; Clause 8.1 – Operational Planning and Control; Annex A.10 – Third-Party and Customer Relationships.",
    scopeAreaCode: "AI-06",
    iso42001Clauses: ["Clause 6.1.3 (Risk Treatment)", "Clause 8.1 (Operational Control)", "Annex A.10 (Third-Party Relationships)"],
    nbeRequirements: [
      "NBE Outsourcing & Third-Party IT Service Provider Risk Directive",
      "NBE Right-to-Audit & Cross-Border Data Residency Requirements",
    ],
    iso27001Refs: ["ISO/IEC 27002 Control 5.19–5.22 (Supplier Relationships)"],
    linkedControlRefs: ["AI-CTL-08"],
    mappingCategory: "DATA_THIRD_PARTY",
    threat:
      "Unauthorized access, processing, retention, or disclosure of Bank information by external AI service providers, and third-party security and privacy incidents.",
    vulnerability:
      "Incomplete assessment of third-party AI security and privacy requirements.",
    impact:
      "Exposure of confidential banking and customer information, third-party compliance and contractual risks, and financial and reputational damage.",
    severity: "HIGH",
    recommendation:
      "Establish formal security and privacy assessment requirements for AI service providers. Evaluate data ownership, retention, processing, storage, confidentiality, and audit requirements before engagement. Include appropriate security, privacy, and data protection obligations in service agreements. Periodically assess third-party AI service providers.",
    owner: "Vendor Risk Management / IS Security / Legal",
    rootCause:
      "Incomplete third-party AI due diligence criteria and un-evidenced vendor data protection clauses",
    dueDate: "2027-03-31",
    managementResponse:
      "Third-Party Risk Management is drafting an AI Vendor Security & Privacy Addendum for procurement contracts.",
    actionPlan:
      "Embed mandatory AI data ownership, zero-training retention, and right-to-audit clauses in vendor contracts and conduct periodic reviews.",
  },
  {
    no: 9,
    findingCode: "FND-2026-AI-09",
    title:
      "The Bank has not established a documented AI-specific risk assessment methodology.",
    findingStatement:
      "The Bank has not established a documented AI-specific risk assessment methodology for evaluating new or significantly modified AI systems and risks associated with employees' use of public AI platforms.",
    criteria:
      "ISO/IEC 42001:2023 Clause 6.1.2 – AI Risk Assessment; Clause 6.1.3 – AI Risk Treatment; Clause 8.2 – AI Risk Assessment; Clause 8.3 – AI Risk Treatment.",
    scopeAreaCode: "AI-07",
    iso42001Clauses: ["Clause 6.1.2 (AI Risk Assessment)", "Clause 6.1.3", "Clause 8.2", "Clause 8.3"],
    nbeRequirements: [
      "NBE Risk Management Guidelines — IT & Emerging Technology Risk Assessment",
      "NBE Risk Appetite & Impact Assessment Documentation Mandate",
    ],
    iso27001Refs: ["ISO/IEC 27001 Cl. 6.1.2 & 8.2 (InfoSec Risk Assessment)"],
    linkedControlRefs: ["AI-CTL-09"],
    mappingCategory: "RISK_AWARENESS",
    threat:
      "Unidentified or inadequately managed AI-related risks, and introduction of AI systems with unacceptable operational, security, ethical, or compliance risks.",
    vulnerability:
      "Lack of a documented AI-specific risk assessment methodology and inadequate assessment of risks associated with employee use of public AI applications.",
    impact:
      "Unmanaged AI-related risks, increased likelihood of operational failures, security incidents, and regulatory non-compliance.",
    severity: "HIGH",
    recommendation:
      "Develop and implement an AI-specific risk assessment methodology. Require AI risk assessments before implementing new or significantly modified AI systems. Include technical, ethical, legal, security, privacy, and operational risks in the assessment. Periodically review and update AI risk assessments.",
    owner: "Enterprise Risk Management / IS Security",
    rootCause:
      "Lack of a documented AI-specific risk assessment methodology integrated into ERM",
    dueDate: "2027-03-31",
    managementResponse:
      "Enterprise Risk Management will extend the IT Risk Assessment template with ISO/IEC 42001 Clause 6.1.2 / 8.2 AI criteria.",
    actionPlan:
      "Approve AI Impact & Risk Assessment methodology covering technical, ethical, legal, security, privacy, and operational dimensions.",
  },
  {
    no: 10,
    findingCode: "FND-2026-AI-10",
    title:
      "The Bank has not formally assessed potential business areas where AI technologies could be adopted.",
    findingStatement:
      "The Bank has not formally assessed potential business areas where AI technologies could be adopted to improve operational efficiency and service delivery.",
    criteria:
      "ISO/IEC 42001:2023 Clause 4.1 – Understanding the Organization and Its Context; Clause 6.2 – AI Objectives and Planning to Achieve Them: The organization shall establish AI objectives at relevant functions and levels.",
    scopeAreaCode: "AI-09",
    iso42001Clauses: ["Clause 4.1 (Organizational Context)", "Clause 6.2 (AI Objectives & Planning)"],
    nbeRequirements: [
      "NBE Digital Banking & Financial Innovation Strategic Readiness Guideline",
      "NBE Business Continuity & Operational Resilience Alignment",
    ],
    iso27001Refs: ["ISO/IEC 27001 Cl. 4.1 & 6.2"],
    linkedControlRefs: ["AI-CTL-11", "AI-CTL-12"],
    mappingCategory: "RISK_AWARENESS",
    threat:
      "Failure to identify appropriate AI adoption opportunities and uncoordinated or poorly prioritized AI initiatives.",
    vulnerability:
      "Lack of a formal assessment of business areas suitable for AI adoption.",
    impact:
      "Missed opportunities to improve operational efficiency and service delivery, and inefficient allocation of resources to AI initiatives.",
    severity: "MEDIUM",
    recommendation:
      "Assess business processes and operational areas where AI could provide measurable benefits. Prioritize potential AI initiatives based on business value, feasibility, and associated risks. Align proposed AI initiatives with the Bank's strategic objectives.",
    owner: "Digital Transformation & Strategy / Business Units",
    rootCause: "Lack of a formal assessment of business areas suitable for AI adoption",
    dueDate: "2027-04-30",
    managementResponse:
      "Strategy and Digital Banking units agreed to include AI opportunity screening in the FY 2027/2028 digital roadmap.",
    actionPlan:
      "Conduct structured AI use-case readiness assessment ranked by business value, feasibility, Shariah compliance, and risk appetite.",
  },
];

export const AI_IS_AUDIT_CHECKLIST_ITEMS: IsAuditChecklistItemSeed[] = [
  {
    itemRef: "AI-CTL-01",
    question:
      "AI Governance and Oversight: Has the Bank formally approved, documented, and operationalized a comprehensive AI governance framework aligned with ISO/IEC 42001:2023 Clause 5.2 and Annex A.2.2?",
    expectedEvidence:
      "Board/Committee-approved AI Governance Framework, AI Policy document, and periodic review minutes.",
    result: "FAIL",
    auditorComment:
      "Finding 1: The Bank has not fully established and operationalized an AI governance framework.",
  },
  {
    itemRef: "AI-CTL-02",
    question:
      "Roles, Responsibilities & Accountability: Are AI governance roles, oversight reporting lines, and coordination mechanisms formally assigned across IT, IS Security, Risk, Compliance, and business units (ISO/IEC 42001 Clause 5.3; Annex A.3.2)?",
    expectedEvidence:
      "Approved AI governance RACI matrix, committee charter, and role descriptions.",
    result: "FAIL",
    auditorComment:
      "Finding 2: Responsibilities for overseeing AI usage and coordinating AI initiatives are not formally assigned.",
  },
  {
    itemRef: "AI-CTL-03",
    question:
      "AI Application Inventory & Monitoring: Is a centralized inventory of approved and publicly used AI applications maintained and periodically assessed (ISO/IEC 42001 Annex A.4.2, A.4.4; Clause 7.5)?",
    expectedEvidence:
      "Centralized AI application & tooling register, proxy/SaaS discovery logs, and assigned inventory owner.",
    result: "FAIL",
    auditorComment:
      "Finding 3: No centralized AI application inventory or formal assessment of employees' public AI tool usage exists.",
  },
  {
    itemRef: "AI-CTL-04",
    question:
      "AI Acceptable-Use Policy: Is an approved AI acceptable-use policy in place defining permitted, restricted, and prohibited AI activities for official banking work (ISO/IEC 42001 Clause 5.2; Annex A.9)?",
    expectedEvidence:
      "Approved AI Acceptable-Use Policy, staff communication records, and employee acknowledgement logs.",
    result: "FAIL",
    auditorComment:
      "Finding 4: Acceptable-use policy defining permitted, restricted, and prohibited AI usage has not been established.",
  },
  {
    itemRef: "AI-CTL-05",
    question:
      "AI Application Review & Approval: Is a formal procedure enforced requiring security, privacy, operational, and compliance review before AI applications are approved for official use (ISO/IEC 42001 Clause 8.1, 6.1.3; Annex A.9)?",
    expectedEvidence:
      "AI onboarding & approval SOP, CAB/Security review sign-offs, and authorization register.",
    result: "FAIL",
    auditorComment:
      "Finding 5: Formal procedure for reviewing, evaluating, and approving AI applications prior to official use is missing.",
  },
  {
    itemRef: "AI-CTL-06",
    question:
      "Employee Awareness & Responsible AI Usage: Does the Bank conduct structured AI awareness training and provide guidance on verifying AI-generated outputs and AI-enabled cyber threats (ISO/IEC 42001 Clause 7.2, 7.3; Annex A.9)?",
    expectedEvidence:
      "AI awareness training curriculum, completion metrics, and responsible-use guidance notes.",
    result: "FAIL",
    auditorComment:
      "Finding 6: Structured AI awareness training and documented guidance on verification of AI outputs have not been established.",
  },
  {
    itemRef: "AI-CTL-07",
    question:
      "Information Security & Data Protection: Are documented restrictions, DLP controls, and anonymization guidance enforced to prevent submission of confidential bank/customer data or credentials to unauthorized public AI platforms (ISO/IEC 42001 Annex A.7)?",
    expectedEvidence:
      "DLP/web-gateway restriction rules, employee data-handling prohibitions, and anonymization standard.",
    result: "FAIL",
    auditorComment:
      "Finding 7: Adequate restrictions and guidance prohibiting submission of confidential bank/customer data and credentials to public AI platforms are absent.",
  },
  {
    itemRef: "AI-CTL-08",
    question:
      "Third-Party AI Service Provider Management: Are security, confidentiality, data ownership, retention, privacy, and audit obligations assessed and evidenced in third-party AI service agreements (ISO/IEC 42001 Annex A.10)?",
    expectedEvidence:
      "Vendor AI security/privacy questionnaires, executed AI data protection addenda, and periodic vendor review reports.",
    result: "FAIL",
    auditorComment:
      "Finding 8: Requirements are only partially considered for future providers and information protection controls for approved AI platforms were not evidenced.",
  },
  {
    itemRef: "AI-CTL-09",
    question:
      "AI Risk Assessment & Treatment: Is a documented AI-specific risk assessment methodology applied to new/modified AI systems and public AI platform risks (ISO/IEC 42001 Clause 6.1.2, 6.1.3, 8.2, 8.3)?",
    expectedEvidence:
      "Documented AI risk assessment methodology, completed risk assessment worksheets, and treatment plans.",
    result: "FAIL",
    auditorComment:
      "Finding 9: No documented AI-specific risk assessment methodology has been established.",
  },
  {
    itemRef: "AI-CTL-10",
    question:
      "Human Oversight & Accountability: Are formal human-in-the-loop review, explainability, and validation controls defined for AI-generated outputs and AI-assisted banking decisions?",
    expectedEvidence:
      "Human oversight policy, decision validation logs, and accountability matrix for AI-assisted workflows.",
    result: "N/A",
    auditorComment:
      "No internally developed automated AI decisioning systems are currently deployed in core production; must be mandated prior to adoption.",
  },
  {
    itemRef: "AI-CTL-11",
    question:
      "AI Adoption Readiness: Has the Bank formally evaluated potential business processes and prioritized AI adoption initiatives aligned with strategy and risk appetite (ISO/IEC 42001 Clause 4.1, 6.2)?",
    expectedEvidence:
      "Formal AI business readiness assessment, prioritized use-case pipeline, and strategic AI objectives.",
    result: "FAIL",
    auditorComment:
      "Finding 10: Potential business areas for AI adoption have not yet been formally assessed or prioritized.",
  },
  {
    itemRef: "AI-CTL-12",
    question:
      "Post-Implementation Monitoring, Business Continuity & Regulatory Alignment: Are AI performance monitoring, contingency/fallback arrangements, and NBE/ISO/IEC 27001/27002 alignment controls established?",
    expectedEvidence:
      "AI monitoring KPIs, BC/DR fallback runbooks, and NBE/ISO regulatory mapping evidence.",
    result: "N/A",
    auditorComment:
      "Post-implementation system monitoring and BC testing are pending formal deployment of approved AI systems; foundational governance gaps tracked in AI-CTL-01 through AI-CTL-09.",
  },
  {
    itemRef: "AI-CTL-13",
    question:
      "AI Ethical Principles Documentation: Has the Bank formally documented, approved, and communicated core AI ethical principles—covering fairness, transparency, explainability, non-discrimination, privacy protection, and Shariah/societal alignment—under its AI management system (ISO/IEC 42001:2023 Clause 5.2, Annex A.2.2 & Annex A.5)?",
    expectedEvidence:
      "Approved AI Ethical Principles Charter / Policy addendum, fairness & bias evaluation criteria, transparency/explainability standards, and stakeholder communication records.",
    result: "PENDING",
    auditorComment:
      "ISO/IEC 42001 ethical principles documentation requirement queued for formal verification against the draft AI Governance Charter and Annex A.5 impact assessment criteria.",
  },
];

export const AI_CONTROL_META: Record<
  string,
  { scopeCode: string; scopeLabel: string; isoRef: string; findingCode?: string }
> = {
  "AI-CTL-01": {
    scopeCode: "AI-01",
    scopeLabel: "AI Governance & Oversight",
    isoRef: "ISO/IEC 42001 Cl. 5.2 · Annex A.2.2",
    findingCode: "FND-2026-AI-01",
  },
  "AI-CTL-02": {
    scopeCode: "AI-01",
    scopeLabel: "Roles, Responsibilities & RACI",
    isoRef: "ISO/IEC 42001 Cl. 5.3 · Annex A.3.2",
    findingCode: "FND-2026-AI-02",
  },
  "AI-CTL-03": {
    scopeCode: "AI-02",
    scopeLabel: "AI Application Inventory & Monitoring",
    isoRef: "ISO/IEC 42001 Cl. 7.5 · Annex A.4.2, A.4.4",
    findingCode: "FND-2026-AI-03",
  },
  "AI-CTL-04": {
    scopeCode: "AI-03",
    scopeLabel: "AI Acceptable-Use Policy",
    isoRef: "ISO/IEC 42001 Cl. 5.2 · Annex A.9",
    findingCode: "FND-2026-AI-04",
  },
  "AI-CTL-05": {
    scopeCode: "AI-03",
    scopeLabel: "Pre-Use Review & Approval Gate",
    isoRef: "ISO/IEC 42001 Cl. 8.1, 6.1.3 · Annex A.9",
    findingCode: "FND-2026-AI-05",
  },
  "AI-CTL-06": {
    scopeCode: "AI-04",
    scopeLabel: "Employee Awareness & Verification",
    isoRef: "ISO/IEC 42001 Cl. 7.2, 7.3 · Annex A.9",
    findingCode: "FND-2026-AI-06",
  },
  "AI-CTL-07": {
    scopeCode: "AI-05",
    scopeLabel: "Information Security & Data Protection",
    isoRef: "ISO/IEC 42001 Cl. 6.1.3, 8.1 · Annex A.7 · NBE",
    findingCode: "FND-2026-AI-07",
  },
  "AI-CTL-08": {
    scopeCode: "AI-06",
    scopeLabel: "Third-Party AI Provider Management",
    isoRef: "ISO/IEC 42001 Cl. 6.1.3, 8.1 · Annex A.10",
    findingCode: "FND-2026-AI-08",
  },
  "AI-CTL-09": {
    scopeCode: "AI-07",
    scopeLabel: "AI Risk Assessment & Treatment",
    isoRef: "ISO/IEC 42001 Cl. 6.1.2, 8.2, 8.3",
    findingCode: "FND-2026-AI-09",
  },
  "AI-CTL-10": {
    scopeCode: "AI-08",
    scopeLabel: "Human Oversight & Accountability",
    isoRef: "ISO/IEC 42001 Annex A.9 · Human-in-the-Loop",
  },
  "AI-CTL-11": {
    scopeCode: "AI-09",
    scopeLabel: "AI Adoption Readiness",
    isoRef: "ISO/IEC 42001 Cl. 4.1, 6.2",
    findingCode: "FND-2026-AI-10",
  },
  "AI-CTL-12": {
    scopeCode: "AI-10 / AI-11",
    scopeLabel: "Monitoring, Continuity & NBE/ISO Alignment",
    isoRef: "NBE Directives · ISO/IEC 27001/27002 · ISO/IEC 42001",
  },
  "AI-CTL-13": {
    scopeCode: "AI-01",
    scopeLabel: "AI Ethical Principles Documentation",
    isoRef: "ISO/IEC 42001:2023 Cl. 5.2 · Annex A.2.2, A.5",
    findingCode: "FND-2026-AI-01",
  },
};

