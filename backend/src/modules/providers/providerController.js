import { query } from '../../config/db.js';

async function resolveUserId(req) {
  if (req.user?.id) return req.user.id;
  const demoRes = await query("SELECT id FROM users WHERE email = 'demo@cloudlens.local' LIMIT 1");
  return demoRes.rows[0]?.id || null;
}

/**
 * Returns connected cloud accounts and real billing import history from Neon PostgreSQL.
 * Clearly labels synthetic/demo datasets without claiming live AWS API connectivity.
 */
export async function getProviders(req, res, next) {
  try {
    const userId = await resolveUserId(req);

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

    const primaryAccount = accountsRes.rows[0] || {
      provider: 'aws',
      accountId: '123456789012',
      accountName: 'AWS Demo Account',
      isDemo: true,
      connectionStatus: 'connected'
    };

    const recordCount = parseInt(statsRes.rows[0]?.recordCount || '0', 10);
    const latestImport = importsRes.rows[0];

    res.json({
      providers: [
        {
          id: primaryAccount.id || 'prov_aws_demo',
          name: 'Amazon Web Services (Synthetic Dataset)',
          code: primaryAccount.provider || 'aws',
          status: primaryAccount.connectionStatus || 'connected',
          isDemo: Boolean(primaryAccount.isDemo ?? true),
          accountId: primaryAccount.accountId,
          accountName: primaryAccount.accountName,
          recordCount,
          dateRange: {
            from: statsRes.rows[0]?.minDate ? new Date(statsRes.rows[0].minDate).toISOString().slice(0, 10) : null,
            to: statsRes.rows[0]?.maxDate ? new Date(statsRes.rows[0].maxDate).toISOString().slice(0, 10) : null
          },
          lastSyncAt: latestImport?.createdAt ? new Date(latestImport.createdAt).toISOString() : null,
          syncStatus: 'idle'
        }
      ],
      imports: importsRes.rows.map((imp) => ({
        id: imp.id,
        fileName: imp.fileName,
        records: parseInt(imp.recordCount ?? 0, 10),
        status: imp.status === 'completed' || imp.status === 'success' ? 'success' : imp.status,
        timestamp: imp.createdAt ? new Date(imp.createdAt).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : 'N/A'
      }))
    });
  } catch (err) {
    next(err);
  }
}

export async function syncAws(req, res) {
  res.status(200).json({
    message: 'Synthetic AWS dataset telemetry is up to date (no live AWS API call performed).',
    isDemo: true,
    status: 'completed',
    provider: 'aws',
    checkedAt: new Date().toISOString()
  });
}
