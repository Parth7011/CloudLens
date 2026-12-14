import { resolveUserId } from '../models/userModel.js';
import {
  queryCostRecords,
  queryCostTrends,
  queryCostDimensions
} from '../models/costModel.js';
import { parsePagination, validateDateRange } from '../utils/validator.js';

/**
 * Returns filtered, paginated cost records from PostgreSQL in camelCase matching CostExplorerPage.
 */
export async function getCosts(req, res, next) {
  try {
    const userId = await resolveUserId(req);
    const { from, to, service, region, environment, team } = req.query;
    if (from || to) {
      validateDateRange(from, to);
    }
    const { page, limit, offset } = parsePagination(req.query);

    const { total, totalAmount, rows } = await queryCostRecords({
      userId,
      from,
      to,
      service,
      region,
      environment,
      team,
      limit,
      offset
    });

    res.json({
      data: rows.map((r) => ({
        ...r,
        accountId: r.accountId || '123456789012',
        environment: r.environment || 'production',
        costType: 'actual',
        amount: parseFloat(r.amount || '0')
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
    const userId = await resolveUserId(req);
    const { from, to, granularity = 'monthly' } = req.query;

    const rows = await queryCostTrends({ userId, from, to, granularity });

    const periodMap = new Map();
    for (const row of rows) {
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
    const userId = await resolveUserId(req);
    const dimensions = await queryCostDimensions(userId);
    res.json(dimensions);
  } catch (err) {
    next(err);
  }
}
