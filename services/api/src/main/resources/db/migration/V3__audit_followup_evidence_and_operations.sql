create table if not exists audit_follow_up (
 id bigserial primary key, finding_id bigint references finding(id) on delete cascade,
 action_code varchar(80) unique, action_title varchar(250) not null, action_description text,
 action_owner varchar(160) not null, owner_email varchar(254), due_date date,
 status varchar(30) not null default 'OPEN', management_response text,
 evidence_uri text, verification_status varchar(30) not null default 'PENDING',
 verified_by varchar(160), verified_at timestamptz,
 reminder_enabled boolean not null default true, last_reminded_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists ix_audit_follow_up_due on audit_follow_up(due_date,status);
create index if not exists ix_audit_follow_up_finding on audit_follow_up(finding_id);

create table if not exists checklist_import_batch (
 id bigserial primary key, template_id bigint references checklist_template(id) on delete set null,
 original_filename varchar(255) not null, imported_by varchar(160), imported_at timestamptz not null default now(),
 imported_rows integer not null default 0, rejected_rows integer not null default 0, status varchar(30) not null default 'IMPORTED', details jsonb
);
create table if not exists evidence_object (
 id bigserial primary key, entity_type varchar(80) not null, entity_id bigint not null,
 original_filename varchar(255) not null, stored_filename varchar(255) not null unique,
 content_type varchar(160), byte_size bigint not null, sha256 varchar(64) not null,
 classification varchar(40) not null default 'INTERNAL', uploaded_by varchar(160), uploaded_at timestamptz not null default now()
);
create index if not exists ix_evidence_entity on evidence_object(entity_type,entity_id);

create table if not exists notification_outbox (
 id bigserial primary key, notification_type varchar(80) not null, recipient varchar(254) not null,
 subject varchar(250) not null, body text not null, scheduled_at timestamptz not null default now(),
 sent_at timestamptz, status varchar(30) not null default 'PENDING', attempts integer not null default 0,
 last_error text, created_at timestamptz not null default now()
);
alter table notification_outbox add column if not exists notification_type varchar(80) default 'GENERAL';
alter table notification_outbox add column if not exists attempts integer not null default 0;
alter table notification_outbox add column if not exists last_error text;
alter table notification_outbox add column if not exists created_at timestamptz not null default now();
alter table notification_outbox add column if not exists recipient varchar(254);
alter table notification_outbox add column if not exists subject varchar(250);
alter table notification_outbox add column if not exists body text;
alter table notification_outbox add column if not exists scheduled_at timestamptz not null default now();
alter table notification_outbox add column if not exists sent_at timestamptz;
alter table notification_outbox add column if not exists status varchar(30) not null default 'PENDING';
create index if not exists ix_notification_pending on notification_outbox(status,scheduled_at);

create table if not exists infrastructure_assessment_settings (
 id bigserial primary key, assessment_id bigint not null references infrastructure_assessment(id) on delete cascade,
 target_score numeric(5,2) not null default 80, availability_weight numeric(5,2) not null default 20,
 reliability_weight numeric(5,2) not null default 20, performance_weight numeric(5,2) not null default 20,
 observability_weight numeric(5,2) not null default 20, scalability_weight numeric(5,2) not null default 20,
 unique(assessment_id)
);

insert into infrastructure_domain(code,name,description) values
 ('NETWORK','Data Network','Routers, switches, LAN, WAN/MPLS, wireless, voice and load balancing'),
 ('DR','IT Disaster Recovery','DR/NDR sites, replication, failover, call trees and recovery procedures'),
 ('FACILITIES','Data Centre Facilities','Facility design, power, cooling, fire protection, IBMS and physical security'),
 ('OPERATIONS','Technology Operations','Data centre operations, runbooks, change, incident and service reliability'),
 ('STORAGE','Storage & Backup','Storage arrays, SAN, backup platforms, capacity and storage recovery'),
 ('VIRTUALIZATION','Virtualization','Hypervisor configuration, capacity, connectivity, resilience and tooling')
on conflict (code) do nothing;
