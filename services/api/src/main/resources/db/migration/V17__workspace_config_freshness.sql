-- V17: Configurable evidence freshness SLA threshold for catalog compliance scoring
ALTER TABLE workspace_config
    ADD COLUMN IF NOT EXISTS evidence_freshness_days integer NOT NULL DEFAULT 90;
