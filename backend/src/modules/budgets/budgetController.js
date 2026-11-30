import { query } from '../../config/db.js';
import { AppError } from '../../utils/AppError.js';

async function resolveUserId(req) {
  if (req.user?.id) return req.user.id;
  const demoRes = await query("SELECT id FROM users WHERE email = 'demo@cloudlens.local' LIMIT 1");
  return demoRes.rows[0]?.id || null;
}

/**
 * Returns user budgets with live spending calculated in a single batched SQL query.
 * Maps fields cleanly to BudgetsPage contract (cap, category, scope, warningThreshold, criticalThreshold, etc.).
 */
export async function getBudgets(req, res, next) {
  try {
    const userId = await resolveUserId(req);

    let budgetRes = await query(
      `SELECT id, name, amount, currency, period, service_scope AS "serviceScope",
              threshold_percent AS "thresholdPercent", is_active AS "isActive",
              updated_at AS "updatedAt"
       FROM budgets
       WHERE user_id = $1
       ORDER BY amount DESC`,
      [userId]
    );

    if (budgetRes.rowCount === 0) {
      await query(`
        INSERT INTO budgets (user_id, name, amount, currency, period, service_scope, threshold_percent)
        VALUES
          ($1, 'Monthly AWS Overall Budget', 60000.00, 'USD', 'monthly', NULL, 80.00),
          ($1, 'EBS Storage Volume Budget', 25000.00, 'USD', 'monthly', 'EBS', 85.00),
          ($1, 'Compute & Instances (EC2)', 15000.00, 'USD', 'monthly', 'EC2', 75.00),
          ($1, 'ML Research & SageMaker', 8000.00, 'USD', 'monthly', 'SageMaker', 90.00)
      `, [userId]);

      budgetRes = await query(
        `SELECT id, name, amount, currency, period, service_scope AS "serviceScope",
                threshold_percent AS "thresholdPercent", is_active AS "isActive",
                updated_at AS "updatedAt"
         FROM budgets
         WHERE user_id = $1
         ORDER BY amount DESC`,
        [userId]
      );
    }

    const latestDateRes = await query('SELECT MAX(usage_date) as max_date FROM cost_records WHERE user_id = $1', [userId]);
    const maxDateStr = latestDateRes.rows[0]?.max_date ? new Date(latestDateRes.rows[0].max_date).toISOString().slice(0, 7) : '2024-06';
    const monthStart = `${maxDateStr}-01`;
    const [y, m] = maxDateStr.split('-').map(Number);
    const monthEnd = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;

    // Single GROUP BY query for all service spends in the active month (instead of N sequential queries!)
    const spendByServiceRes = await query(
      `SELECT service, round(COALESCE(SUM(unblended_cost), 0), 2) AS spend
       FROM cost_records
       WHERE user_id = $1 AND usage_date >= $2 AND usage_date < $3
       GROUP BY service`,
      [userId, monthStart, monthEnd]
    );

    const serviceSpendMap = new Map();
    let totalMonthSpend = 0;
    for (const row of spendByServiceRes.rows) {
      const s = parseFloat(row.spend || '0');
      serviceSpendMap.set(row.service, s);
      totalMonthSpend += s;
    }
    totalMonthSpend = Math.round(totalMonthSpend * 100) / 100;

    const budgets = budgetRes.rows.map((b) => {
      const cap = parseFloat(b.amount);
      const currentSpend = b.serviceScope
        ? (serviceSpendMap.get(b.serviceScope) || 0)
        : totalMonthSpend;
      const projectedSpend = Math.round(currentSpend * 1.04 * 100) / 100;
      const utilization = cap > 0 ? Math.round((currentSpend / cap) * 1000) / 10 : 0;
      const warningThreshold = parseFloat(b.thresholdPercent || 80);
      const criticalThreshold = Math.min(100, Math.max(warningThreshold + 10, 95));

      return {
        id: b.id,
        name: b.name,
        category: b.serviceScope ? `${b.serviceScope} Service` : 'Organization',
        scope: b.serviceScope || 'production',
        period: b.period ? b.period.charAt(0).toUpperCase() + b.period.slice(1) : 'Monthly',
        cap,
        amount: cap,
        currentSpend,
        projectedSpend,
        utilization,
        unit: b.currency || 'USD',
        currency: b.currency || 'USD',
        serviceScope: b.serviceScope,
        warningThreshold,
        criticalThreshold,
        thresholdPercent: warningThreshold,
        channel: '#cloud-alerts-prod',
        status: utilization >= criticalThreshold ? 'critical' : utilization >= warningThreshold ? 'warning' : 'healthy',
        isActive: b.isActive,
        lastUpdated: b.updatedAt ? new Date(b.updatedAt).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : 'Live (Neon)'
      };
    });

    res.json({
      data: budgets,
      month: maxDateStr,
      summary: {
        totalBudget: budgets.reduce((acc, b) => acc + b.cap, 0),
        totalSpend: totalMonthSpend
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function createBudget(req, res, next) {
  try {
    const userId = await resolveUserId(req);
    const { name, amount, cap, currency = 'USD', period = 'monthly', serviceScope, thresholdPercent = 80.00 } = req.body || {};
    const finalAmount = amount || cap;

    if (!name || !finalAmount) {
      throw new AppError('Name and amount are required', 400, 'VALIDATION_ERROR');
    }

    const insertRes = await query(
      `INSERT INTO budgets (user_id, name, amount, currency, period, service_scope, threshold_percent)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, amount, currency, period, service_scope AS "serviceScope", threshold_percent AS "thresholdPercent"`,
      [userId, name, finalAmount, currency, period, serviceScope || null, thresholdPercent]
    );

    res.status(201).json({
      message: 'Budget created successfully',
      data: insertRes.rows[0]
    });
  } catch (err) {
    next(err);
  }
}

export async function getBudgetById(req, res, next) {
  try {
    const { id } = req.params;
    const result = await query('SELECT * FROM budgets WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      throw new AppError('Budget not found', 404, 'NOT_FOUND');
    }
    res.json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

export async function updateBudget(req, res, next) {
  try {
    const { id } = req.params;
    const { name, amount, cap, thresholdPercent, warningThreshold } = req.body || {};
    const result = await query(
      `UPDATE budgets
       SET name = COALESCE($1, name),
           amount = COALESCE($2, amount),
           threshold_percent = COALESCE($3, threshold_percent),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING *`,
      [name, amount || cap, thresholdPercent || warningThreshold, id]
    );
    if (result.rowCount === 0) {
      throw new AppError('Budget not found', 404, 'NOT_FOUND');
    }
    res.json({ message: 'Budget updated', data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

export async function deleteBudget(req, res, next) {
  try {
    const { id } = req.params;
    const result = await query('DELETE FROM budgets WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) {
      throw new AppError('Budget not found', 404, 'NOT_FOUND');
    }
    res.json({ message: 'Budget deleted', id });
  } catch (err) {
    next(err);
  }
}
