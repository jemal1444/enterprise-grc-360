-- V13: Add numerical risk_weight (1-10) to baseline IFB controls for aggregated domain scoring

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'control'
          AND column_name = 'risk_weight'
    ) THEN
        ALTER TABLE control
            ADD COLUMN risk_weight INT NOT NULL DEFAULT 5;

        UPDATE control
        SET risk_weight = CASE UPPER(COALESCE(criticality, 'MEDIUM'))
            WHEN 'CRITICAL' THEN 9
            WHEN 'HIGH' THEN 7
            WHEN 'LOW' THEN 3
            ELSE 5
        END;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'chk_control_risk_weight_range'
    ) THEN
        ALTER TABLE control
            ADD CONSTRAINT chk_control_risk_weight_range
            CHECK (risk_weight >= 1 AND risk_weight <= 10);
    END IF;
END $$;
