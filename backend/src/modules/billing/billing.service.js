import path from 'path';
import { getPool } from '../../config/db.js';
import { calculateFileHash, parseSyntheticCsv } from './syntheticParser.js';
import { seedDemoUser } from '../../seeds/seedDemoUser.js';

const DEMO_ACCOUNT_ID = '123456789012';

/**
 * Checks existing import status for a user and file hash.
 */
export async function getExistingImport(client, userId, fileHash) {
  const res = await client.query(
    `SELECT id, file_name, status, record_count, total_cost, error_message, created_at
     FROM billing_imports
     WHERE user_id = $1 AND file_hash = $2
     ORDER BY created_at DESC
     LIMIT 1`,
    [userId, fileHash]
  );
  return res.rows[0] || null;
}

/**
 * Builds multi-row parameterized SQL statement for batch inserting cost records.
 * Uses deterministic idempotency key: `${fileHash}_${row.rowIndex}`.
 */
function buildBatchInsertSql(rows, importId, cloudAccountId, userId, fileHash, isDemo, accountId) {
  const columns = [
    'user_id',
    'cloud_account_id',
    'import_id',
    'provider',
    'usage_date',
    'service',
    'region',
    'environment',
    'account_id',
    'unblended_cost',
    'currency',
    'usage_quantity',
    'usage_unit',
    'idempotency_key',
    'is_demo',
    'team',
    'resource_id',
    'instance_type',
    'unit_cost'
  ];

  const valuePlaceholders = [];
  const params = [];
  let paramIdx = 1;

  for (const row of rows) {
    const rowPlaceholders = [];
    // Deterministic row-level identity based on source file hash and row index
    const idempotencyKey = `${fileHash}_${row.rowIndex}`;

    params.push(
      userId,                    // 1: user_id (NOT NULL)
      cloudAccountId,            // 2: cloud_account_id (NOT NULL)
      importId,                  // 3: import_id
      'aws',                     // 4: provider
      row.usageDate,             // 5: usage_date
      row.service,               // 6: service
      row.region,                // 7: region
      row.environment,           // 8: environment
      accountId,                 // 9: account_id
      row.unblendedCost,         // 10: unblended_cost
      row.currency,              // 11: currency
      row.usageQuantity,         // 12: usage_quantity
      row.usageUnit,             // 13: usage_unit
      idempotencyKey,            // 14: idempotency_key (deterministic)
      isDemo,                    // 15: is_demo
      row.team,                  // 16: team
      row.resourceId,            // 17: resource_id
      row.instanceType,          // 18: instance_type
      row.unitCost               // 19: unit_cost
    );

    for (let c = 0; c < columns.length; c++) {
      rowPlaceholders.push(`$${paramIdx++}`);
    }
    valuePlaceholders.push(`(${rowPlaceholders.join(', ')})`);
  }

  const query = `
    INSERT INTO cost_records (${columns.join(', ')})
    VALUES ${valuePlaceholders.join(',\n')}
  `;

  return { query, params };
}

/**
 * Imports a billing CSV into Neon PostgreSQL with resilient transaction management.
 *
 * Transaction Strategy:
 * 1. Checks file-level SHA-256 deduplication. If previously 'completed', returns existing record.
 * 2. Creates or resets the billing_imports entry with status = 'processing' in an autonomous query
 *    so that failed or interrupted attempts are preserved in history.
 * 3. Starts a dedicated data transaction (BEGIN) for cost_records batch insertions.
 * 4. Streams the CSV and batch-inserts 1,000 rows per round-trip.
 * 5. Updates billing_imports to status = 'completed' inside the data transaction.
 * 6. Commits the transaction (COMMIT).
 * 7. On error:
 *    - Rolls back the data transaction (ROLLBACK), leaving ZERO partial cost_records behind.
 *    - In a separate query, updates billing_imports to status = 'failed' with the error message.
 *
 * @param {string} filePath - Absolute path to the CSV file
 * @param {Object} options - Configuration options
 * @returns {Promise<Object>} Import result
 */
export async function importBillingCsv(filePath, options = {}) {
  const {
    isDemo = false,
    userId: explicitUserId = null,
    cloudAccountId: explicitCloudAccountId = null,
    batchSize = 1000,
    maxRows = null,
    dryRun = false
  } = options;

  const fileName = path.basename(filePath);
  const fileHash = await calculateFileHash(filePath);

  const pool = getPool();
  const client = await pool.connect();

  let targetUserId = explicitUserId;
  let targetAccountId = explicitCloudAccountId;
  let accountIdStr = DEMO_ACCOUNT_ID;
  let importId = null;

  try {
    // 1. Resolve demo user & cloud account if isDemo or if IDs are not provided
    if (isDemo || !targetUserId || !targetAccountId) {
      const demoDetails = await seedDemoUser(client);
      targetUserId = targetUserId || demoDetails.userId;
      targetAccountId = targetAccountId || demoDetails.cloudAccountId;
      accountIdStr = demoDetails.accountId;
    }

    // 2. Check for existing import of this file for this user
    const existingImport = await getExistingImport(client, targetUserId, fileHash);
    if (existingImport) {
      if (existingImport.status === 'completed' && !dryRun) {
        return {
          alreadyImported: true,
          importId: existingImport.id,
          fileHash,
          recordCount: existingImport.record_count,
          totalCost: parseFloat(existingImport.total_cost),
          message: `This file was already imported on ${existingImport.created_at}.`
        };
      }

      // If prior import was 'failed' or stale 'processing', reuse and retry that import record
      importId = existingImport.id;
      await client.query(
        `UPDATE billing_imports
         SET status = 'processing', error_message = NULL, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [importId]
      );
    } else {
      // 3. Register fresh import attempt with status = 'processing'
      const initRes = await client.query(
        `INSERT INTO billing_imports (
           user_id, cloud_account_id, file_name, file_hash, file_size_bytes,
           record_count, status, format_detected, is_demo, total_cost
         ) VALUES ($1, $2, $3, $4, 0, 0, 'processing', 'synthetic_aws_csv', $5, 0.0000)
         RETURNING id`,
        [targetUserId, targetAccountId, fileName, fileHash, isDemo]
      );
      importId = initRes.rows[0].id;
    }

    // 4. Start the data insertion transaction
    await client.query('BEGIN');

    // Clean up any stale partial records associated with a retried importId before inserting
    await client.query('DELETE FROM cost_records WHERE import_id = $1', [importId]);

    // 5. Stream and batch-insert cost records
    const parseSummary = await parseSyntheticCsv(filePath, {
      batchSize,
      maxRows,
      onBatch: async (batchRows) => {
        const { query, params } = buildBatchInsertSql(
          batchRows,
          importId,
          targetAccountId,
          targetUserId,
          fileHash,
          isDemo,
          accountIdStr
        );
        await client.query(query, params);
      }
    });

    // 6. Finalize billing_imports metadata inside data transaction
    await client.query(
      `UPDATE billing_imports
       SET status = 'completed',
           file_size_bytes = $1,
           record_count = $2,
           total_cost = $3,
           start_date = $4,
           end_date = $5,
           error_message = NULL,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $6`,
      [
        parseSummary.fileSizeBytes,
        parseSummary.totalRows,
        parseSummary.totalCost,
        parseSummary.startDate,
        parseSummary.endDate,
        importId
      ]
    );

    // 7. Record sync history entry
    await client.query(
      `INSERT INTO sync_history (
         user_id, cloud_account_id, sync_type, status, records_processed,
         message, started_at, completed_at
       ) VALUES ($1, $2, 'csv_import', 'completed', $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [
        targetUserId,
        targetAccountId,
        parseSummary.totalRows,
        `Imported ${parseSummary.totalRows} records from ${fileName}`
      ]
    );

    if (dryRun) {
      await client.query('ROLLBACK');
      // Mark import record as rolled_back / cancelled for test runs
      await client.query(
        `UPDATE billing_imports SET status = 'rolled_back', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [importId]
      );
      return {
        dryRun: true,
        importId,
        fileHash,
        recordCount: parseSummary.totalRows,
        totalCost: parseSummary.totalCost,
        startDate: parseSummary.startDate,
        endDate: parseSummary.endDate,
        message: `Dry-run test successful: ${parseSummary.totalRows} rows parsed and validated inside rollback transaction.`
      };
    }

    // 8. Commit data transaction
    await client.query('COMMIT');

    return {
      success: true,
      importId,
      fileHash,
      recordCount: parseSummary.totalRows,
      totalCost: parseSummary.totalCost,
      startDate: parseSummary.startDate,
      endDate: parseSummary.endDate,
      message: `Successfully imported ${parseSummary.totalRows} records from ${fileName}`
    };
  } catch (err) {
    // 9. Safe Rollback on Failure & Failure History Persistence
    try {
      await client.query('ROLLBACK');
    } catch (rbErr) {
      // ignore rollback error
    }

    if (importId) {
      try {
        await client.query(
          `UPDATE billing_imports
           SET status = 'failed',
               error_message = $1,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $2`,
          [err.message, importId]
        );
      } catch (logErr) {
        console.error('[Billing Importer] Failed to persist import failure status:', logErr.message);
      }
    }

    throw err;
  } finally {
    client.release();
  }
}
