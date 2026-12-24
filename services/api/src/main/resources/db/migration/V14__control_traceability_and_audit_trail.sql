-- V14: Cross-module control traceability links and immutable control audit trail

CREATE TABLE IF NOT EXISTS control_traceability_link (
    id              BIGSERIAL PRIMARY KEY,
    control_id      BIGINT NOT NULL REFERENCES control(id) ON DELETE CASCADE,
    control_code    VARCHAR(64) NOT NULL,
    target_type     VARCHAR(24) NOT NULL,
    target_id       BIGINT NOT NULL,
    target_ref      VARCHAR(80) NOT NULL,
    target_title    TEXT NOT NULL,
    link_note       TEXT,
    created_by      VARCHAR(120) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_ctrl_link_target_type CHECK (target_type IN ('RISK', 'FINDING', 'EVIDENCE')),
    CONSTRAINT uq_ctrl_link_unique UNIQUE (control_id, target_type, target_id)
);

CREATE INDEX IF NOT EXISTS ix_ctrl_link_control
    ON control_traceability_link(control_id, target_type);

CREATE TABLE IF NOT EXISTS control_audit_log (
    id              BIGSERIAL PRIMARY KEY,
    control_id      BIGINT NOT NULL REFERENCES control(id) ON DELETE CASCADE,
    control_code    VARCHAR(64) NOT NULL,
    control_title   TEXT NOT NULL,
    event_type      VARCHAR(40) NOT NULL,
    field_label     VARCHAR(80) NOT NULL,
    old_value       TEXT,
    new_value       TEXT NOT NULL,
    changed_by      VARCHAR(120) NOT NULL,
    actor_role      VARCHAR(40),
    reason          TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_ctrl_audit_event_type CHECK (
        event_type IN ('WEIGHT_UPDATE', 'BULK_WEIGHT_UPDATE', 'DETAILS_UPDATE', 'LINK_ADDED', 'LINK_REMOVED')
    )
);

CREATE INDEX IF NOT EXISTS ix_ctrl_audit_log_control
    ON control_audit_log(control_id, created_at DESC);

CREATE INDEX IF NOT EXISTS ix_ctrl_audit_log_created
    ON control_audit_log(created_at DESC);
