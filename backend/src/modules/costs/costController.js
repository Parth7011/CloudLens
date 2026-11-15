import { parsePagination, validateDateRange } from '../../shared/validation/validator.js';

const MOCK_COST_RECORDS = [
  { id: 'cost_001', provider: 'aws', accountId: '1234-5678-9012', service: 'Amazon EC2', region: 'us-east-1', environment: 'production', usageDate: '2026-10-31', amount: 345.20, currency: 'USD', costType: 'actual' },
  { id: 'cost_002', provider: 'aws', accountId: '1234-5678-9012', service: 'Amazon RDS', region: 'us-east-1', environment: 'production', usageDate: '2026-10-31', amount: 189.50, currency: 'USD', costType: 'actual' },
  { id: 'cost_003', provider: 'aws', accountId: '9876-5432-1098', service: 'Amazon S3', region: 'eu-west-1', environment: 'staging', usageDate: '2026-10-31', amount: 82.10, currency: 'USD', costType: 'actual' },
  { id: 'cost_004', provider: 'aws', accountId: '1234-5678-9012', service: 'AWS Lambda', region: 'us-east-1', environment: 'production', usageDate: '2026-10-31', amount: 45.30, currency: 'USD', costType: 'actual' },
  { id: 'cost_005', provider: 'aws', accountId: '5555-6666-7777', service: 'Amazon CloudFront', region: 'global', environment: 'production', usageDate: '2026-10-31', amount: 98.75, currency: 'USD', costType: 'actual' }
];

export async function getCosts(req, res, next) {
  try {
    const { from, to, service, region, environment } = req.query;
    validateDateRange(from, to);
    const { page, limit } = parsePagination(req.query);

    let filtered = [...MOCK_COST_RECORDS];
    if (service) filtered = filtered.filter(c => c.service.toLowerCase().includes(service.toLowerCase()));
    if (region) filtered = filtered.filter(c => c.region === region);
    if (environment) filtered = filtered.filter(c => c.environment === environment);

    const paginated = filtered.slice((page - 1) * limit, page * limit);

    res.json({
      data: paginated,
      pagination: {
        page,
        limit,
        total: filtered.length
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function getCostTrends(req, res, next) {
  try {
    const { from, to } = req.query;
    validateDateRange(from, to);

    res.json({
      currency: 'USD',
      trends: [
        { date: '2026-10-01', amount: 1200 },
        { date: '2026-10-08', amount: 1350 },
        { date: '2026-10-15', amount: 1280 },
        { date: '2026-10-22', amount: 1410 },
        { date: '2026-10-29', amount: 1390 }
      ]
    });
  } catch (err) {
    next(err);
  }
}

export async function getCostBreakdown(req, res, next) {
  try {
    const { groupBy = 'service' } = req.query;
    res.json({
      groupBy,
      currency: 'USD',
      items: [
        { name: 'Amazon EC2', amount: 18450.25, percentage: 43.74 },
        { name: 'Amazon RDS', amount: 9820.10, percentage: 23.28 },
        { name: 'Amazon S3', amount: 6310.80, percentage: 14.96 },
        { name: 'AWS Lambda', amount: 4120.35, percentage: 9.77 },
        { name: 'Others', amount: 3479.00, percentage: 8.25 }
      ]
    });
  } catch (err) {
    next(err);
  }
}
