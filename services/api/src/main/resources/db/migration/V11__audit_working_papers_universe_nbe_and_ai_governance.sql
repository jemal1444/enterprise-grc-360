-- V11: Extended Internal Audit, Working Papers, Audit Universe, NBE Audit, AI Governance & Risk Audit Log tables

alter table audit_engagement add column if not exists entity_name varchar(250);
alter table audit_engagement add column if not exists risk_rating varchar(20) not null default 'MEDIUM';
alter table audit_engagement add column if not exists objectives text;
alter table audit_engagement add column if not exists audit_program text;
alter table audit_engagement add column if not exists overall_rating varchar(30) not null default 'UNRATED';
alter table audit_engagement add column if not exists updated_at timestamptz not null default now();

alter table finding add column if not exists due_date date;
alter table finding add column if not exists management_response text;
alter table finding add column if not exists action_plan text;
alter table finding add column if not exists criteria text;
alter table finding add column if not exists threat text;
alter table finding add column if not exists vulnerability text;
alter table finding add column if not exists impact text;
alter table finding add column if not exists iso_42001_clauses text;
alter table finding add column if not exists nbe_requirements text;
alter table finding add column if not exists iso_27001_refs text;
alter table finding add column if not exists linked_control_refs text;
alter table finding add column if not exists escalated boolean not null default false;
alter table finding add column if not exists verification_status varchar(30) not null default 'PENDING';
alter table finding add column if not exists verified_by varchar(160);
alter table finding add column if not exists reopen_reason text;
alter table finding add column if not exists updated_at timestamptz not null default now();

alter table checklist_template add column if not exists status varchar(30) not null default 'ACTIVE';
alter table checklist_template add column if not exists engagement_id bigint references audit_engagement(id) on delete set null;
alter table checklist_template add column if not exists completed_at timestamptz;
alter table checklist_template add column if not exists reviewed_by varchar(160);

alter table checklist_item add column if not exists result varchar(20) not null default 'PENDING';
alter table checklist_item add column if not exists auditor_comment text;
alter table checklist_item add column if not exists tested_by varchar(160);
alter table checklist_item add column if not exists tested_at timestamptz;

alter table risk add column if not exists remediation_owner varchar(160);
alter table risk add column if not exists remediation_target_date varchar(40);
alter table risk add column if not exists remediation_milestones text;

create table if not exists audit_universe_entity (
    id bigserial primary key,
    entity_code varchar(80) unique not null,
    name varchar(250) not null,
    business_unit varchar(160) not null,
    risk_rating varchar(20) not null default 'MEDIUM',
    inherent_score int not null default 12,
    last_audit_date date,
    audit_frequency varchar(80) not null default 'Annual',
    coverage_status varchar(30) not null default 'UNAUDITED',
    owner varchar(160),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists audit_working_paper (
    id bigserial primary key,
    engagement_id bigint references audit_engagement(id) on delete set null,
    wp_code varchar(80) unique not null,
    title varchar(250) not null,
    procedure_type varchar(40) not null default 'CONTROL_TEST',
    sample_size varchar(160),
    testing_summary text not null,
    reviewer_notes text,
    status varchar(30) not null default 'DRAFT',
    prepared_by varchar(160),
    reviewed_by varchar(160),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists ix_working_paper_eng on audit_working_paper(engagement_id);

create table if not exists ai_governance_state (
    id bigint primary key,
    payload jsonb not null,
    updated_at timestamptz not null default now(),
    updated_by varchar(160)
);

create table if not exists nbe_requirement (
    id bigserial primary key,
    clause_ref varchar(120) not null,
    directive_name varchar(250) not null default 'NBE Regulatory Audit Checklist',
    category varchar(160) not null default 'Regulatory Compliance',
    requirement_text text not null,
    mapped_policy varchar(250),
    mapped_control varchar(250),
    applicability varchar(30) not null default 'UNASSESSED',
    compliance_status varchar(30) not null default 'UNASSESSED',
    gap_classification varchar(40) not null default 'NONE',
    management_response text,
    evidence_version varchar(40) not null default 'v1.0',
    exam_request_ref varchar(120),
    attestation_status varchar(30) not null default 'PENDING',
    updated_at timestamptz not null default now()
);

create table if not exists nbe_exam_request (
    id bigserial primary key,
    request_code varchar(80) unique not null,
    subject varchar(250) not null,
    examiner_ref varchar(160) not null default 'NBE Supervision',
    requested_date varchar(40),
    due_date varchar(40),
    owner varchar(160),
    status varchar(30) not null default 'OPEN',
    response_summary text,
    updated_at timestamptz not null default now()
);

create table if not exists nbe_submission_pack (
    id bigserial primary key,
    pack_code varchar(80) unique not null,
    title varchar(250) not null,
    period varchar(80) not null default 'Q4 2026',
    pack_type varchar(40) not null default 'SUBMISSION_PACK',
    status varchar(30) not null default 'DRAFT',
    submitted_by varchar(160),
    submitted_at timestamptz,
    notes text,
    updated_at timestamptz not null default now()
);

create table if not exists nbe_follow_up (
    id bigserial primary key,
    observation_ref varchar(80) unique not null,
    requirement_ref varchar(160) not null default 'NBE Directive',
    title varchar(250) not null,
    action_owner varchar(160) not null,
    due_date varchar(40),
    milestones text,
    management_response text,
    reminder_schedule varchar(80) not null default 'Weekly',
    reminder_enabled boolean not null default true,
    escalated boolean not null default false,
    escalation_note text,
    status varchar(40) not null default 'OPEN',
    verification_notes text,
    verified_by varchar(160),
    reopen_reason text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists risk_audit_log (
    id bigserial primary key,
    risk_id bigint references risk(id) on delete cascade,
    risk_code varchar(80) not null,
    risk_title varchar(250) not null,
    event_type varchar(40) not null,
    field_label varchar(120) not null,
    old_value text,
    new_value text not null,
    changed_by varchar(160) not null,
    actor_role varchar(40) not null default 'GRC_ADMIN',
    reason text,
    created_at timestamptz not null default now()
);
create index if not exists ix_risk_audit_log_risk on risk_audit_log(risk_id, created_at desc);

insert into audit_universe_entity (entity_code, name, business_unit, risk_rating, inherent_score, last_audit_date, audit_frequency, coverage_status, owner)
values
    ('UNI-01', 'Core Banking Platform', 'Information Technology', 'CRITICAL', 20, '2026-10-01', 'Annual', 'IN_PROGRESS', 'CIO'),
    ('UNI-02', 'Treasury Operations', 'Treasury & Markets', 'CRITICAL', 22, '2025-11-12', 'Annual', 'DUE', 'Head of Treasury'),
    ('UNI-03', 'Digital Channels & Switch', 'Digital Banking', 'CRITICAL', 19, '2026-06-30', 'Annual', 'COVERED', 'Head of Digital Banking'),
    ('UNI-04', 'Retail Lending Operations', 'Retail & Credit', 'HIGH', 16, '2026-09-30', 'Annual', 'COVERED', 'Chief Credit Officer'),
    ('UNI-05', 'Financial Crime Compliance', 'Compliance & AML', 'HIGH', 18, '2025-10-20', 'Annual', 'DUE', 'MLRO'),
    ('UNI-06', 'Branch Cash & Vault Operations', 'Branch Banking', 'MEDIUM', 12, '2026-08-15', '18 Months', 'COVERED', 'Head of Branch Network'),
    ('UNI-07', 'Vendor & Outsourcing Governance', 'Procurement & Risk', 'MEDIUM', 11, null, 'Biennial', 'UNAUDITED', 'Vendor Risk Manager'),
    ('UNI-08', 'AI Usage, Governance & Readiness', 'Information Technology & IS Security', 'HIGH', 16, '2026-11-30', 'Annual', 'IN_PROGRESS', 'IS Security Division / CIO')
on conflict (entity_code) do nothing;

insert into nbe_follow_up (observation_ref, requirement_ref, title, action_owner, due_date, milestones, management_response, reminder_schedule, reminder_enabled, status)
values
    ('NBE-OBS-2026-01', 'NBE/RISK/2024 Art. 14', 'Automate dormant privileged account suspension across core banking', 'IAM Operations', '2026-12-28', E'1. Script UAT sign-off\n2. Production scheduler cutover\n3. Verification extract', 'Deprovisioning script is under UAT validation with IAM Operations.', 'Weekly on Mondays', true, 'IN_PROGRESS'),
    ('NBE-OBS-2026-02', 'NBE/BCM/2023 Sec. 6', 'Submit quarterly DR call tree validation sign-off evidence', 'IT Operations', '2026-12-10', E'1. Conduct Q4 call tree drill\n2. Upload signed attestation pack', 'Signed Q4 DR communication test log uploaded to evidence register.', 'Disabled on closure', false, 'VERIFIED')
on conflict (observation_ref) do nothing;
