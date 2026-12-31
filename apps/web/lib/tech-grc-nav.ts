import { CYBER_LANDSCAPE_VIEW_KEY } from "@/lib/cyber-landscape-data";
import type { ItGrcViewKey } from "@/lib/it-grc-data";

export interface TechGrcNavItem {
  id: string;
  label: string;
  /** Target existing workspace/module view key — avoids duplicate registers. */
  targetView: string;
  /** Optional href for dedicated Next.js App Router pages (e.g. /grc-catalog). */
  href?: string;
  /** Optional search pre-filter applied in TechnologyItGrcWorkspace. */
  presetSearch?: string;
  /** Optional exact select-filter pre-applied in TechnologyItGrcWorkspace. */
  presetFilter?: string;
  /** Concise note shown in the contextual header banner for mapped/filtered views. */
  contextNote?: string;
  /** Short badge noting shared Enterprise GRC linkage. */
  sharedBadge?: string;
  /** Marks IFB / Shariah referral boundary callout. */
  ifbBoundaryNote?: boolean;
  /** Restricts visibility to GRC Administrators. */
  adminOnly?: boolean;
  /** Restricts visibility to roles that can view audit/admin logs. */
  requiresAuditOrAdmin?: boolean;
}

export interface TechGrcSubcategory {
  id: string;
  label: string;
  items: TechGrcNavItem[];
}

export interface TechGrcDomainGroup {
  id: string;
  number: string;
  label: string;
  subcategories: TechGrcSubcategory[];
}

export interface TechGrcPinnedItem {
  id: string;
  label: string;
  subtitle?: string;
  targetView: string;
  iconKey: "dashboard" | "intelligence" | "heatmap" | "traceability";
}

export interface TechGrcPageContext {
  id: string;
  title: string;
  domainLabel: string;
  subcatLabel: string;
  presetSearch?: string;
  presetFilter?: string;
  contextNote?: string;
  sharedBadge?: string;
  ifbBoundaryNote?: boolean;
}

/** Top pinned items shown outside the 9 expandable domain dropdowns. */
export const TECH_GRC_PINNED_ITEMS: TechGrcPinnedItem[] = [
  {
    id: "top-dashboard",
    label: "Technology GRC Dashboard",
    subtitle: "Home",
    targetView: "IT GRC Dashboard",
    iconKey: "dashboard",
  },
  {
    id: "top-traceability",
    label: "Traceability & Gaps",
    subtitle: "Matrix & My Work",
    targetView: "Traceability & Gaps",
    iconKey: "traceability",
  },
  {
    id: "top-intelligence",
    label: "Technology Risk Intelligence",
    targetView: "IT GRC Analytics",
    iconKey: "intelligence",
  },
  {
    id: "top-heatmap",
    label: "IT Risk Heatmap",
    targetView: "IT Risk Heatmap",
    iconKey: "heatmap",
  },
];

/** Authoritative 9-domain Hijra Bank Technology & IT GRC 360 sidebar hierarchy. */
export const TECH_GRC_DOMAIN_GROUPS: TechGrcDomainGroup[] = [
  {
    id: "domain-01",
    number: "01",
    label: "IT GOVERNANCE & STRATEGY",
    subcategories: [
      {
        id: "d01-gov-oversight",
        label: "IT Governance & Oversight",
        items: [
          {
            id: "d01-gov-framework",
            label: "IT Governance Framework",
            targetView: "IT Governance",
            contextNote: "COBIT 2019-aligned technology governance structure, decisions, and maturity tracking.",
          },
          {
            id: "d01-strategy-obj",
            label: "IT Strategy & Objectives",
            targetView: "IT Governance",
            presetSearch: "Strategy",
            contextNote: "Filtered view of IT strategy alignment decisions and investment oversight.",
          },
          {
            id: "d01-committees",
            label: "IT Governance Committees",
            targetView: "IT Governance",
            presetSearch: "Committee",
            contextNote: "Board IT Risk, Executive IT Steering, and Architecture Review committee records.",
          },
          {
            id: "d01-roles-acct",
            label: "Roles & Accountability",
            targetView: "Governance",
            sharedBadge: "Shared Enterprise GRC",
            contextNote: "Linked to the shared Enterprise Governance RACI, policies, and approvals register.",
          },
          {
            id: "d01-policies",
            label: "Technology Policies & Standards",
            targetView: "IT Policies & Standards",
            sharedBadge: "Shared Policy Lifecycle",
            contextNote: "Unified view of approved IT, cyber, change, access, and resilience policies.",
          },
          {
            id: "d01-prog-proj",
            label: "IT Program & Project Governance",
            targetView: "IT Program & Projects",
            contextNote: "Stage-gate governance, architecture review, and pre-go-live security clearance.",
          },
          {
            id: "d01-perf-kpis",
            label: "IT Performance & KPIs",
            targetView: "KPI & KRI Management",
            sharedBadge: "Shared KPI/KRI",
            contextNote: "Enterprise KPI/KRI thresholds linked with technology performance oversight.",
          },
        ],
      },
      {
        id: "d01-risk-mgmt",
        label: "IT Risk Management",
        items: [
          {
            id: "d01-risk-register",
            label: "IT Risk Register",
            targetView: "IT Risk Register",
            sharedBadge: "Shared Enterprise Risk",
            contextNote: "Filtered live view of IT, cyber, CBS, API, infrastructure, and vendor risks.",
          },
          {
            id: "d01-risk-assessment",
            label: "IT Risk Assessment",
            targetView: "Enterprise Risk",
            sharedBadge: "Shared Enterprise Risk",
            contextNote: "Inherent and residual scoring engine across the shared Enterprise Risk Register.",
          },
          {
            id: "d01-rcsa",
            label: "RCSA / CSA",
            targetView: "IT RCSA / CSA",
            contextNote: "Department, application, server, database, network, and cyber self-assessments.",
          },
          {
            id: "d01-scoring-heatmap",
            label: "Risk Scoring & Heatmap",
            targetView: "IT Risk Heatmap",
            contextNote: "Interactive 5×5 residual IT risk matrix linked directly to Enterprise Risk.",
          },
          {
            id: "d01-risk-appetite",
            label: "Risk Appetite & Tolerance",
            targetView: "IT Risk Heatmap",
            contextNote: "Monitor technology risks against Board-approved appetite thresholds (1–25 scale).",
          },
          {
            id: "d01-risk-treatment",
            label: "Risk Treatment Plans",
            targetView: "Enterprise Risk",
            sharedBadge: "Shared Enterprise Risk",
            contextNote: "Track mitigation actions, owners, residual targets, and treatment due dates.",
          },
          {
            id: "d01-emerging-risks",
            label: "Emerging Technology Risks",
            targetView: CYBER_LANDSCAPE_VIEW_KEY,
            contextNote: "Forward-looking cyber, AI, cloud, and digital banking threat posture.",
          },
        ],
      },
      {
        id: "d01-ctrl-mgmt",
        label: "IT Control Management",
        items: [
          {
            id: "d01-ctrl-library",
            label: "IT Control Library",
            targetView: "IT Control Library",
            sharedBadge: "Shared Control Catalog",
            contextNote: "Master IT controls (ITG-001–ITG-010) linked to the Enterprise IFB Control Catalog.",
          },
          {
            id: "d01-ctrl-mapping",
            label: "Control-to-Framework Mapping",
            targetView: "Control Management",
            sharedBadge: "Shared IFB Catalog",
            contextNote: "Cross-map master controls across NBE, INSA, ISO 27001, NIST, COBIT, SWIFT, and PCI DSS.",
          },
          {
            id: "d01-ctrl-owner",
            label: "Control Ownership",
            targetView: "IT Control Library",
            sharedBadge: "Shared Control Catalog",
            contextNote: "Verify assigned 1st-line control owners across IT operations, security, and engineering.",
          },
          {
            id: "d01-ctrl-csa",
            label: "Control Self-Assessment",
            targetView: "IT RCSA / CSA",
            contextNote: "Periodic owner attestation of control design and operating effectiveness.",
          },
          {
            id: "d01-ctrl-testing",
            label: "Control Testing",
            targetView: "IT Control Testing",
            contextNote: "Design & operating test records, sample sizes, evidence references, and exceptions.",
          },
          {
            id: "d01-ctrl-effect",
            label: "Control Effectiveness",
            targetView: "IT Control Testing",
            presetFilter: "EFFECTIVE",
            contextNote: "Filtered view of verified effective IT controls across tested samples.",
          },
          {
            id: "d01-ctrl-except",
            label: "Control Exceptions",
            targetView: "IT Control Testing",
            presetFilter: "FAILED",
            contextNote: "Filtered view of failed control tests and open exceptions awaiting remediation.",
          },
        ],
      },
    ],
  },
  {
    id: "domain-02",
    number: "02",
    label: "REGULATORY & COMPLIANCE",
    subcategories: [
      {
        id: "d02-reg-comp",
        label: "Regulatory Compliance",
        items: [
          {
            id: "d02-obligations",
            label: "Regulatory Obligations Register",
            targetView: "Compliance",
            sharedBadge: "Shared Compliance",
            contextNote: "Master obligations register linked to Enterprise Compliance assessments.",
          },
          {
            id: "d02-nbe-comp",
            label: "NBE IT & Cybersecurity Compliance",
            targetView: "Tech Compliance Dashboard",
            presetSearch: "NBE",
            contextNote: "Filtered regulatory readiness view for National Bank of Ethiopia (NBE) directives.",
          },
          {
            id: "d02-insa-req",
            label: "INSA Requirements",
            targetView: "Tech Compliance Dashboard",
            presetSearch: "INSA",
            contextNote: "Information Network Security Administration (INSA) cybersecurity obligations & status.",
          },
          {
            id: "d02-swift-csp",
            label: "SWIFT CSP Compliance",
            targetView: "Tech Compliance Dashboard",
            presetSearch: "SWIFT",
            contextNote: "SWIFT Customer Security Programme mandatory & advisory control readiness.",
          },
          {
            id: "d02-pci-dss",
            label: "PCI DSS Compliance",
            targetView: "Tech Compliance Dashboard",
            presetSearch: "PCI",
            contextNote: "Cardholder data environment & payment gateway PCI DSS control readiness.",
          },
          {
            id: "d02-privacy",
            label: "Data Protection & Privacy",
            targetView: "Privacy",
            sharedBadge: "Shared Enterprise Privacy",
            contextNote: "Linked to the shared Privacy processing inventory, retention, and lawful-basis register.",
          },
          {
            id: "d02-reg-gap",
            label: "Regulatory Gap Assessment",
            targetView: "Tech Compliance Dashboard",
            presetFilter: "MANDATORY",
            contextNote: "Gap posture across mandatory regulatory IT & cybersecurity frameworks.",
          },
          {
            id: "d02-attestations",
            label: "Compliance Attestations",
            targetView: "Compliance",
            sharedBadge: "Shared Compliance",
            contextNote: "Track management attestations, regulatory submissions, and evidence freshness.",
          },
        ],
      },
      {
        id: "d02-std-fw",
        label: "Standards & Frameworks",
        items: [
          {
            id: "d02-fw-library",
            label: "Framework Library",
            targetView: "Tech Compliance Dashboard",
            contextNote: "Unified inventory of all 15 regulatory, banking, and international IT standards.",
          },
          {
            id: "d02-iso-27001",
            label: "ISO/IEC 27001 & 27002",
            targetView: "Tech Compliance Dashboard",
            presetSearch: "27001",
            contextNote: "ISO/IEC 27001:2022 & 27002 framework coverage and control compliance.",
          },
          {
            id: "d02-nist",
            label: "NIST CSF & SP 800-53",
            targetView: "Tech Compliance Dashboard",
            presetSearch: "NIST",
            contextNote: "NIST Cybersecurity Framework & SP 800-53 mapped control alignment.",
          },
          {
            id: "d02-cobit",
            label: "COBIT 2019",
            targetView: "Tech Compliance Dashboard",
            presetSearch: "COBIT",
            contextNote: "COBIT 2019 governance and management objectives readiness.",
          },
          {
            id: "d02-cis",
            label: "CIS Controls",
            targetView: "Tech Compliance Dashboard",
            presetSearch: "CIS",
            contextNote: "CIS Critical Security Controls v8 safeguard implementation status.",
          },
          {
            id: "d02-iso-22301-31000",
            label: "ISO 22301 & ISO 31000",
            targetView: "Tech Compliance Dashboard",
            presetSearch: "22301",
            contextNote: "Business continuity (ISO 22301) and enterprise risk (ISO 31000) alignment.",
          },
          {
            id: "d02-itil-20000",
            label: "ITIL 4 & ISO 20000",
            targetView: "Tech Compliance Dashboard",
            presetSearch: "ITIL",
            contextNote: "Service management framework readiness under ITIL 4 and ISO/IEC 20000.",
          },
          {
            id: "d02-fw-mapping",
            label: "Framework Mapping & Versions",
            targetView: "Control Management",
            sharedBadge: "Shared IFB Catalog",
            contextNote: "Control-to-framework edition crosswalk managed in the shared Control Catalog.",
          },
        ],
      },
    ],
  },
  {
    id: "domain-03",
    number: "03",
    label: "CYBERSECURITY & ISMS",
    subcategories: [
      {
        id: "d03-isms",
        label: "Information Security Management",
        items: [
          {
            id: "d03-isms-dash",
            label: "ISMS Dashboard",
            targetView: "ISMS / ISO 27001",
            contextNote: "Statement of Applicability (SoA) implementation status across Annex A domains.",
          },
          {
            id: "d03-iso-assess",
            label: "ISO 27001 Control Assessment",
            targetView: "ISMS / ISO 27001",
            contextNote: "Assess Organizational, People, Physical, and Technological Annex A controls.",
          },
          {
            id: "d03-sec-policies",
            label: "Security Policies & Procedures",
            targetView: "IT Policies & Standards",
            sharedBadge: "Shared Policy Lifecycle",
            contextNote: "Approved information security policies, encryption, and acceptable-use standards.",
          },
          {
            id: "d03-sec-risk",
            label: "Security Risk Assessment",
            targetView: "IT Risk Register",
            sharedBadge: "Shared Enterprise Risk",
            contextNote: "Filtered security risk posture linked to Enterprise Risk Management.",
          },
          {
            id: "d03-sec-exc",
            label: "Security Exception Management",
            targetView: "ISMS / ISO 27001",
            presetFilter: "PARTIAL",
            contextNote: "Track partial implementations, compensating controls, and time-bound exceptions.",
          },
          {
            id: "d03-sec-aware",
            label: "Security Awareness Governance",
            targetView: "ISMS / ISO 27001",
            presetFilter: "PEOPLE",
            contextNote: "ISO 27001 People domain controls covering awareness, phishing readiness, and training.",
          },
        ],
      },
      {
        id: "d03-cyber-ra",
        label: "Cybersecurity Risk & Assurance",
        items: [
          {
            id: "d03-cyber-dash",
            label: "Cybersecurity GRC Dashboard",
            targetView: "Cybersecurity GRC",
            contextNote: "Consolidated cyber framework posture, exposures, and assurance priorities.",
          },
          {
            id: "d03-vuln-mgmt",
            label: "Vulnerability Management",
            targetView: "Vulnerability & Patch",
            contextNote: "CVE intake, CVSS severity prioritization, SLA tracking, and owner remediation.",
          },
          {
            id: "d03-patch-comp",
            label: "Patch Compliance",
            targetView: "Vulnerability & Patch",
            presetFilter: "OVERDUE",
            contextNote: "Filtered view of overdue and open patch remediation items past SLA.",
          },
          {
            id: "d03-vapt",
            label: "Penetration Testing & VAPT",
            targetView: "Vulnerability & Patch",
            presetSearch: "VAPT",
            contextNote: "Filtered vulnerability findings sourced from penetration testing & VAPT engagements.",
          },
          {
            id: "d03-sec-config",
            label: "Security Configuration Assurance",
            targetView: "IT Infra Risk Assessment",
            contextNote: "Hardening baselines and configuration compliance across servers, network, and DBs.",
          },
          {
            id: "d03-soc-siem",
            label: "SOC & SIEM Assurance",
            targetView: "SOC & Security Assurance",
            contextNote: "FortiSIEM, FortiGate, FortiWeb, EDR, CBS, and IAM alert triage & escalation.",
          },
          {
            id: "d03-threat-exp",
            label: "Threat & Exposure Management",
            targetView: CYBER_LANDSCAPE_VIEW_KEY,
            contextNote: "Cybersecurity Landscape 2027 threat vectors, attack surface, and defense roadmap.",
          },
          {
            id: "d03-sec-inc",
            label: "Security Incident Governance",
            targetView: "Tech Incident Management",
            sharedBadge: "Shared Incident Register",
            contextNote: "Security incidents tracked with root cause, containment, and regulatory reporting.",
          },
        ],
      },
      {
        id: "d03-iam",
        label: "Identity & Access Governance",
        items: [
          {
            id: "d03-uar",
            label: "User Access Reviews",
            targetView: "IAM & Access Governance",
            presetFilter: "UAR",
            contextNote: "Periodic user access review (UAR) certifications, exceptions, and owner attestations across banking systems.",
          },
          {
            id: "d03-pam",
            label: "Privileged Access Management",
            targetView: "IAM & Access Governance",
            presetFilter: "PAM",
            contextNote: "Privileged DB/OS/CBS vaulting, break-glass ticket checks, and session recording reviews.",
          },
          {
            id: "d03-iam-core",
            label: "Identity & Access Management",
            targetView: "IAM & Access Governance",
            contextNote: "Consolidated IAM access reviews, PAM oversight, SoD conflicts, JML SLAs, and MFA compliance register.",
          },
          {
            id: "d03-sod",
            label: "Segregation of Duties",
            targetView: "IAM & Access Governance",
            presetFilter: "SOD",
            contextNote: "Maker-checker and dual-entitlement SoD conflict matrix across CBS, SWIFT, and IFB profit-posting roles.",
          },
          {
            id: "d03-jml",
            label: "Joiner, Mover & Leaver Controls",
            targetView: "IAM & Access Governance",
            presetFilter: "JML",
            contextNote: "Provisioning, role transfer, and HR offboarding de-provisioning SLA tracking.",
          },
          {
            id: "d03-mfa",
            label: "Authentication & MFA Compliance",
            targetView: "IAM & Access Governance",
            presetFilter: "MFA",
            contextNote: "Strong authentication, MFA enforcement, and service-account token rotation checks.",
          },
        ],
      },
    ],
  },
  {
    id: "domain-04",
    number: "04",
    label: "INFRASTRUCTURE & TECHNOLOGY",
    subcategories: [
      {
        id: "d04-infra-gov",
        label: "IT Infrastructure Governance",
        items: [
          {
            id: "d04-infra-ra",
            label: "Infrastructure Risk Assessment",
            targetView: "IT Infra Risk Assessment",
            contextNote: "Gateway to the 371-control Six-Domain IT Infrastructure Assessment engine.",
          },
          {
            id: "d04-server-os",
            label: "Server & Operating System Compliance",
            targetView: "IT Infrastructure Assessment",
            sharedBadge: "371-Control Engine",
            contextNote: "Six-domain server, OS hardening, virtualization, and patch baseline assessment.",
          },
          {
            id: "d04-net-assess",
            label: "Network Infrastructure Assessment",
            targetView: "Network, DMZ & Firewall",
            contextNote: "Core network segmentation, VLAN isolation, and periodic architecture reviews.",
          },
          {
            id: "d04-firewall",
            label: "Firewall & Network Security",
            targetView: "Network, DMZ & Firewall",
            presetSearch: "Firewall",
            contextNote: "Rule recertification, overly permissive rule remediation, and overdue reviews.",
          },
          {
            id: "d04-dmz",
            label: "DMZ & Perimeter Security",
            targetView: "Network, DMZ & Firewall",
            presetSearch: "DMZ",
            contextNote: "Perimeter, WAF, external exposure, and DMZ traffic-isolation assurance.",
          },
          {
            id: "d04-dc",
            label: "Data Center Security",
            targetView: "Data Center & Database",
            presetSearch: "Data Center",
            contextNote: "Physical access, environmental controls, power redundancy, and DC site assurance.",
          },
          {
            id: "d04-db-sec",
            label: "Database Security & Governance",
            targetView: "Data Center & Database",
            presetSearch: "Database",
            contextNote: "CBS database encryption, privileged access, backup verification, and integrity.",
            ifbBoundaryNote: true,
          },
          {
            id: "d04-cloud",
            label: "Cloud & Hosting Risk (if applicable)",
            targetView: "IT Asset & CMDB",
            presetSearch: "Cloud",
            contextNote: "Cloud/hosted workload classification, data residency, and hosting risk review.",
          },
        ],
      },
      {
        id: "d04-asset-cmdb",
        label: "IT Asset & Configuration Management",
        items: [
          {
            id: "d04-asset-inv",
            label: "IT Asset Inventory",
            targetView: "IT Asset & CMDB",
            contextNote: "Consolidated hardware, software, infrastructure, and critical banking asset register.",
          },
          {
            id: "d04-hw-sw",
            label: "Hardware & Software Inventory",
            targetView: "IT Asset & CMDB",
            presetFilter: "SERVER",
            contextNote: "Tracked servers, network appliances, OS versions, and software lifecycle status.",
          },
          {
            id: "d04-cmdb",
            label: "CMDB & Configuration Baselines",
            targetView: "IT Asset & CMDB",
            contextNote: "CMDB relationship mapping, golden configuration baselines, and drift tracking.",
          },
          {
            id: "d04-asset-class",
            label: "Asset Classification",
            targetView: "IT Asset & CMDB",
            contextNote: "Tiering assets by banking criticality, confidentiality, and regulatory impact.",
          },
          {
            id: "d04-license",
            label: "License Compliance",
            targetView: "IT Asset & CMDB",
            presetSearch: "TRUE_UP",
            contextNote: "Software entitlement, support renewal, and license true-up exposure tracking.",
          },
          {
            id: "d04-lifecycle",
            label: "Asset Ownership & Lifecycle",
            targetView: "IT Asset & CMDB",
            presetSearch: "END_OF_LIFE",
            contextNote: "End-of-life (EOL), extended-support risk, and assigned asset custodian review.",
          },
        ],
      },
    ],
  },
  {
    id: "domain-05",
    number: "05",
    label: "BANKING APPLICATIONS & DIGITAL TECHNOLOGY",
    subcategories: [
      {
        id: "d05-cbs",
        label: "Core Banking Technology Risk",
        items: [
          {
            id: "d05-cbs-risk",
            label: "CBS Risk Assessment",
            targetView: "IT Risk Register",
            sharedBadge: "Shared Enterprise Risk",
            contextNote: "IFB Core Banking System product configuration, transaction integrity, and availability risks.",
            ifbBoundaryNote: true,
          },
          {
            id: "d05-cbs-access",
            label: "Core Banking Access Controls",
            targetView: "IT Control Testing",
            presetSearch: "CBS",
            contextNote: "Maker-checker, privileged CBS roles, and periodic access recertification tests.",
            ifbBoundaryNote: true,
          },
          {
            id: "d05-cbs-change",
            label: "CBS Change & Release Governance",
            targetView: "Change & CAB Management",
            sharedBadge: "Shared RFC Register",
            contextNote: "CBS configuration changes for Murabaha, Mudarabah, Ijarah & profit-distribution systems.",
            ifbBoundaryNote: true,
          },
          {
            id: "d05-db-tx",
            label: "Database & Transaction Integrity Controls",
            targetView: "Data Center & Database",
            contextNote: "CBS DB integrity, reconciliation, encryption, and privileged change assurance.",
            ifbBoundaryNote: true,
          },
          {
            id: "d05-batch-if",
            label: "Batch Processing & Interface Controls",
            targetView: "Technology Resilience",
            contextNote: "End-of-day batch runs, profit-distribution calculation integrity, and interface reconciliation.",
            ifbBoundaryNote: true,
          },
          {
            id: "d05-app-sec",
            label: "Application Security Assessment",
            targetView: "Digital Banking & API",
            contextNote: "SAST/DAST, VAPT status, and secure SDLC controls across banking applications.",
          },
        ],
      },
      {
        id: "d05-digital-api",
        label: "Digital Banking & API Governance",
        items: [
          {
            id: "d05-mobile-web",
            label: "Mobile & Internet Banking Risk",
            targetView: "Digital Banking & API",
            presetSearch: "Mobile",
            contextNote: "Channel risk, customer authentication, fraud controls, and VAPT posture.",
          },
          {
            id: "d05-ussd",
            label: "USSD & Digital Channel Risk",
            targetView: "Digital Banking & API",
            presetSearch: "USSD",
            contextNote: "USSD, gateway encryption, session timeouts, and availability monitoring.",
          },
          {
            id: "d05-api-sec",
            label: "API Security & Governance",
            targetView: "Digital Banking & API",
            contextNote: "API gateway inventory, TLS/OAuth posture, rate limiting, and schema assurance.",
          },
          {
            id: "d05-payment-gw",
            label: "Payment Gateway & Switch Integrations",
            targetView: "Digital Banking & API",
            presetSearch: "Switch",
            contextNote: "EthSwitch, payment gateways, mobile money, and partner connection assurance.",
            ifbBoundaryNote: true,
          },
          {
            id: "d05-dig-id",
            label: "Digital Identity & Authentication",
            targetView: "Digital Banking & API",
            contextNote: "Strong customer authentication, OTP/MFA, and token lifecycle controls.",
          },
          {
            id: "d05-rel-assure",
            label: "Application Release Assurance",
            targetView: "Change & CAB Management",
            sharedBadge: "Shared RFC Register",
            contextNote: "Pre-release security testing, rollback readiness, and CAB deployment sign-off.",
          },
          {
            id: "d05-chan-avail",
            label: "Digital Channel Availability",
            targetView: "Technology Resilience",
            contextNote: "Real-time uptime targets, latency SLAs, and resilience for digital banking channels.",
          },
        ],
      },
      {
        id: "d05-third-party",
        label: "Third-Party & Technology Partner Risk",
        items: [
          {
            id: "d05-vendor-reg",
            label: "Technology Vendor Register",
            targetView: "Third-Party IT Risk",
            sharedBadge: "Shared Vendor Register",
            contextNote: "IT vendors, fintech partners, critical contracts, and integration dependencies.",
          },
          {
            id: "d05-dd",
            label: "Third-Party Due Diligence",
            targetView: "Third-Party Risk",
            sharedBadge: "Shared Vendor Register",
            contextNote: "Full vendor onboarding due diligence, risk scoring, and periodic reassessments.",
          },
          {
            id: "d05-api-partner",
            label: "Integration & API Partner Risk",
            targetView: "Third-Party IT Risk",
            sharedBadge: "Shared Vendor Register",
            contextNote: "Partner API integrations, TLS expiry alerts, and interconnect risk oversight.",
          },
          {
            id: "d05-outsourcing",
            label: "Outsourcing Risk Assessment",
            targetView: "Third-Party IT Risk",
            sharedBadge: "Shared Vendor Register",
            contextNote: "Material outsourcing assessments covering data handling, residency, and continuity.",
            ifbBoundaryNote: true,
          },
          {
            id: "d05-vendor-sec",
            label: "Vendor Security Assessments",
            targetView: "Third-Party Risk",
            sharedBadge: "Shared Vendor Register",
            contextNote: "Independent SOC 2 / ISO 27001 / VAPT assurance reviews for critical suppliers.",
          },
          {
            id: "d05-sla-contract",
            label: "SLA & Contract Compliance",
            targetView: "Third-Party IT Risk",
            sharedBadge: "Shared Vendor Register",
            contextNote: "Contractual SLA status, right-to-audit clauses, and penalty monitoring.",
          },
          {
            id: "d05-exit-plans",
            label: "Vendor Monitoring & Exit Plans",
            targetView: "Third-Party IT Risk",
            sharedBadge: "Shared Vendor Register",
            contextNote: "Ongoing supplier monitoring and tested exit/transition plans for critical vendors.",
          },
        ],
      },
    ],
  },
  {
    id: "domain-06",
    number: "06",
    label: "IT SERVICE & CHANGE GOVERNANCE",
    subcategories: [
      {
        id: "d06-change-rel",
        label: "Change & Release Management",
        items: [
          {
            id: "d06-rfc",
            label: "Change Requests",
            targetView: "Change & CAB Management",
            sharedBadge: "Shared RFC Register",
            contextNote: "Standard, Normal, and Emergency technology change requests linked to shared workflows.",
          },
          {
            id: "d06-cab",
            label: "CAB Review & Approval",
            targetView: "Change & CAB Management",
            sharedBadge: "Shared RFC Register",
            contextNote: "Change Advisory Board agendas, maker-checker approvals, and deployment windows.",
          },
          {
            id: "d06-sec-clear",
            label: "Security Clearance",
            targetView: "Change & CAB Management",
            sharedBadge: "Shared RFC Register",
            contextNote: "Mandatory IS Security clearance gate prior to production deployment.",
          },
          {
            id: "d06-ifb-referral",
            label: "IFB / Shariah Impact Referral",
            targetView: "Change & CAB Management",
            sharedBadge: "Referral Tracking Only",
            contextNote: "Records and tracks Shariah-impact referrals for technology changes (product, profit calculation, CBS). Approval status is received from the authorized Shariah function.",
            ifbBoundaryNote: true,
          },
          {
            id: "d06-emerg-chg",
            label: "Emergency Changes",
            targetView: "Change & CAB Management",
            sharedBadge: "Shared RFC Register",
            contextNote: "Retrospective CAB approval and post-implementation assurance for emergency RFCs.",
          },
          {
            id: "d06-rel-deploy",
            label: "Release & Deployment Assurance",
            targetView: "IT Program & Projects",
            contextNote: "UAT sign-off, go-live gates, and deployment rollback verification.",
          },
          {
            id: "d06-pir",
            label: "Post-Implementation Review",
            targetView: "Change & CAB Management",
            sharedBadge: "Shared RFC Register",
            contextNote: "Post-change validation of stability, incident rates, and expected outcomes.",
          },
        ],
      },
      {
        id: "d06-itsm",
        label: "IT Service Management",
        items: [
          {
            id: "d06-svc-cat",
            label: "IT Service Catalog",
            targetView: "IT Service Management",
            contextNote: "Critical banking IT services, business owners, tiers, and support hours.",
          },
          {
            id: "d06-slm",
            label: "Service Level Management",
            targetView: "IT Service Management",
            contextNote: "SLA targets, breach monitoring, and executive service reviews.",
          },
          {
            id: "d06-svc-avail",
            label: "Service Availability",
            targetView: "Technology Resilience",
            contextNote: "Measured availability vs SLA targets across CBS, channels, and switch services.",
          },
          {
            id: "d06-prob-mgmt",
            label: "Problem Management",
            targetView: "IT Service Management",
            contextNote: "Chronic defect elimination and proactive service stability tracking.",
          },
          {
            id: "d06-ops-comp",
            label: "IT Operations Compliance",
            targetView: "IT Service Management",
            contextNote: "Operational runbook adherence, job scheduling, and shift handover assurance.",
          },
          {
            id: "d06-svc-kpis",
            label: "Service Performance KPIs",
            targetView: "KPI & KRI Management",
            sharedBadge: "Shared KPI/KRI",
            contextNote: "MTTR, MTTD, first-contact resolution, and SLA compliance indicators.",
          },
        ],
      },
      {
        id: "d06-inc-prob",
        label: "IT Incident & Problem Governance",
        items: [
          {
            id: "d06-inc-reg",
            label: "Technology Incident Register",
            targetView: "Tech Incident Management",
            sharedBadge: "Shared Incident Register",
            contextNote: "Consolidated technology, cyber, and operational incidents linked to Enterprise CAPA.",
          },
          {
            id: "d06-major-inc",
            label: "Major Incident Review",
            targetView: "Tech Incident Management",
            sharedBadge: "Shared Incident Register",
            contextNote: "Severity-1/Critical banking outage reviews, timelines, and customer impact.",
          },
          {
            id: "d06-rca",
            label: "Root Cause Analysis",
            targetView: "Incident & Issue Management",
            sharedBadge: "Shared Incident Register",
            contextNote: "Structured RCA documentation, contributing factors, and preventive engineering fixes.",
          },
          {
            id: "d06-kdb",
            label: "Problem & Known Error Register",
            targetView: "Incident & Issue Management",
            sharedBadge: "Shared Incident Register",
            contextNote: "Known error records, approved workarounds, and permanent remediation plans.",
          },
          {
            id: "d06-inc-sla",
            label: "Incident SLA Monitoring",
            targetView: "SLA & Deadlines",
            sharedBadge: "Shared SLA Calendar",
            contextNote: "Cross-GRC deadline and overdue SLA tracker including incident CAPA actions.",
          },
          {
            id: "d06-capa",
            label: "Corrective & Preventive Actions",
            targetView: "Incident & Issue Management",
            sharedBadge: "Shared Incident Register",
            contextNote: "Track CAPA action owners, target closure dates, and independent verification.",
          },
        ],
      },
    ],
  },
  {
    id: "domain-07",
    number: "07",
    label: "BUSINESS & TECHNOLOGY RESILIENCE",
    subcategories: [
      {
        id: "d07-bcp-dr",
        label: "Business Continuity & Disaster Recovery",
        items: [
          {
            id: "d07-bia",
            label: "IT Business Impact Analysis",
            targetView: "BCP & Disaster Recovery",
            contextNote: "Service criticality tiers, financial/operational impact windows, and recovery priorities.",
          },
          {
            id: "d07-bcp",
            label: "IT BCP Assessment",
            targetView: "BCP & Disaster Recovery",
            contextNote: "Technology continuity plans, failover playbooks, and readiness certification.",
          },
          {
            id: "d07-dr-strat",
            label: "DR Strategy & Readiness",
            targetView: "BCP & Disaster Recovery",
            contextNote: "Active-active/warm-standby DR architecture, replication health, and readiness status.",
          },
          {
            id: "d07-backup",
            label: "Backup & Restore Assurance",
            targetView: "Data Center & Database",
            presetSearch: "Backup",
            contextNote: "Immutable backup vaults, offsite replication, and periodic restore-test verification.",
          },
          {
            id: "d07-dr-test",
            label: "DR Test Management",
            targetView: "BCP & Disaster Recovery",
            contextNote: "Annual switchover/failover schedules, test results, lessons learned, and gaps.",
          },
          {
            id: "d07-rto-rpo",
            label: "RTO & RPO Compliance",
            targetView: "BCP & Disaster Recovery",
            contextNote: "Actual achieved vs target RTO/RPO metrics across Tier-1 banking systems.",
          },
        ],
      },
      {
        id: "d07-tech-res",
        label: "Technology Resilience",
        items: [
          {
            id: "d07-crit-svc",
            label: "Critical Service Mapping",
            targetView: "Technology Resilience",
            contextNote: "Map important business services to underlying apps, DBs, network, and vendors.",
          },
          {
            id: "d07-infra-res",
            label: "Infrastructure Resilience",
            targetView: "Technology Resilience",
            contextNote: "Redundancy posture across core banking clusters, firewalls, links, and power.",
          },
          {
            id: "d07-spof",
            label: "Single Point of Failure Register",
            targetView: "Technology Resilience",
            contextNote: "Identified SPOF components tracked through remediation to resilient architecture.",
          },
          {
            id: "d07-capacity",
            label: "Capacity & Performance Risk",
            targetView: "Technology Resilience",
            contextNote: "Peak-period CPU, memory, storage, and transaction-throughput headroom tracking.",
          },
          {
            id: "d07-res-kpis",
            label: "Availability & Resilience KPIs",
            targetView: "Technology Resilience",
            contextNote: "Uptime %, MTBF, failover duration, and impact-tolerance breach metrics.",
          },
          {
            id: "d07-res-plans",
            label: "Resilience Improvement Plans",
            targetView: "Program Management",
            sharedBadge: "Shared Program Roadmap",
            contextNote: "Multi-year maturity and resilience investment roadmap in Program Management.",
          },
        ],
      },
    ],
  },
  {
    id: "domain-08",
    number: "08",
    label: "IT AUDIT & ASSURANCE",
    subcategories: [
      {
        id: "d08-audit-mgmt",
        label: "Technology Audit Management",
        items: [
          {
            id: "d08-universe",
            label: "IT Audit Universe",
            targetView: "Audit Plan & Universe",
            sharedBadge: "Shared Internal Audit",
            contextNote: "Risk-ranked auditable IT entities, cycles, and coverage inside Internal Audit.",
          },
          {
            id: "d08-plan",
            label: "Risk-Based IT Audit Plan",
            targetView: "Audit Plan & Universe",
            sharedBadge: "Shared Internal Audit",
            contextNote: "Annual risk-based IS audit plan aligned with Enterprise Audit Universe.",
          },
          {
            id: "d08-is-assess",
            label: "IT Audit Assessments",
            targetView: "IS Audit Assessments",
            sharedBadge: "Shared Internal Audit",
            contextNote: "Independent IS audit engagements, scopes, ratings, and management responses.",
          },
          {
            id: "d08-nbe-check",
            label: "NBE IT Audit Checklist",
            targetView: "NBE Audit Checklist",
            sharedBadge: "Shared NBE Audit",
            contextNote: "Regulatory NBE IT & cybersecurity inspection checklist and follow-up status.",
          },
          {
            id: "d08-cyber-audit",
            label: "Cybersecurity Audit",
            targetView: "Fieldwork & Checklists",
            sharedBadge: "Shared Internal Audit",
            contextNote: "Fieldwork testing programs and evidence reviews for cybersecurity engagements.",
          },
          {
            id: "d08-infra-app-audit",
            label: "Infrastructure & Application Audit",
            targetView: "IT Infrastructure Assessment",
            sharedBadge: "371-Control Engine",
            contextNote: "Comprehensive six-domain infrastructure and application control assessment.",
          },
          {
            id: "d08-workpapers",
            label: "Audit Evidence & Workpapers",
            targetView: "Fieldwork & Checklists",
            sharedBadge: "Shared Internal Audit",
            contextNote: "Tamper-evident audit workpapers, SHA-256 evidence artifacts, and test conclusions.",
          },
        ],
      },
      {
        id: "d08-findings-rem",
        label: "Findings & Remediation",
        items: [
          {
            id: "d08-findings-reg",
            label: "IT Findings Register",
            targetView: "IT Audit & Remediation",
            sharedBadge: "Filtered Master Findings",
            contextNote: "Filtered IT findings view sourced directly from the master Internal Audit Findings Register.",
          },
          {
            id: "d08-issue-class",
            label: "Issue Classification & Rating",
            targetView: "Findings Register",
            sharedBadge: "Master Findings Register",
            contextNote: "Master severity classification (Critical, High, Medium, Low) and risk rating.",
          },
          {
            id: "d08-capa-mgmt",
            label: "CAPA Management",
            targetView: "Findings Register",
            sharedBadge: "Master Findings Register",
            contextNote: "Assign corrective/preventive owners, action plans, and remediation milestones.",
          },
          {
            id: "d08-rem-track",
            label: "Remediation Tracking",
            targetView: "NBE Follow-up Tracker",
            sharedBadge: "Shared NBE Follow-up",
            contextNote: "Track ongoing regulatory & internal audit remediation progress and evidence.",
          },
          {
            id: "d08-overdue",
            label: "Overdue Findings",
            targetView: "SLA & Deadlines",
            sharedBadge: "Shared SLA Calendar",
            contextNote: "Consolidated overdue findings, regulatory deadlines, and escalation queue.",
          },
          {
            id: "d08-closure",
            label: "Closure Validation",
            targetView: "Audit Dashboard",
            sharedBadge: "Shared Internal Audit",
            contextNote: "Independent Internal Audit verification required before closing remediated findings.",
          },
        ],
      },
    ],
  },
  {
    id: "domain-09",
    number: "09",
    label: "INTELLIGENCE & ADMINISTRATION",
    subcategories: [
      {
        id: "d09-intel",
        label: "Technology GRC Intelligence",
        items: [
          {
            id: "d09-analytics",
            label: "Technology GRC Analytics",
            targetView: "IT GRC Analytics",
            contextNote: "Consolidated posture across all IT GRC domains, 15 frameworks, and shared registers.",
          },
          {
            id: "d09-kpi-kri",
            label: "IT KPI & KRI Dashboard",
            targetView: "Dashboards & Analytics",
            sharedBadge: "Shared Analytics",
            contextNote: "Interactive work-item, owner, priority, and module analytics dashboards.",
          },
          {
            id: "d09-trend",
            label: "Risk Trend Analysis",
            targetView: "Overview",
            sharedBadge: "Enterprise Dashboard",
            contextNote: "Executive Enterprise GRC dashboard featuring multi-year risk & assurance trends.",
          },
          {
            id: "d09-reg-reports",
            label: "Regulatory Readiness Reports",
            targetView: "Tech Compliance Dashboard",
            contextNote: "Printable readiness summaries for NBE, INSA, SWIFT CSP, PCI DSS, and ISO 27001.",
          },
          {
            id: "d09-exec-board",
            label: "Executive & Board Reports",
            targetView: "IT GRC Analytics",
            contextNote: "Exportable executive CSV & printable PDF technology risk reports for Board committees.",
          },
          {
            id: "d09-ai-insights",
            label: "AI-Assisted Risk Insights",
            targetView: "AI Governance Framework",
            sharedBadge: "Linked Enterprise AI GRC",
            contextNote: "Linked to the shared Enterprise AI Governance framework, AUP, and compliance checklist.",
          },
        ],
      },
      {
        id: "d09-admin",
        label: "Administration",
        items: [
          {
            id: "d09-users-roles",
            label: "User & Role Management",
            targetView: "User & Role Management",
            adminOnly: true,
            sharedBadge: "Admin Only",
          },
          {
            id: "d09-access-sod",
            label: "Access & Segregation of Duties",
            targetView: "User & Role Management",
            adminOnly: true,
            sharedBadge: "Admin Only",
          },
          {
            id: "d09-workflow-cfg",
            label: "Workflow Configuration",
            targetView: "Workflow Center",
            sharedBadge: "Shared Workflows",
          },
          {
            id: "d09-notif-sla",
            label: "Notification & SLA Configuration",
            targetView: "Configuration",
            adminOnly: true,
            sharedBadge: "Admin Only",
          },
          {
            id: "d09-audit-logs",
            label: "Audit Logs",
            targetView: "Enterprise Risk",
            sharedBadge: "Immutable Trail",
            requiresAuditOrAdmin: true,
          },
          {
            id: "d09-sys-settings",
            label: "System Settings",
            targetView: "Configuration",
            adminOnly: true,
            sharedBadge: "Admin Only",
          },
        ],
      },
    ],
  },
];

/** IFB banking-specific technology areas & required GRC treatment. */
export const IFB_TECH_GRC_SCOPE_MATRIX: Array<{
  area: string;
  treatment: string;
  navId: string;
  targetView: ItGrcViewKey | string;
}> = [
  {
    area: "IFB Core Banking System",
    treatment: "Product configuration, transaction integrity, access and change controls",
    navId: "d05-cbs-risk",
    targetView: "IT Risk Register",
  },
  {
    area: "Murabaha / Mudarabah / Ijarah systems",
    treatment: "Application controls and technology change impact assessment",
    navId: "d05-cbs-change",
    targetView: "Change & CAB Management",
  },
  {
    area: "Profit distribution systems",
    treatment: "Calculation integrity, batch processing and reconciliation controls",
    navId: "d05-batch-if",
    targetView: "Technology Resilience",
  },
  {
    area: "Digital banking",
    treatment: "Authentication, API, fraud and channel availability controls",
    navId: "d05-mobile-web",
    targetView: "Digital Banking & API",
  },
  {
    area: "Payment integrations",
    treatment: "EthSwitch, payment gateways, mobile money and partner connection assurance",
    navId: "d05-payment-gw",
    targetView: "Digital Banking & API",
  },
  {
    area: "CBS database",
    treatment: "Privileged access, database changes, backup and integrity assurance",
    navId: "d04-db-sec",
    targetView: "Data Center & Database",
  },
  {
    area: "Shariah-sensitive technology changes",
    treatment: "Referral to the authorized Shariah governance function where applicable",
    navId: "d06-ifb-referral",
    targetView: "Change & CAB Management",
  },
  {
    area: "Regulatory compliance",
    treatment: "NBE, INSA and other applicable obligations",
    navId: "d02-nbe-comp",
    targetView: "Tech Compliance Dashboard",
  },
  {
    area: "Outsourcing",
    treatment: "Vendor security, data handling, service continuity and exit arrangements",
    navId: "d05-outsourcing",
    targetView: "Third-Party IT Risk",
  },
];

export interface ResolvedNavSelection {
  domainId?: string;
  domainLabel?: string;
  subcatId?: string;
  subcatLabel?: string;
  itemId: string;
  label: string;
  targetView: string;
  pageContext?: TechGrcPageContext;
}

export function resolveNavItemById(id: string): ResolvedNavSelection | null {
  for (const pinned of TECH_GRC_PINNED_ITEMS) {
    if (pinned.id === id) {
      return {
        itemId: pinned.id,
        label: pinned.label,
        targetView: pinned.targetView,
        pageContext: {
          id: pinned.id,
          title: pinned.label,
          domainLabel: "Technology GRC",
          subcatLabel: pinned.subtitle || "Executive View",
        },
      };
    }
  }
  for (const dom of TECH_GRC_DOMAIN_GROUPS) {
    for (const sub of dom.subcategories) {
      for (const item of sub.items) {
        if (item.id === id) {
          return {
            domainId: dom.id,
            domainLabel: `${dom.number} · ${dom.label}`,
            subcatId: sub.id,
            subcatLabel: sub.label,
            itemId: item.id,
            label: item.label,
            targetView: item.targetView,
            pageContext: {
              id: item.id,
              title: item.label,
              domainLabel: `${dom.number} · ${dom.label}`,
              subcatLabel: sub.label,
              presetSearch: item.presetSearch,
              presetFilter: item.presetFilter,
              contextNote: item.contextNote,
              sharedBadge: item.sharedBadge,
              ifbBoundaryNote: item.ifbBoundaryNote,
            },
          };
        }
      }
    }
  }
  return null;
}

export function findNavSelectionByTargetView(targetView: string): ResolvedNavSelection | null {
  for (const pinned of TECH_GRC_PINNED_ITEMS) {
    if (pinned.targetView === targetView) {
      return resolveNavItemById(pinned.id);
    }
  }
  for (const dom of TECH_GRC_DOMAIN_GROUPS) {
    for (const sub of dom.subcategories) {
      for (const item of sub.items) {
        if (item.targetView === targetView && !item.presetSearch && !item.presetFilter) {
          return resolveNavItemById(item.id);
        }
      }
    }
  }
  for (const dom of TECH_GRC_DOMAIN_GROUPS) {
    for (const sub of dom.subcategories) {
      for (const item of sub.items) {
        if (item.targetView === targetView) {
          return resolveNavItemById(item.id);
        }
      }
    }
  }
  return null;
}

export const TOTAL_TECH_GRC_PAGES = TECH_GRC_DOMAIN_GROUPS.reduce(
  (acc, d) => acc + d.subcategories.reduce((s, sc) => s + sc.items.length, 0),
  0
);
