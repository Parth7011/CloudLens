-- CloudLens Relational Schema (MySQL 8.0+)
-- Based on docs/DATA_MODEL.md specification

CREATE DATABASE IF NOT EXISTS cloudlens_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cloudlens_db;

-- 1. Organizations
CREATE TABLE IF NOT EXISTS organizations (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Users
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  display_name VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Organization Members
CREATE TABLE IF NOT EXISTS organization_members (
  organization_id VARCHAR(64) NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  role ENUM('owner', 'admin', 'finops_analyst', 'viewer') NOT NULL DEFAULT 'viewer',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (organization_id, user_id),
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. Cloud Accounts
CREATE TABLE IF NOT EXISTS cloud_accounts (
  id VARCHAR(64) PRIMARY KEY,
  organization_id VARCHAR(64) NOT NULL,
  provider VARCHAR(32) NOT NULL DEFAULT 'aws',
  external_account_id VARCHAR(64) NOT NULL,
  display_name VARCHAR(255) NOT NULL,
  role_arn VARCHAR(512) NULL,
  connection_status ENUM('connected', 'disconnected', 'syncing', 'error') NOT NULL DEFAULT 'connected',
  last_sync_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  INDEX idx_org_provider (organization_id, provider)
) ENGINE=InnoDB;

-- 5. Cost Records (Normalized transactional cost facts)
CREATE TABLE IF NOT EXISTS cost_records (
  id VARCHAR(64) PRIMARY KEY,
  cloud_account_id VARCHAR(64) NOT NULL,
  provider VARCHAR(32) NOT NULL DEFAULT 'aws',
  external_record_id VARCHAR(128) NULL,
  service VARCHAR(128) NOT NULL,
  region VARCHAR(64) NULL,
  project_tag VARCHAR(128) NULL,
  environment_tag VARCHAR(64) NULL,
  usage_date DATE NOT NULL,
  amount DECIMAL(12, 4) NOT NULL DEFAULT 0.0000,
  currency VARCHAR(8) NOT NULL DEFAULT 'USD',
  cost_basis ENUM('actual', 'amortized', 'blended') NOT NULL DEFAULT 'actual',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (cloud_account_id) REFERENCES cloud_accounts(id) ON DELETE CASCADE,
  UNIQUE KEY uq_record_dedup (cloud_account_id, usage_date, service, region, environment_tag),
  INDEX idx_account_usage (cloud_account_id, usage_date),
  INDEX idx_service_usage (service, usage_date),
  INDEX idx_date_range (usage_date)
) ENGINE=InnoDB;

-- 6. Budgets
CREATE TABLE IF NOT EXISTS budgets (
  id VARCHAR(64) PRIMARY KEY,
  organization_id VARCHAR(64) NOT NULL,
  name VARCHAR(255) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  currency VARCHAR(8) NOT NULL DEFAULT 'USD',
  period ENUM('monthly', 'quarterly', 'yearly') NOT NULL DEFAULT 'monthly',
  provider_scope VARCHAR(32) NOT NULL DEFAULT 'aws',
  service_scope VARCHAR(128) NULL,
  threshold_percent INT NOT NULL DEFAULT 80,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  INDEX idx_org_budget (organization_id, is_active)
) ENGINE=InnoDB;

-- 7. Anomalies
CREATE TABLE IF NOT EXISTS anomalies (
  id VARCHAR(64) PRIMARY KEY,
  organization_id VARCHAR(64) NOT NULL,
  cloud_account_id VARCHAR(64) NULL,
  service VARCHAR(128) NOT NULL,
  region VARCHAR(64) NULL,
  detected_at TIMESTAMP NOT NULL,
  expected_cost DECIMAL(12, 2) NOT NULL,
  actual_cost DECIMAL(12, 2) NOT NULL,
  impact_amount DECIMAL(12, 2) NOT NULL,
  detection_rule VARCHAR(128) NOT NULL DEFAULT 'percentage_baseline',
  root_cause TEXT NULL,
  status ENUM('new', 'investigating', 'resolved', 'ignored') NOT NULL DEFAULT 'new',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (cloud_account_id) REFERENCES cloud_accounts(id) ON DELETE SET NULL,
  INDEX idx_org_anomaly_status (organization_id, status)
) ENGINE=InnoDB;

-- 8. Recommendations (FinOps Optimization)
CREATE TABLE IF NOT EXISTS recommendations (
  id VARCHAR(64) PRIMARY KEY,
  organization_id VARCHAR(64) NOT NULL,
  cloud_account_id VARCHAR(64) NULL,
  provider VARCHAR(32) NOT NULL DEFAULT 'aws',
  service VARCHAR(128) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  estimated_monthly_savings DECIMAL(12, 2) NULL,
  impact ENUM('low', 'medium', 'high') NOT NULL DEFAULT 'low',
  status ENUM('open', 'applied', 'dismissed') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (cloud_account_id) REFERENCES cloud_accounts(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 9. Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id VARCHAR(64) PRIMARY KEY,
  organization_id VARCHAR(64) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type ENUM('budget', 'anomaly', 'system') NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  INDEX idx_org_unread (organization_id, is_read)
) ENGINE=InnoDB;

-- 10. Organization Settings
CREATE TABLE IF NOT EXISTS settings (
  id VARCHAR(64) PRIMARY KEY,
  organization_id VARCHAR(64) NOT NULL UNIQUE,
  currency VARCHAR(8) NOT NULL DEFAULT 'USD',
  date_format VARCHAR(32) NOT NULL DEFAULT 'YYYY-MM-DD',
  notification_email VARCHAR(255) NULL,
  anomaly_alert_threshold INT NOT NULL DEFAULT 20,
  daily_digest_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB;
