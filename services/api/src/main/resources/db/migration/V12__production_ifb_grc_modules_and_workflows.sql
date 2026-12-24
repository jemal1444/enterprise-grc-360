-- V12: Production IFB Enterprise GRC 360 modules, Test-Once-Comply-Many controls, Shariah/CAB/Infrastructure workflows & seed data

-- 1. Additional IFB & Banking Regulatory Frameworks (NBE, ISO 27001:2022, AAOIFI GS-1 Rev 2024 / GS-11, INSA, SWIFT, PCI DSS, COBIT, NIST)
insert into grc_framework(code, name, purpose, category, conditional, additional_reference, applicability_status, applicability_note, selected_edition, jurisdiction_scope) values
  ('NBE-IFB', 'National Bank of Ethiopia (NBE)', 'Licensing, IFB governance, risk management, cyber, outsourcing, reporting and supervision', 'CORE_STANDARD', false, false, 'APPLICABLE', 'Binding Ethiopian regulatory directives including NBE SBB/94/2025 (IFB) and Banking Business Proclamation No. 1360/2025.', 'SBB/94/2025 & Proc. 1360/2025', 'Ethiopia — National Bank of Ethiopia'),
  ('ISO-27001', 'ISO/IEC 27001:2022', 'Information security management system and Annex A controls', 'CORE_STANDARD', false, false, 'APPLICABLE', 'Applicable reference edition for the Bank Information Security Management System (ISMS).', 'ISO/IEC 27001:2022', 'Enterprise-wide ISMS'),
  ('AAOIFI-GOV', 'AAOIFI Governance Standards', 'Shariah governance, SSB, Shariah compliance and audit', 'IFB_REFERENCE', false, true, 'SELECTED_EDITIONS', 'AAOIFI GS 1 (Revised 2024, effective Jan 1, 2026) and GS 11 (superseding GS 3 for internal Shariah audit).', 'GS 1 Rev. 2024 & GS 11', 'Islamic Financial Banking Operations'),
  ('AAOIFI-ACC', 'AAOIFI Accounting Standards', 'IFB accounting, financial reporting and investment accounts', 'IFB_REFERENCE', false, true, 'SELECTED_EDITIONS', 'IFB accounting standards covering FAS-2 (Murabaha), FAS-6 (PSIA equity, PER, IRR) and separate IFB ledger reporting.', 'FAS 2024/2026 Edition', 'IFB Financial Reporting'),
  ('INSA', 'INSA Cybersecurity Requirements', 'National cybersecurity and critical financial infrastructure controls', 'CORE_STANDARD', false, false, 'APPLICABLE', 'Ethiopian Information Network Security Administration baseline controls for critical banking infrastructure.', 'INSA Baseline 2025', 'Ethiopia — National Cyber'),
  ('NIST-CSF', 'NIST Cybersecurity Framework', 'Cybersecurity governance, identification, protection, detection, response and recovery', 'CORE_STANDARD', false, false, 'APPLICABLE', 'Structured cyber resilience alignment across SOC, VAPT, and incident response.', 'NIST CSF 2.0', 'Enterprise IT & Cyber'),
  ('SWIFT-CSP', 'SWIFT CSP', 'SWIFT messaging environment security control assurance', 'CONDITIONAL_REGULATION', true, false, 'APPLICABLE', 'Mandatory annual attestation for SWIFT Customer Security Programme controls.', 'CSCF v2025/2026', 'SWIFT Messaging Infrastructure'),
  ('PCI-DSS', 'PCI DSS', 'Payment cardholder data security requirements', 'CONDITIONAL_REGULATION', true, false, 'ASSESSMENT_REQUIRED', 'Applicable across card issuing, ATM switch, and cardholder data environments.', 'PCI DSS v4.0.1', 'Card & Switch Operations'),
  ('COBIT', 'COBIT 2019', 'Enterprise IT governance, change assurance and service delivery processes', 'CORE_STANDARD', false, false, 'APPLICABLE', 'Supports IT change management, CAB clearance, and segregation of duties.', 'COBIT 2019', 'IT Governance')
on conflict (code) do nothing;

-- 2. Unified IFB "Test Once, Comply Many" Priority Controls (ITG, TPR, AUD, SNC, IFB)
insert into control (control_code, title, domain, domain_code, control_objective, control_type, review_frequency, evidence_expectations, shariah_relevant, description, owner, criticality, active) values
  ('ITG-01', 'Change & CAB Clearance Governance', 'Cloud & Technology', 'CLD', 'All core banking, IFB ledger, and DMZ infrastructure changes require risk scoring, security clearance, and CAB/ECAB approval before deployment.', 'Preventive', 'Per-Transaction', 'Approved RFC ticket ID, CAB minutes, security clearance sign-off, and PIR verification.', true, 'All core banking, IFB ledger, and DMZ infrastructure changes require risk scoring, security clearance, and CAB/ECAB approval before deployment.', 'Head of IT Infrastructure', 'CRITICAL', true),
  ('ITG-02', 'Pre-Production System Security & Shariah Clearance', 'Cyber & Resilience', 'CYB', 'New applications and servers must pass hardening checks, VAPT, and Shariah logic verification prior to production cutover.', 'Preventive', 'Per-Transaction', 'Signed Security Clearance Certificate, VAPT closure pack, and linked SSB Fatwa ID.', true, 'New applications and servers must pass hardening checks, VAPT, and Shariah logic verification prior to production cutover.', 'CISO', 'CRITICAL', true),
  ('ITG-03', 'Network & DMZ Segmentation Enforcement', 'Cyber & Resilience', 'CYB', 'Public-facing services and external payment gateways must reside in an isolated DMZ, separated from internal IFB core databases.', 'Preventive', 'Quarterly', 'Firewall rule review logs, FortiGate/FortiWeb policy exports, and verified DMZ architecture diagram.', false, 'Public-facing services and external payment gateways must reside in an isolated DMZ, separated from internal IFB core databases.', 'Head of Cybersecurity Operations', 'CRITICAL', true),
  ('ITG-04', 'Core IFB Privileged Access (PAM) & SoD Control', 'Cyber & Resilience', 'CYB', 'Privileged access to core IFB databases and profit-distribution engines enforces hardware MFA, session recording, and Segregation of Duties.', 'Preventive', 'Quarterly', 'PAM session logs, quarterly access recertification records, and zero-SoD-conflict confirmation.', true, 'Privileged access to core IFB databases and profit-distribution engines enforces hardware MFA, session recording, and Segregation of Duties.', 'IAM Operations', 'CRITICAL', true),
  ('TPR-01', 'Fintech & Payment Processor Onboarding Due Diligence', 'Third-Party Risk', 'TPRM', 'Third-party payment processors and fintech partners undergo cybersecurity, SLA, and Shariah compliance assessment before onboarding.', 'Preventive', 'Per-Transaction', 'Completed Vendor Risk Assessment, signed NDA/SLA, and Shariah compliance review sign-off.', true, 'Third-party payment processors and fintech partners undergo cybersecurity, SLA, and Shariah compliance assessment before onboarding.', 'Vendor Risk Manager', 'CRITICAL', true),
  ('TPR-02', 'DMZ API Gateway mTLS, Certificate & Rate-Limit Controls', 'Third-Party Risk', 'TPRM', 'External APIs (EthSwitch, Telebirr, Safaricom) enforce mTLS/OAuth2, strong TLS encryption, rate limiting, and payload validation in the DMZ.', 'Preventive', 'Continuous', 'API gateway policy config, SSL/TLS OV/EV certificate expiry inventory, and WAF payload validation rules.', false, 'External APIs enforce mTLS/OAuth2, strong TLS encryption, rate limiting, and payload validation in the DMZ.', 'Head of Digital Banking', 'CRITICAL', true),
  ('TPR-03', 'Continuous Vendor SLA, TLS & Shariah Monitoring', 'Third-Party Risk', 'TPRM', 'Vendor SLA breaches, expired security certificates, or non-Shariah revenue triggers are tracked and escalated automatically.', 'Detective', 'Monthly', 'Certificate expiry alerts, monthly vendor SLA breach logs, and annual vendor audit scorecard.', true, 'Vendor SLA breaches, expired security certificates, or non-Shariah revenue triggers are tracked and escalated automatically.', 'Vendor Risk Manager', 'HIGH', true),
  ('AUD-01', 'Dual IT/IS & Shariah Annual Audit Universe Planning', 'Continuous Assurance', 'CONT', 'Annual audit plan covers both IT/Information Security controls and Shariah compliance across all IFB branches and digital channels.', 'Directive', 'Annual', 'Board Audit Committee & SSB approved Annual Audit Plan and risk-scored audit universe.', true, 'Annual audit plan covers both IT/Information Security controls and Shariah compliance across all IFB branches and digital channels.', 'Chief Audit Executive', 'CRITICAL', true),
  ('AUD-02', 'Automated Murabaha & Contract Sequencing Audit', 'Islamic Finance & Shariah Governance', 'IFB', 'Continuous audit rules flag core banking transactions where sale execution precedes bank asset ownership (Murabaha sequence breach).', 'Detective', 'Continuous', 'Core banking exception logs and timestamped purchase-ownership-sale contract audit trail.', true, 'Continuous audit rules flag core banking transactions where sale execution precedes bank asset ownership.', 'Head of Shariah Audit', 'CRITICAL', true),
  ('AUD-03', 'Unified Audit Gap & Regulatory CAPA Closure Gate', 'Continuous Assurance', 'CONT', 'All NBE inspection findings, ISO non-conformities, and Shariah audit gaps are tracked with owner deadlines and independent evidence validation.', 'Corrective', 'Monthly', 'CAPA closure tickets, verified remediation artifacts, and independent CAE/Shariah Audit sign-off.', true, 'All NBE inspection findings, ISO non-conformities, and Shariah audit gaps are tracked with owner deadlines and independent evidence validation.', 'Chief Audit Executive', 'CRITICAL', true),
  ('SNC-01', 'Mandatory SSB Fatwa Linkage Prior to IFB Activation', 'Islamic Finance & Shariah Governance', 'IFB', 'No IFB product, contract template, or core banking calculation formula can be activated without a linked SSB Fatwa approval.', 'Preventive', 'Per-Transaction', 'Digital SSB Fatwa ID linked directly to Core Banking Product Code and contract template version.', true, 'No IFB product, contract template, or core banking calculation formula can be activated without a linked SSB Fatwa approval.', 'Head of Shariah Governance', 'CRITICAL', true),
  ('SNC-02', 'Non-Permissible Income Isolation & Charity Purification', 'Islamic Finance & Shariah Governance', 'IFB', 'Non-permissible income (e.g., late payment penalties) is automatically isolated into a Charity Fund account and blocked from Bank P&L.', 'Corrective', 'Quarterly', 'GL Charity Account reconciliation report, non-permissible income schedule, and SSB disbursement receipts.', true, 'Non-permissible income is automatically isolated into a Charity Fund account and blocked from Bank P&L.', 'Financial Controller', 'CRITICAL', true),
  ('SNC-03', 'PSIA Profit Distribution, PER & IRR Reserve Lock', 'Islamic Finance & Shariah Governance', 'IFB', 'Mudarabah/Wakalah profit-sharing ratios, PER, and IRR calculations are locked against unauthorized manual overrides.', 'Preventive', 'Monthly', 'Profit distribution calculation audit logs, DB integrity checksums, and Mudarabah/Wakalah weightage proofs.', true, 'Mudarabah/Wakalah profit-sharing ratios, PER, and IRR calculations are locked against unauthorized manual overrides.', 'Head of Islamic Finance Operations', 'CRITICAL', true),
  ('IFB-01', 'Segregated IFB Books & Separate Ledger Accounting', 'Islamic Finance & Shariah Governance', 'IFB', 'Maintain complete accounting separation between IFB funds, ledgers, and conventional operations without commingling.', 'Preventive', 'Monthly', 'Chart-of-accounts segregation verification, daily IFB trial balance reconciliation, and NBE return proof.', true, 'Maintain complete accounting separation between IFB funds, ledgers, and conventional operations.', 'Financial Controller', 'CRITICAL', true),
  ('IFB-02', 'IFB Product Transaction & Accounting Assurance', 'Islamic Finance & Shariah Governance', 'IFB', 'Validate Ijarah asset possession, Mudarabah capital deployment, and Musharakah equity sharing against AAOIFI FAS & Shariah standards.', 'Detective', 'Quarterly', 'Sampled CBS contract execution files, AAOIFI accounting policy checklist, and Shariah compliance report.', true, 'Validate IFB product transactions against AAOIFI accounting and Shariah standards.', 'Head of Shariah Governance', 'HIGH', true)
on conflict (control_code) do nothing;

-- Multi-framework mappings for priority IFB controls ("Test Once, Comply Many")
with pairs(ctrl_code, fw_code, clause_ref, rationale) as (
  values
    ('ITG-01', 'NBE-IFB', 'NBE Cyber Risk Mgmt Directive (Change & Release Mgmt)', 'Enforces formal RFC, security review, and CAB/ECAB approval on core banking and DMZ changes.'),
    ('ITG-01', 'ISO-27001', 'Annex A.8.32 · Change Management', 'Documents controlled testing, approval, and post-implementation review before production release.'),
    ('ITG-01', 'IFSB', 'IFSB-10 · IT Governance & Operational Risk', 'Safeguards IFB ledger and operational integrity during system updates.'),
    ('ITG-01', 'COBIT', 'BAI06 · Managed IT Changes', 'Aligns enterprise RFC categorization and CAB accountability.'),
    ('ITG-02', 'NBE-IFB', 'NBE Risk Management Guidelines (IT Systems)', 'Requires pre-production hardening, VAPT, and Shariah logic sign-off.'),
    ('ITG-02', 'ISO-27001', 'Annex A.8.25 & A.8.29 · Secure SDLC & Security Testing', 'Requires VAPT clearance certificates prior to cutover.'),
    ('ITG-02', 'AAOIFI-GOV', 'AAOIFI GS 1 (Rev. 2024) · Shariah Product & System Approval', 'Links Shariah Supervisory Board Fatwa approval to system activation.'),
    ('ITG-03', 'NBE-IFB', 'NBE Cyber Directive (Network Security & Segmentation)', 'Isolates external payment gateways in DMZ away from core IFB databases.'),
    ('ITG-03', 'ISO-27001', 'Annex A.8.20 & A.8.22 · Networks Security & Segregation', 'Enforces firewall segmentation and periodic DMZ rule review.'),
    ('ITG-04', 'NBE-IFB', 'NBE Cyber Directive (Identity & Access Control)', 'Enforces PAM MFA, session recording, and SoD on IFB core databases.'),
    ('ITG-04', 'ISO-27001', 'Annex A.5.15 & A.8.2 · Access Control & Privileged Rights', 'Restricts and monitors administrative privileges.'),
    ('TPR-01', 'NBE-IFB', 'NBE Outsourcing & Cyber Directives (Third-Party Risk)', 'Mandates pre-onboarding cyber, SLA, and Shariah due diligence for fintechs.'),
    ('TPR-01', 'ISO-27001', 'Annex A.5.19 · Information Security in Supplier Relationships', 'Establishes supplier risk assessment and NDA/SLA enforcement.'),
    ('TPR-02', 'NBE-IFB', 'NBE Cyber Directive (Cryptography & API Security)', 'Enforces mTLS/OAuth2, strong TLS, and rate limiting across payment APIs.'),
    ('TPR-02', 'ISO-27001', 'Annex A.8.24 & A.8.26 · Cryptography & Application Security', 'Controls external API cryptography and payload validation.'),
    ('TPR-03', 'AAOIFI-GOV', 'AAOIFI GS 11 / GS 3 · Continuous Shariah Review of Suppliers', 'Escalates supplier SLA breaks, cert expiry, and non-Shariah triggers.'),
    ('AUD-01', 'NBE-IFB', 'NBE Directive SBB/94/2025 · Internal & Shariah Audit Mandate', 'Covers both IT/IS security controls and Shariah compliance in the annual audit plan.'),
    ('AUD-01', 'AAOIFI-GOV', 'AAOIFI GS 11 · Internal Shariah Audit', 'Ensures independent risk-based Shariah audit universe and annual planning.'),
    ('AUD-01', 'ISO-27001', 'Clause 9.2 & A.5.35 · Internal Audit & Independent Review', 'Maintains annual ISMS audit independence and coverage.'),
    ('AUD-02', 'AAOIFI-SHARIAH', 'AAOIFI SS-8 & FAS-2 · Murabaha Transaction Sequencing', 'Continuously monitors CBS logs so bank asset ownership precedes client sale.'),
    ('AUD-03', 'ISO-27001', 'Clause 10.2 · Nonconformity and Corrective Action', 'Tracks NBE, ISO, and Shariah gaps with verified remediation evidence.'),
    ('SNC-01', 'NBE-IFB', 'NBE Directive SBB/94/2025 & Proc. 1360/2025 · Shariah Advisory Committee', 'Blocks IFB product or formula launch without a registered SSB Fatwa ID.'),
    ('SNC-01', 'AAOIFI-GOV', 'AAOIFI GS 1 (Rev. 2024) · SSB Rulings & Product Sign-Off', 'Links digital Fatwa references to core banking product definitions.'),
    ('SNC-02', 'AAOIFI-SHARIAH', 'AAOIFI SS-8 & GS 11 · Non-Permissible Income Purification', 'Isolates non-permissible income into a segregated Charity Fund account.'),
    ('SNC-03', 'AAOIFI-ACC', 'AAOIFI FAS-6 & IFSB-4 · PSIA Profit, PER & IRR Governance', 'Locks Mudarabah/Wakalah profit distribution formulas and reserve pools.'),
    ('IFB-01', 'NBE-IFB', 'NBE SBB/94/2025 · Segregation of IFB Accounting Records', 'Maintains completely separate IFB accounting ledgers and balance sheets.'),
    ('IFB-02', 'AAOIFI-ACC', 'AAOIFI Accounting & Shariah Transaction Standards', 'Provides continuous assurance across Murabaha, Ijarah, Mudarabah, and Wakalah.')
)
insert into framework_control_mapping (
  framework_id, control_id, clause_reference, mapping_rationale,
  mapping_status, maker_username, checker_username, checker_notes, checked_at,
  independent_review_status, independent_reviewer, independent_review_notes, independent_reviewed_at
)
select f.id, c.id, p.clause_ref, p.rationale,
       'APPROVED', 'Enterprise GRC Manager', 'Chief GRC Officer',
       'Approved unified IFB/NBE/ISO Test-Once-Comply-Many control mapping.', now(),
       'VERIFIED', 'Chief Audit Executive',
       'Independently verified against NBE, AAOIFI, IFSB, and ISO/IEC 27001:2022 criteria.', now()
from pairs p
join control c on c.control_code = p.ctrl_code
join grc_framework f on f.code = p.fw_code
on conflict (framework_id, control_id, clause_reference) do nothing;

-- 3. Extend V2 domain tables so every module field is database-backed
alter table obligation add column if not exists framework_code varchar(64);
alter table obligation add column if not exists jurisdiction varchar(120) default 'Ethiopia — NBE';
alter table obligation add column if not exists compliance_status varchar(40) default 'NOT_ASSESSED';
alter table obligation add column if not exists linked_control_code varchar(80);
alter table obligation add column if not exists assessment_notes text;
alter table obligation add column if not exists due_date date;
alter table obligation add column if not exists updated_at timestamptz not null default now();

alter table vendor add column if not exists api_integration varchar(120);
alter table vendor add column if not exists shariah_compliant boolean not null default true;
alter table vendor add column if not exists tls_cert_expiry date;
alter table vendor add column if not exists sla_status varchar(40) default 'MEETING_SLA';
alter table vendor add column if not exists last_assessment_date date;
alter table vendor add column if not exists next_review_date date;
alter table vendor add column if not exists risk_score int default 8;
alter table vendor add column if not exists exit_plan_status varchar(40) default 'DOCUMENTED';
alter table vendor add column if not exists assessment_notes text;
alter table vendor add column if not exists updated_at timestamptz not null default now();

alter table indicator add column if not exists domain varchar(100) default 'Enterprise Risk';
alter table indicator add column if not exists current_value numeric(18,4) default 0;
alter table indicator add column if not exists target_value numeric(18,4) default 0;
alter table indicator add column if not exists direction varchar(30) default 'LOWER_IS_BETTER';
alter table indicator add column if not exists breach_status varchar(20) default 'GREEN';
alter table indicator add column if not exists escalation_note text;
alter table indicator add column if not exists last_measured_at timestamptz default now();

alter table policy_record add column if not exists category varchar(100) default 'Governance & Risk';
alter table policy_record add column if not exists shariah_reviewed boolean not null default false;
alter table policy_record add column if not exists acknowledgement_pct int default 0;
alter table policy_record add column if not exists summary text;
alter table policy_record add column if not exists updated_at timestamptz not null default now();

alter table incident add column if not exists category varchar(60) default 'OPERATIONAL';
alter table incident add column if not exists financial_impact numeric(18,2) default 0;
alter table incident add column if not exists non_permissible_amount numeric(18,2) default 0;
alter table incident add column if not exists charity_ledger_ref varchar(120);
alter table incident add column if not exists capa_action text;
alter table incident add column if not exists due_date date;
alter table incident add column if not exists updated_at timestamptz not null default now();

alter table privacy_processing add column if not exists classification varchar(40) default 'CONFIDENTIAL';
alter table privacy_processing add column if not exists cross_border_transfer boolean not null default false;
alter table privacy_processing add column if not exists dpia_status varchar(40) default 'COMPLETED';
alter table privacy_processing add column if not exists status varchar(40) default 'ACTIVE';
alter table privacy_processing add column if not exists last_reviewed_at date default current_date;

alter table program_initiative add column if not exists release_phase varchar(20) default 'R1';
alter table program_initiative add column if not exists domain varchar(120) default 'Platform Core';
alter table program_initiative add column if not exists budget_status varchar(40) default 'ON_TRACK';
alter table program_initiative add column if not exists milestones_notes text;
alter table program_initiative add column if not exists updated_at timestamptz not null default now();

-- 4. New Domain B, Domain C, Domain A & Configuration tables
create table if not exists shariah_ruling (
  id bigserial primary key,
  ruling_code varchar(80) unique not null,
  title varchar(250) not null,
  product_code varchar(80),
  contract_type varchar(80) not null,
  ssb_scholar_chair varchar(160) not null,
  aaoifi_ref varchar(160),
  nbe_ref varchar(160),
  effective_date date,
  status varchar(40) not null default 'FATWA_ISSUED',
  ruling_summary text,
  updated_at timestamptz not null default now()
);

create table if not exists ifb_product (
  id bigserial primary key,
  product_code varchar(80) unique not null,
  name varchar(220) not null,
  contract_type varchar(80) not null,
  ruling_code varchar(80),
  cbs_ledger_code varchar(80),
  profit_sharing_ratio varchar(80),
  per_irr_reserve_policy varchar(180),
  security_cleared boolean not null default false,
  status varchar(40) not null default 'ACTIVE',
  owner varchar(160),
  updated_at timestamptz not null default now()
);

create table if not exists purification_ledger (
  id bigserial primary key,
  entry_code varchar(80) unique not null,
  source_type varchar(160) not null,
  product_code varchar(80),
  amount_etb numeric(18,2) not null default 0,
  currency varchar(16) not null default 'ETB',
  charity_account varchar(160) not null,
  disbursement_status varchar(40) not null default 'ISOLATED',
  ssb_approval_ref varchar(120),
  recorded_date date default current_date,
  notes text,
  updated_at timestamptz not null default now()
);

create table if not exists governance_resolution (
  id bigserial primary key,
  resolution_code varchar(80) unique not null,
  committee_name varchar(160) not null,
  meeting_date date,
  title varchar(250) not null,
  owner varchar(160) not null,
  due_date date,
  status varchar(40) not null default 'OPEN',
  decision_summary text,
  updated_at timestamptz not null default now()
);

create table if not exists change_request (
  id bigserial primary key,
  rfc_code varchar(80) unique not null,
  title varchar(250) not null,
  change_type varchar(40) not null default 'NORMAL',
  system_tier varchar(120) not null default 'IFB Core Banking',
  risk_score int not null default 10,
  security_clearance varchar(40) not null default 'PENDING',
  shariah_impact_required boolean not null default false,
  shariah_clearance varchar(40) not null default 'NOT_REQUIRED',
  cab_status varchar(40) not null default 'CAB_REVIEW',
  owner varchar(160),
  target_date date,
  rollback_plan text,
  pir_notes text,
  updated_at timestamptz not null default now()
);

create table if not exists workspace_config (
  id bigint primary key,
  organization_name varchar(220) not null default 'Hijra Bank · IFB Enterprise GRC 360',
  ifb_operating_model varchar(80) not null default 'FULL_FLEDGED_IFB',
  default_review_cadence varchar(40) not null default 'Quarterly',
  risk_appetite_threshold int not null default 12,
  overdue_escalation_days int not null default 7,
  enforce_shariah_launch_gate boolean not null default true,
  updated_by varchar(160) default 'admin',
  updated_at timestamptz not null default now()
);

insert into workspace_config (id, organization_name, ifb_operating_model, default_review_cadence, risk_appetite_threshold, overdue_escalation_days, enforce_shariah_launch_gate, updated_by)
values (1, 'Hijra Bank · IFB Enterprise GRC 360', 'FULL_FLEDGED_IFB', 'Quarterly', 12, 7, true, 'admin')
on conflict (id) do nothing;

-- 5. Seed production records across Obligations, Vendors, Policies, Shariah, CAB, Incidents, Indicators, Privacy, Program, and IT Infrastructure
insert into obligation (reference_code, title, source, framework_code, jurisdiction, effective_date, due_date, owner, status, compliance_status, linked_control_code, assessment_notes)
select * from (values
  ('NBE-SBB-94-2025', 'Interest-Free Banking Licensing, Shariah Committee & Audit Independence', 'NBE Directive SBB/94/2025', 'NBE-IFB', 'Ethiopia — NBE', date '2025-07-01', date '2026-12-31', 'Head of Shariah Governance', 'COMPLIANT', 'COMPLIANT', 'SNC-01', 'SSB charter, independent Shariah Audit, and Shariah Compliance function active.'),
  ('NBE-PROC-1360', 'Banking Business Proclamation — IFB Governance & Central Shariah Board Readiness', 'Proclamation No. 1360/2025', 'NBE-IFB', 'Ethiopia — NBE', date '2025-03-01', date '2026-12-31', 'Chief Compliance Officer', 'COMPLIANT', 'COMPLIANT', 'IFB-01', 'Segregated IFB ledger accounting and governance disclosures aligned.'),
  ('NBE-CYB-2024', 'NBE Cyber Risk Management Directive — Change, DMZ & PAM Controls', 'NBE Cyber Risk Mgmt Directive', 'NBE-IFB', 'Ethiopia — NBE', date '2024-09-01', date '2026-12-28', 'CISO', 'PARTIALLY_COMPLIANT', 'PARTIALLY_COMPLIANT', 'ITG-03', 'DMZ isolation active; quarterly PAM session review evidence refresh in progress.'),
  ('AAOIFI-GS1-2024', 'AAOIFI GS 1 (Revised 2024) — SSB Appointment, Composition & Fatwa Lifecycle', 'AAOIFI Governance Standards', 'AAOIFI-GOV', 'IFB Global Standard', date '2026-01-01', date '2026-12-31', 'Head of Shariah Governance', 'COMPLIANT', 'COMPLIANT', 'SNC-01', 'Effective Jan 1, 2026; integrated into digital Fatwa register.'),
  ('AAOIFI-GS11', 'AAOIFI GS 11 — Internal Shariah Audit (Superseding GS 3)', 'AAOIFI Governance Standards', 'AAOIFI-GOV', 'IFB Global Standard', date '2025-01-01', date '2026-12-31', 'Chief Audit Executive', 'COMPLIANT', 'COMPLIANT', 'AUD-01', 'Dual IT & Shariah annual audit plan updated to GS 11 taxonomy.'),
  ('ISO-27001-ISMS', 'ISO/IEC 27001:2022 Annex A Control Baseline & ISMS Internal Audit', 'ISO/IEC 27001:2022', 'ISO-27001', 'Enterprise-wide', date '2025-01-01', date '2027-01-31', 'CISO', 'PARTIALLY_COMPLIANT', 'PARTIALLY_COMPLIANT', 'ITG-02', 'Annex A.8.25/A.8.32 active; AI IS Audit remediation actions tracked to closure.')
) as v(reference_code, title, source, framework_code, jurisdiction, effective_date, due_date, owner, status, compliance_status, linked_control_code, assessment_notes)
where not exists (select 1 from obligation o where o.reference_code = v.reference_code);

insert into vendor (vendor_code, name, service_category, criticality, owner, status, api_integration, shariah_compliant, tls_cert_expiry, sla_status, last_assessment_date, next_review_date, risk_score, exit_plan_status, assessment_notes) values
  ('VND-ETH-01', 'EthSwitch National Payment Switch', 'Payment Switch & Clearing', 'CRITICAL', 'Head of Digital Banking', 'ACTIVE', 'EthSwitch ISO-8583 / REST mTLS', true, date '2027-06-30', 'MEETING_SLA', date '2026-10-15', date '2027-04-15', 8, 'TESTED', 'mTLS certificates valid; 99.97% availability verified.'),
  ('VND-TEL-02', 'Telebirr Payment Gateway', 'Mobile Money & Wallet API', 'CRITICAL', 'Head of Digital Banking', 'ACTIVE', 'Telebirr Merchant API Gateway (DMZ)', true, date '2027-02-14', 'MEETING_SLA', date '2026-09-20', date '2027-03-20', 9, 'DOCUMENTED', 'Certificate renewal scheduled 45 days prior to expiry; no interest-bearing wallet float.'),
  ('VND-SAF-03', 'Safaricom Ethiopia M-Pesa Integration', 'Mobile Wallet & API Rail', 'HIGH', 'Vendor Risk Manager', 'ACTIVE', 'M-Pesa Daraja API (OAuth2 + mTLS)', true, date '2027-01-20', 'WATCHLIST', date '2026-08-10', date '2027-01-10', 14, 'DOCUMENTED', 'TLS cert expiry approaching in January; renewal ticket issued under TPR-03.'),
  ('VND-CBS-04', 'Path Solutions iMAL Core IFB Platform', 'Islamic Core Banking System', 'CRITICAL', 'CIO', 'ACTIVE', 'Internal Core Banking Bus (Segregated Tier)', true, date '2027-09-01', 'MEETING_SLA', date '2026-11-05', date '2027-05-05', 6, 'TESTED', 'AAOIFI-compliant Murabaha, Mudarabah, Ijarah & PER/IRR profit distribution engine.')
on conflict (vendor_code) do nothing;

insert into policy_record (policy_code, title, version, owner, status, effective_date, review_date, category, shariah_reviewed, acknowledgement_pct, summary) values
  ('POL-SH-01', 'Shariah Governance & Supervisory Board Charter Policy', 'v3.1', 'Head of Shariah Governance', 'ACTIVE', date '2026-01-15', date '2027-01-15', 'Shariah Governance', true, 98, 'Defines SSB independence, Fatwa issuance lifecycle, and pre-launch Shariah gate per NBE SBB/94/2025 & AAOIFI GS 1.'),
  ('POL-SEC-01', 'Information Security & Acceptable AI Use Policy', 'v2.4', 'CISO', 'ACTIVE', date '2026-03-01', date '2027-03-01', 'Information Security', true, 94, 'Enforces ISO/IEC 27001:2022 controls, DMZ isolation, PAM MFA, and permitted/prohibited AI usage guidelines.'),
  ('POL-CHG-02', 'IT Change Management & CAB Security Clearance Policy', 'v2.0', 'Head of IT Infrastructure', 'ACTIVE', date '2026-04-10', date '2027-04-10', 'IT Change & Operations', true, 96, 'Mandates security risk scoring, VAPT check, and SSB sign-off for IFB formula or core ledger changes.'),
  ('POL-TPRM-03', 'Third-Party, Fintech API & Outsourcing Risk Policy', 'v1.8', 'Vendor Risk Manager', 'IN_REVIEW', date '2026-06-01', date '2026-12-31', 'Third-Party Risk', true, 89, 'Updated for continuous TLS certificate monitoring, exit plans, and Shariah non-permissible revenue screening.')
on conflict (policy_code) do nothing;

insert into shariah_ruling (ruling_code, title, product_code, contract_type, ssb_scholar_chair, aaoifi_ref, nbe_ref, effective_date, status, ruling_summary) values
  ('FTW-2026-01', 'Murabaha Vehicle & Equipment Asset Sequencing Approval', 'IFB-MRB-01', 'Murabaha', 'Sheikh Dr. Abdurahman Ali (SSB Chair)', 'AAOIFI SS-8 / FAS-2', 'NBE SBB/94/2025 Art. 7', date '2026-01-10', 'FATWA_ISSUED', 'Bank must obtain verified legal possession and constructive risk prior to executing the client Murabaha sale contract.'),
  ('FTW-2026-02', 'Mudarabah Investment Account Weightage, PER & IRR Governance', 'IFB-MDR-01', 'Mudarabah', 'Sheikh Dr. Abdurahman Ali (SSB Chair)', 'AAOIFI FAS-6 / IFSB-4', 'NBE IFB Profit Distribution Guidelines', date '2026-02-01', 'FATWA_ISSUED', 'Locks Mudarabah profit-sharing weights and restricts PER/IRR reserve adjustments to dual Finance + SSB sign-off.'),
  ('FTW-2026-03', 'Digital Wakalah Merchant Liquidity Facility', 'IFB-WKL-01', 'Wakalah', 'Sheikh Dr. Abdurahman Ali (SSB Chair)', 'AAOIFI SS-23', 'NBE SBB/94/2025', date '2026-05-15', 'FATWA_ISSUED', 'Permits digital Wakalah agency fee structure via Telebirr/EthSwitch rails with strict segregation from conventional float.'),
  ('FTW-2026-04', 'Ijarah Muntahia Bittamleek Commercial Asset Lease', 'IFB-IJR-01', 'Ijarah', 'Sheikh Dr. Abdurahman Ali (SSB Chair)', 'AAOIFI SS-9', 'NBE SBB/94/2025', date '2026-06-01', 'PENDING_SSB', 'Independent transfer-of-ownership undertaking agreement under final SSB scholar verification.')
on conflict (ruling_code) do nothing;

insert into ifb_product (product_code, name, contract_type, ruling_code, cbs_ledger_code, profit_sharing_ratio, per_irr_reserve_policy, security_cleared, status, owner) values
  ('IFB-MRB-01', 'Murabaha Trade & Asset Financing', 'Murabaha', 'FTW-2026-01', 'GL-IFB-2100', 'Fixed Cost-Plus Markup', 'N/A (Fixed Markup Contract)', true, 'ACTIVE', 'Head of Islamic Financing'),
  ('IFB-MDR-01', 'Mudarabah Unrestricted Investment Account (PSIA)', 'Mudarabah', 'FTW-2026-02', 'GL-IFB-3100', '70% IAH / 30% Mudarib', 'PER Cap 1.5% / IRR Cap 1.0%', true, 'ACTIVE', 'Head of IFB Treasury'),
  ('IFB-WKL-01', 'Wakalah Digital SME Settlement', 'Wakalah', 'FTW-2026-03', 'GL-IFB-2400', 'Fixed Agency Fee + Incentive', 'N/A (Agency Mandate)', true, 'ACTIVE', 'Head of Digital Banking'),
  ('IFB-IJR-01', 'Ijarah Fleet & Equipment Lease-to-Own', 'Ijarah', 'FTW-2026-04', 'GL-IFB-2200', 'Rental Schedule Indexed', 'Takaful Asset Insurance Required', false, 'PENDING_APPROVAL', 'Head of Islamic Financing')
on conflict (product_code) do nothing;

insert into purification_ledger (entry_code, source_type, product_code, amount_etb, currency, charity_account, disbursement_status, ssb_approval_ref, recorded_date, notes) values
  ('PUR-2026-Q3', 'Murabaha Late Payment Penalty Isolation', 'IFB-MRB-01', 148500.00, 'ETB', 'GL-CHARITY-9901 (Segregated)', 'DISBURSED', 'SSB-RES-2026-14', date '2026-10-12', 'Disbursed to SSB-approved community medical & education waqf; zero impact on Bank P&L.'),
  ('PUR-2026-Q4', 'Correspondent Fee & Incidental Non-Permissible Income', 'IFB-WKL-01', 62350.00, 'ETB', 'GL-CHARITY-9901 (Segregated)', 'ISOLATED', 'Pending Q4 SSB Sign-Off', date '2026-12-10', 'Automatically isolated from GL operating revenue pending Q4 SSB disbursement resolution.')
on conflict (entry_code) do nothing;

insert into governance_resolution (resolution_code, committee_name, meeting_date, title, owner, due_date, status, decision_summary) values
  ('RES-BOD-2026-09', 'Board Risk & IT Committee', date '2026-11-18', 'Approve 2027 Cybersecurity & DMZ Hardening Capital Allocation', 'CISO', date '2026-12-30', 'IN_PROGRESS', 'Mandated hardware MFA rollout for 100% of IFB database PAM sessions and automated TLS cert expiry alerts.'),
  ('RES-SSB-2026-15', 'Shariah Supervisory Board (SSB)', date '2026-12-02', 'Enforce Automated CBS Sequence Lock on Murabaha Purchase Orders', 'CIO', date '2026-12-28', 'IN_PROGRESS', 'Core banking workflow updated so invoice sale cannot trigger prior to recorded bank ownership timestamp.'),
  ('RES-AUD-2026-11', 'Audit Committee', date '2026-11-25', 'Ratify Combined IT Security & Shariah Audit Plan (Q1-Q4 2027)', 'Chief Audit Executive', date '2026-12-20', 'COMPLETED', 'Approved unified audit universe covering core banking, EthSwitch/Telebirr APIs, and AI governance.')
on conflict (resolution_code) do nothing;

insert into change_request (rfc_code, title, change_type, system_tier, risk_score, security_clearance, shariah_impact_required, shariah_clearance, cab_status, owner, target_date, rollback_plan, pir_notes) values
  ('RFC-2026-104', 'Enforce Mandatory Asset-Ownership Timestamp Validation in Murabaha Module', 'NORMAL', 'IFB Core Banking Ledger', 14, 'CLEARED', true, 'CLEARED', 'APPROVED', 'Core Banking Lead', date '2026-12-26', 'Feature flag revert to v4.2 validation hook with snapshot restore.', 'Scheduled for post-deployment Shariah Audit sampling.'),
  ('RFC-2026-108', 'Rotate DMZ API Gateway mTLS Root Bundle for Telebirr & EthSwitch', 'STANDARD', 'DMZ & API Gateway', 9, 'CLEARED', false, 'NOT_REQUIRED', 'DEPLOYED', 'Head of Digital Banking', date '2026-12-15', 'Instant certificate chain rollback on active-passive FortiWeb pair.', 'PIR completed with 0 dropped payment transactions.'),
  ('RFC-2026-112', 'Upgrade PSIA Mudarabah Monthly Weightage Batch Engine (v2.1)', 'NORMAL', 'Profit Distribution Engine', 16, 'PENDING', true, 'PENDING', 'CAB_REVIEW', 'Head of Islamic Finance Operations', date '2027-01-05', 'Restore pre-batch database checkpoint and revert calculation package.', 'Awaiting VAPT clearance under ITG-02 and SSB formula attestation under SNC-01.')
on conflict (rfc_code) do nothing;

insert into incident (incident_code, title, category, severity, occurred_at, reported_by, owner, status, root_cause, financial_impact, non_permissible_amount, charity_ledger_ref, capa_action, due_date) values
  ('INC-SNCR-2026-04', 'Murabaha Asset Invoice Timestamp Skew on 3 Branch Deals', 'SHARIAH_SNCR', 'HIGH', now() - interval '9 days', 'Shariah Audit Bot', 'Islamic Financing Operations', 'IN_PROGRESS', 'Branch officer uploaded supplier invoice prior to central procurement possession confirmation.', 0, 18400.00, 'GL-CHARITY-9901', 'Isolated ETB 18,400 profit into charity purification ledger and deployed RFC-2026-104 hard block.', date '2026-12-28'),
  ('INC-CYB-2026-11', 'Unauthorized API Burst Attempt Blocked on Telebirr DMZ Endpoint', 'CYBER', 'MEDIUM', now() - interval '4 days', 'FortiSIEM SOC', 'SOC Lead', 'MITIGATED', 'External misconfigured partner retry loop exceeded rate threshold.', 0, 0, null, 'WAF rate-limit rule tightened and partner notified under TPR-02.', date '2026-12-22')
on conflict (incident_code) do nothing;

insert into indicator (code, name, indicator_type, domain, threshold, current_value, target_value, direction, unit, owner, status, breach_status, escalation_note) values
  ('KRI-CYB-01', 'Critical CVEs Open Beyond 14-Day Patch SLA', 'KRI', 'Cyber & Resilience', 2, 1, 0, 'LOWER_IS_BETTER', 'CVEs', 'Head of Cybersecurity Operations', 'ACTIVE', 'AMBER', '1 critical CVE scheduled for maintenance window patching within 72 hours.'),
  ('KRI-SNC-01', 'Murabaha Contract Sequence Exception Rate', 'KRI', 'Shariah Compliance', 0, 0.2, 0, 'LOWER_IS_BETTER', '%', 'Head of Shariah Governance', 'ACTIVE', 'RED', 'Triggered by INC-SNCR-2026-04; hard CBS timestamp lock deploying under RFC-2026-104.'),
  ('KPI-TPRM-01', 'Critical Third-Party APIs with Valid OV/EV TLS & mTLS', 'KPI', 'Third-Party Risk', 95, 100, 100, 'HIGHER_IS_BETTER', '%', 'Head of Digital Banking', 'ACTIVE', 'GREEN', 'All active EthSwitch, Telebirr, and M-Pesa endpoints verified.'),
  ('KPI-AUD-01', 'Audit & NBE High-Risk CAPA On-Time Closure Rate', 'KPI', 'Internal Audit', 85, 88, 95, 'HIGHER_IS_BETTER', '%', 'Chief Audit Executive', 'ACTIVE', 'GREEN', 'Tracked monthly to Audit Committee and Board Risk Committee.')
on conflict (code) do nothing;

insert into privacy_processing (activity_name, purpose, data_categories, lawful_basis, owner, retention_period, risk_level, classification, cross_border_transfer, dpia_status, status)
select * from (values
  ('IFB Customer KYC & Biometric Onboarding', 'Statutory AML/KYC verification and customer due diligence for Murabaha & Mudarabah accounts', 'Full Name, National ID/Fayda, Biometrics, Source of Funds', 'Legal Obligation (NBE / FIU)', 'Data Protection Officer', '10 Years Post-Closure', 'HIGH', 'RESTRICTED', false, 'COMPLETED', 'ACTIVE'),
  ('Digital Wallet & EthSwitch Payment Clearing', 'Real-time payment routing and settlement via EthSwitch, Telebirr, and Safaricom APIs', 'Account Reference, MSISDN, Transaction Amount, Timestamp', 'Contractual Performance', 'Head of Digital Banking', '7 Years', 'HIGH', 'CONFIDENTIAL', false, 'COMPLETED', 'ACTIVE'),
  ('AI Credit & Fraud Anomaly Scoring Telemetry', 'Automated fraud detection and credit risk triage with human-in-the-loop review', 'Anonymized Behavioral Signals, Transaction Velocity', 'Legitimate Interest & Governance', 'Chief Risk Officer', '3 Years (Masked)', 'MEDIUM', 'CONFIDENTIAL', false, 'IN_REVIEW', 'ACTIVE')
) as v(activity_name, purpose, data_categories, lawful_basis, owner, retention_period, risk_level, classification, cross_border_transfer, dpia_status, status)
where not exists (select 1 from privacy_processing p where p.activity_name = v.activity_name);

insert into program_initiative (code, title, release_phase, domain, owner, start_date, target_date, status, progress, budget_status, milestones_notes) values
  ('GRC-R1', 'R1: Core GRC Platform, RBAC, Master Control Library & ERM', 'R1', 'Core Governance & Risk', 'Chief GRC Officer', date '2026-01-15', date '2026-05-30', 'COMPLETED', 100, 'ON_TRACK', '104 master controls, 25 regulatory frameworks, and enterprise risk audit log live.'),
  ('GRC-R2', 'R2: Shariah Governance, IFB Product Contracts & SSB Workflows', 'R2', 'Islamic Finance (IFB)', 'Head of Shariah Governance', date '2026-05-01', date '2026-09-30', 'COMPLETED', 100, 'ON_TRACK', 'SSB Fatwa linkage, IFB product register, and charity purification ledger operational.'),
  ('GRC-R3', 'R3: IT/Cyber GRC, ISO 27001:2022, CAB Clearance & VAPT', 'R3', 'Cyber & IT Assurance', 'CISO', date '2026-08-01', date '2026-12-31', 'IN_PROGRESS', 85, 'ON_TRACK', 'CAB clearance register and DMZ/PAM telemetry live; final AI IS Audit actions closing.'),
  ('GRC-R4', 'R4: Internal Audit, NBE CAPA, TPRM & Operational Resilience', 'R4', 'Audit & TPRM', 'Chief Audit Executive', date '2026-10-01', date '2027-02-28', 'IN_PROGRESS', 78, 'ON_TRACK', 'Working papers, NBE exam requests, and continuous vendor monitoring active.'),
  ('GRC-R5', 'R5: Continuous Control Monitoring & CBS Exception Hooks', 'R5', 'Automation & AI', 'CIO', date '2027-01-15', date '2027-05-31', 'PLANNED', 25, 'ON_TRACK', 'Automated Path Solutions iMAL Murabaha sequence exception connector scoped.'),
  ('GRC-R6', 'R6: Board Analytics, Scheduled Regulatory Exports & Hardening', 'R6', 'Executive Assurance', 'Enterprise GRC Manager', date '2027-04-01', date '2027-07-31', 'PLANNED', 15, 'ON_TRACK', 'Automated Board & SSB quarterly PDF/Excel reporting pack generation.')
on conflict (code) do nothing;

-- 6. Seed baseline Infrastructure Controls across the 6 V3 domains & initial active assessment
insert into infrastructure_control (domain_id, control_ref, title, pillar, criticality, guidance)
select d.id, v.control_ref, v.title, v.pillar, v.criticality, v.guidance
from (values
  ('NETWORK', 'INF-NET-01', 'Isolated DMZ Segmentation Between Public APIs and IFB Core DB', 'AVAILABILITY', 'CRITICAL', 'Verify firewall ACLs block direct external routing to internal IFB ledger tiers.'),
  ('NETWORK', 'INF-NET-02', 'Redundant Core Switch & WAN/MPLS Failover Links', 'RELIABILITY', 'CRITICAL', 'Confirm dual-carrier BGP/MPLS paths pass quarterly failover drill.'),
  ('NETWORK', 'INF-NET-03', 'NetFlow & IDS/IPS Inspection on East-West Data Center Traffic', 'OBSERVABILITY', 'HIGH', 'Ensure SIEM ingests north-south and east-west firewall deny logs continuously.'),
  ('DR', 'INF-DR-01', 'Active-Passive Core Banking & IFB Ledger Replication (RPO <= 15m)', 'RELIABILITY', 'CRITICAL', 'Validate synchronous/near-sync database log shipping lag remains below RPO.'),
  ('DR', 'INF-DR-02', 'Semi-Annual Live DR Failover & Call Tree Attestation', 'AVAILABILITY', 'CRITICAL', 'Confirm production workloads cut over to NDR within 2-hour RTO.'),
  ('FACILITIES', 'INF-FAC-01', 'Dual N+1 UPS, ATS & Diesel Generator Power Autonomy (>= 72 hrs)', 'AVAILABILITY', 'CRITICAL', 'Verify automated transfer switch load test logs and fuel reserve minimums.'),
  ('FACILITIES', 'INF-FAC-02', 'Biometric Dual-Factor Server Room Access & Environmental IBMS', 'OBSERVABILITY', 'HIGH', 'Review badge access logs and FM-200 fire suppression inspection records.'),
  ('OPERATIONS', 'INF-OPS-01', 'CAB Pre-Production Change Approval & Rollback Verification', 'RELIABILITY', 'CRITICAL', 'Confirm 100% of production changes carry CAB/ECAB ticket and verified rollback plan.'),
  ('OPERATIONS', 'INF-OPS-02', '24/7 NOC/SOC Escalation Runbooks & Batch SLA Monitoring', 'PERFORMANCE', 'HIGH', 'Verify EOD IFB profit distribution batch completion alerts and SLA metrics.'),
  ('STORAGE', 'INF-STR-01', 'Immutable Air-Gapped Encrypted Backups for IFB Financial Ledgers', 'RELIABILITY', 'CRITICAL', 'Test immutable backup lock policy and quarterly restore integrity checksums.'),
  ('STORAGE', 'INF-STR-02', 'SAN Storage Multipath & Capacity Headroom Threshold (> 25% free)', 'SCALABILITY', 'HIGH', 'Confirm automated alerts fire before pool utilization crosses 75%.'),
  ('VIRTUALIZATION', 'INF-VRT-01', 'Hypervisor Hardening, Microsegmentation & Patch Compliance', 'RELIABILITY', 'CRITICAL', 'Verify ESXi/KVM management plane isolation and monthly security patch currency.'),
  ('VIRTUALIZATION', 'INF-VRT-02', 'N+1 Cluster HA Admission Control & Live Migration Readiness', 'SCALABILITY', 'HIGH', 'Validate compute failover capacity holds under single-host outage simulation.')
) as v(domain_code, control_ref, title, pillar, criticality, guidance)
join infrastructure_domain d on d.code = v.domain_code
on conflict (control_ref) do nothing;

insert into infrastructure_assessment (name, assessor, assessment_date, status)
select 'Q4 2026 Core Banking & IFB Infrastructure Readiness Assessment', 'Head of IT Infrastructure', date '2026-12-01', 'IN_PROGRESS'
where not exists (select 1 from infrastructure_assessment);

insert into infrastructure_response (assessment_id, control_id, answer, evidence_note, gap, recommendation, owner, target_date, status)
select a.id, c.id,
       case when c.control_ref in ('INF-DR-02', 'INF-NET-03') then 'NO' else 'YES' end,
       case when c.control_ref in ('INF-DR-02', 'INF-NET-03') then 'Pending automated SIEM connector & Q4 NDR drill sign-off.' else 'Verified against Q4 operational evidence and telemetry.' end,
       case when c.control_ref in ('INF-DR-02', 'INF-NET-03') then 'Action required prior to annual attestation.' else null end,
       case when c.control_ref in ('INF-DR-02', 'INF-NET-03') then 'Complete verification and upload signed artifact.' else null end,
       'Head of IT Infrastructure',
       date '2026-12-30',
       case when c.control_ref in ('INF-DR-02', 'INF-NET-03') then 'OPEN' else 'VERIFIED' end
from infrastructure_assessment a
cross join infrastructure_control c
where a.id = (select id from infrastructure_assessment order by id asc limit 1)
on conflict (assessment_id, control_id) do nothing;
