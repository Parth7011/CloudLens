import { query } from '../../config/db.js';
import { parsePagination, validateDateRange } from '../../utils/validator.js';

/**
 * Returns filtered, paginated cost records from PostgreSQL.
 */
export async function getCosts(req, res, next) {
  try {
    let userId = req.user?.id;
    if (!userId) {
      const demoRes = await query("SELECT id FROM users WHERE email = 'demo@cloudlens.local' LIMIT 1");
      userId = demoRes.rows[0]?.id;
    }

    const { from, to, service, region, environment, team } = req.query;
    if (from || to) {
      validateDateRange(from, to);
    }
    const { page, limit, offset } = parsePagination(req.query);

    const conditions = ['user_id = $1'];
    const params = [userId];
    let pIdx = 2;

    if (from) {
      conditions.push(`usage_date >= $${pIdx++}`);
      params.push(from);
    }
    if (to) {
      // Exclusive end date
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

    // Total matching count
    const countSql = `SELECT count(*) as total, round(SUM(unblended_cost), 2) as total_amount FROM cost_records WHERE ${whereClause}`;
    const countRes = await query(countSql, params);
    const total = parseInt(countRes.rows[0]?.total || '0', 10);
    const totalAmount = parseFloat(countRes.rows[0]?.total_amount || '0');

    // Paginated rows
    const dataSql = `
      SELECT id, provider, account_id, service, region, environment, team,
             resource_id, instance_type, usage_date, unblended_cost AS amount,
             currency, usage_quantity, usage_unit, unit_cost
      FROM cost_records
      WHERE ${whereClause}
      ORDER BY usage_date DESC, unblended_cost DESC
      LIMIT $${pIdx++} OFFSET $${pIdx++}
    `;
    const dataParams = [...params, limit, offset];
    const dataRes = await query(dataSql, dataParams);

    res.json({
      data: dataRes.rows.map((r) => ({
        ...r,
        amount: parseFloat(r.amount)
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      },
      summary: {
        totalAmount,
        currency: 'USD'
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Returns time-series spend trends (monthly or daily) aggregated by service.
 */
export async function getCostTrends(req, res, next) {
  try {
    let userId = req.user?.id;
    if (!userId) {
      const demoRes = await query("SELECT id FROM users WHERE email = 'demo@cloudlens.local' LIMIT 1");
      userId = demoRes.rows[0]?.id;
    }

    const { from, to, granularity = 'monthly' } = req.query;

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

    const trendRes = await query(sql, params);

    // Group by period
    const periodMap = new Map();
    for (const row of trendRes.rows) {
      if (!periodMap.has(row.period)) {
        periodMap.set(row.period, { period: row.period, total: 0, byService: {} });
      }
      const entry = periodMap.get(row.period);
      const amt = parseFloat(row.amount);
      entry.total = Math.round((entry.total + amt) * 100) / 100;
      entry.byService[row.service] = amt;
    }

    res.json({
      currency: 'USD',
      granularity,
      trends: Array.from(periodMap.values())
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Returns available filter options (services, regions, environments, teams).
 */
export async function getDimensions(req, res, next) {
  try {
    let userId = req.user?.id;
    if (!userId) {
      const demoRes = await query("SELECT id FROM users WHERE email = 'demo@cloudlens.local' LIMIT 1");
      userId = demoRes.rows[0]?.id;
    }

    const servicesRes = await query('SELECT DISTINCT service FROM cost_records WHERE user_id = $1 ORDER BY service', [userId]);
    const regionsRes = await query('SELECT DISTINCT region FROM cost_records WHERE user_id = $1 ORDER BY region', [userId]);
    const envsRes = await query('SELECT DISTINCT environment FROM cost_records WHERE user_id = $1 ORDER BY environment', [userId]);
    const teamsRes = await query('SELECT DISTINCT team FROM cost_records WHERE user_id = $1 AND team IS NOT NULL ORDER BY team', [userId]);

    res.json({
      services: servicesRes.rows.map((r) => r.service),
      regions: regionsRes.rows.map((r) => r.region),
      environments: envsRes.rows.map((r) => r.environment),
      teams: teamsRes.rows.map((r) => r.team)
    });
  } catch (err) {
    next(err);
  }
}
