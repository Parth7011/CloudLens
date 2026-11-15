-- ==============================================================================
-- Migration: 001_initial_schema.sql
-- Database: Neon PostgreSQL
-- Description: Core schema for CloudLens FinOps platform with user isolation
-- ==============================================================================

-- Enable pgcrypto / uuid extension for UUID generation if needed
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. USERS
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'viewer',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. CLOUD ACCOUNTS (Scoped to User)
CREATE TABLE IF NOT EXISTS cloud_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id VARCHAR(64) NOT NULL,
  account_name VARCHAR(255) NOT NULL,
  provider VARCHAR(32) NOT NULL DEFAULT 'aws',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  connection_status VARCHAR(32) NOT NULL DEFAULT 'connected',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_user_account UNIQUE (user_id, account_id)
);
CREATE INDEX IF NOT EXISTS idx_cloud_accounts_user ON cloud_accounts(user_id);

-- 3. BILLING IMPORTS (CSV import tracking with SHA-256 hash deduplication)
CREATE TABLE IF NOT EXISTS billing_imports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cloud_account_id UUID REFERENCES cloud_accounts(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  file_hash VARCHAR(64) NOT NULL,
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  record_count INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  format_detected VARCHAR(64) NULL,
  start_date DATE NULL,
  end_date DATE NULL,
  total_cost NUMERIC(15, 4) NOT NULL DEFAULT 0.0000,
  error_message TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_user_file_hash UNIQUE (user_id, file_hash)
);
CREATE INDEX IF NOT EXISTS idx_billing_imports_user ON billing_imports(user_id);

-- 4. COST RECORDS (Normalized fact table with strict user isolation & idempotency)
CREATE TABLE IF NOT EXISTS cost_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cloud_account_id UUID NOT NULL REFERENCES cloud_accounts(id) ON DELETE CASCADE,
  import_id UUID REFERENCES billing_imports(id) ON DELETE SET NULL,
  provider VARCHAR(32) NOT NULL DEFAULT 'aws',
  usage_date DATE NOT NULL,
  service VARCHAR(128) NOT NULL,
  region VARCHAR(64) NOT NULL DEFAULT 'global',
  environment VARCHAR(64) NULL DEFAULT 'production',
  account_id VARCHAR(64) NOT NULL,
  unblended_cost NUMERIC(15, 4) NOT NULL DEFAULT 0.0000,
  currency VARCHAR(8) NOT NULL DEFAULT 'USD',
  usage_quantity NUMERIC(15, 4) NULL DEFAULT 0,
  usage_unit VARCHAR(64) NULL,
  idempotency_key VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_user_idempotency UNIQUE (user_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_cost_records_user_date ON cost_records(user_id, usage_date);
CREATE INDEX IF NOT EXISTS idx_cost_records_user_service ON cost_records(user_id, service);
CREATE INDEX IF NOT EXISTS idx_cost_records_user_region ON cost_records(user_id, region);
CREATE INDEX IF NOT EXISTS idx_cost_records_account ON cost_records(cloud_account_id);

-- 5. BUDGETS (Spend thresholds & guardrails per user)
CREATE TABLE IF NOT EXISTS budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cloud_account_id UUID REFERENCES cloud_accounts(id) ON DELETE SET NULL,
  name VARCHAR(255) NOT NULL,
  amount NUMERIC(15, 2) NOT NULL,
  currency VARCHAR(8) NOT NULL DEFAULT 'USD',
  period VARCHAR(32) NOT NULL DEFAULT 'monthly',
  service_scope VARCHAR(128) NULL,
  threshold_percent NUMERIC(5, 2) NOT NULL DEFAULT 80.00,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_budgets_user ON budgets(user_id);

-- 6. ANOMALIES (Detected spend spikes per user)
CREATE TABLE IF NOT EXISTS anomalies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cloud_account_id UUID REFERENCES cloud_accounts(id) ON DELETE SET NULL,
  service VARCHAR(128) NOT NULL,
  region VARCHAR(64) NULL,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  usage_date DATE NOT NULL,
  expected_cost NUMERIC(15, 2) NOT NULL,
  actual_cost NUMERIC(15, 2) NOT NULL,
  impact_amount NUMERIC(15, 2) NOT NULL,
  percentage_increase NUMERIC(7, 2) NOT NULL,
  detection_rule VARCHAR(128) NOT NULL DEFAULT 'rolling_average_threshold',
  root_cause TEXT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_anomalies_user ON anomalies(user_id, status);
CREATE INDEX IF NOT EXISTS idx_anomalies_service ON anomalies(service);

-- 7. SYNC HISTORY (Audit log of import/sync runs)
CREATE TABLE IF NOT EXISTS sync_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cloud_account_id UUID NOT NULL REFERENCES cloud_accounts(id) ON DELETE CASCADE,
  sync_type VARCHAR(64) NOT NULL DEFAULT 'csv_import',
  status VARCHAR(32) NOT NULL DEFAULT 'completed',
  records_processed INTEGER NOT NULL DEFAULT 0,
  message TEXT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMPTZ NULL
);
CREATE INDEX IF NOT EXISTS idx_sync_history_user ON sync_history(user_id);
