-- ==============================================================================
-- Migration: 003_anomalies_resource_id.sql (Prepared — NOT Executed)
-- Database: Neon PostgreSQL
-- Description:
--   Non-destructive addition of resource_id to anomalies with a partial unique
--   index so multiple resources sharing (user_id, service, region, usage_date)
--   can each have independent anomaly records while preserving legacy rows.
-- ==============================================================================

ALTER TABLE anomalies ADD COLUMN IF NOT EXISTS resource_id VARCHAR(255) NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_anomalies_user_resource_date
  ON anomalies (user_id, service, COALESCE(region, ''), resource_id, usage_date)
  WHERE resource_id IS NOT NULL;
