ALTER TABLE approval_request
    ADD COLUMN IF NOT EXISTS proposed_payload jsonb;
