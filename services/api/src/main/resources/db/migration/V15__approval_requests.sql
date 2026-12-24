CREATE TABLE IF NOT EXISTS approval_request (
    id bigserial PRIMARY KEY,
    entity_type varchar(30) NOT NULL CHECK (entity_type IN ('CONTROL', 'RISK', 'POLICY', 'MAPPING')),
    entity_id bigint NOT NULL,
    entity_code varchar(120) NOT NULL,
    entity_title varchar(300) NOT NULL,
    action_summary varchar(300) NOT NULL,
    proposed_change text,
    maker_username varchar(120) NOT NULL,
    maker_role varchar(60) NOT NULL,
    checker_username varchar(120),
    checker_role varchar(60),
    checker_comment text,
    status varchar(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    due_date date,
    created_at timestamptz NOT NULL DEFAULT now(),
    decided_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_approval_request_status ON approval_request(status, created_at desc);
CREATE INDEX IF NOT EXISTS idx_approval_request_entity ON approval_request(entity_type, entity_id);
