import { AppError } from '../../shared/errors/AppError.js';

let MOCK_ANOMALIES = [
  {
    id: 'anom_001',
    provider: 'aws',
    service: 'Amazon EC2',
    region: 'us-east-1',
    detectedAt: '2026-10-31T08:30:00Z',
    expectedCost: 150.00,
    actualCost: 485.50,
    impactAmount: 335.50,
    status: 'new',
    detectionMethod: 'rule-based',
    rootCause: 'Unexpected burst in g5.2xlarge GPU compute cluster instances in us-east-1.'
  },
  {
    id: 'anom_002',
    provider: 'aws',
    service: 'Amazon NAT Gateway',
    region: 'eu-west-1',
    detectedAt: '2026-10-30T14:15:00Z',
    expectedCost: 20.00,
    actualCost: 115.00,
    impactAmount: 95.00,
    status: 'investigating',
    detectionMethod: 'rule-based',
    rootCause: 'Data egress loop detected from container cluster to external repository.'
  }
];

export async function getAnomalies(req, res) {
  const { status, service } = req.query;
  let items = [...MOCK_ANOMALIES];

  if (status) items = items.filter(a => a.status === status);
  if (service) items = items.filter(a => a.service.toLowerCase().includes(service.toLowerCase()));

  res.json({ data: items });
}

export async function updateAnomalyStatus(req, res, next) {
  try {
    const anomaly = MOCK_ANOMALIES.find(a => a.id === req.params.id);
    if (!anomaly) {
      throw new AppError(`Anomaly with id ${req.params.id} not found`, 404, 'NOT_FOUND');
    }

    const { status } = req.body || {};
    if (!status || !['new', 'investigating', 'resolved', 'ignored'].includes(status)) {
      throw new AppError('Valid status is required (new, investigating, resolved, ignored)', 400, 'VALIDATION_ERROR');
    }

    anomaly.status = status;
    res.json({ message: 'Anomaly status updated', data: anomaly });
  } catch (err) {
    next(err);
  }
}
