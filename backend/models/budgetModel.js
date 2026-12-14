import { query } from '../config/db.js';

export async function findBudgetsByUserId(userId) {
  return query(
    `SELECT id, name, amount, currency, period, service_scope AS "serviceScope",
            threshold_percent AS "thresholdPercent", is_active AS "isActive",
            updated_at AS "updatedAt"
     FROM budgets
     WHERE user_id = $1
     ORDER BY amount DESC`,
    [userId]
  );
}

export async function seedDefaultBudgetsForUser(userId) {
  return query(
    `INSERT INTO budgets (user_id, name, amount, currency, period, service_scope, threshold_percent)
     VALUES
       ($1, 'Monthly AWS Overall Budget', 60000.00, 'USD', 'monthly', NULL, 80.00),
       ($1, 'EBS Storage Volume Budget', 25000.00, 'USD', 'monthly', 'EBS', 85.00),
       ($1, 'Compute & Instances (EC2)', 15000.00, 'USD', 'monthly', 'EC2', 75.00),
       ($1, 'ML Research & SageMaker', 8000.00, 'USD', 'monthly', 'SageMaker', 90.00)`,
    [userId]
  );
}

export async function findLatestCostMonth(userId) {
  const res = await query('SELECT MAX(usage_date) as max_date FROM cost_records WHERE user_id = $1', [userId]);
  return res.rows[0]?.max_date ? new Date(res.rows[0].max_date).toISOString().slice(0, 7) : '2024-06';
}

export async function queryMonthlySpendByService(userId, monthStart, monthEnd) {
  const res = await query(
    `SELECT service, round(COALESCE(SUM(unblended_cost), 0), 2) AS spend
     FROM cost_records
     WHERE user_id = $1 AND usage_date >= $2 AND usage_date < $3
     GROUP BY service`,
    [userId, monthStart, monthEnd]
  );
  return res.rows;
}

export async function insertBudget({ userId, name, amount, currency, period, serviceScope, thresholdPercent }) {
  const res = await query(
    `INSERT INTO budgets (user_id, name, amount, currency, period, service_scope, threshold_percent)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, name, amount, currency, period, service_scope AS "serviceScope", threshold_percent AS "thresholdPercent"`,
    [userId, name, amount, currency, period, serviceScope || null, thresholdPercent]
  );
  return res.rows[0];
}

export async function findBudgetById(id) {
  const res = await query('SELECT * FROM budgets WHERE id = $1', [id]);
  return res.rows[0] || null;
}

export async function updateBudgetById(id, { name, amount, thresholdPercent }) {
  const res = await query(
    `UPDATE budgets
     SET name = COALESCE($1, name),
         amount = COALESCE($2, amount),
         threshold_percent = COALESCE($3, threshold_percent),
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $4
     RETURNING *`,
    [name, amount, thresholdPercent, id]
  );
  return res.rows[0] || null;
}

export async function deleteBudgetById(id) {
  const res = await query('DELETE FROM budgets WHERE id = $1 RETURNING id', [id]);
  return res.rows[0] || null;
}
