/**
 * Shared database access interface for CloudLens.
 * Re-exports the PostgreSQL connection pool and query helpers from config/db.js.
 */
export {
  getPool,
  getDirectPool,
  query,
  checkDatabaseConnection
} from '../../config/db.js';

import { getPool } from '../../config/db.js';

// Backward-compatibility alias
export const getDbPool = getPool;

