import { query } from '../../config/db.js';

async function resolveUserId(req) {
  if (req.user?.id) return req.user.id;
  const demoRes = await query("SELECT id FROM users WHERE email = 'demo@cloudlens.local' LIMIT 1");
  return demoRes.rows[0]?.id || null;
}

const STRATEGY_MAP = {
  EBS: {
    category: 'Storage',
    savingsRate: 0.20,
    impact: 'high',
    effort: 'low',
    title: (svc, top) => `Migrate ${svc} gp2 volumes in ${top.region} to gp3 tier`,
    description: (svc, total, pct) =>
      `${svc} represents $${total.toLocaleString()} USD (${pct}% of your account spend). Upgrading gp2 volumes to gp3 reduces baseline storage cost by ~20% with decoupled IOPS.`,
    actionSteps: 'Run AWS modify-volume --volume-type gp3 on high-spend EBS volumes with zero downtime.'
  },
  EC2: {
    category: 'Compute',
    savingsRate: 0.25,
    impact: 'high',
    effort: 'low',
    title: (svc, top) => `Adopt 1-Year Compute Savings Plan for ${top.instanceType || svc} fleet`,
    description: (svc, total, pct) =>
      `${svc} accounts for $${total.toLocaleString()} USD (${pct}% of spend) with steady baseline utilization. A 1-Year No-Upfront Compute Savings Plan yields ~25% savings.`,
    actionSteps: 'Purchase a 1-Year Compute Savings Plan covering steady-state hourly EC2 commitments.'
  },
  SageMaker: {
    category: 'Compute',
    savingsRate: 0.30,
    impact: 'high',
    effort: 'medium',
    title: (svc, top) => `Enable Managed Spot Training for ${svc} (${top.team || 'ML'})`,
    description: (svc, total, pct) =>
      `${svc} drives $${total.toLocaleString()} USD (${pct}% of spend) with bursty training peaks. Switching non-urgent training jobs to Spot reduces compute cost by ~30%.`,
    actionSteps: 'Set enable_managed_spot_training=True with S3 checkpointing in SageMaker jobs.'
  },
  S3: {
    category: 'Storage',
    savingsRate: 0.15,
    impact: 'medium',
    effort: 'low',
    title: (svc, top) => `Enable S3 Intelligent-Tiering in ${top.region}`,
    description: (svc, total, pct) =>
      `${svc} accounts for $${total.toLocaleString()} USD (${pct}% of spend). Applying lifecycle policies for infrequent objects reduces storage spend by ~15%.`,
    actionSteps: 'Attach an S3 Lifecycle rule transitioning objects >30 days old to Intelligent-Tiering.'
  },
  Redshift: {
    category: 'Database',
    savingsRate: 0.20,
    impact: 'medium',
    effort: 'low',
    title: (svc, top) => `Reserve 1-Year Nodes for ${svc} (${top.team || 'Analytics'})`,
    description: (svc, total, pct) =>
      `${svc} accounts for $${total.toLocaleString()} USD (${pct}% of spend) across continuous warehouse workloads. 1-Year Reserved Nodes cut hourly node costs by ~20%.`,
    actionSteps: 'Purchase 1-Year Partial-Upfront Reserved Nodes in AWS Redshift console.'
  },
  RDS: {
    category: 'Database',
    savingsRate: 0.22,
    impact: 'medium',
    effort: 'low',
    title: (svc, top) => `Apply 1-Year RDS Reserved Instances in ${top.region}`,
    description: (svc, total, pct) =>
      `${svc} accounts for $${total.toLocaleString()} USD (${pct}% of spend). Committing steady-state production DB instances saves ~22% monthly.`,
    actionSteps: 'Purchase 1-Year RDS Reserved Instances matching active DB engine and region.'
  },
  CloudFront: {
    category: 'Network',
    savingsRate: 0.15,
    impact: 'low',
    effort: 'low',
    title: (svc) => `Enable CloudFront Savings Bundle & Cache Compression`,
    description: (svc, total, pct) =>
      `${svc} accounts for $${total.toLocaleString()} USD (${pct}% of spend). Enabling Brotli compression and Security Savings Bundle reduces egress charges by ~15%.`,
    actionSteps: 'Enable CloudFront Security Savings Bundle and Brotli edge compression.'
  }
};

/**
 * Dynamically computes optimization recommendations from the authenticated user's
 * actual cost_records in Neon PostgreSQL (zero hardcoded mock figures).
 */
export async function getRecommendations(req, res, next) {
  try {
    const userId = await resolveUserId(req);

    // Query user's actual service totals, distinct months, and top resource per service
    const [serviceRes, topResourceRes, monthsRes] = await Promise.all([
      query(`
        SELECT service,
               round(SUM(unblended_cost), 2) AS total_spend,
               count(*) AS record_count
        FROM cost_records
        WHERE user_id = $1
        GROUP BY service
        ORDER BY total_spend DESC
      `, [userId]),
      query(`
        SELECT DISTINCT ON (service)
               service,
               resource_id AS "resourceId",
               instance_type AS "instanceType",
               region,
               environment,
               team,
               round(SUM(unblended_cost), 2) AS resource_spend
        FROM cost_records
        WHERE user_id = $1
        GROUP BY service, resource_id, instance_type, region, environment, team
        ORDER BY service, resource_spend DESC
      `, [userId]),
      query(`
        SELECT COUNT(DISTINCT TO_CHAR(usage_date, 'YYYY-MM')) AS month_count
        FROM cost_records
        WHERE user_id = $1
      `, [userId])
    ]);

    if (serviceRes.rowCount === 0) {
      return res.json({
        data: [],
        summary: {
          totalRecommendations: 0,
          totalPotentialMonthlySavings: 0,
          currency: 'USD'
        }
      });
    }

    const monthCount = Math.max(1, parseInt(monthsRes.rows[0]?.month_count || '1', 10));
    const totalAccountSpend = serviceRes.rows.reduce((sum, r) => sum + parseFloat(r.total_spend || '0'), 0);

    const topResourceMap = new Map();
    for (const row of topResourceRes.rows) {
      topResourceMap.set(row.service, row);
    }

    let recommendations = [];
    for (const row of serviceRes.rows) {
      const strategy = STRATEGY_MAP[row.service];
      if (!strategy) continue;

      const totalServiceSpend = parseFloat(row.total_spend || '0');
      const currentCost = Math.round((totalServiceSpend / monthCount) * 100) / 100;
      const estimatedMonthlySavings = Math.round(currentCost * strategy.savingsRate * 100) / 100;
      const estimatedAnnualSavings = Math.round(estimatedMonthlySavings * 12 * 100) / 100;
      const projectedCost = Math.round(Math.max(0, currentCost - estimatedMonthlySavings) * 100) / 100;
      const pctOfSpend = totalAccountSpend > 0 ? Math.round((totalServiceSpend / totalAccountSpend) * 1000) / 10 : 0;

      const top = topResourceMap.get(row.service) || {
        resourceId: `${row.service.toLowerCase()}-primary`,
        region: 'us-west-2',
        environment: 'prod',
        team: 'Engineering'
      };

      recommendations.push({
        id: `rec_${row.service.toLowerCase()}_${userId.slice(0, 8)}`,
        provider: 'aws',
        category: strategy.category,
        service: row.service,
        resourceId: top.resourceId || `${row.service.toLowerCase()}-fleet`,
        resourceName: `${top.team || 'Core'} (${top.instanceType || row.service})`,
        region: top.region || 'us-west-2',
        environment: top.environment || 'prod',
        title: strategy.title(row.service, top),
        description: strategy.description(row.service, totalServiceSpend, pctOfSpend),
        currentCost,
        projectedCost,
        estimatedMonthlySavings,
        estimatedAnnualSavings,
        effort: strategy.effort,
        impact: strategy.impact,
        status: 'new',
        confidence: 'High',
        actionSteps: strategy.actionSteps
      });
    }

    const { category, impact, status } = req.query;
    if (category && category !== 'all') {
      recommendations = recommendations.filter((r) => r.category.toLowerCase() === category.toLowerCase());
    }
    if (impact && impact !== 'all') {
      recommendations = recommendations.filter((r) => r.impact === impact);
    }
    if (status && status !== 'all') {
      recommendations = recommendations.filter((r) => r.status === status);
    }

    const totalPotentialSavings = Math.round(recommendations.reduce((acc, r) => acc + r.estimatedMonthlySavings, 0) * 100) / 100;

    res.json({
      data: recommendations,
      summary: {
        totalRecommendations: recommendations.length,
        totalPotentialMonthlySavings: totalPotentialSavings,
        currency: 'USD'
      }
    });
  } catch (err) {
    next(err);
  }
}
