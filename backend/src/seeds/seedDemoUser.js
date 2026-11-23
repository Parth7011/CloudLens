import bcrypt from 'bcryptjs';
import { getPool } from '../config/db.js';
import { config } from '../config/env.js';

const DEMO_USER_NAME = process.env.DEMO_USER_NAME || 'Alex Morgan';
const DEMO_USER_EMAIL = process.env.DEMO_USER_EMAIL || 'demo@cloudlens.local';
const DEMO_ACCOUNT_ID = '123456789012';
const DEMO_ACCOUNT_NAME = 'AWS Demo Account';

/**
 * Idempotently seeds or retrieves the dedicated demo user and associated AWS Demo Account.
 *
 * Requirements:
 * 1. Requires DEMO_USER_PASSWORD in environment (fails if missing).
 * 2. Hashes password with bcryptjs (never stores plaintext).
 * 3. Never logs plaintext passwords or hashes.
 * 4. Reuses existing demo user and account without resetting password unexpectedly.
 *
 * @param {import('pg').PoolClient} [dbClient] - Optional active transaction client.
 * @returns {Promise<{ userId: string, cloudAccountId: string, email: string, displayName: string, accountName: string }>}
 */
export async function seedDemoUser(dbClient = null) {
  const pool = getPool();
  const client = dbClient || (await pool.connect());
  const shouldRelease = !dbClient;

  try {
    // 1. Validate password from environment
    const demoPassword = process.env.DEMO_USER_PASSWORD;
    if (!demoPassword) {
      throw new Error(
        'DEMO_USER_PASSWORD environment variable is required to seed the demo user. ' +
        'Please set DEMO_USER_PASSWORD in backend/.env before running the seeder.'
      );
    }

    // 2. Check if demo user already exists
    let userId = null;
    const existingUserRes = await client.query(
      'SELECT id, email, display_name, role FROM users WHERE email = $1 LIMIT 1',
      [DEMO_USER_EMAIL]
    );

    if (existingUserRes.rowCount > 0) {
      userId = existingUserRes.rows[0].id;
      console.log(`[Seed Demo User] Found existing demo user: ${DEMO_USER_EMAIL} (ID: ${userId})`);
    } else {
      // Create new demo user with hashed password
      const passwordHash = await bcrypt.hash(demoPassword, 10);
      const insertUserRes = await client.query(
        `INSERT INTO users (email, password_hash, display_name, role)
         VALUES ($1, $2, $3, 'viewer')
         RETURNING id, email, display_name`,
        [DEMO_USER_EMAIL, passwordHash, DEMO_USER_NAME]
      );
      userId = insertUserRes.rows[0].id;
      console.log(`[Seed Demo User] Successfully created demo user: ${DEMO_USER_EMAIL} (ID: ${userId})`);
    }

    // 3. Check or create the AWS Demo Account linked to this user
    let cloudAccountId = null;
    const existingAccountRes = await client.query(
      'SELECT id, account_id, account_name FROM cloud_accounts WHERE user_id = $1 AND account_id = $2 LIMIT 1',
      [userId, DEMO_ACCOUNT_ID]
    );

    if (existingAccountRes.rowCount > 0) {
      cloudAccountId = existingAccountRes.rows[0].id;
      console.log(`[Seed Demo Account] Found existing demo account: ${DEMO_ACCOUNT_NAME} (ID: ${cloudAccountId})`);
    } else {
      const insertAccountRes = await client.query(
        `INSERT INTO cloud_accounts (user_id, account_id, account_name, provider, is_demo, connection_status)
         VALUES ($1, $2, $3, 'aws', TRUE, 'connected')
         RETURNING id, account_id, account_name`,
        [userId, DEMO_ACCOUNT_ID, DEMO_ACCOUNT_NAME]
      );
      cloudAccountId = insertAccountRes.rows[0].id;
      console.log(`[Seed Demo Account] Successfully created demo account: ${DEMO_ACCOUNT_NAME} (ID: ${cloudAccountId})`);
    }

    return {
      userId,
      cloudAccountId,
      email: DEMO_USER_EMAIL,
      displayName: DEMO_USER_NAME,
      accountId: DEMO_ACCOUNT_ID,
      accountName: DEMO_ACCOUNT_NAME
    };
  } finally {
    if (shouldRelease) {
      client.release();
    }
  }
}

// Standalone execution support
if (process.argv[1]?.endsWith('seedDemoUser.js')) {
  seedDemoUser()
    .then((result) => {
      console.log('[Seed] Completed successfully for:', result.email);
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Seed Error]:', err.message);
      process.exit(1);
    });
}
