import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { getDirectPool } from '../src/config/db.js';
import { parseSyntheticCsv } from '../src/modules/billing/syntheticParser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runVerification() {
  console.log('=====================================================');
  console.log('1. VERIFYING SYNTHETIC CSV PARSER (100-ROW SAMPLE)');
  console.log('=====================================================');

  const csvPath = path.resolve(__dirname, '../data/mock-aws/original/cloud_cost_usage.csv');
  console.log('Dataset Path:', csvPath);

  let sampleRows = [];
  const sampleSummary = await parseSyntheticCsv(csvPath, {
    maxRows: 100,
    batchSize: 100,
    onBatch: async (batch) => {
      sampleRows.push(...batch);
    }
  });

  console.log(`Parsed ${sampleSummary.totalRows} sample rows.`);
  console.log(`Sample file SHA-256: ${sampleSummary.fileHash}`);
  console.log(`Sample total cost: $${sampleSummary.totalCost}`);
  console.log(`Sample date range: ${sampleSummary.startDate} to ${sampleSummary.endDate}`);
  console.log('First parsed record:', JSON.stringify(sampleRows[0], null, 2));

  console.log('\n=====================================================');
  console.log('2. VERIFYING MIGRATION 002 DDL & DRY-RUN TRANSACTION');
  console.log('=====================================================');

  const pool = getDirectPool();
  const client = await pool.connect();

  try {
    const migration002Path = path.resolve(__dirname, '../database/migrations/002_schema_simplification.sql');
    const migrationSql = fs.readFileSync(migration002Path, 'utf8');

    console.log('Executing Migration 002 inside a test transaction (ROLLBACK at end)...');
    await client.query('BEGIN');

    // Execute migration DDL
    await client.query(migrationSql);
    console.log('Migration 002 DDL executed successfully on Neon PostgreSQL without syntax errors!');

    // Test creating dedicated demo user with bcryptjs hash
    const demoPassword = process.env.DEMO_USER_PASSWORD || 'DemoCloudLens#2026!';
    const passwordHash = await bcrypt.hash(demoPassword, 10);

    const userRes = await client.query(`
      INSERT INTO users (email, password_hash, display_name, role)
      VALUES ($1, $2, $3, 'viewer')
      RETURNING id, email, display_name
    `, ['demo@cloudlens.local', passwordHash, 'Alex Morgan']);
    const demoUser = userRes.rows[0];
    console.log('Dedicated demo user created in transaction:', {
      id: demoUser.id,
      email: demoUser.email,
      displayName: demoUser.display_name
    });

    // Test creating demo cloud account linked to user
    const accRes = await client.query(`
      INSERT INTO cloud_accounts (user_id, account_id, account_name, provider, is_demo, connection_status)
      VALUES ($1, '123456789012', 'AWS Demo Account', 'aws', TRUE, 'connected')
      RETURNING id, account_id, account_name, is_demo, user_id
    `, [demoUser.id]);
    const demoAccount = accRes.rows[0];
    console.log('Demo cloud account created in transaction:', demoAccount);

    // Test creating demo billing import linked to user
    const impRes = await client.query(`
      INSERT INTO billing_imports (
        user_id, cloud_account_id, file_name, file_hash, file_size_bytes,
        record_count, status, format_detected, is_demo, total_cost
      ) VALUES ($1, $2, 'cloud_cost_usage.csv', $3, $4, $5, 'completed', 'synthetic_aws_csv', TRUE, $6)
      RETURNING id, is_demo, user_id, file_hash
    `, [demoUser.id, demoAccount.id, sampleSummary.fileHash, sampleSummary.fileSizeBytes, sampleSummary.totalRows, sampleSummary.totalCost]);
    const importRecord = impRes.rows[0];
    console.log('Demo billing import created in transaction:', importRecord);

    // Test batch multi-value insert for 100 rows into cost_records
    // Using deterministic row idempotency key: `${fileHash}_${row.rowIndex}`
    const valuePlaceholders = [];
    const params = [];
    let pIdx = 1;

    for (const row of sampleRows) {
      const idempotencyKey = `${sampleSummary.fileHash}_${row.rowIndex}`;
      params.push(
        demoUser.id,
        demoAccount.id,
        importRecord.id,
        'aws',
        row.usageDate,
        row.service,
        row.region,
        row.environment,
        '123456789012',
        row.unblendedCost,
        row.currency,
        row.usageQuantity,
        row.usageUnit,
        idempotencyKey,
        true,
        row.team,
        row.resourceId,
        row.instanceType,
        row.unitCost
      );
      const ph = [];
      for (let i = 0; i < 19; i++) {
        ph.push(`$${pIdx++}`);
      }
      valuePlaceholders.push(`(${ph.join(', ')})`);
    }

    await client.query(`
      INSERT INTO cost_records (
        user_id, cloud_account_id, import_id, provider, usage_date,
        service, region, environment, account_id, unblended_cost,
        currency, usage_quantity, usage_unit, idempotency_key,
        is_demo, team, resource_id, instance_type, unit_cost
      ) VALUES ${valuePlaceholders.join(', ')}
    `, params);

    const countRes = await client.query('SELECT count(*) FROM cost_records WHERE user_id = $1', [demoUser.id]);
    console.log(`Verified ${countRes.rows[0].count} demo cost records inserted cleanly under user ${demoUser.id}!`);

    // Verify aggregate query filtered strictly by user_id
    const aggRes = await client.query(`
      SELECT service, count(*) as count, round(sum(unblended_cost), 4) as total_cost
      FROM cost_records
      WHERE user_id = $1
      GROUP BY service
      ORDER BY total_cost DESC
    `, [demoUser.id]);
    console.log('Aggregated spend by service for the demo user:');
    console.table(aggRes.rows);

    // Rollback so database remains untouched
    await client.query('ROLLBACK');
    console.log('Transaction safely ROLLED BACK. Neon database remains in pristine state (0 rows).');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Dry-run verification FAILED:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runVerification().catch(err => {
  console.error(err);
  process.exit(1);
});
