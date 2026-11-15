import pg from 'pg';
import { config } from './env.js';

const { Pool } = pg;

let pool = null;
let directPool = null;

function parseSslConfig(connectionString) {
  // Neon requires SSL. When connecting to Neon via pg, enable SSL with rejectUnauthorized: false.
  if (!connectionString) return false;
  return {
    rejectUnauthorized: false
  };
}

/**
 * Returns or initializes the pooled PostgreSQL connection (for application queries).
 * Uses DATABASE_URL (Neon pooled connection string).
 */
export function getPool() {
  if (!pool) {
    if (!config.databaseUrl) {
      return null;
    }

    pool = new Pool({
      connectionString: config.databaseUrl,
      ssl: parseSslConfig(config.databaseUrl),
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000
    });

    pool.on('error', (err) => {
      console.error('[Neon PostgreSQL Pool Error]:', err.message);
    });
  }
  return pool;
}

/**
 * Returns or initializes a direct connection pool (for DDL/migrations).
 * Uses DIRECT_URL (Neon unpooled connection string).
 */
export function getDirectPool() {
  if (!directPool) {
    const url = config.directUrl || config.databaseUrl;
    if (!url) {
      return null;
    }

    directPool = new Pool({
      connectionString: url,
      ssl: parseSslConfig(url),
      max: 2,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 15000
    });

    directPool.on('error', (err) => {
      console.error('[Neon Direct Pool Error]:', err.message);
    });
  }
  return directPool;
}

/**
 * Executes a parameterized query using the application pool.
 */
export async function query(text, params = []) {
  const currentPool = getPool();
  if (!currentPool) {
    throw new Error('Database connection not configured. Please set DATABASE_URL in .env');
  }
  return currentPool.query(text, params);
}

/**
 * Diagnostic helper to check connection to Neon PostgreSQL.
 */
export async function checkDatabaseConnection() {
  if (!config.databaseUrl) {
    return {
      connected: false,
      message: 'DATABASE_URL is not set. Please provide your Neon connection string in .env'
    };
  }

  try {
    const currentPool = getPool();
    const res = await currentPool.query('SELECT NOW() AS current_time, version()');
    return {
      connected: true,
      message: 'Connected to Neon PostgreSQL',
      serverTime: res.rows[0].current_time,
      version: res.rows[0].version
    };
  } catch (err) {
    return {
      connected: false,
      message: 'Failed to connect to Neon PostgreSQL',
      error: err.message
    };
  }
}
