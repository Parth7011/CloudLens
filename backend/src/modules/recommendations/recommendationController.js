const MOCK_RECOMMENDATIONS = [
  {
    id: 'rec_001',
    provider: 'aws',
    service: 'Amazon EC2',
    title: 'Downsize idle t3.xlarge staging instances',
    description: 'Average CPU utilization < 5% over the last 14 days. Downsizing to t3.medium yields immediate savings.',
    estimatedMonthlySavings: 280.00,
    impact: 'low',
    status: 'open'
  },
  {
    id: 'rec_002',
    provider: 'aws',
    service: 'Amazon RDS',
    title: 'Purchase 1-Year Reserved Instance for Postgres Prod',
    description: 'Continuous baseline database usage qualifies for 1-year partial upfront commitment discount.',
    estimatedMonthlySavings: 540.00,
    impact: 'medium',
    status: 'open'
  }
];

export async function getRecommendations(req, res) {
  res.json({ data: MOCK_RECOMMENDATIONS });
}
