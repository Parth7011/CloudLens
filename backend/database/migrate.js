import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDirectPool } from '../src/config/db.js';
import { config } from '../src/config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigrations() {
  console.log('[CloudLens Migrations] Starting database migration process...');

  if (!config.directUrl && !config.databaseUrl) {
    console.error('[CloudLens Migrations] Error: DIRECT_URL or DATABASE_URL not set in .env.');
    console.error('[CloudLens Migrations] Please configure your Neon PostgreSQL connection string in backend/.env before running migrations.');
    process.exit(1);
  }

  const pool = getDirectPool();
  const client = await pool.connect();

  try {
    // 1. Create migrations tracking table
    await client.query(`
      CREATE TABLE IF NOT EXISTS _schema_migrations (
        id SERIAL PRIMARY KEY,
        migration_name VARCHAR(255) NOT NULL UNIQUE,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. Discover migration files
    const migrationsDir = path.join(__dirname, 'migrations');
    const files = fs.readdirSync(migrationsDir)
      .filter((file) => file.endsWith('.sql'))
      .sort();

    console.log(`[CloudLens Migrations] Discovered ${files.length} migration file(s) in ${migrationsDir}`);

    // 3. Apply pending migrations
    for (const file of files) {
      const checkRes = await client.query(
        'SELECT migration_name FROM _schema_migrations WHERE migration_name = $1',
        [file]
      );

      if (checkRes.rowCount === 0) {
        console.log(`[CloudLens Migrations] Applying: ${file}...`);
        const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');

        await client.query('BEGIN');
        await client.query(sql);
        await client.query(
          'INSERT INTO _schema_migrations (migration_name) VALUES ($1)',
          [file]
        );
        await client.query('COMMIT');
        console.log(`[CloudLens Migrations] Successfully applied: ${file}`);
      } else {
        console.log(`[CloudLens Migrations] Already applied: ${file}`);
      }
    }

    console.log('[CloudLens Migrations] All migrations completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[CloudLens Migrations] Migration failed with error:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations();
