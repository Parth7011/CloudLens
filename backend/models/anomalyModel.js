import { query } from '../config/db.js';

export const SUPPORTED_ANOMALY_SERVICES = [
  'EC2', 'S3', 'RDS', 'Lambda', 'EBS', 'CloudFront', 'Redshift', 'SageMaker'
];

export const ANOMALY_DETECTION_CONFIG = {
  minBaselineDays: 5,
  minDailyCost: 100.00,
  spikeMultiplier: 2.5
};

/**
 * Pure, parameterized resource-level anomaly detector across all 8 AWS services.
 * Compares each resource's daily cost against its preceding 30-day active baseline.
 * Preserves all existing anomaly records and prevents duplicates on repeated scans.
 */
export async function detectAndPersistAnomalies(userId, queryFn = query) {
  if (!userId) {
    return { scannedCandidates: 0, insertedCount: 0, skippedDuplicates: 0 };
  }

  const detectionSql = `
    WITH daily_resource AS (
      SELECT
        user_id,
        cloud_account_id,
        resource_id,
        service,
        region,
        team,
        environment,
        usage_date,
        SUM(unblended_cost) AS daily_cost
      FROM cost_records
      WHERE user_id = $1
        AND resource_id IS NOT NULL
        AND service = ANY($2::text[])
      GROUP BY user_id, cloud_account_id, resource_id, service, region, team, environment, usage_date
    ),
    with_baseline AS (
      SELECT
        d.*,
        (
          SELECT AVG(p.daily_cost)
          FROM daily_resource p
          WHERE p.resource_id = d.resource_id
            AND p.usage_date >= (d.usage_date - INTERVAL '30 days')
            AND p.usage_date < d.usage_date
        ) AS baseline_cost,
        (
          SELECT COUNT(*)
          FROM daily_resource p
          WHERE p.resource_id = d.resource_id
            AND p.usage_date >= (d.usage_date - INTERVAL '30 days')
            AND p.usage_date < d.usage_date
        ) AS baseline_days
      FROM daily_resource d
    )
    SELECT
      cloud_account_id,
      resource_id,
      service,
      region,
      team,
      environment,
      usage_date,
      ROUND(baseline_cost::numeric, 2) AS expected_cost,
      ROUND(daily_cost::numeric, 2) AS actual_cost,
      ROUND((daily_cost - baseline_cost)::numeric, 2) AS impact_amount,
      LEAST(
        99999.99,
        ROUND((((daily_cost - baseline_cost) / NULLIF(baseline_cost, 0)) * 100)::numeric, 2)
      ) AS percentage_increase
    FROM with_baseline
    WHERE baseline_days >= $3
      AND baseline_cost > 0
      AND daily_cost >= $4
      AND daily_cost >= baseline_cost * $5
    ORDER BY impact_amount DESC
    LIMIT 25
  `;

  const candidatesRes = await queryFn(detectionSql, [
    userId,
    SUPPORTED_ANOMALY_SERVICES,
    ANOMALY_DETECTION_CONFIG.minBaselineDays,
    ANOMALY_DETECTION_CONFIG.minDailyCost,
    ANOMALY_DETECTION_CONFIG.spikeMultiplier
  ]);

  let insertedCount = 0;
  let skippedDuplicates = 0;

  for (const row of candidatesRes.rows) {
    const resourceTag = `[resource:${row.resource_id}]`;

    const existingRes = await queryFn(
      `SELECT id FROM anomalies
       WHERE user_id = $1
         AND service = $2
         AND COALESCE(region, '') = COALESCE($3, '')
         AND usage_date = $4
         AND root_cause LIKE $5
       LIMIT 1`,
      [userId, row.service, row.region, row.usage_date, `${resourceTag}%`]
    );

    if (existingRes.rowCount > 0) {
      skippedDuplicates++;
      continue;
    }

    const rootCause = `${resourceTag} Daily spend ($${row.actual_cost}) exceeded 30-day resource baseline ($${row.expected_cost}) for ${row.team || 'Engineering'} (${row.environment || 'prod'}) in ${row.region}.`;

    await queryFn(
      `INSERT INTO anomalies (
         user_id, cloud_account_id, service, region, usage_date, expected_cost,
         actual_cost, impact_amount, percentage_increase,
         detection_rule, root_cause, status, detected_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'resource_30d_rolling_baseline', $10, 'new', $11)`,
      [
        userId,
        row.cloud_account_id || null,
        row.service,
        row.region,
        row.usage_date,
        row.expected_cost,
        row.actual_cost,
        row.impact_amount,
        row.percentage_increase,
        rootCause,
        new Date(row.usage_date).toISOString()
      ]
    );
    insertedCount++;
  }

  return {
    scannedCandidates: candidatesRes.rowCount,
    insertedCount,
    skippedDuplicates
  };
}

export async function findAnomaliesByUserId(userId) {
  const res = await query(
    `SELECT id, service, region, detected_at AS "detectedAt", usage_date AS "usageDate",
            expected_cost AS "expectedCost", actual_cost AS "actualCost",
            impact_amount AS "impactAmount", percentage_increase AS "percentageIncrease",
            detection_rule AS "detectionRule", root_cause AS "rootCause", status
     FROM anomalies
     WHERE user_id = $1
     ORDER BY usage_date DESC`,
    [userId]
  );
  return res.rows;
}

export async function updateAnomalyStatusById(id, userId, dbStatus) {
  const res = await query(
    `UPDATE anomalies
     SET status = $1, updated_at = CURRENT_TIMESTAMP
     WHERE id = $2 AND user_id = $3
     RETURNING id, service, status, updated_at`,
    [dbStatus, id, userId]
  );
  return res.rows[0] || null;
}
