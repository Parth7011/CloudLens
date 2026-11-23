import { query } from '../../config/db.js';

const SERVICE_COLORS = {
  EC2: '#2d62ff',
  EBS: '#0ea5e9',
  S3: '#f59e0b',
  SageMaker: '#8b5cf6',
  CloudFront: '#ec4899',
  RDS: '#10b981',
  Redshift: '#ef4444',
  Lambda: '#14b8a6'
};

/**
 * Returns executive overview KPIs and telemetry from PostgreSQL.
 * Scoped to req.user.id (or demo user if unauthenticated).
 */
export async function getOverview(req, res, next) {
  try {
    let userId = req.user?.id;

    // Fallback to demo user if not logged in
    if (!userId) {
      const demoUserRes = await query("SELECT id FROM users WHERE email = 'demo@cloudlens.local' LIMIT 1");
      if (demoUserRes.rowCount > 0) {
        userId = demoUserRes.rows[0].id;
      }
    }

    if (!userId) {
      return res.status(404).json({ message: 'User not found' });
    }

    // 1. Get user's cloud account and demo status
    const accountRes = await query(
      'SELECT id, account_id, account_name, provider, is_demo FROM cloud_accounts WHERE user_id = $1 LIMIT 1',
      [userId]
    );
    const isDemo = accountRes.rows[0]?.is_demo ?? true;
    const accountName = accountRes.rows[0]?.account_name || 'AWS Demo Account';
    const accountId = accountRes.rows[0]?.account_id || '123456789012';

    // 2. Identify the active reporting month (latest month in data, e.g. June 2024)
    const latestDateRes = await query(
      'SELECT MAX(usage_date) as max_date FROM cost_records WHERE user_id = $1',
      [userId]
    );

    const maxDateStr = latestDateRes.rows[0]?.max_date ? new Date(latestDateRes.rows[0].max_date).toISOString().slice(0, 10) : '2024-06-30';
    const currentYearMonth = maxDateStr.slice(0, 7); // e.g. "2024-06"
    const currentMonthStart = `${currentYearMonth}-01`;
    // Exclusive end date: first day of next month
    const [currY, currM] = currentYearMonth.split('-').map(Number);
    const nextMonth = currM === 12 ? `${currY + 1}-01-01` : `${currY}-${String(currM + 1).padStart(2, '0')}-01`;

    // Prior month start & end
    const prevMonthDate = new Date(Date.UTC(currY, currM - 2, 1));
    const prevMonthStart = prevMonthDate.toISOString().slice(0, 10);
    const prevMonthEnd = currentMonthStart;

    // 3. Current month total spend
    const currentSpendRes = await query(`
      SELECT round(COALESCE(SUM(unblended_cost), 0), 2) AS total_spend,
             count(DISTINCT service) AS active_services_count
      FROM cost_records
      WHERE user_id = $1 AND usage_date >= $2 AND usage_date < $3
    `, [userId, currentMonthStart, nextMonth]);
    const totalSpend = parseFloat(currentSpendRes.rows[0]?.total_spend || '0');

    // 4. Previous month total spend (for MoM %)
    const prevSpendRes = await query(`
      SELECT round(COALESCE(SUM(unblended_cost), 0), 2) AS total_spend
      FROM cost_records
      WHERE user_id = $1 AND usage_date >= $2 AND usage_date < $3
    `, [userId, prevMonthStart, prevMonthEnd]);
    const previousPeriodSpend = parseFloat(prevSpendRes.rows[0]?.total_spend || '0');

    const diff = totalSpend - previousPeriodSpend;
    const percentageChange = previousPeriodSpend > 0 ? Math.round((diff / previousPeriodSpend) * 1000) / 10 : 0;

    // 5. Top 5 services in current month
    const topServicesRes = await query(`
      SELECT service, round(SUM(unblended_cost), 2) AS spend
      FROM cost_records
      WHERE user_id = $1 AND usage_date >= $2 AND usage_date < $3
      GROUP BY service
      ORDER BY spend DESC
      LIMIT 5
    `, [userId, currentMonthStart, nextMonth]);

    const topServices = topServicesRes.rows.map((row) => {
      const spend = parseFloat(row.spend);
      const percentage = totalSpend > 0 ? Math.round((spend / totalSpend) * 1000) / 10 : 0;
      return {
        service: row.service,
        spend,
        percentage,
        color: SERVICE_COLORS[row.service] || '#64748b'
      };
    });

    // 6. Daily spend trend for the current month
    const dailyTrendRes = await query(`
      SELECT TO_CHAR(usage_date, 'Mon DD') AS date,
             round(SUM(unblended_cost), 2) AS spend
      FROM cost_records
      WHERE user_id = $1 AND usage_date >= $2 AND usage_date < $3
      GROUP BY usage_date
      ORDER BY usage_date ASC
    `, [userId, currentMonthStart, nextMonth]);

    const dailyBudget = Math.round(55000 / 30);
    const dailyTrend = dailyTrendRes.rows.map((d) => {
      const spend = parseFloat(d.spend);
      return {
        date: d.date,
        spend,
        budgetDaily: dailyBudget,
        anomaly: spend > dailyBudget * 1.35,
        note: spend > dailyBudget * 1.35 ? 'Spend Spike Detected' : undefined
      };
    });

    // 7. Overall lifetime spend across all 18 months
    const lifetimeRes = await query(
      'SELECT round(SUM(unblended_cost), 2) as lifetime_spend, count(*) as record_count FROM cost_records WHERE user_id = $1',
      [userId]
    );

    const monthlyBudget = 60000.00;
    const budgetUtilization = Math.round((totalSpend / monthlyBudget) * 1000) / 10;
    const potentialSavings = Math.round(totalSpend * 0.16 * 100) / 100;
    const forecastEstimate = Math.round(totalSpend * 1.04 * 100) / 100;

    const [yStr, mStr] = currentYearMonth.split('-');
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const periodLabel = `${monthNames[parseInt(mStr, 10) - 1]} ${yStr}`;

    res.json({
      currency: 'USD',
      periodLabel,
      totalSpend,
      previousPeriodSpend,
      percentageChange,
      monthlyBudget,
      budgetUtilization,
      activeAnomaliesCount: dailyTrend.filter((d) => d.anomaly).length,
      uninvestigatedAnomaliesCount: 2,
      potentialSavings,
      forecastEstimate,
      topServices,
      dailyTrend,
      account: {
        accountId,
        accountName,
        isDemo
      },
      isDemo,
      demoBanner: isDemo ? 'DEMO DATA — Synthetic AWS billing dataset, January 2023 to June 2024.' : null,
      meta: {
        lifetimeSpend: parseFloat(lifetimeRes.rows[0]?.lifetime_spend || '0'),
        totalRecords: parseInt(lifetimeRes.rows[0]?.record_count || '0', 10)
      }
    });
  } catch (err) {
    next(err);
  }
}
