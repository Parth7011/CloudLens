import { query } from '../config/db.js';

/**
 * Resolves the authenticated user ID, or falls back to the seeded demo user.
 */
export async function resolveUserId(req) {
  if (req.user?.id) return req.user.id;
  const demoRes = await query("SELECT id FROM users WHERE email = 'demo@cloudlens.local' LIMIT 1");
  return demoRes.rows[0]?.id || null;
}

export async function findUserByEmail(email) {
  const res = await query(
    'SELECT id, email, password_hash, display_name, role FROM users WHERE email = $1',
    [email]
  );
  return res.rows[0] || null;
}

export async function findUserIdByEmail(email) {
  const res = await query('SELECT id FROM users WHERE email = $1', [email]);
  return res.rows[0]?.id || null;
}

export async function findUserById(id) {
  const res = await query(
    'SELECT id, email, display_name, role, created_at FROM users WHERE id = $1',
    [id]
  );
  return res.rows[0] || null;
}

export async function createUser({ email, passwordHash, displayName, role = 'viewer' }) {
  const res = await query(
    `INSERT INTO users (email, password_hash, display_name, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, email, display_name, role`,
    [email, passwordHash, displayName, role]
  );
  return res.rows[0];
}

export async function createDefaultCloudAccount(userId, accountId) {
  const res = await query(
    `INSERT INTO cloud_accounts (user_id, account_id, account_name, provider, is_demo, connection_status)
     VALUES ($1, $2, 'Primary AWS Account', 'aws', FALSE, 'connected')
     RETURNING id, account_id, account_name, provider, is_demo`,
    [userId, accountId]
  );
  return res.rows;
}

export async function findCloudAccountsByUserId(userId) {
  const res = await query(
    `SELECT id, account_id, account_name, provider, is_demo, connection_status
     FROM cloud_accounts
     WHERE user_id = $1
     ORDER BY created_at ASC`,
    [userId]
  );
  return res.rows;
}
