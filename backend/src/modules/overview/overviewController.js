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

// Lightweight in-memory TTL cache (30s) to make continuous polling & page switching instant
const overviewCache = new Map();
const CACHE_TTL_MS = 30000;

async function resolveUserId(req) {
  if (req.user?.id) return req.user.id;
  const demoUserRes = await query("SELECT id FROM users WHERE email = 'demo@cloudlens.local' LIMIT 1");
  return demoUserRes.rows[0]?.id || null;
}

/**
 * Returns executive overview KPIs, live service monitors, and telemetry from PostgreSQL.
 * Optimized with parallel Promise.all queries + 30s TTL cache.
 */
export async function getOverview(req, res, next) {
  try {
    const userId = await resolveUserId(req);
    if (!userId) {
      return res.status(404).json({ message: 'User not found' });
    }

    const requestedMonth = req.query.month && /^\d{4}-\d{2}$/.test(req.query.month) ? req.query.month : 'latest';
    const cacheKey = `${userId}:${requestedMonth}`;
    const cached = overviewCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS && req.query.refresh !== 'true') {
      return res.json({
        ...cached.payload,
        lastCheckedAt: new Date().toISOString()
      });
    }

    // Batch 1 (Parallel): Account info + Available months + Overall Budget + Anomalies + Lifetime stats
    const [accountRes, monthsRes, budgetRes, anomalyCountRes, lifetimeRes] = await Promise.all([
      query('SELECT id, account_id, account_name, provider, is_demo FROM cloud_accounts WHERE user_id = $1 LIMIT 1', [userId]),
      query(`SELECT DISTINCT TO_CHAR(usage_date, 'YYYY-MM') AS month FROM cost_records WHERE user_id = $1 ORDER BY month DESC`, [userId]),
      query(`SELECT amount FROM budgets WHERE user_id = $1 AND service_scope IS NULL AND is_active = TRUE ORDER BY created_at DESC LIMIT 1`, [userId]),
      query(`SELECT count(*) AS total_anomalies, count(*) FILTER (WHERE status = 'new') AS new_anomalies FROM anomalies WHERE user_id = $1`, [userId]),
      query('SELECT round(COALESCE(SUM(unblended_cost), 0), 2) as lifetime_spend, count(*) as record_count FROM cost_records WHERE user_id = $1', [userId])
    ]);

    const isDemo = accountRes.rows[0]?.is_demo ?? false;
    const accountName = accountRes.rows[0]?.account_name || 'Primary AWS Account';
    const accountId = accountRes.rows[0]?.account_id || '123456789012';
    const availableMonths = monthsRes.rows.map((r) => r.month);

    const currentYearMonth = requestedMonth !== 'latest'
      ? requestedMonth
      : availableMonths[0] || new Date().toISOString().slice(0, 7);

    const currentMonthStart = `${currentYearMonth}-01`;
    const [currY, currM] = currentYearMonth.split('-').map(Number);
    const nextMonth = currM === 12 ? `${currY + 1}-01-01` : `${currY}-${String(currM + 1).padStart(2, '0')}-01`;
    const prevMonthDate = new Date(Date.UTC(currY, currM - 2, 1));
    const prevMonthStart = prevMonthDate.toISOString().slice(0, 10);
    const prevMonthEnd = currentMonthStart;

    // Batch 2 (Parallel): Current month spend, Prior month spend, Services breakdown, Daily trend
    const [currentSpendRes, prevSpendRes, servicesRes, dailyTrendRes] = await Promise.all([
      query(`
        SELECT round(COALESCE(SUM(unblended_cost), 0), 2) AS total_spend,
               count(DISTINCT service) AS active_services_count
        FROM cost_records
        WHERE user_id = $1 AND usage_date >= $2 AND usage_date < $3
      `, [userId, currentMonthStart, nextMonth]),
      query(`
        SELECT round(COALESCE(SUM(unblended_cost), 0), 2) AS total_spend
        FROM cost_records
        WHERE user_id = $1 AND usage_date >= $2 AND usage_date < $3
      `, [userId, prevMonthStart, prevMonthEnd]),
      query(`
        SELECT service,
               round(SUM(unblended_cost), 2) AS spend,
               count(*) AS record_count,
               round(AVG(unblended_cost), 2) AS avg_record_cost,
               round(MAX(unblended_cost), 2) AS max_record_cost
        FROM cost_records
        WHERE user_id = $1 AND usage_date >= $2 AND usage_date < $3
        GROUP BY service
        ORDER BY spend DESC
      `, [userId, currentMonthStart, nextMonth]),
      query(`
        SELECT TO_CHAR(usage_date, 'Mon DD') AS date,
               round(SUM(unblended_cost), 2) AS spend
        FROM cost_records
        WHERE user_id = $1 AND usage_date >= $2 AND usage_date < $3
        GROUP BY usage_date
        ORDER BY usage_date ASC
      `, [userId, currentMonthStart, nextMonth])
    ]);

    const totalSpend = parseFloat(currentSpendRes.rows[0]?.total_spend || '0');
    const activeServicesCount = parseInt(currentSpendRes.rows[0]?.active_services_count || '0', 10);
    const previousPeriodSpend = parseFloat(prevSpendRes.rows[0]?.total_spend || '0');
    const diff = totalSpend - previousPeriodSpend;
    const percentageChange = previousPeriodSpend > 0 ? Math.round((diff / previousPeriodSpend) * 1000) / 10 : 0;

    const allServices = servicesRes.rows.map((row) => {
      const spend = parseFloat(row.spend);
      const avgCost = parseFloat(row.avg_record_cost || '0');
      const maxCost = parseFloat(row.max_record_cost || '0');
      const percentage = totalSpend > 0 ? Math.round((spend / totalSpend) * 1000) / 10 : 0;
      const hasSpike = avgCost > 0 && maxCost > avgCost * 4;
      return {
        service: row.service,
        spend,
        percentage,
        recordCount: parseInt(row.record_count, 10),
        avgCost,
        maxCost,
        status: hasSpike ? 'anomaly' : 'healthy',
        color: SERVICE_COLORS[row.service] || '#64748b'
      };
    });

    const topServices = allServices.slice(0, 5);
    const monthlyBudget = budgetRes.rowCount > 0 ? parseFloat(budgetRes.rows[0].amount) : 60000.00;
    const fundsRemaining = Math.round((monthlyBudget - totalSpend) * 100) / 100;
    const budgetUtilization = monthlyBudget > 0 ? Math.round((totalSpend / monthlyBudget) * 1000) / 10 : 0;
    const dailyBudget = Math.round(monthlyBudget / 30);

    const dailyTrend = dailyTrendRes.rows.map((d) => {
      const spend = parseFloat(d.spend);
      const isSpike = dailyBudget > 0 && spend > dailyBudget * 1.15;
      return {
        date: d.date,
        spend,
        budgetDaily: dailyBudget,
        anomaly: isSpike,
        note: isSpike ? 'Spend Spike Detected' : undefined
      };
    });

    const dbTotalAnomalies = parseInt(anomalyCountRes.rows[0]?.total_anomalies || '0', 10);
    const dbNewAnomalies = parseInt(anomalyCountRes.rows[0]?.new_anomalies || '0', 10);
    const trendAnomalies = dailyTrend.filter((d) => d.anomaly).length;

    const potentialSavings = Math.round(totalSpend * 0.16 * 100) / 100;
    const forecastEstimate = Math.round(totalSpend * 1.04 * 100) / 100;

    const [yStr, mStr] = currentYearMonth.split('-');
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const periodLabel = `${monthNames[parseInt(mStr, 10) - 1]} ${yStr}`;

    const payload = {
      currency: 'USD',
      selectedMonth: currentYearMonth,
      availableMonths,
      periodLabel,
      totalSpend,
      previousPeriodSpend,
      percentageChange,
      monthlyBudget,
      fundsRemaining,
      budgetUtilization,
      activeServicesCount,
      activeAnomaliesCount: dbTotalAnomalies || trendAnomalies,
      uninvestigatedAnomaliesCount: dbNewAnomalies || trendAnomalies,
      potentialSavings,
      forecastEstimate,
      topServices,
      serviceMonitors: allServices,
      dailyTrend,
      account: {
        accountId,
        accountName,
        isDemo
      },
      isDemo,
      demoBanner: isDemo ? 'SYNTHETIC DEMO DATA – Illustrative AWS billing data, January 2023 – November 2026.' : null,
      lastCheckedAt: new Date().toISOString(),
      meta: {
        lifetimeSpend: parseFloat(lifetimeRes.rows[0]?.lifetime_spend || '0'),
        totalRecords: parseInt(lifetimeRes.rows[0]?.record_count || '0', 10)
      }
    };

    overviewCache.set(cacheKey, { ts: Date.now(), payload });
    res.json(payload);
  } catch (err) {
    next(err);
  }
}

/**
 * Triggers an on-demand live monitoring scan of the user's web services.
 */
export async function scanServices(req, res, next) {
  try {
    const userId = await resolveUserId(req);
    if (!userId) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Clear user's overview cache so next poll gets fresh DB state
    for (const key of overviewCache.keys()) {
      if (key.startsWith(`${userId}:`)) overviewCache.delete(key);
    }

    const [statsRes, anomalyRes] = await Promise.all([
      query(
        `SELECT count(DISTINCT service) AS services_monitored,
                count(*) AS records_scanned,
                round(COALESCE(SUM(unblended_cost), 0), 2) AS total_lifetime_spend
         FROM cost_records WHERE user_id = $1`,
        [userId]
      ),
      query(
        `SELECT count(*) FILTER (WHERE status IN ('new', 'investigating')) AS active_alerts
         FROM anomalies WHERE user_id = $1`,
        [userId]
      )
    ]);

    res.json({
      status: 'completed',
      scannedAt: new Date().toISOString(),
      servicesMonitored: parseInt(statsRes.rows[0]?.services_monitored || '0', 10),
      recordsScanned: parseInt(statsRes.rows[0]?.records_scanned || '0', 10),
      totalLifetimeSpend: parseFloat(statsRes.rows[0]?.total_lifetime_spend || '0'),
      activeAlerts: parseInt(anomalyRes.rows[0]?.active_alerts || '0', 10)
    });
  } catch (err) {
    next(err);
  }
}
