import { validateDateRange } from '../../shared/validation/validator.js';

export async function getOverview(req, res, next) {
  try {
    const { from, to } = req.query;
    validateDateRange(from, to);

    // Initial baseline overview response matching docs/API_SPEC.md
    res.json({
      currency: 'USD',
      period: {
        from: from || '2026-10-01',
        to: to || '2026-10-31'
      },
      totalCost: 42180.50,
      previousPeriodCost: 39500.00,
      changeAmount: 2680.50,
      changePercent: 6.78,
      budgetUtilizationPercent: 84.36,
      topServices: [
        { service: 'Amazon EC2', cost: 18450.25, percentage: 43.74 },
        { service: 'Amazon RDS', cost: 9820.10, percentage: 23.28 },
        { service: 'Amazon S3', cost: 6310.80, percentage: 14.96 },
        { service: 'AWS Lambda', cost: 4120.35, percentage: 9.77 },
        { service: 'Amazon CloudFront', cost: 3479.00, percentage: 8.25 }
      ],
      dailyTrend: [
        { date: '2026-10-25', cost: 1350.20 },
        { date: '2026-10-26', cost: 1420.50 },
        { date: '2026-10-27', cost: 1380.00 },
        { date: '2026-10-28', cost: 1610.80 },
        { date: '2026-10-29', cost: 1490.10 },
        { date: '2026-10-30', cost: 1530.40 },
        { date: '2026-10-31', cost: 1400.00 }
      ]
    });
  } catch (err) {
    next(err);
  }
}
