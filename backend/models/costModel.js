import { query } from '../config/db.js';

export async function queryCostRecords({ userId, from, to, service, region, environment, team, limit, offset }) {
  const conditions = ['user_id = $1'];
  const params = [userId];
  let pIdx = 2;

  if (from) {
    conditions.push(`usage_date >= $${pIdx++}`);
    params.push(from);
  }
  if (to) {
    conditions.push(`usage_date < $${pIdx++}`);
    params.push(to);
  }
  if (service && service !== 'all') {
    conditions.push(`LOWER(service) = LOWER($${pIdx++})`);
    params.push(service);
  }
  if (region && region !== 'all') {
    conditions.push(`region = $${pIdx++}`);
    params.push(region);
  }
  if (environment && environment !== 'all') {
    conditions.push(`environment = $${pIdx++}`);
    params.push(environment);
  }
  if (team && team !== 'all') {
    conditions.push(`team = $${pIdx++}`);
    params.push(team);
  }

  const whereClause = conditions.join(' AND ');

  const countSql = `SELECT count(*) as total, round(COALESCE(SUM(unblended_cost), 0), 2) as total_amount FROM cost_records WHERE ${whereClause}`;
  const dataSql = `
    SELECT id, provider, account_id AS "accountId", service, region, environment, team,
           resource_id AS "resourceId", instance_type AS "instanceType",
           TO_CHAR(usage_date, 'YYYY-MM-DD') AS "usageDate",
           unblended_cost AS amount, currency,
           usage_quantity AS "usageQuantity", usage_unit AS "usageUnit", unit_cost AS "unitCost"
    FROM cost_records
    WHERE ${whereClause}
    ORDER BY usage_date DESC, unblended_cost DESC
    LIMIT $${pIdx} OFFSET $${pIdx + 1}
  `;

  const [countRes, dataRes] = await Promise.all([
    query(countSql, params),
    query(dataSql, [...params, limit, offset])
  ]);

  return {
    total: parseInt(countRes.rows[0]?.total || '0', 10),
    totalAmount: parseFloat(countRes.rows[0]?.total_amount || '0'),
    rows: dataRes.rows
  };
}

export async function queryCostTrends({ userId, from, to, granularity = 'monthly' }) {
  const conditions = ['user_id = $1'];
  const params = [userId];
  let pIdx = 2;

  if (from) {
    conditions.push(`usage_date >= $${pIdx++}`);
    params.push(from);
  }
  if (to) {
    conditions.push(`usage_date < $${pIdx++}`);
    params.push(to);
  }

  const dateExpression = granularity === 'daily'
    ? "TO_CHAR(usage_date, 'YYYY-MM-DD')"
    : "TO_CHAR(usage_date, 'YYYY-MM')";

  const sql = `
    SELECT ${dateExpression} AS period,
           service,
           round(SUM(unblended_cost), 2) AS amount
    FROM cost_records
    WHERE ${conditions.join(' AND ')}
    GROUP BY period, service
    ORDER BY period ASC, amount DESC
  `;

  const res = await query(sql, params);
  return res.rows;
}

export async function queryCostDimensions(userId) {
  const [servicesRes, regionsRes, envsRes, teamsRes] = await Promise.all([
    query('SELECT DISTINCT service FROM cost_records WHERE user_id = $1 ORDER BY service', [userId]),
    query('SELECT DISTINCT region FROM cost_records WHERE user_id = $1 ORDER BY region', [userId]),
    query('SELECT DISTINCT environment FROM cost_records WHERE user_id = $1 ORDER BY environment', [userId]),
    query('SELECT DISTINCT team FROM cost_records WHERE user_id = $1 AND team IS NOT NULL ORDER BY team', [userId])
  ]);

  return {
    services: servicesRes.rows.map((r) => r.service),
    regions: regionsRes.rows.map((r) => r.region),
    environments: envsRes.rows.map((r) => r.environment),
    teams: teamsRes.rows.map((r) => r.team)
  };
}

export async function queryOverviewMetadata(userId) {
  const [accountRes, monthsRes, budgetRes, anomalyCountRes, lifetimeRes] = await Promise.all([
    query('SELECT id, account_id, account_name, provider, is_demo FROM cloud_accounts WHERE user_id = $1 LIMIT 1', [userId]),
    query(`SELECT DISTINCT TO_CHAR(usage_date, 'YYYY-MM') AS month FROM cost_records WHERE user_id = $1 ORDER BY month DESC`, [userId]),
    query(`SELECT amount FROM budgets WHERE user_id = $1 AND service_scope IS NULL AND is_active = TRUE ORDER BY created_at DESC LIMIT 1`, [userId]),
    query(`SELECT count(*) AS total_anomalies, count(*) FILTER (WHERE status = 'new') AS new_anomalies FROM anomalies WHERE user_id = $1`, [userId]),
    query('SELECT round(COALESCE(SUM(unblended_cost), 0), 2) as lifetime_spend, count(*) as record_count FROM cost_records WHERE user_id = $1', [userId])
  ]);

  return { accountRes, monthsRes, budgetRes, anomalyCountRes, lifetimeRes };
}

export async function queryOverviewPeriodStats(userId, currentMonthStart, nextMonth, prevMonthStart, prevMonthEnd) {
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

  return { currentSpendRes, prevSpendRes, servicesRes, dailyTrendRes };
}

export async function queryScanStats(userId) {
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

  return { statsRes, anomalyRes };
}

export async function queryRecommendationStats(userId) {
  const [serviceRes, topResourceRes, monthsRes] = await Promise.all([
    query(`
      SELECT service,
             round(SUM(unblended_cost), 2) AS total_spend,
             count(*) AS record_count
      FROM cost_records
      WHERE user_id = $1
      GROUP BY service
      ORDER BY total_spend DESC
    `, [userId]),
    query(`
      SELECT DISTINCT ON (service)
             service,
             resource_id AS "resourceId",
             instance_type AS "instanceType",
             region,
             environment,
             team,
             round(SUM(unblended_cost), 2) AS resource_spend
      FROM cost_records
      WHERE user_id = $1
      GROUP BY service, resource_id, instance_type, region, environment, team
      ORDER BY service, resource_spend DESC
    `, [userId]),
    query(`
      SELECT COUNT(DISTINCT TO_CHAR(usage_date, 'YYYY-MM')) AS month_count
      FROM cost_records
      WHERE user_id = $1
    `, [userId])
  ]);

  return { serviceRes, topResourceRes, monthsRes };
}
