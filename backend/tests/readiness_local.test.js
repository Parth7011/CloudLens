import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseSyntheticCsv } from '../src/modules/billing/syntheticParser.js';
import {
  SUPPORTED_ANOMALY_SERVICES,
  ANOMALY_DETECTION_CONFIG,
  detectAndPersistAnomalies
} from '../src/modules/anomalies/anomalyController.js';
import { alignDemoMonthlyBudget } from '../src/seeds/seedDemoUser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('Phase 3 Local Pre-Import Readiness Verification (Offline)', () => {
  test('2026 CSV parses all 60,121 rows with exact fileHash, usage_unit, and USD currency', async () => {
    const csv2026 = path.resolve(__dirname, '../data/mock-aws/synthetic/aws_cost_usage_2026.csv');
    const seenUnits = {};
    const summary = await parseSyntheticCsv(csv2026, {
      batchSize: 5000,
      onBatch: async (rows) => {
        for (const r of rows) {
          seenUnits[r.service] = r.usageUnit;
          assert.equal(r.currency, 'USD');
        }
      }
    });

    assert.equal(summary.totalRows, 60121);
    assert.equal(summary.startDate, '2026-01-01');
    assert.equal(summary.endDate, '2026-11-30');
    assert.equal(summary.fileHash, 'f3f4da193058e9dc99177c9160c87d6a1bd56d5f8703897e58d82322aa2d34bd');
    assert.equal(seenUnits.CloudFront, 'GB');
    assert.equal(seenUnits.RDS, 'Hrs');
    assert.equal(seenUnits.SageMaker, 'Hrs');
    assert.equal(seenUnits.Lambda, 'Requests');
  });

  test('All 6 deliberate 2026 anomaly scenarios pass resource-level 30-day baseline criteria', async () => {
    const csv2026 = path.resolve(__dirname, '../data/mock-aws/synthetic/aws_cost_usage_2026.csv');
    const byResource = new Map();

    await parseSyntheticCsv(csv2026, {
      batchSize: 5000,
      onBatch: async (rows) => {
        for (const r of rows) {
          if (!SUPPORTED_ANOMALY_SERVICES.includes(r.service)) continue;
          if (!byResource.has(r.resourceId)) byResource.set(r.resourceId, []);
          byResource.get(r.resourceId).push({
            date: r.usageDate,
            service: r.service,
            cost: r.unblendedCost
          });
        }
      }
    });

    const detected = [];
    for (const [resourceId, rows] of byResource.entries()) {
      for (const row of rows) {
        const curMs = new Date(`${row.date}T00:00:00Z`).getTime();
        const winStart = curMs - 30 * 86400000;
        const prior = rows.filter((p) => {
          const pMs = new Date(`${p.date}T00:00:00Z`).getTime();
          return pMs >= winStart && pMs < curMs;
        });
        if (prior.length < ANOMALY_DETECTION_CONFIG.minBaselineDays) continue;
        const avg = prior.reduce((s, p) => s + p.cost, 0) / prior.length;
        if (
          avg > 0 &&
          row.cost >= ANOMALY_DETECTION_CONFIG.minDailyCost &&
          row.cost >= avg * ANOMALY_DETECTION_CONFIG.spikeMultiplier
        ) {
          detected.push({ resourceId, service: row.service, date: row.date });
        }
      }
    }

    const expectedScenarios = [
      { resourceId: 'sagemaker-2026-0003', date: '2026-03-14' },
      { resourceId: 'ebs-2026-0004', date: '2026-05-22' },
      { resourceId: 'ec2-2026-0012', date: '2026-07-19' },
      { resourceId: 'redshift-2026-0002', date: '2026-09-08' },
      { resourceId: 'cloudfront-2026-0001', date: '2026-10-27' },
      { resourceId: 'rds-2026-0003', date: '2026-11-12' }
    ];

    for (const exp of expectedScenarios) {
      const found = detected.find((d) => d.resourceId === exp.resourceId && d.date === exp.date);
      assert.ok(found, `Expected 2026 anomaly ${exp.resourceId} on ${exp.date} to be detected`);
    }
  });

  test('detectAndPersistAnomalies tracks distinct resources on same date/service/region, prevents duplicates, and preserves 2023-2024 records', async () => {
    const demoUserId = '6ec2b3f0-14c2-4eb3-ab0f-aa7c6bf8121b';
    const storedAnomalies = [
      {
        user_id: demoUserId,
        service: 'SageMaker',
        region: 'us-west-2',
        usage_date: '2024-03-10',
        detection_rule: 'rolling_average_threshold',
        root_cause: 'Legacy 2024 ML burst'
      }
    ];

    // Two different resources sharing the exact same (service, region, usage_date)
    const mockCandidates = [
      {
        cloud_account_id: '05c9e4dd-8cf7-4c47-b67a-4b4b331b0cdb',
        resource_id: 'ec2-2026-0001',
        service: 'EC2',
        region: 'us-east-1',
        team: 'Engineering',
        environment: 'prod',
        usage_date: '2026-07-19',
        expected_cost: '12.00',
        actual_cost: '320.00',
        impact_amount: '308.00',
        percentage_increase: '2566.67'
      },
      {
        cloud_account_id: '05c9e4dd-8cf7-4c47-b67a-4b4b331b0cdb',
        resource_id: 'ec2-2026-0002',
        service: 'EC2',
        region: 'us-east-1',
        team: 'Platform-DevOps',
        environment: 'staging',
        usage_date: '2026-07-19',
        expected_cost: '8.00',
        actual_cost: '210.00',
        impact_amount: '202.00',
        percentage_increase: '2525.00'
      }
    ];

    const mockQuery = async (sql, params) => {
      if (sql.includes('WITH daily_resource AS')) {
        assert.equal(params[0], demoUserId);
        assert.deepEqual(params[1], SUPPORTED_ANOMALY_SERVICES);
        return { rowCount: mockCandidates.length, rows: mockCandidates };
      }
      if (sql.includes('SELECT id FROM anomalies')) {
        const [uid, svc, reg, dt, resourceLike] = params;
        const prefix = resourceLike.replace(/%$/, '');
        const hit = storedAnomalies.find(
          (a) =>
            a.user_id === uid &&
            a.service === svc &&
            (a.region || '') === (reg || '') &&
            a.usage_date === dt &&
            (a.root_cause || '').startsWith(prefix)
        );
        return { rowCount: hit ? 1 : 0, rows: hit ? [{ id: 'existing' }] : [] };
      }
      if (sql.includes('INSERT INTO anomalies')) {
        storedAnomalies.push({
          user_id: params[0],
          service: params[2],
          region: params[3],
          usage_date: params[4],
          detection_rule: 'resource_30d_rolling_baseline',
          root_cause: params[9]
        });
        return { rowCount: 1, rows: [] };
      }
      throw new Error(`Unexpected SQL in mock: ${sql}`);
    };

    // First scan: both distinct resources on same date/service/region are inserted; 2024 record preserved
    const pass1 = await detectAndPersistAnomalies(demoUserId, mockQuery);
    assert.equal(pass1.insertedCount, 2);
    assert.equal(pass1.skippedDuplicates, 0);
    assert.equal(storedAnomalies.length, 3);
    assert.equal(storedAnomalies[0].usage_date, '2024-03-10');

    // Second scan: both are skipped as duplicates; zero new rows inserted
    const pass2 = await detectAndPersistAnomalies(demoUserId, mockQuery);
    assert.equal(pass2.insertedCount, 0);
    assert.equal(pass2.skippedDuplicates, 2);
    assert.equal(storedAnomalies.length, 3);
  });

  test('overviewController does not trigger anomaly detection; explicit refresh routes are wired', () => {
    const overviewSrc = fs.readFileSync(
      path.resolve(__dirname, '../src/modules/overview/overviewController.js'),
      'utf8'
    );
    const anomalyCtrlSrc = fs.readFileSync(
      path.resolve(__dirname, '../src/modules/anomalies/anomalyController.js'),
      'utf8'
    );
    const anomalyRoutesSrc = fs.readFileSync(
      path.resolve(__dirname, '../src/modules/anomalies/anomalyRoutes.js'),
      'utf8'
    );

    assert.equal(overviewSrc.includes('detectAndPersistAnomalies'), false);
    assert.equal(overviewSrc.includes('INSERT INTO anomalies'), false);
    assert.equal(anomalyRoutesSrc.includes("router.post('/scan', scanAnomalies)"), true);
    assert.equal(anomalyCtrlSrc.includes("req.query.refresh === 'true'"), true);
  });

  test('alignDemoMonthlyBudget idempotently updates $60,000 -> $95,000 scoped to user_id', async () => {
    const demoUserId = '6ec2b3f0-14c2-4eb3-ab0f-aa7c6bf8121b';
    const otherUserId = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
    const budgetsTable = [
      { id: 'b1', user_id: demoUserId, name: 'Monthly AWS Overall Budget', service_scope: null, amount: '60000.00' },
      { id: 'b2', user_id: otherUserId, name: 'Monthly AWS Overall Budget', service_scope: null, amount: '60000.00' }
    ];

    const mockClient = {
      query: async (sql, params) => {
        if (sql.includes('SELECT id, amount FROM budgets')) {
          const hit = budgetsTable.find(
            (b) => b.user_id === params[0] && b.service_scope === null && b.name === 'Monthly AWS Overall Budget'
          );
          return { rowCount: hit ? 1 : 0, rows: hit ? [hit] : [] };
        }
        if (sql.includes('UPDATE budgets SET amount = 95000.00')) {
          const hit = budgetsTable.find((b) => b.id === params[0] && b.user_id === params[1]);
          if (hit) hit.amount = '95000.00';
          return { rowCount: hit ? 1 : 0, rows: [] };
        }
        throw new Error(`Unexpected SQL in mock: ${sql}`);
      }
    };

    const res1 = await alignDemoMonthlyBudget(mockClient, demoUserId);
    assert.equal(res1.updated, true);
    assert.equal(res1.amount, 95000.00);
    assert.equal(budgetsTable[0].amount, '95000.00');
    assert.equal(budgetsTable[1].amount, '60000.00'); // Other user untouched!

    // Repeat call is idempotent
    const res2 = await alignDemoMonthlyBudget(mockClient, demoUserId);
    assert.equal(res2.updated, false);
    assert.equal(res2.inserted, false);
    assert.equal(budgetsTable.length, 2);
  });
});
