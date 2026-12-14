import { query } from '../config/db.js';

export async function findProviderDataByUserId(userId) {
  const [accountsRes, importsRes, statsRes] = await Promise.all([
    query(
      `SELECT id, provider, account_id AS "accountId", account_name AS "accountName",
              is_demo AS "isDemo", connection_status AS "connectionStatus", created_at AS "createdAt"
       FROM cloud_accounts
       WHERE user_id = $1
       ORDER BY created_at ASC`,
      [userId]
    ),
    query(
      `SELECT id, file_name AS "fileName", record_count AS "recordCount",
              status, created_at AS "createdAt"
       FROM billing_imports
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 10`,
      [userId]
    ),
    query(
      `SELECT count(*) AS "recordCount",
              MIN(usage_date) AS "minDate",
              MAX(usage_date) AS "maxDate"
       FROM cost_records
       WHERE user_id = $1`,
      [userId]
    )
  ]);

  return { accountsRes, importsRes, statsRes };
}
