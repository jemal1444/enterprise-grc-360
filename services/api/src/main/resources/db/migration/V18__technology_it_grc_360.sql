-- Technology & IT GRC 360 unified record store for Spring Boot backend parity
CREATE TABLE IF NOT EXISTS it_grc_record (
    id bigserial PRIMARY KEY,
    collection_key varchar(64) NOT NULL,
    record_code varchar(64),
    title varchar(255),
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_by varchar(120) DEFAULT 'system',
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_it_grc_record_collection
    ON it_grc_record (collection_key);
