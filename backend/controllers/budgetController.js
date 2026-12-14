import { resolveUserId } from '../models/userModel.js';
import {
  findBudgetsByUserId,
  seedDefaultBudgetsForUser,
  findLatestCostMonth,
  queryMonthlySpendByService,
  insertBudget,
  findBudgetById,
  updateBudgetById,
  deleteBudgetById
} from '../models/budgetModel.js';
import { AppError } from '../utils/AppError.js';

/**
 * Returns user budgets with live spending calculated in a single batched SQL query.
 * Maps fields cleanly to BudgetsPage contract (cap, category, scope, warningThreshold, criticalThreshold, etc.).
 */
export async function getBudgets(req, res, next) {
  try {
    const userId = await resolveUserId(req);

    let budgetRes = await findBudgetsByUserId(userId);

    if (budgetRes.rowCount === 0) {
      await seedDefaultBudgetsForUser(userId);
      budgetRes = await findBudgetsByUserId(userId);
    }

    const maxDateStr = await findLatestCostMonth(userId);
    const monthStart = `${maxDateStr}-01`;
    const [y, m] = maxDateStr.split('-').map(Number);
    const monthEnd = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;

    const spendRows = await queryMonthlySpendByService(userId, monthStart, monthEnd);

    const serviceSpendMap = new Map();
    let totalMonthSpend = 0;
    for (const row of spendRows) {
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

    const created = await insertBudget({
      userId,
      name,
      amount: finalAmount,
      currency,
      period,
      serviceScope,
      thresholdPercent
    });

    res.status(201).json({
      message: 'Budget created successfully',
      data: created
    });
  } catch (err) {
    next(err);
  }
}

export async function getBudgetById(req, res, next) {
  try {
    const { id } = req.params;
    const budget = await findBudgetById(id);
    if (!budget) {
      throw new AppError('Budget not found', 404, 'NOT_FOUND');
    }
    res.json({ data: budget });
  } catch (err) {
    next(err);
  }
}

export async function updateBudget(req, res, next) {
  try {
    const { id } = req.params;
    const { name, amount, cap, thresholdPercent, warningThreshold } = req.body || {};
    const updated = await updateBudgetById(id, {
      name,
      amount: amount || cap,
      thresholdPercent: thresholdPercent || warningThreshold
    });
    if (!updated) {
      throw new AppError('Budget not found', 404, 'NOT_FOUND');
    }
    res.json({ message: 'Budget updated', data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteBudget(req, res, next) {
  try {
    const { id } = req.params;
    const deleted = await deleteBudgetById(id);
    if (!deleted) {
      throw new AppError('Budget not found', 404, 'NOT_FOUND');
    }
    res.json({ message: 'Budget deleted', id });
  } catch (err) {
    next(err);
  }
}
