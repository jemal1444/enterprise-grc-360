export type UniverseTier = "CRITICAL" | "HIGH/CRITICAL" | "HIGH" | "MEDIUM/HIGH" | "MEDIUM";

export type UniverseCategoryGroup =
  | "CORE_PAYMENTS"
  | "CYBER_ACCESS_SOC"
  | "APPS_CHANGE_INFRA"
  | "CORP_GOV_IFB";

export interface IsAuditUniverseDomainSeed {
  code: string;
  number: number;
  name: string;
  categoryGroup: UniverseCategoryGroup;
  categoryLabel: string;
  coverage: string;
  tier: UniverseTier;
  cycle: string;
  defaultOwner: string;
  inherentScore: number;
  auditTasks: string[];
  auditTests?: { test: string; objective: string }[];
  specialNote?: string;
}

export interface RiskScoringFactorSeed {
  key: string;
  label: string;
  weightPct: number;
  weight: number;
  assessment: string;
}

export interface AnnualPlanItemSeed {
  auditCode: string;
  quarter: "Q1" | "Q2" | "Q3" | "Q4";
  engagement: string;
  tier: "CRITICAL" | "HIGH" | "MEDIUM/HIGH";
  scope: string;
  auditee: string;
  auditType: string;
  startDate: string;
  endDate: string;
  objectives: string;
  auditProgram: string;
}

export interface SampleAuditProgramSeed {
  id: string;
  code: string;
  title: string;
  domainRef: string;
  summary: string;
  rows: { test: string; procedure: string; evidence: string }[];
}

export const IS_AUDIT_FRAMEWORK_META = {
  header: "INTERNAL IS AUDIT | AUDIT UNIVERSE & RISK-BASED PLAN",
  title: "Comprehensive Audit Universe, Risk-Based Annual Plan & Audit Programs",
  institution: "Islamic Financial Banking Institution | 2026/2027",
  pillars:
    "CBS • Digital Banking • Payment Integrations • Cybersecurity • IT Operations • Governance • Resilience",
  documentControl: [
    { label: "Status", value: "Draft for Internal Audit management customization and authorized approval" },
    { label: "Planning horizon", value: "2026/2027; illustrative dates" },
    {
      label: "Purpose",
      value: "Universe, risk scoring, audit plan, programs, evidence, findings, CAPA, follow-up and reporting",
    },
    {
      label: "Independence",
      value: "Internal Audit provides independent assurance; management owns controls and remediation",
    },
  ],
  executiveSummary:
    "This framework provides a comprehensive risk-based Internal IS Audit program for an Islamic financial banking institution operating CBS, digital channels, third-party bank/MFI/payment integrations, in-house systems, corporate IT, infrastructure, security operations and regulatory obligations. Focus areas include transaction integrity, confidentiality, availability, resilience, governance, compliance and control effectiveness.",
  executiveHighlights: [
    "Prioritize CBS and financial interfaces, privileged access/SoD, production changes, vulnerabilities, incident response, DR and regulatory remediation.",
    "Use risk-based audit entities, repeatable test programs, evidence standards, finding ratings, corrective action plans and independent verification.",
    "Preserve Internal Audit independence from IS Security, IT Operations, development and risk/control ownership.",
    "Confirm regulatory and framework applicability with Compliance/Legal; this is a planning template, not legal advice.",
  ],
  mandatePrinciples: [
    "Evaluate control design and operating effectiveness with sufficient reliable evidence.",
    "Protect banking transaction integrity, customer information, critical services and financial reporting.",
    "Assess governance, technology risk, cybersecurity, compliance, third-party oversight and resilience.",
    "Document root causes and practical actions; independently verify remediation.",
    "Management owns controls, risk treatment, implementation and authorized risk acceptance.",
    "Internal Audit should not operate security tools, administer production, approve management changes or self-verify remediation.",
  ],
};

export const IS_AUDIT_UNIVERSE_36: IsAuditUniverseDomainSeed[] = [
  {
    code: "ISU-01",
    number: 1,
    name: "CBS & Core Banking",
    categoryGroup: "CORE_PAYMENTS",
    categoryLabel: "Core Banking & Payments",
    coverage:
      "Access/roles and SoD; maker-checker; posting/reversal/limits; product parameters; EOD/batch; suspense exceptions; logs; database; vendor access; upgrades; backup/DR",
    tier: "CRITICAL",
    cycle: "Annual / Continuous",
    defaultOwner: "CIO / Head of Core Banking",
    inherentScore: 24,
    auditTasks: [
      "CBS application security and configuration audit",
      "CBS user access, privileged access, RBAC & Segregation of Duties (SoD) review",
      "CBS transaction authorization, maker-checker, posting, reversal & adjustment control review",
      "Customer account creation, modification and closure control review",
      "CBS parameter and product configuration audit (limits, fees, profit rates)",
      "CBS audit trail, transaction log & database security audit",
      "CBS batch processing, End-of-Day (EOD) exceptions & interface reconciliation audit",
      "CBS backup, recovery, disaster recovery, change management, vendor support & release upgrades audit",
    ],
    auditTests: [
      { test: "Privileged access", objective: "Administrative access is approved, restricted and periodically reviewed" },
      { test: "SoD", objective: "Conflicting roles are identified and mitigated" },
      { test: "Transaction authorization", objective: "High-risk financial transactions require appropriate approval" },
      { test: "Audit trails", objective: "Sensitive transactions and administrative changes are traceable" },
      { test: "Parameter changes", objective: "Changes to limits, products, fees and profit parameters are approved" },
      { test: "EOD", objective: "Exceptions, failed batches and unreconciled items are reviewed" },
      { test: "Database access", objective: "Direct database access is restricted and monitored" },
      { test: "Recovery", objective: "Recovery procedures and backups are tested against approved recovery objectives" },
    ],
    specialNote:
      "For an Islamic Financial Bank, include Shariah-related product configuration, contract execution sequence, profit calculation parameters, approved product terms, and related disclosure controls in scope.",
  },
  {
    code: "ISU-02",
    number: 2,
    name: "Third-Party Bank, MFI & Payment Integrations",
    categoryGroup: "CORE_PAYMENTS",
    categoryLabel: "Core Banking & Payments",
    coverage:
      "EthSwitch, Telebirr, Safaricom, banks, MFIs, wallets, aggregators, card/ATM, SWIFT/remittance; API security; reconciliation/settlement; credentials/certificates; exceptions; SLA/incidents/continuity",
    tier: "CRITICAL",
    cycle: "Annual / Continuous",
    defaultOwner: "Head of Payments & Integrations",
    inherentScore: 24,
    auditTasks: [
      "Integration inventory across commercial banks, MFIs, EthSwitch, Telebirr, Safaricom, card/ATM networks, SWIFT, remittance/FX, wallets, fintechs and aggregators",
      "Third-party integration security, API authentication & network segmentation audit",
      "Interface account, service credential, certificate & cryptographic key lifecycle audit",
      "Transaction reconciliation, settlement & failed/duplicate/unmatched exception management audit",
      "Integration change management, SLA/availability, vendor remote support, incident response & recovery testing audit",
      "Third-party risk assessment & contractual security obligation audit",
    ],
    auditTests: [
      { test: "Integration inventory", objective: "All interfaces are registered, owned and risk-classified" },
      { test: "Authentication & Least Privilege", objective: "Each interface uses approved credentials and least-privilege permissions" },
      { test: "Reconciliation & Exceptions", objective: "Transaction totals/statuses reconcile and failed/duplicate/delayed items are tracked" },
      { test: "Certificates & Connectivity", objective: "External connections are segmented; certificate expiry and key custody are controlled" },
      { test: "Vendor Changes & Recovery", objective: "External changes and provider incidents are governed; critical integrations have tested recovery" },
    ],
  },
  {
    code: "ISU-03",
    number: 3,
    name: "Digital Banking & Customer Channels",
    categoryGroup: "CORE_PAYMENTS",
    categoryLabel: "Core Banking & Payments",
    coverage:
      "Mobile/web, USSD, wallets, agency; onboarding; MFA; session security; limits; fraud controls; API/WAF; data privacy; availability; release controls",
    tier: "CRITICAL",
    cycle: "Annual",
    defaultOwner: "Head of Digital Banking",
    inherentScore: 22,
    auditTasks: [
      "Mobile banking, Internet banking, USSD business logic & digital wallet security audits",
      "Customer authentication, MFA, onboarding & identity verification controls review",
      "Transaction limit, approval, fraud prevention & application session management audits",
      "API gateway & WAF configuration, customer data protection, resilience, releases & fraud complaint reviews",
    ],
  },
  {
    code: "ISU-04",
    number: 4,
    name: "In-house Applications & Secure SDLC",
    categoryGroup: "APPS_CHANGE_INFRA",
    categoryLabel: "Apps, Change & Infra",
    coverage:
      "Architecture/threat model; repositories; peer review; SAST/DAST/SCA; CI/CD; secrets; environment segregation; UAT; release; dependency risk; logging; DB migrations",
    tier: "HIGH/CRITICAL",
    cycle: "12–18 Months",
    defaultOwner: "Head of Application Development",
    inherentScore: 20,
    auditTasks: [
      "Secure SDLC governance, source code repository access, pull request & peer code review audit",
      "Application architecture, security design & threat modeling review",
      "SAST, DAST, SCA security testing, vulnerability remediation & open-source dependency risk audit",
      "Dev, Test, UAT and Production segregation, developer privileged access & CI/CD pipeline security audit",
      "Secrets/credentials management, DB migration/schema changes, API security, release approvals & emergency fixes",
    ],
  },
  {
    code: "ISU-05",
    number: 5,
    name: "Change, Release & CAB",
    categoryGroup: "APPS_CHANGE_INFRA",
    categoryLabel: "Apps, Change & Infra",
    coverage:
      "Standard/normal/emergency changes; risk; CAB; approvals; SoD; UAT; deployment; rollback; unauthorized changes; PIR; configuration traceability",
    tier: "HIGH/CRITICAL",
    cycle: "Annual",
    defaultOwner: "IT Change & Release Manager",
    inherentScore: 20,
    auditTasks: [
      "IT change management process & Change Advisory Board (CAB) governance effectiveness audit",
      "Risk-based sampling of standard, normal and emergency production changes across CBS, DB, firewall, API and apps",
      "Change risk assessment, maker-checker approval, requester/implementer/approver SoD & UAT evidence review",
      "Unauthorized change detection, rollback readiness, Post-Implementation Review (PIR) & incident correlation",
    ],
  },
  {
    code: "ISU-06",
    number: 6,
    name: "Patch & Vulnerability Management",
    categoryGroup: "CYBER_ACCESS_SOC",
    categoryLabel: "Cyber, SOC & Access",
    coverage:
      "OS/DB/middleware/app/endpoint/appliance patching; scan coverage; critical SLA; testing; exceptions; EOL; closure validation",
    tier: "CRITICAL",
    cycle: "Annual / Monthly Tracking",
    defaultOwner: "CISO / Head of Infrastructure",
    inherentScore: 22,
    auditTasks: [
      "Enterprise patch governance across Windows, Linux, databases, CBS infrastructure, middleware, endpoints & security appliances",
      "Vulnerability scanning coverage vs CMDB/asset inventory reconciliation",
      "Critical & high vulnerability prioritization, remediation SLA compliance & closure verification rescanning",
      "Risk acceptance/exception expiry governance, unsupported/EOL systems & patch rollback validation",
    ],
  },
  {
    code: "ISU-07",
    number: 7,
    name: "Incident, Problem & Crisis Management",
    categoryGroup: "CYBER_ACCESS_SOC",
    categoryLabel: "Cyber, SOC & Access",
    coverage:
      "Classification/severity; escalation/SLA; evidence; RCA; problem management; recurring incidents; risk/change linkage; notification; lessons learned",
    tier: "HIGH/CRITICAL",
    cycle: "Annual / Monthly Tracking",
    defaultOwner: "ITSM Lead / SOC Manager",
    inherentScore: 20,
    auditTasks: [
      "IT, information security, major incident & cybersecurity incident response SLA and escalation audit",
      "Classification, severity accuracy, forensic evidence preservation & regulatory notification timeliness review",
      "Root Cause Analysis (RCA), problem management for recurring incidents & corrective action closure verification",
      "Incident-to-risk register & incident-to-change correlation audit",
    ],
  },
  {
    code: "ISU-08",
    number: 8,
    name: "Enterprise IT Risk Register & ERM",
    categoryGroup: "CORP_GOV_IFB",
    categoryLabel: "Corporate, Governance & IFB",
    coverage:
      "Completeness; methodology; inherent/residual score; appetite; owners; treatment; acceptance; overdue actions; mapping to assets, controls, incidents and findings",
    tier: "HIGH",
    cycle: "Annual / Quarterly Check",
    defaultOwner: "Enterprise Risk Manager",
    inherentScore: 18,
    auditTasks: [
      "Risk register completeness across CBS, payment integrations, digital channels, infrastructure, SDLC, corporate IT, cyber, vendors & BCP",
      "Inherent/residual risk scoring methodology, risk appetite alignment & accountability review",
      "Risk treatment plans, overdue mitigation tracking, risk acceptance approvals & correlation to assets, controls, incidents & findings",
    ],
  },
  {
    code: "ISU-09",
    number: 9,
    name: "SOC, SIEM & Threat Intelligence",
    categoryGroup: "CYBER_ACCESS_SOC",
    categoryLabel: "Cyber, SOC & Access",
    coverage:
      "SIEM/FortiSIEM/Wazuh; log coverage/retention; detection use cases; triage; intelligence sources; threat-risk mapping; tuning; SLA; hunting governance",
    tier: "HIGH/CRITICAL",
    cycle: "Annual",
    defaultOwner: "Head of SOC / CISO",
    inherentScore: 20,
    auditTasks: [
      "Threat intelligence source reliability, banking threat prioritization, risk mapping & detection use case governance",
      "SOC monitoring & SIEM log source coverage across CBS, switches, DBs and perimeter controls",
      "Correlation rule tuning, alert triage/investigation SLAs, threat hunting governance & detection gap tracking",
    ],
  },
  {
    code: "ISU-10",
    number: 10,
    name: "IAM, PAM, AD & Authentication",
    categoryGroup: "CYBER_ACCESS_SOC",
    categoryLabel: "Cyber, SOC & Access",
    coverage:
      "Joiner/mover/leaver; privileged access; RBAC; SoD; recertification; service/orphan/dormant accounts; MFA; break-glass; vendor/remote access; session review",
    tier: "CRITICAL",
    cycle: "Annual / Quarterly PAM Check",
    defaultOwner: "IAM Lead / CISO",
    inherentScore: 23,
    auditTasks: [
      "Active Directory security, GPOs, joiner/mover/leaver provisioning & timely de-provisioning audit",
      "Privileged Access Management (PAM), break-glass emergency access & privileged session monitoring review",
      "RBAC, Segregation of Duties (SoD), periodic access recertification & MFA enforcement across CBS, DBAs, developers and vendor accounts",
      "Service, dormant, orphaned & third-party integration account governance",
    ],
  },
  {
    code: "ISU-11",
    number: 11,
    name: "Data Centre, Network & Infrastructure",
    categoryGroup: "APPS_CHANGE_INFRA",
    categoryLabel: "Apps, Change & Infra",
    coverage:
      "Physical DC; servers; virtualization; storage; segmentation; firewall; IDS/IPS; VPN/IPsec; DNS/DHCP/NTP; hardening; capacity; lifecycle",
    tier: "HIGH/CRITICAL",
    cycle: "12–18 Months",
    defaultOwner: "Head of IT Infrastructure",
    inherentScore: 19,
    auditTasks: [
      "Data centre physical & environmental security, server virtualization, SAN storage & hardening baseline audit",
      "Network segmentation, firewall, IDS/IPS, DNS/DHCP/NTP security & infrastructure monitoring coverage",
      "Infrastructure capacity, performance, lifecycle & end-of-life (EOL) risk audit",
    ],
  },
  {
    code: "ISU-12",
    number: 12,
    name: "Backup, DR, BCP & Resilience",
    categoryGroup: "APPS_CHANGE_INFRA",
    categoryLabel: "Apps, Change & Infra",
    coverage:
      "Backup scope/retention/encryption/access; restore tests; DR site; RTO/RPO; CBS/channel/interface recovery; BCP; crisis exercises and remediation",
    tier: "CRITICAL",
    cycle: "Annual / Quarterly Evidence",
    defaultOwner: "BCM Lead / Head of Infrastructure",
    inherentScore: 23,
    auditTasks: [
      "Backup coverage, retention, encryption, immutability, SoD & regular restore testing audit",
      "Disaster Recovery (DR) site readiness, CBS/digital banking/third-party integration failover testing",
      "RTO/RPO attainment, Business Continuity Plan (BCP), crisis governance & post-exercise remediation follow-up",
    ],
  },
  {
    code: "ISU-13",
    number: 13,
    name: "Corporate IT Services",
    categoryGroup: "CORP_GOV_IFB",
    categoryLabel: "Corporate, Governance & IFB",
    coverage:
      "Email/collaboration; endpoint; service desk; assets/licensing; file/print; remote support; employee services; SLA/security/continuity",
    tier: "MEDIUM/HIGH",
    cycle: "18–24 Months",
    defaultOwner: "Head of IT Operations",
    inherentScore: 15,
    auditTasks: [
      "Email/Exchange security, anti-phishing, Active Directory GPOs, endpoint management & Kaspersky agent coverage",
      "IT Service Desk ticket lifecycle/SLA, IT asset & license compliance, file permissions & data classification",
      "Collaboration sharing/retention, secure printing, remote IT support session authorization & corporate app controls",
    ],
  },
  {
    code: "ISU-14",
    number: 14,
    name: "Database & Data Protection",
    categoryGroup: "CYBER_ACCESS_SOC",
    categoryLabel: "Cyber, SOC & Access",
    coverage:
      "DBA access; hardening; patching; activity monitoring; encryption; masking; audit trails; retention; replication; backup; identity segregation",
    tier: "HIGH/CRITICAL",
    cycle: "Annual",
    defaultOwner: "Database Lead / DPO",
    inherentScore: 20,
    auditTasks: [
      "Database access control, DBA privilege review, CBS database/application account segregation & activity monitoring",
      "Database hardening, patching, encryption at rest/transit, sensitive data masking & test data governance",
      "Database audit trails, change management, retention/archival, replication & restore verification",
    ],
  },
  {
    code: "ISU-15",
    number: 15,
    name: "NBE & Regulatory Compliance",
    categoryGroup: "CORP_GOV_IFB",
    categoryLabel: "Corporate, Governance & IFB",
    coverage:
      "Obligation inventory/applicability; control mapping; evidence; attestations; reporting; regulatory change; findings and remediation",
    tier: "HIGH/CRITICAL",
    cycle: "Annual",
    defaultOwner: "Chief Compliance Officer",
    inherentScore: 21,
    auditTasks: [
      "NBE IT regulatory & information security compliance assessment across applicable directives and circulars",
      "End-to-end traceability chain audit: NBE Requirement -> Policy -> Control -> Evidence -> Testing -> CAPA -> Verified Closure",
      "Regulatory obligation inventory, attestation accuracy, regulatory reporting controls & prior NBE finding remediation follow-up",
    ],
  },
  {
    code: "ISU-16",
    number: 16,
    name: "Third-Party Risk & Outsourcing",
    categoryGroup: "CORP_GOV_IFB",
    categoryLabel: "Corporate, Governance & IFB",
    coverage:
      "Inventory/criticality; due diligence; contracts/security clauses; SLA; remote access; provider incidents/vulnerabilities; concentration; continuity; exit",
    tier: "HIGH",
    cycle: "12–18 Months",
    defaultOwner: "Vendor Risk Manager",
    inherentScore: 18,
    auditTasks: [
      "Vendor inventory completeness, critical supplier classification, due diligence & outsourcing risk reviews",
      "Contractual security clauses, SLA monitoring, vendor privileged access & external support session monitoring",
      "Provider incident notification, vulnerability oversight, concentration risk, continuity & exit/data destruction controls",
    ],
  },
  {
    code: "ISU-17",
    number: 17,
    name: "Security Architecture & Zero Trust",
    categoryGroup: "CYBER_ACCESS_SOC",
    categoryLabel: "Cyber, SOC & Access",
    coverage:
      "Architecture; network zones; firewall lifecycle; DMZ; WAF/API gateway; VPN; ZTA; NAC; assurance; exceptions and risk acceptance",
    tier: "HIGH/CRITICAL",
    cycle: "12–18 Months",
    defaultOwner: "CISO / Security Architect",
    inherentScore: 20,
    auditTasks: [
      "Enterprise network architecture, zone separation, DMZ design & firewall rule recertification/cleanup audit",
      "VPN/IPsec, API gateway, WAF, IDS/IPS, NAC & remote branch connectivity security",
      "Zero Trust Architecture (ZTA) maturity assessment, network change governance & security exception approvals",
    ],
  },
  {
    code: "ISU-18",
    number: 18,
    name: "Security Tools & Endpoint Protection",
    categoryGroup: "CYBER_ACCESS_SOC",
    categoryLabel: "Cyber, SOC & Access",
    coverage:
      "Endpoint/Kaspersky/KSC; SIEM; WAF; firewall; PAM/IAM; scanners; SOAR; agent coverage; policies/updates; alert response; admin/change controls",
    tier: "HIGH",
    cycle: "12–18 Months",
    defaultOwner: "CISO / SecOps Lead",
    inherentScore: 19,
    auditTasks: [
      "Control design & operating effectiveness review across FortiSIEM, Wazuh, FortiGate, FortiWeb WAF & Kaspersky Security Center",
      "PAM, IAM, vulnerability scanners, Zabbix monitoring & SOAR playbook authorization/coverage reviews",
      "Independent validation of agent coverage, correlation rule integrity, backup configs & admin segregation (Audit does not operate tools)",
    ],
  },
  {
    code: "ISU-19",
    number: 19,
    name: "AI Governance & Emerging Technology",
    categoryGroup: "CORP_GOV_IFB",
    categoryLabel: "Corporate, Governance & IFB",
    coverage:
      "AI inventory; acceptable use; approval; risk assessment; human oversight; data protection; vendor/model terms; training; monitoring; ISO 42001 reference",
    tier: "HIGH",
    cycle: "Annual",
    defaultOwner: "Chief GRC Officer / IS Security",
    inherentScore: 18,
    auditTasks: [
      "AI governance framework, application inventory, acceptable-use policy & formal review/approval gate audit",
      "Employee AI awareness & readiness, confidential data protection against public AI uploads & third-party AI vendor clauses",
      "AI risk assessment, human-in-the-loop oversight, post-deployment monitoring, AI continuity & ISO/IEC 42001 alignment",
    ],
  },
  {
    code: "ISU-20",
    number: 20,
    name: "IFB/Shariah-Related Technology",
    categoryGroup: "CORP_GOV_IFB",
    categoryLabel: "Corporate, Governance & IFB",
    coverage:
      "Product approval traceability; contract/product workflows; profit parameters/disclosures; review evidence; monitoring systems; change and remediation, coordinated with authorized Shariah function",
    tier: "HIGH",
    cycle: "Annual",
    defaultOwner: "Head of Shariah Governance & CIO",
    inherentScore: 19,
    auditTasks: [
      "Islamic banking product configuration, contract sequence enforcement & product fatwa approval traceability audit",
      "Profit calculation parameter controls, disclosure controls & Shariah compliance monitoring system audit",
      "Shariah review audit trails, product change governance & non-compliant income purification/remediation tracking",
    ],
    specialNote:
      "Performed in coordination with the authorized Shariah governance function; Internal IS Audit assesses technology controls and evidence without issuing Shariah rulings.",
  },
  {
    code: "ISU-21",
    number: 21,
    name: "Fraud & Financial Crime Technology",
    categoryGroup: "CORE_PAYMENTS",
    categoryLabel: "Core Banking & Payments",
    coverage:
      "Fraud rules; alert/case workflows; access; evidence; rule changes; interfaces; data quality; reporting; segregation; model/rule governance",
    tier: "HIGH/CRITICAL",
    cycle: "12–18 Months",
    defaultOwner: "Head of Financial Crime / AML",
    inherentScore: 20,
    auditTasks: [
      "Fraud & AML monitoring rule calibration, rule change approvals & model/rule governance audit",
      "Alert triage, case management workflows, SLA compliance & segregation of duties",
      "Data feed completeness, interface reconciliation & regulatory STR/CTR reporting integrity",
    ],
  },
  {
    code: "ISU-22",
    number: 22,
    name: "Data Governance, Privacy & Records",
    categoryGroup: "CORP_GOV_IFB",
    categoryLabel: "Corporate, Governance & IFB",
    coverage:
      "Classification; ownership; lineage; quality; access; privacy/consent where applicable; retention; archival; provider handling; disposal; sensitive-data monitoring",
    tier: "HIGH",
    cycle: "18 Months",
    defaultOwner: "Data Protection Officer",
    inherentScore: 17,
    auditTasks: [
      "Data classification, ownership, lineage, quality & customer privacy/consent controls review",
      "DLP/sensitive-data monitoring, third-party data handling, archival integrity & secure disposal verification",
    ],
  },
  {
    code: "ISU-23",
    number: 23,
    name: "IT Project & Investment Governance",
    categoryGroup: "APPS_CHANGE_INFRA",
    categoryLabel: "Apps, Change & Infra",
    coverage:
      "Business case; project governance; security gates; architecture; procurement; milestones; testing; budget/benefits; post-implementation review",
    tier: "MEDIUM/HIGH",
    cycle: "24 Months",
    defaultOwner: "PMO Director / CIO",
    inherentScore: 15,
    auditTasks: [
      "IT steering committee oversight, business case rigor, security/architecture stage-gates & procurement controls",
      "Milestone tracking, UAT/operational readiness sign-offs & post-implementation benefits review",
    ],
  },
  {
    code: "ISU-24",
    number: 24,
    name: "ITSM, CMDB & Configuration Management",
    categoryGroup: "APPS_CHANGE_INFRA",
    categoryLabel: "Apps, Change & Infra",
    coverage:
      "Service catalog; incident/change/problem records; asset/config accuracy; dependency mapping; SLA; request approvals; ticket evidence; CMDB reconciliation",
    tier: "HIGH",
    cycle: "18 Months",
    defaultOwner: "ITSM Manager",
    inherentScore: 17,
    auditTasks: [
      "CMDB completeness, dependency mapping & reconciliation against patch, SIEM and network discovery inventories",
      "Service catalog request approvals, ticket evidence completeness & configuration baseline drift audit",
    ],
  },
  {
    code: "ISU-25",
    number: 25,
    name: "IT Asset, Licensing & Lifecycle",
    categoryGroup: "CORP_GOV_IFB",
    categoryLabel: "Corporate, Governance & IFB",
    coverage:
      "Inventory; ownership; licensing; acquisition; warranty; EOL/EOS; secure disposal; reconciliation; shadow IT",
    tier: "MEDIUM/HIGH",
    cycle: "24 Months",
    defaultOwner: "IT Asset Manager",
    inherentScore: 14,
    auditTasks: [
      "Hardware/software asset register accuracy, ownership, licensing compliance & shadow IT detection",
      "End-of-life/end-of-support (EOL/EOS) tracking, warranty management & certified hardware sanitization/disposal",
    ],
  },
  {
    code: "ISU-26",
    number: 26,
    name: "Physical Security & Environmental Controls",
    categoryGroup: "APPS_CHANGE_INFRA",
    categoryLabel: "Apps, Change & Infra",
    coverage:
      "Critical room access; visitor logs; CCTV governance; power/cooling/fire; environmental alerts; access review; maintenance",
    tier: "HIGH",
    cycle: "18 Months",
    defaultOwner: "Facilities & Data Centre Lead",
    inherentScore: 17,
    auditTasks: [
      "Data centre & server room badge access reviews, visitor escort logs & CCTV retention audit",
      "UPS/generator, precision cooling, fire suppression, environmental alerting & preventive maintenance verification",
    ],
  },
  {
    code: "ISU-27",
    number: 27,
    name: "Internal Audit Governance & Quality",
    categoryGroup: "CORP_GOV_IFB",
    categoryLabel: "Corporate, Governance & IFB",
    coverage:
      "Universe refresh; plan; supervision; workpapers; reporting; independence; ratings; CAPA; escalation; closure verification",
    tier: "HIGH",
    cycle: "Annual QA Review",
    defaultOwner: "Chief Audit Executive",
    inherentScore: 16,
    auditTasks: [
      "Annual IS Audit Universe refresh, risk scoring validation, independence declarations & charter adherence",
      "Workpaper supervisory review, finding rating consistency & CAPA closure verification quality assurance",
    ],
  },
  {
    code: "ISU-28",
    number: 28,
    name: "Security Culture, Awareness & Attestation",
    categoryGroup: "CORP_GOV_IFB",
    categoryLabel: "Corporate, Governance & IFB",
    coverage:
      "Awareness; role training; policy acknowledgment; phishing education; exceptions; speak-up channels and metrics",
    tier: "MEDIUM/HIGH",
    cycle: "24 Months",
    defaultOwner: "CISO / HR Training",
    inherentScore: 15,
    auditTasks: [
      "Role-based cybersecurity & AI awareness training completion, phishing simulation metrics & policy attestations",
      "Security exception tracking & whistleblowing/speak-up channel accessibility audit",
    ],
  },
  {
    code: "ISU-29",
    number: 29,
    name: "Business Process Automation/RPA",
    categoryGroup: "APPS_CHANGE_INFRA",
    categoryLabel: "Apps, Change & Infra",
    coverage:
      "Bot inventory/ownership; bot identities; change control; input/output validation; exception handling; logging; resilience; owner oversight",
    tier: "MEDIUM/HIGH",
    cycle: "24 Months",
    defaultOwner: "Head of Operations Automation",
    inherentScore: 15,
    auditTasks: [
      "RPA bot inventory, named bot credentials/PAM integration & bot change/release controls",
      "Input/output reconciliation, exception queue handling, execution audit logs & fallback business continuity",
    ],
  },
  {
    code: "ISU-30",
    number: 30,
    name: "Open Banking/API Ecosystem",
    categoryGroup: "CORE_PAYMENTS",
    categoryLabel: "Core Banking & Payments",
    coverage:
      "API inventory; consent/data sharing as applicable; authentication; rate limits; input validation; partner onboarding; lifecycle; monitoring; revocation",
    tier: "HIGH/CRITICAL",
    cycle: "Annual",
    defaultOwner: "Head of Open Banking & APIs",
    inherentScore: 20,
    auditTasks: [
      "External & partner API inventory, OAuth2/mTLS authentication, rate limiting, throttling & schema validation audit",
      "Partner onboarding due diligence, customer consent verification, token revocation & API abuse monitoring",
    ],
  },
  {
    code: "ISU-31",
    number: 31,
    name: "Financial Reporting/Data Interfaces",
    categoryGroup: "CORE_PAYMENTS",
    categoryLabel: "Core Banking & Payments",
    coverage:
      "Finance, AML/fraud, analytics and regulatory feeds; completeness/accuracy; reconciliation; access; transformations; lineage; exceptions",
    tier: "HIGH/CRITICAL",
    cycle: "Annual",
    defaultOwner: "CFO / Head of Data Engineering",
    inherentScore: 20,
    auditTasks: [
      "GL, regulatory NBE reporting, AML/fraud & BI ETL pipeline completeness, accuracy & transformation lineage audit",
      "Feed access controls, batch exception handling & automated control totals reconciliation",
    ],
  },
  {
    code: "ISU-32",
    number: 32,
    name: "Cryptographic & Certificate Lifecycle",
    categoryGroup: "CYBER_ACCESS_SOC",
    categoryLabel: "Cyber, SOC & Access",
    coverage:
      "Certificate/key inventory; renewal/expiry; HSM/key custody where used; policy; access segregation; secrets rotation; recovery",
    tier: "HIGH",
    cycle: "12–18 Months",
    defaultOwner: "CISO / PKI Custodian",
    inherentScore: 18,
    auditTasks: [
      "TLS/API certificate & cryptographic key inventory, expiry alerting & zero-downtime renewal controls",
      "HSM key custody, dual-control split knowledge, secrets vault rotation & cryptographic algorithm compliance",
    ],
  },
  {
    code: "ISU-33",
    number: 33,
    name: "Email & Collaboration Security",
    categoryGroup: "CYBER_ACCESS_SOC",
    categoryLabel: "Cyber, SOC & Access",
    coverage:
      "Email gateway; anti-phishing; admin roles; mailbox permissions; retention; external sharing; audit; continuity",
    tier: "HIGH",
    cycle: "18 Months",
    defaultOwner: "Head of Messaging & Collaboration",
    inherentScore: 17,
    auditTasks: [
      "SPF/DKIM/DMARC, secure email gateway anti-phishing rules, privileged admin roles & delegate mailbox permissions",
      "External file sharing restrictions, retention policies, audit logging & continuity backup controls",
    ],
  },
  {
    code: "ISU-34",
    number: 34,
    name: "Branch/ATM/POS & Remote Connectivity",
    categoryGroup: "CORE_PAYMENTS",
    categoryLabel: "Core Banking & Payments",
    coverage:
      "Branch networks, ATM/POS; remote connectivity; hardening; access; monitoring; patching; physical controls; transaction security",
    tier: "HIGH/CRITICAL",
    cycle: "Annual",
    defaultOwner: "Head of Branch & Channel Tech",
    inherentScore: 20,
    auditTasks: [
      "ATM/POS terminal hardening, encryption keys, physical anti-skimming & cash-settlement/cassette reconciliation",
      "Branch LAN/WAN segmentation, encrypted VPN tunnels, local admin restrictions & endpoint telemetry coverage",
    ],
  },
  {
    code: "ISU-35",
    number: 35,
    name: "Capacity, Availability & Performance",
    categoryGroup: "APPS_CHANGE_INFRA",
    categoryLabel: "Apps, Change & Infra",
    coverage:
      "Service SLA/SLO; capacity forecasts; availability metrics; thresholds; incidents; bottlenecks; changes and reporting",
    tier: "MEDIUM/HIGH",
    cycle: "24 Months",
    defaultOwner: "Head of IT Operations",
    inherentScore: 15,
    auditTasks: [
      "CBS, payment switch & digital banking SLA/SLO tracking, peak-load capacity forecasting & threshold alerting",
      "Performance bottleneck remediation & capacity change correlation audit",
    ],
  },
  {
    code: "ISU-36",
    number: 36,
    name: "Records, Legal Hold & Secure Disposal",
    categoryGroup: "CORP_GOV_IFB",
    categoryLabel: "Corporate, Governance & IFB",
    coverage:
      "Retention schedules; legal hold; archival access/integrity; disposal authorization; media sanitization; provider evidence",
    tier: "MEDIUM",
    cycle: "24–36 Months",
    defaultOwner: "Compliance & Records Officer",
    inherentScore: 13,
    auditTasks: [
      "Banking & IT record retention schedule enforcement, legal hold immutability & archival access control review",
      "Authorized disposal workflows, cryptographic erasure/degaussing certificates & third-party destruction attestation",
    ],
  },
];

export const RISK_SCORING_FACTORS: RiskScoringFactorSeed[] = [
  {
    key: "financial",
    label: "Financial / transaction impact",
    weightPct: 20,
    weight: 0.2,
    assessment: "Value/volume, settlement, customer funds, reporting",
  },
  {
    key: "cyber",
    label: "Cybersecurity / data sensitivity",
    weightPct: 20,
    weight: 0.2,
    assessment: "CIA, privileged access, attack surface",
  },
  {
    key: "criticality",
    label: "Service criticality / availability",
    weightPct: 15,
    weight: 0.15,
    assessment: "CBS/payment dependency, outage and recovery",
  },
  {
    key: "regulatory",
    label: "Regulatory / contractual exposure",
    weightPct: 15,
    weight: 0.15,
    assessment: "Applicable obligations and reporting",
  },
  {
    key: "complexity",
    label: "Change / complexity / integration",
    weightPct: 10,
    weight: 0.1,
    assessment: "Complexity, interfaces, changes",
  },
  {
    key: "thirdParty",
    label: "Third-party / concentration",
    weightPct: 10,
    weight: 0.1,
    assessment: "Critical providers, access, concentration/exit",
  },
  {
    key: "prior",
    label: "Prior findings / incidents",
    weightPct: 10,
    weight: 0.1,
    assessment: "Repeat/overdue issues, incidents",
  },
];

export const RISK_BANDS_AND_CYCLES = [
  {
    tier: "Critical",
    band: "4.20 – 5.00",
    cycle: "Annual or more / continuous targeted assurance",
    treatment: "Prioritize; reassess triggers",
    badge: "critical",
  },
  {
    tier: "High",
    band: "3.50 – 4.19",
    cycle: "12–24 months",
    treatment: "Risk/capacity based",
    badge: "high",
  },
  {
    tier: "Medium",
    band: "2.60 – 3.49",
    cycle: "24–36 months",
    treatment: "Rotational/thematic",
    badge: "medium",
  },
  {
    tier: "Low",
    band: "1.00 – 2.59",
    cycle: "3–5 years or combined",
    treatment: "Management assurance/analytics",
    badge: "low",
  },
];

export const ANNUAL_PLAN_2026_2027: AnnualPlanItemSeed[] = [
  {
    auditCode: "ISA-2026-Q1-01",
    quarter: "Q1",
    engagement: "CBS access, transaction integrity/configuration",
    tier: "CRITICAL",
    scope: "Roles/SoD, maker-checker, transactions, parameters, EOD, logs",
    auditee: "CBS, Finance, IS",
    auditType: "IS Audit · Core Systems",
    startDate: "2026-01-12",
    endDate: "2026-02-27",
    objectives: "Verify CBS privileged access, SoD enforcement, transaction maker-checker, product/profit parameters, and EOD reconciliation integrity.",
    auditProgram: "1. User/role & SoD export testing\n2. High-risk transaction & reversal sampling\n3. Fee/profit parameter RFC verification\n4. EOD batch & suspense aging inspection\n5. Direct DB/PAM log review",
  },
  {
    auditCode: "ISA-2026-Q1-02",
    quarter: "Q1",
    engagement: "Third-party payment integration/reconciliation",
    tier: "CRITICAL",
    scope: "EthSwitch, Telebirr, Safaricom, banks/MFIs; security, settlement, exceptions, credentials, SLA",
    auditee: "Integration owners, Finance",
    auditType: "IS Audit · Integrations",
    startDate: "2026-01-20",
    endDate: "2026-03-10",
    objectives: "Assess integration inventory, API authentication/certificates, daily settlement reconciliation, unmatched exception aging, and provider resilience.",
    auditProgram: "1. Interface inventory vs gateway/contracts\n2. Credential & certificate lifecycle testing\n3. Provider-to-settlement-to-CBS reconciliation\n4. Timeout/retry/duplicate failure testing\n5. Vendor change & incident SLA review",
  },
  {
    auditCode: "ISA-2026-Q1-03",
    quarter: "Q1",
    engagement: "Production change management/CAB",
    tier: "HIGH",
    scope: "CBS/app/DB/network/security changes; approvals, UAT, release, rollback, PIR",
    auditee: "Change and technology owners",
    auditType: "IS Audit · ITGC",
    startDate: "2026-02-02",
    endDate: "2026-03-20",
    objectives: "Evaluate CAB governance, risk assessment, SoD across requester/implementer/approver, UAT sign-off, rollback readiness, and PIR closure.",
    auditProgram: "1. Sample standard, normal & emergency changes\n2. Verify business justification, risk & CAB approvals\n3. Validate SoD & UAT evidence\n4. Inspect deployment logs, rollback & PIR\n5. Correlate unauthorized changes & change-caused incidents",
  },
  {
    auditCode: "ISA-2026-Q1-04",
    quarter: "Q1",
    engagement: "AI governance/readiness/awareness",
    tier: "HIGH",
    scope: "Inventory, policies, approval, risk, data, human oversight, vendors, training",
    auditee: "AI sponsor, Risk, HR, Compliance",
    auditType: "IS Audit (RBIA) · Emerging Tech",
    startDate: "2026-02-15",
    endDate: "2026-03-31",
    objectives: "Evaluate AI governance, acceptable-use policy, application inventory, employee awareness, data protection, vendor risk, and ISO/IEC 42001 alignment.",
    auditProgram: "1. AI governance & policy review\n2. AI inventory & public AI tool control testing\n3. Staff AI awareness & DLP safeguard review\n4. Vendor terms, human oversight & continuity checks",
  },
  {
    auditCode: "ISA-2026-Q2-01",
    quarter: "Q2",
    engagement: "Patch and vulnerability management",
    tier: "CRITICAL",
    scope: "Asset/scanner coverage, SLA, exceptions, remediation, EOL",
    auditee: "Infrastructure/app owners",
    auditType: "Cyber & Vulnerability Audit",
    startDate: "2026-04-06",
    endDate: "2026-05-15",
    objectives: "Reconcile CMDB to scanner coverage, validate critical/high patch remediation within SLA, review risk acceptances, and independently verify closures.",
    auditProgram: "1. CMDB vs patch & scanner asset coverage reconciliation\n2. Critical/high vulnerability SLA sampling\n3. Exception/risk acceptance & EOL review\n4. Independent closure rescanning",
  },
  {
    auditCode: "ISA-2026-Q2-02",
    quarter: "Q2",
    engagement: "IAM/PAM/AD privileged access and SoD",
    tier: "CRITICAL",
    scope: "Lifecycle, admin roles, MFA, recertification, service/vendor accounts",
    auditee: "IAM/AD/system owners",
    auditType: "IS Audit · Identity & Access",
    startDate: "2026-04-13",
    endDate: "2026-05-29",
    objectives: "Test joiner/mover/leaver revocation timeliness, PAM session recording, MFA enforcement, periodic recertification, and CBS/payment SoD.",
    auditProgram: "1. JML & termination timeliness sampling\n2. Privileged group, PAM & break-glass audit\n3. Access recertification & cleanup inspection\n4. Service/dormant/vendor account review & SoD matrix",
  },
  {
    auditCode: "ISA-2026-Q2-03",
    quarter: "Q2",
    engagement: "Incident/problem management and SOC",
    tier: "HIGH",
    scope: "Severity, escalation, RCA, detection coverage, evidence, CAPA",
    auditee: "SOC, ITSM",
    auditType: "Cyber & SOC Assurance",
    startDate: "2026-05-04",
    endDate: "2026-06-19",
    objectives: "Evaluate incident triage SLAs, forensic evidence preservation, RCA quality, SIEM/Wazuh detection rule coverage, and regulatory notification.",
    auditProgram: "1. Sample critical/high incident tickets & timelines\n2. Review RCA & recurring problem records\n3. Map critical assets to SIEM log sources & rules\n4. Verify evidence preservation & notification logs",
  },
  {
    auditCode: "ISA-2026-Q2-04",
    quarter: "Q2",
    engagement: "NBE obligations and finding remediation",
    tier: "HIGH",
    scope: "Applicability, mapping, evidence, reporting, prior findings",
    auditee: "Compliance/Risk/control owners",
    auditType: "Regulatory IS Compliance",
    startDate: "2026-05-18",
    endDate: "2026-06-30",
    objectives: "Verify NBE IT/InfoSec directive mapping, supporting compliance evidence, attestation completeness, and closure of prior NBE inspection findings.",
    auditProgram: "1. NBE obligation inventory & applicability check\n2. Control-to-policy-to-evidence traceability test\n3. Supervisory reporting accuracy review\n4. Prior NBE finding closure verification",
  },
  {
    auditCode: "ISA-2026-Q3-01",
    quarter: "Q3",
    engagement: "Secure SDLC/DevSecOps/in-house apps",
    tier: "HIGH",
    scope: "Repo/pipeline, security tests, segregation, secrets, release/dependencies",
    auditee: "Development/DevOps",
    auditType: "Application & DevSecOps Audit",
    startDate: "2026-07-06",
    endDate: "2026-08-21",
    objectives: "Assess environment segregation, repository branch protection, SAST/DAST/SCA gates, secrets management, and commit-to-production traceability.",
    auditProgram: "1. Dev/Test/UAT/Prod segregation & prod access check\n2. Git repo access, PR peer review & branch protection\n3. SAST/DAST/SCA findings & release gate verification\n4. Secrets vault, open-source risk & deployment log trace",
  },
  {
    auditCode: "ISA-2026-Q3-02",
    quarter: "Q3",
    engagement: "Data centre/network/virtualization",
    tier: "HIGH",
    scope: "Hardening, segmentation, firewall, admin, physical controls, lifecycle",
    auditee: "Infrastructure/DC",
    auditType: "Infrastructure & Network Audit",
    startDate: "2026-07-20",
    endDate: "2026-09-04",
    objectives: "Evaluate DC physical/environmental security, hypervisor/server hardening, firewall rule governance, zone segmentation, and EOL hardware risks.",
    auditProgram: "1. Physical DC access & environmental monitoring check\n2. Server & virtualization baseline hardening review\n3. Firewall rule recertification & DMZ segmentation\n4. Network monitoring & EOL hardware review",
  },
  {
    auditCode: "ISA-2026-Q3-03",
    quarter: "Q3",
    engagement: "Backup/DR/BCP recovery",
    tier: "CRITICAL",
    scope: "Restore, RTO/RPO, CBS/channels/interfaces, exercises, CAPA",
    auditee: "BCM/DC/service owners",
    auditType: "Resilience & DR Audit",
    startDate: "2026-08-03",
    endDate: "2026-09-18",
    objectives: "Verify backup immutability/encryption, regular restore integrity, DR site failover results against RTO/RPO, and third-party switch recovery.",
    auditProgram: "1. Backup scope vs critical asset inventory\n2. Encryption, immutability & backup admin SoD\n3. Sample restore logs & integrity validation\n4. DR exercise RTO/RPO & CBS/channel recovery trace",
  },
  {
    auditCode: "ISA-2026-Q3-04",
    quarter: "Q3",
    engagement: "Third-party risk/outsourcing",
    tier: "HIGH",
    scope: "Due diligence, contracts, access, incidents, continuity, exit",
    auditee: "Procurement/Legal/vendor owners",
    auditType: "Third-Party & Vendor Audit",
    startDate: "2026-08-17",
    endDate: "2026-09-30",
    objectives: "Audit vendor criticality tiering, security due diligence, SLA & breach clauses, remote support controls, concentration risk, and exit plans.",
    auditProgram: "1. Vendor register & criticality tier verification\n2. Security due diligence & contract clauses audit\n3. Vendor remote access & SLA monitoring check\n4. Concentration, BCP & exit/data return testing",
  },
  {
    auditCode: "ISA-2026-Q4-01",
    quarter: "Q4",
    engagement: "Digital banking/customer channels/fraud",
    tier: "CRITICAL",
    scope: "Mobile/web/USSD/wallet, MFA, limits, API/WAF, fraud, release",
    auditee: "Digital Banking/business",
    auditType: "Digital & Fraud Tech Audit",
    startDate: "2026-10-05",
    endDate: "2026-11-13",
    objectives: "Assess mobile/web/USSD/wallet security, MFA, onboarding KYC controls, session/API/WAF protections, transaction limits, and fraud rules.",
    auditProgram: "1. Mobile, web, USSD & wallet vulnerability/logic review\n2. MFA, onboarding & session security verification\n3. WAF/API gateway rules & fraud alert workflow check\n4. Channel release controls & fraud incident review",
  },
  {
    auditCode: "ISA-2026-Q4-02",
    quarter: "Q4",
    engagement: "Database security/data protection",
    tier: "HIGH",
    scope: "DBA access, logs, encryption, retention, patch, masking, backup",
    auditee: "DBA/data owners",
    auditType: "Data & Database Security",
    startDate: "2026-10-12",
    endDate: "2026-11-20",
    objectives: "Review DBA privileged access & activity monitoring, DB hardening/patching, encryption, test-data masking, and audit trail immutability.",
    auditProgram: "1. DBA privilege & app/DB account SoD check\n2. Database activity monitoring & audit log review\n3. Encryption, patching & test data masking check\n4. Retention, archival & replication verification",
  },
  {
    auditCode: "ISA-2026-Q4-03",
    quarter: "Q4",
    engagement: "Technology risk register/treatment",
    tier: "HIGH",
    scope: "Completeness, scores, appetite, treatment, acceptance, links",
    auditee: "Risk/technology owners",
    auditType: "IT Risk Governance Audit",
    startDate: "2026-10-26",
    endDate: "2026-12-04",
    objectives: "Evaluate risk register coverage across all banking IT domains, scoring calibration, treatment tracking, and links to incidents/findings.",
    auditProgram: "1. Universe-to-risk register completeness check\n2. Inherent/residual scoring & appetite alignment\n3. Overdue treatment & authorized acceptance check\n4. Incident, vulnerability & finding correlation",
  },
  {
    auditCode: "ISA-2026-Q4-04",
    quarter: "Q4",
    engagement: "Corporate IT/endpoint/asset governance",
    tier: "MEDIUM/HIGH",
    scope: "Email, endpoint, service desk, inventory, licensing, remote support",
    auditee: "IT Operations",
    auditType: "Corporate IT Audit",
    startDate: "2026-11-02",
    endDate: "2026-12-11",
    objectives: "Review Exchange/email security, Kaspersky endpoint agent compliance, IT service desk SLAs, asset/license tracking, and remote support controls.",
    auditProgram: "1. Email anti-phishing & admin role check\n2. Endpoint KSC agent coverage & policy compliance\n3. ITSM ticket approvals & asset reconciliation\n4. Remote IT support MFA & session logging",
  },
  {
    auditCode: "ISA-2026-Q4-05",
    quarter: "Q4",
    engagement: "Prior finding follow-up/repeat themes",
    tier: "CRITICAL",
    scope: "Closure evidence, effectiveness, recurrence, overdue escalation",
    auditee: "Action owners; audit verifier",
    auditType: "CAPA Follow-Up & Verification",
    startDate: "2026-11-16",
    endDate: "2026-12-22",
    objectives: "Independently test and verify closed/submitted CAPAs for sustainable effectiveness, analyze repeat findings, and escalate overdue critical items.",
    auditProgram: "1. Sample closed & submitted CAPA evidence\n2. Re-test control operating effectiveness\n3. Analyze repeat findings & reopen ineffective actions\n4. Report overdue critical/high escalations",
  },
  {
    auditCode: "ISA-2026-Q4-06",
    quarter: "Q4",
    engagement: "Universe refresh/next-year plan",
    tier: "HIGH",
    scope: "Risk, incidents, changes, regulation, stakeholder input",
    auditee: "IS Audit Manager/Head Audit",
    auditType: "Audit Strategy & Planning",
    startDate: "2026-12-01",
    endDate: "2026-12-30",
    objectives: "Refresh the 36-domain IS Audit Universe, recalculate 7-factor weighted risk scores, incorporate triggers, and prepare the 2027/2028 annual plan.",
    auditProgram: "1. Refresh 36-domain entity inventory & owners\n2. Recalculate 7-factor weighted risk scores\n3. Incorporate incidents, changes & NBE circulars\n4. Submit next-year plan for governance approval",
  },
];

export const ENGAGEMENT_LIFECYCLE_STEPS = [
  "Define objective, criteria, scope, period, exclusions and stakeholders.",
  "Assess risks and understand architecture, data flows, dependencies and ownership.",
  "Prepare audit program, evidence request, sampling rationale, workpapers and timeline.",
  "Opening meeting; agree secure evidence exchange and communication.",
  "Walkthroughs and control design assessment; document narratives/matrices.",
  "Test operating effectiveness using risk-based samples and read-only evidence.",
  "Validate exceptions; document criteria, condition, cause, consequence and recommendation.",
  "Agree management response, accountable owner, milestones, target date and closure evidence.",
  "Issue reviewed report preserving independent conclusion.",
  "Track CAPA and independently verify sustainable effectiveness.",
  "Escalate material, overdue and repeat findings under governance.",
];

export const SAMPLE_AUDIT_PROGRAMS: SampleAuditProgramSeed[] = [
  {
    id: "6.1",
    code: "PRG-IS-01",
    title: "6.1 CBS and Transaction Integrity",
    domainRef: "ISU-01 · Critical",
    summary: "Access, Segregation of Duties, maker-checker authorization, parameter governance, EOD batch, and privileged DB/app activity.",
    rows: [
      {
        test: "Access",
        procedure: "Sample active/privileged/transferred/terminated/service accounts; role and SoD compare",
        evidence: "User/role exports, approvals, HR, recertification",
      },
      {
        test: "Transaction authorization",
        procedure: "Sample types/thresholds; maker-checker, limits, exceptions",
        evidence: "CBS trails, workflows, limits",
      },
      {
        test: "Parameter change",
        procedure: "Sample product/fee/profit/limit changes; approval, testing, release",
        evidence: "RFC, logs, UAT",
      },
      {
        test: "Processing",
        procedure: "Inspect EOD/batch, suspense, reversals, exception aging",
        evidence: "Batch logs, reconciliations",
      },
      {
        test: "Privileged activity",
        procedure: "Sample admin actions for unique IDs, logging, monitoring",
        evidence: "DB/app logs, PAM/SIEM",
      },
    ],
  },
  {
    id: "6.2",
    code: "PRG-IS-02",
    title: "6.2 Payment Integration (EthSwitch, Telebirr, Safaricom, MFIs)",
    domainRef: "ISU-02 · Critical",
    summary: "Interface catalog completeness, credential/certificate lifecycle, settlement reconciliation, failure workflows, and provider SLA oversight.",
    rows: [
      {
        test: "Inventory",
        procedure: "Reconcile interface catalog to architecture, contracts, gateways",
        evidence: "Inventory, diagrams, contracts",
      },
      {
        test: "Auth/least privilege",
        procedure: "Review identities, privileges, credential/certificate lifecycle",
        evidence: "Sanitized configs, IAM",
      },
      {
        test: "Reconciliation",
        procedure: "Trace totals/statuses provider-to-settlement-to-CBS; inspect unmatched",
        evidence: "Reconciliation reports, tickets",
      },
      {
        test: "Failure handling",
        procedure: "Review timeout/retry/duplicate/reversal workflows",
        evidence: "Interface logs, rules",
      },
      {
        test: "Provider oversight",
        procedure: "Sample provider incidents/changes, notice, approval, testing, SLA",
        evidence: "Notices, tickets, SLA",
      },
    ],
  },
  {
    id: "6.3",
    code: "PRG-IS-03",
    title: "6.3 Change Management & CAB",
    domainRef: "ISU-05 · High/Critical",
    summary: "Production change risk assessment, CAB authorization, SoD across requester/implementer/approver, UAT/security testing, rollback and PIR.",
    rows: [
      {
        test: "Authorization",
        procedure: "Sample change types for justification, risk, approval/CAB",
        evidence: "RFC, risk, CAB",
      },
      {
        test: "SoD",
        procedure: "Requester/implementer/approver separation or compensating control",
        evidence: "Workflow IDs, SoD",
      },
      {
        test: "Testing/deployment",
        procedure: "UAT/security test, release authorization, logs",
        evidence: "Test results, deployment",
      },
      {
        test: "Rollback/PIR",
        procedure: "Rollback readiness and post-review, failed changes linkage",
        evidence: "Plan, PIR, tickets",
      },
    ],
  },
  {
    id: "6.4",
    code: "PRG-IS-04",
    title: "6.4 Patch & Vulnerability Management",
    domainRef: "ISU-06 · Critical",
    summary: "CMDB vs scanner coverage reconciliation, critical vulnerability SLA tracking, authorized risk exceptions, and independent rescan validation.",
    rows: [
      {
        test: "Coverage",
        procedure: "Reconcile critical assets with scanner/patch platforms",
        evidence: "CMDB, exports",
      },
      {
        test: "SLA",
        procedure: "Sample critical/high vulnerabilities through remediation",
        evidence: "Scan, tickets, patch",
      },
      {
        test: "Exceptions",
        procedure: "Owner, authorized acceptance, control, expiry, review",
        evidence: "Risk acceptance",
      },
      {
        test: "Closure",
        procedure: "Independently rescan/version-check selected closure",
        evidence: "Follow-up evidence",
      },
    ],
  },
  {
    id: "6.5",
    code: "PRG-IS-05",
    title: "6.5 Incident Management & SOC",
    domainRef: "ISU-07 / ISU-09 · High/Critical",
    summary: "Incident severity lifecycle, escalation SLAs, RCA and repeat problem management, SIEM log coverage, and forensic/regulatory reporting.",
    rows: [
      {
        test: "Lifecycle",
        procedure: "Sample by severity; classify, assign, escalate, SLA",
        evidence: "ITSM, alerts",
      },
      {
        test: "RCA/CAPA",
        procedure: "Major/repeat incident root cause and risk/action links",
        evidence: "RCA, CAPA",
      },
      {
        test: "Detection coverage",
        procedure: "Map critical assets to log sources/use cases and triage",
        evidence: "SIEM coverage, metrics",
      },
      {
        test: "Evidence/notification",
        procedure: "Evidence preservation and required notifications",
        evidence: "Evidence log, reports",
      },
    ],
  },
  {
    id: "6.6",
    code: "PRG-IS-06",
    title: "6.6 IAM/PAM & SoD",
    domainRef: "ISU-10 · Critical",
    summary: "JML lifecycle revocation, PAM/MFA/session recording, access recertification independence, dormant/service accounts, and CBS/payment SoD.",
    rows: [
      {
        test: "JML & Revocation",
        procedure: "Test joiner/mover/leaver samples and revocation timeliness",
        evidence: "HR termination lists, AD/CBS/IAM provisioning logs",
      },
      {
        test: "PAM & MFA",
        procedure: "Inspect privileged group memberships, PAM onboarding, MFA and session monitoring",
        evidence: "PAM vault inventory, AD Domain Admins, session logs",
      },
      {
        test: "Recertification",
        procedure: "Review certification completeness, reviewer independence and rejected access cleanup",
        evidence: "Access certification campaigns & post-review removal tickets",
      },
      {
        test: "Non-Human & Emergency",
        procedure: "Inspect service/shared/dormant/orphan/emergency accounts for owner and controls",
        evidence: "Service account inventory, break-glass checkout records",
      },
      {
        test: "SoD Conflicts",
        procedure: "Evaluate CBS/payment role conflicts and compensating controls",
        evidence: "SoD ruleset matrix, conflict reports & compensating reviews",
      },
    ],
  },
  {
    id: "6.7",
    code: "PRG-IS-07",
    title: "6.7 Backup/DR & Resilience",
    domainRef: "ISU-12 · Critical",
    summary: "Critical asset backup coverage, encryption/immutability/SoD, restore integrity tests, DR RTO/RPO drills, and provider recovery dependencies.",
    rows: [
      {
        test: "Backup Coverage",
        procedure: "Reconcile backup scope to critical assets and service dependencies",
        evidence: "CMDB, backup job policies & completion reports",
      },
      {
        test: "Protection & SoD",
        procedure: "Inspect encryption, retention, access segregation and production/backup admin separation",
        evidence: "Backup console RBAC, immutability/KMS settings",
      },
      {
        test: "Restore Testing",
        procedure: "Sample restore tests for integrity and documented results",
        evidence: "Signed restore test logs & checksum/validation reports",
      },
      {
        test: "DR Exercise & RTO/RPO",
        procedure: "Review DR exercise RTO/RPO, actual recovery, deviations and CAPA",
        evidence: "DR test report, failover timestamps, post-mortem CAPA",
      },
      {
        test: "End-to-End Trace",
        procedure: "Trace CBS, channel and critical interface recovery including provider dependencies",
        evidence: "Switch/payment DR connectivity logs & provider confirmations",
      },
    ],
  },
  {
    id: "6.8",
    code: "PRG-IS-08",
    title: "6.8 SDLC/DevSecOps",
    domainRef: "ISU-04 · High/Critical",
    summary: "Environment segregation, repo/PR governance, SAST/DAST/SCA gates, secrets & OSS management, and commit-to-production release trace.",
    rows: [
      {
        test: "Env Segregation",
        procedure: "Inspect environment segregation and production access approvals",
        evidence: "Network/AD access lists, production deployment RBAC",
      },
      {
        test: "Repo & Peer Review",
        procedure: "Sample repo/pipeline access, peer review and branch protection",
        evidence: "Git branch protection rules, PR approval logs",
      },
      {
        test: "Security Gates",
        procedure: "Review SAST/DAST/SCA findings, disposition and release gates",
        evidence: "Pipeline scan reports, vulnerability waivers",
      },
      {
        test: "Secrets & Dependencies",
        procedure: "Assess secrets, dependencies and deployment logs",
        evidence: "Secrets vault configs, SBOM/SCA reports",
      },
      {
        test: "Release Trace",
        procedure: "Trace releases commit-to-UAT-to-approval-to-deployment",
        evidence: "Git commit hash, UAT sign-off, RFC, CI/CD deploy log",
      },
    ],
  },
];

export const FINDING_RATINGS_SEED = [
  {
    rating: "Critical",
    definition: "Immediate/severe threat to transaction integrity, critical service, sensitive data or material regulatory exposure",
    response: "Contain; executive owner; accelerated milestones/escalation",
  },
  {
    rating: "High",
    definition: "Material exposure, significant weakness, critical asset gap or repeated overdue failure",
    response: "Formal CAPA; senior owner; monitoring/verification",
  },
  {
    rating: "Medium",
    definition: "Meaningful but bounded weakness or inconsistent operation",
    response: "Owner, due date and monitoring",
  },
  {
    rating: "Low",
    definition: "Limited exposure/improvement opportunity",
    response: "Proportionate action or rationale",
  },
];

export const CAPA_FOLLOWUP_CONTROLS = [
  { control: "Tracking", requirement: "Central CAPA register, owner, date, milestones, evidence/status" },
  { control: "Reminders", requirement: "Automated pre-due and periodic reminders" },
  { control: "Escalation", requirement: "Severity/age-based escalation to owner, management and audit governance" },
  { control: "Verification", requirement: "Test implementation and effectiveness; completion alone is insufficient" },
  { control: "Reopen", requirement: "Insufficient evidence, ineffective action or recurrence" },
  { control: "Reporting", requirement: "Rating/domain/owner/age/overdue/repeat/verified closure" },
];

export const IS_AUDIT_DASHBOARD_KPIS = [
  { kpi: "Plan completion", definition: "Completed engagements ÷ approved engagements (effort-weighted optionally)" },
  { kpi: "Critical/High overdue", definition: "Count/exposure of CAPA past due" },
  { kpi: "Verified closure rate", definition: "Independently verified closures ÷ submissions for closure" },
  { kpi: "Repeat finding rate", definition: "Repeat findings ÷ findings in period" },
  { kpi: "Average finding age", definition: "Mean days report-to-verified closure" },
  { kpi: "Remediation effectiveness", definition: "Sampled closed actions with effective sustainable control" },
  { kpi: "Risk-weighted coverage", definition: "Audited risk-weighted universe / planned universe" },
  { kpi: "Report timeliness", definition: "Reports issued within approved schedule" },
  { kpi: "Audit utilization", definition: "Actual engagement hours / estimate" },
  { kpi: "Recommendation acceptance", definition: "Accepted/resolved recommendations with rationale" },
];

export const GOVERNANCE_RACI_ROWS = [
  { activity: "Control design/operation", management: "Own and operate", audit: "Independent assurance", board: "Oversight" },
  { activity: "Risk register/acceptance", management: "Own; authorized acceptance", audit: "Assess governance/evidence", board: "Oversight" },
  { activity: "Universe/plan", management: "Provide input", audit: "Prepare risk-based plan", board: "Approve per charter" },
  { activity: "Testing/conclusion", management: "Provide evidence/response", audit: "Independent conclusion", board: "Receive material reports" },
  { activity: "CAPA", management: "Implement", audit: "Monitor/verify independently", board: "Escalation" },
  { activity: "Report", management: "Factual response", audit: "Issue independent report", board: "Review significant issues" },
];

export const EVIDENCE_WORKPAPER_STANDARDS = [
  "Evidence relevant, reliable, sufficient, dated and attributable.",
  "Record source, extraction/query, population, period, sample rationale, tests, exceptions and conclusion.",
  "Prefer system-generated evidence; preserve source/integrity metadata when appropriate.",
  "Redact credentials and unnecessary customer data; store in approved restricted repository.",
  "Maintain preparer/reviewer sign-off, version history, review notes and engagement approval.",
  "Follow Bank retention, confidentiality and secure disposal rules.",
];

export const PLANNING_TRIGGERS = [
  "CBS/channel upgrade or migration, new integration/payment product.",
  "Major cyber incident, fraud, outage or failed DR test.",
  "Critical vulnerability, unsupported technology or material patch delay.",
  "New NBE direction, contractual obligation or regulatory finding.",
  "AI/cloud/SaaS adoption, fintech outsourcing or concentration change.",
  "Repeat/overdue finding, risk acceptance expiry or control failure.",
];

export const CONTINUOUS_AUDIT_CADENCE = [
  { frequency: "Monthly", activity: "Overdue critical/high CAPA; major incidents/RCA; critical patch SLA; emergency changes" },
  { frequency: "Quarterly", activity: "Privileged access certification; reconciliation exceptions; backup/DR evidence; SIEM coverage; risk register; exceptions" },
  { frequency: "Semiannual", activity: "Targeted thematic follow-up/repeat-finding tests" },
  { frequency: "Annual", activity: "Refresh universe, risk scoring, plan, methodology, resources" },
];

export const FRAMEWORK_APPLICABILITY_RULES = [
  "NBE applicable banking/IT/security requirements and circulars—verify current applicability and editions.",
  "ISO/IEC 27001/27002; ISO 31000; COSO ERM; COBIT as references.",
  "Global Internal Audit Standards and Bank-approved charter/methodology.",
  "PCI DSS only if cardholder data scope applies; SWIFT CSP when SWIFT connectivity applies.",
  "ISO 22301 and ISO/IEC 42001 where adopted/appropriate.",
  "AAOIFI/IFSB where adopted/applicable; coordinate with authorized Shariah function.",
  "DORA, NIS2, EU AI Act or foreign regimes only if legal/contractual/geographic applicability confirmed.",
  "Frameworks are audit criteria only after documented applicability assessment and approval.",
];

export const ACTION_PLAN_PREP_GUIDE = [
  { field: "Finding/root cause", content: "Finding reference and cause statement (process, people, technology, governance, capacity, vendor)" },
  { field: "Action/deliverable", content: "Specific improvement and measurable acceptance criteria (SMART)" },
  { field: "Owner", content: "One accountable role; supporting functions" },
  { field: "Milestones/dependencies", content: "Sequenced deliverables and dependency owner" },
  { field: "Due date/interim control", content: "Approved target and temporary mitigation" },
  { field: "Closure evidence", content: "Artifacts, system evidence, test results, sample records specified in advance" },
  { field: "Residual risk/acceptance", content: "Residual score, authorized approver (management, never Internal Audit), expiry/review" },
  { field: "Verification", content: "Audit test, conclusion and close/reopen decision" },
];

export const EVIDENCE_REQUEST_CATALOG_APPENDIX_A = [
  "Architecture diagrams, CMDB, system/interface/service inventory, criticality and data-flow maps.",
  "Policies, procedures, control matrices, risk assessments, regulatory mapping and attestations.",
  "User/privileged exports, recertification, SoD, service account reports.",
  "Change tickets, CAB minutes, UAT/security tests, deployment/rollback/PIR.",
  "Patch reports, vulnerability scans, exceptions, acceptance and closure validation.",
  "Incident/problem records, timelines, RCA, alert records, CAPA and notifications.",
  "Payment reconciliation/settlement, unmatched queues, provider SLA/incidents/changes.",
  "Backup/restore, DR/BCP plans, exercises, RTO/RPO and remediation.",
  "Vendor inventory, due diligence, contracts, access, continuity and exit plans.",
  "Training/attestation, AI inventory/assessments and awareness metrics.",
  "Audit register, responses, action plans, closure evidence and repeat analysis.",
];

export const AUDIT_REPORT_FORMAT_APPENDIX_B = [
  "Title, engagement ID, period, auditee and distribution.",
  "Executive summary, objective, scope and overall conclusion.",
  "Background, criteria and limitations.",
  "Approach, population, samples and rationale.",
  "Findings: rating, criteria, condition, cause, impact, recommendation and evidence.",
  "Management response, owner, milestones and due date.",
  "Overall rating, residual risk, escalation and follow-up.",
  "Reviewer/approval and issue date.",
];
