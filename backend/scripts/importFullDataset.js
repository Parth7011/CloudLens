import path from 'path';
import { fileURLToPath } from 'url';
import { getPool } from '../src/config/db.js';
import { seedDemoUser } from '../src/seeds/seedDemoUser.js';
import { importBillingCsv } from '../src/modules/billing/billing.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const startTime = Date.now();
  console.log('===============================================================');
  console.log('CLOUDLENS FULL DATASET IMPORT PIPELINE');
  console.log('===============================================================');

  const pool = getPool();
  const client = await pool.connect();

  try {
    // 1. Seed Demo User & Cloud Account
    console.log('\n[Step 1/3] Resolving / Seeding Dedicated Demo User...');
    const demoInfo = await seedDemoUser(client);
    console.log(`Demo User: ${demoInfo.displayName} <${demoInfo.email}> (ID: ${demoInfo.userId})`);
    console.log(`Demo Account: ${demoInfo.accountName} (${demoInfo.accountId}) (ID: ${demoInfo.cloudAccountId})`);

    // 2. Run Streaming CSV Import (Batch size 1,000)
    console.log('\n[Step 2/3] Streaming & Ingesting synthetic billing CSV...');
    const csvPath = path.resolve(__dirname, '../data/mock-aws/original/cloud_cost_usage.csv');
    console.log(`Dataset path: ${csvPath}`);

    const result = await importBillingCsv(csvPath, {
      isDemo: true,
      userId: demoInfo.userId,
      cloudAccountId: demoInfo.cloudAccountId,
      batchSize: 1000
    });

    console.log('\n[Step 3/3] Ingestion complete. Summary:');
    console.log(JSON.stringify(result, null, 2));

    // 3. Verify Database Totals
    const countRes = await client.query(
      'SELECT count(*) as total_rows, round(sum(unblended_cost), 2) as total_spend FROM cost_records WHERE user_id = $1',
      [demoInfo.userId]
    );
    console.log('\n===============================================================');
    console.log(`Verification on Neon PostgreSQL:`);
    console.log(`Total Rows in cost_records: ${countRes.rows[0].total_rows}`);
    console.log(`Total Spend: $${countRes.rows[0].total_spend} USD`);

    const serviceBreakdown = await client.query(`
      SELECT service, count(*) as count, round(sum(unblended_cost), 2) as spend
      FROM cost_records
      WHERE user_id = $1
      GROUP BY service
      ORDER BY spend DESC
    `, [demoInfo.userId]);
    console.log('\nService Spend Breakdown:');
    console.table(serviceBreakdown.rows);

    const elapsed = Math.round((Date.now() - startTime) / 1000);
    console.log(`\nImport Pipeline successfully finished in ${elapsed}s.`);
    console.log('===============================================================');
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('\n[Import Pipeline Error]:', err);
  process.exit(1);
});
