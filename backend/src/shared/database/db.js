import mysql from 'mysql2/promise';
import { config } from '../../config/env.js';

let pool = null;

/**
 * Returns or initializes the shared MySQL connection pool.
 */
export function getDbPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
      waitForConnections: true,
      connectionLimit: config.db.connectionLimit,
      queueLimit: 0,
      decimalNumbers: true
    });
  }
  return pool;
}

/**
 * Helper to execute parameterized queries.
 */
export async function query(sql, params = []) {
  const currentPool = getDbPool();
  const [rows] = await currentPool.execute(sql, params);
  return rows;
}

/**
 * Diagnostic helper to verify connectivity to MySQL.
 */
export async function checkDatabaseConnection() {
  try {
    const currentPool = getDbPool();
    const connection = await currentPool.getConnection();
    connection.release();
    return { connected: true };
  } catch (err) {
    return { connected: false, error: err.message };
  }
}
