-- Enterprise GRC 360 - R1.8: IFB Core GRC Controls & Major Frameworks

create table if not exists grc_control_domain (
  id bigserial primary key,
  code varchar(32) not null unique,
  sort_order integer not null,
  name varchar(160) not null,
  description text,
  is_ifb_specific boolean not null default false,
  lead_role varchar(120),
  created_at timestamptz not null default now()
);

create table if not exists grc_framework (
  id bigserial primary key,
  code varchar(64) not null unique,
  name varchar(180) not null,
  purpose varchar(220) not null,
  category varchar(40) not null default 'CORE_STANDARD',
  conditional boolean not null default false,
  additional_reference boolean not null default false,
  applicability_status varchar(40) not null default 'APPLICABLE',
  applicability_note text,
  selected_edition varchar(180),
  jurisdiction_scope varchar(180),
  created_at timestamptz not null default now()
);

alter table if exists control add column if not exists domain_code varchar(32);
alter table if exists control add column if not exists control_objective text;
alter table if exists control add column if not exists control_type varchar(32) default 'Preventive';
alter table if exists control add column if not exists review_frequency varchar(32) default 'Quarterly';
alter table if exists control add column if not exists evidence_expectations text;
alter table if exists control add column if not exists shariah_relevant boolean not null default false;

create table if not exists framework_control_mapping (
  id bigserial primary key,
  framework_id bigint not null references grc_framework(id) on delete cascade,
  control_id bigint not null references control(id) on delete cascade,
  clause_reference varchar(180) not null,
  mapping_rationale text not null,
  mapping_status varchar(32) not null default 'DRAFT',
  maker_username varchar(120) not null,
  checker_username varchar(120),
  checker_notes text,
  checked_at timestamptz,
  independent_review_status varchar(32) not null default 'NOT_STARTED',
  independent_reviewer varchar(120),
  independent_review_notes text,
  independent_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_maker_checker_distinct check (checker_username is null or lower(checker_username) <> lower(maker_username)),
  unique(framework_id, control_id, clause_reference)
);

insert into grc_control_domain(code, sort_order, name, description, is_ifb_specific, lead_role) values
  ('GOV', 1, 'Governance & Strategy', 'Board charter, authority delegation, policy lifecycle, ethics, and strategic GRC alignment.', false, 'Chief GRC Officer'),
  ('ERM', 2, 'Enterprise Risk', 'Risk appetite statements, identification, scoring, key risk indicators, stress testing, and escalation.', false, 'Enterprise Risk Manager'),
  ('CMP', 3, 'Regulatory Compliance', 'Regulatory horizon scanning, obligation mapping, AML/CFT compliance, and supervisory reporting.', false, 'Chief Compliance Officer'),
  ('IC', 4, 'Internal Controls', 'COSO internal control design, segregation of duties, maker-checker enforcement, and reconciliations.', false, 'Enterprise GRC Manager'),
  ('CYB', 5, 'Cyber & Resilience', 'Privileged access, vulnerability management, encryption, incident response, and continuity.', false, 'CISO'),
  ('TPRM', 6, 'Third-Party Risk', 'Vendor due diligence, concentration monitoring, SLA enforcement, and exit plans.', false, 'Vendor Risk Manager'),
  ('AIG', 7, 'AI Governance', 'AI model inventory, bias and explainability testing, human-in-the-loop oversight, and EU AI Act readiness.', false, 'Chief GRC Officer'),
  ('DATA', 8, 'Data & Privacy', 'Data classification, consent and lawful basis, retention schedules, transfers, and breach notice.', false, 'Data Protection Officer'),
  ('CLD', 9, 'Cloud & Technology', 'Cloud landing-zone posture, infrastructure hardening, change management, and backup recoverability.', false, 'Head of IT Infrastructure'),
  ('CONT', 10, 'Continuous Assurance', 'Automated control telemetry, audit universe coverage, control self-assessments, and remediation verification.', false, 'Chief Audit Executive'),
  ('REP', 11, 'Reporting & Culture', 'Board risk packs, speak-up whistleblowing channels, risk culture training, and attestations.', false, 'Enterprise GRC Manager'),
  ('ESG', 12, 'ESG & Conduct', 'Fair customer outcomes, anti-bribery controls, sustainable finance screening, and climate disclosure.', false, 'Chief Compliance Officer'),
  ('IFB', 13, 'Islamic Finance & Shariah Governance', 'IFB-specific Shariah governance, Supervisory Board oversight, product fatwa approval, contract sequence, and purification controls.', true, 'Head of Shariah Governance')
on conflict (code) do nothing;

insert into grc_framework(code, name, purpose, category, conditional, additional_reference, applicability_status, applicability_note, selected_edition) values
  ('ISO-37000', 'ISO 37000', 'Organizational governance', 'CORE_STANDARD', false, false, 'APPLICABLE', 'Core organizational governance principles.', 'ISO 37000:2021'),
  ('G20-OECD', 'G20/OECD Principles', 'Corporate governance', 'CORE_STANDARD', false, false, 'APPLICABLE', 'Baseline corporate governance accountability.', '2023 Revised Edition'),
  ('COSO-ERM', 'COSO ERM', 'Enterprise risk', 'CORE_STANDARD', false, false, 'APPLICABLE', 'Enterprise risk integrated with strategy.', '2017 Framework'),
  ('COSO-IC', 'COSO Internal Control', 'Internal control system', 'CORE_STANDARD', false, false, 'APPLICABLE', 'Five-component internal control baseline.', '2013 Integrated Framework'),
  ('ISO-31000', 'ISO 31000', 'Risk management', 'CORE_STANDARD', false, false, 'APPLICABLE', 'Risk management principles and process.', 'ISO 31000:2018'),
  ('ISO-37301', 'ISO 37301', 'Compliance management', 'CORE_STANDARD', false, false, 'APPLICABLE', 'Compliance management system.', 'ISO 37301:2021'),
  ('ISO-37001', 'ISO 37001', 'Anti-bribery management', 'CORE_STANDARD', false, false, 'APPLICABLE', 'Anti-bribery management controls.', 'ISO 37001:2016'),
  ('ISO-37002', 'ISO 37002', 'Whistleblowing', 'CORE_STANDARD', false, false, 'APPLICABLE', 'Whistleblowing management system.', 'ISO 37002:2021'),
  ('IIA-GIAS', 'Global Internal Audit Standards', 'Internal audit', 'CORE_STANDARD', false, false, 'APPLICABLE', 'IIA Global Internal Audit Standards.', 'GIAS 2024'),
  ('DORA', 'DORA', 'Digital operational resilience', 'CONDITIONAL_REGULATION', true, false, 'ASSESSMENT_REQUIRED', 'Conditional: assess jurisdiction, activities, legal obligations, and local adoption.', 'Regulation (EU) 2022/2554'),
  ('NIS2', 'NIS2', 'Cybersecurity governance', 'CONDITIONAL_REGULATION', true, false, 'ASSESSMENT_REQUIRED', 'Conditional: assess jurisdiction, activities, legal obligations, and local adoption.', 'Directive (EU) 2022/2555'),
  ('EU-AI-ACT', 'EU AI Act', 'AI regulatory compliance', 'CONDITIONAL_REGULATION', true, false, 'ASSESSMENT_REQUIRED', 'Conditional: assess jurisdiction, AI use cases, legal obligations, and local adoption.', 'Regulation (EU) 2024/1689'),
  ('ISO-42001', 'ISO/IEC 42001', 'AI management', 'CORE_STANDARD', false, false, 'APPLICABLE', 'AI management system.', 'ISO/IEC 42001:2023'),
  ('IFRS-S1-S2', 'IFRS S1/S2', 'Sustainability disclosure', 'CONDITIONAL_REGULATION', true, false, 'ASSESSMENT_REQUIRED', 'Conditional: assess jurisdiction, activities, legal obligations, and local adoption.', 'ISSB S1 & S2'),
  ('AAOIFI-SHARIAH', 'AAOIFI Shariah Standards', 'Islamic finance Shariah alignment', 'IFB_REFERENCE', false, true, 'SELECTED_EDITIONS', 'Additional IFB reference: select applicable standards and editions.', 'Selected Applicable Standards'),
  ('IFSB', 'IFSB Standards', 'Islamic financial services prudential and governance alignment', 'IFB_REFERENCE', false, true, 'SELECTED_EDITIONS', 'Additional IFB reference: select applicable standards and editions.', 'IFSB-10 / IFSB-1 / IFSB-17')
on conflict (code) do nothing;
