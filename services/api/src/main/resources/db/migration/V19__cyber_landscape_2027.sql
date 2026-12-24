-- Cybersecurity Landscape 2027 capability tracking table for Spring Boot backend parity
CREATE TABLE IF NOT EXISTS cyber_landscape_capability (
    id bigserial PRIMARY KEY,
    code varchar(48) NOT NULL UNIQUE,
    pillar_id varchar(32) NOT NULL,
    subdomain varchar(120) NOT NULL,
    name varchar(180) NOT NULL,
    description text DEFAULT '',
    status varchar(32) NOT NULL DEFAULT 'PLANNED',
    maturity_level smallint NOT NULL DEFAULT 2 CHECK (maturity_level BETWEEN 1 AND 5),
    coverage_pct integer NOT NULL DEFAULT 0 CHECK (coverage_pct BETWEEN 0 AND 100),
    priority varchar(24) NOT NULL DEFAULT 'MEDIUM',
    owner varchar(160) DEFAULT '',
    target_date date,
    last_assessed date,
    evidence_ref varchar(160) DEFAULT '',
    frameworks jsonb NOT NULL DEFAULT '[]'::jsonb,
    linked_module varchar(120),
    notes text DEFAULT '',
    is_custom boolean NOT NULL DEFAULT false,
    updated_by varchar(120) DEFAULT 'system',
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cyber_landscape_pillar
    ON cyber_landscape_capability (pillar_id);

CREATE INDEX IF NOT EXISTS idx_cyber_landscape_status
    ON cyber_landscape_capability (status);
