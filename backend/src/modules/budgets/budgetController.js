import { AppError } from '../../shared/errors/AppError.js';

let MOCK_BUDGETS = [
  { id: 'bgt_001', name: 'Q4 Engineering Core Cloud Budget', amount: 35000, currentSpend: 28450, currency: 'USD', period: 'monthly', provider: 'aws', thresholdPercent: 85, isActive: true },
  { id: 'bgt_002', name: 'ML & Data Pipelines Budget', amount: 12000, currentSpend: 11400, currency: 'USD', period: 'monthly', provider: 'aws', thresholdPercent: 90, isActive: true },
  { id: 'bgt_003', name: 'Staging & Sandbox Cap', amount: 4000, currentSpend: 1950, currency: 'USD', period: 'monthly', provider: 'aws', thresholdPercent: 80, isActive: true }
];

export async function getBudgets(req, res) {
  res.json({ data: MOCK_BUDGETS });
}

export async function getBudgetById(req, res, next) {
  try {
    const budget = MOCK_BUDGETS.find(b => b.id === req.params.id);
    if (!budget) {
      throw new AppError(`Budget with id ${req.params.id} not found`, 404, 'NOT_FOUND');
    }
    res.json({ data: budget });
  } catch (err) {
    next(err);
  }
}

export async function createBudget(req, res, next) {
  try {
    const { name, amount, currency = 'USD', period = 'monthly', thresholdPercent = 80 } = req.body || {};
    if (!name || !amount) {
      throw new AppError('Name and amount are required fields', 400, 'VALIDATION_ERROR');
    }

    const newBudget = {
      id: `bgt_${Date.now()}`,
      name,
      amount: Number(amount),
      currentSpend: 0,
      currency,
      period,
      provider: 'aws',
      thresholdPercent: Number(thresholdPercent),
      isActive: true
    };

    MOCK_BUDGETS.push(newBudget);
    res.status(201).json({ message: 'Budget created successfully', data: newBudget });
  } catch (err) {
    next(err);
  }
}

export async function updateBudget(req, res, next) {
  try {
    const index = MOCK_BUDGETS.findIndex(b => b.id === req.params.id);
    if (index === -1) {
      throw new AppError(`Budget with id ${req.params.id} not found`, 404, 'NOT_FOUND');
    }

    MOCK_BUDGETS[index] = { ...MOCK_BUDGETS[index], ...req.body };
    res.json({ message: 'Budget updated successfully', data: MOCK_BUDGETS[index] });
  } catch (err) {
    next(err);
  }
}

export async function deleteBudget(req, res, next) {
  try {
    const index = MOCK_BUDGETS.findIndex(b => b.id === req.params.id);
    if (index === -1) {
      throw new AppError(`Budget with id ${req.params.id} not found`, 404, 'NOT_FOUND');
    }

    const deleted = MOCK_BUDGETS.splice(index, 1)[0];
    res.json({ message: 'Budget deleted successfully', data: deleted });
  } catch (err) {
    next(err);
  }
}
