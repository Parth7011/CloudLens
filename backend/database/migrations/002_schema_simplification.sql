-- ==============================================================================
-- Migration: 002_schema_simplification.sql
-- Database: Neon PostgreSQL
-- Description:
--   1. Add is_demo flag to billing_imports and cost_records.
--      (cloud_accounts.is_demo already exists in 001_initial_schema.sql).
--   2. Add synthetic AWS dataset columns (team, resource_id, instance_type, unit_cost) to cost_records.
--   3. Add performance indexes for team, environment, and demo filtering.
--   4. Preserves all NOT NULL constraints, foreign keys, and idempotency constraints from 001.
-- ==============================================================================

-- 1. BILLING IMPORTS: Add is_demo flag to track synthetic vs live imports
ALTER TABLE billing_imports ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. COST RECORDS: Add is_demo flag and dataset-specific dimension columns
ALTER TABLE cost_records ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE cost_records ADD COLUMN IF NOT EXISTS team VARCHAR(128) NULL;
ALTER TABLE cost_records ADD COLUMN IF NOT EXISTS resource_id VARCHAR(255) NULL;
ALTER TABLE cost_records ADD COLUMN IF NOT EXISTS instance_type VARCHAR(64) NULL;
ALTER TABLE cost_records ADD COLUMN IF NOT EXISTS unit_cost NUMERIC(15, 6) NULL;

-- 3. INDEXES: Performance indexes for analytical queries on the added dimensions
CREATE INDEX IF NOT EXISTS idx_cost_records_user_team ON cost_records (user_id, team);
CREATE INDEX IF NOT EXISTS idx_cost_records_user_env ON cost_records (user_id, environment);
CREATE INDEX IF NOT EXISTS idx_cost_records_is_demo ON cost_records (is_demo);
