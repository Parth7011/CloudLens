import { query } from '../../config/db.js';
import { AppError } from '../../utils/AppError.js';

/**
 * Returns user budgets with actual spend calculated live from cost_records.
 */
export async function getBudgets(req, res, next) {
  try {
    let userId = req.user?.id;
    if (!userId) {
      const demoRes = await query("SELECT id FROM users WHERE email = 'demo@cloudlens.local' LIMIT 1");
      userId = demoRes.rows[0]?.id;
    }

    // 1. Check if user already has budgets
    let budgetRes = await query(
      `SELECT id, name, amount, currency, period, service_scope AS "serviceScope",
              threshold_percent AS "thresholdPercent", is_active AS "isActive"
       FROM budgets
       WHERE user_id = $1
       ORDER BY amount DESC`,
      [userId]
    );

    // 2. If no budgets exist, seed baseline budgets for the user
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
                threshold_percent AS "thresholdPercent", is_active AS "isActive"
         FROM budgets
         WHERE user_id = $1
         ORDER BY amount DESC`,
        [userId]
      );
    }

    // 3. Calculate actual spend in latest active month (2024-06)
    const latestDateRes = await query('SELECT MAX(usage_date) as max_date FROM cost_records WHERE user_id = $1', [userId]);
    const maxDateStr = latestDateRes.rows[0]?.max_date ? new Date(latestDateRes.rows[0].max_date).toISOString().slice(0, 7) : '2024-06';
    const monthStart = `${maxDateStr}-01`;
    const [y, m] = maxDateStr.split('-').map(Number);
    const monthEnd = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;

    const budgets = [];
    for (const b of budgetRes.rows) {
      const budgetAmount = parseFloat(b.amount);
      let spendQuery = `
        SELECT round(COALESCE(SUM(unblended_cost), 0), 2) AS current_spend
        FROM cost_records
        WHERE user_id = $1 AND usage_date >= $2 AND usage_date < $3
      `;
      const queryParams = [userId, monthStart, monthEnd];

      if (b.serviceScope) {
        spendQuery += ` AND service = $4`;
        queryParams.push(b.serviceScope);
      }

      const spendRes = await query(spendQuery, queryParams);
      const currentSpend = parseFloat(spendRes.rows[0]?.current_spend || '0');
      const utilization = Math.round((currentSpend / budgetAmount) * 1000) / 10;

      budgets.push({
        id: b.id,
        name: b.name,
        amount: budgetAmount,
        currency: b.currency,
        period: b.period,
        serviceScope: b.serviceScope,
        thresholdPercent: parseFloat(b.thresholdPercent),
        currentSpend,
        utilization,
        status: utilization >= 100 ? 'exceeded' : utilization >= parseFloat(b.thresholdPercent) ? 'warning' : 'healthy',
        isActive: b.isActive
      });
    }

    res.json({
      data: budgets,
      month: maxDateStr,
      summary: {
        totalBudget: budgets.reduce((acc, b) => acc + b.amount, 0),
        totalSpend: budgets[0]?.currentSpend || 0
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Creates a new budget.
 */
export async function createBudget(req, res, next) {
  try {
    const userId = req.user?.id;
    const { name, amount, currency = 'USD', period = 'monthly', serviceScope, thresholdPercent = 80.00 } = req.body || {};

    if (!name || !amount) {
      throw new AppError('Name and amount are required', 400, 'VALIDATION_ERROR');
    }

    const insertRes = await query(
      `INSERT INTO budgets (user_id, name, amount, currency, period, service_scope, threshold_percent)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, amount, currency, period, service_scope AS "serviceScope", threshold_percent AS "thresholdPercent"`,
      [userId, name, amount, currency, period, serviceScope || null, thresholdPercent]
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
    const { name, amount, thresholdPercent } = req.body || {};
    const result = await query(
      `UPDATE budgets
       SET name = COALESCE($1, name),
           amount = COALESCE($2, amount),
           threshold_percent = COALESCE($3, threshold_percent),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING *`,
      [name, amount, thresholdPercent, id]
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
