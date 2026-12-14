import { checkDatabaseConnection } from '../config/db.js';

export async function getHealth(req, res) {
  const dbHealth = await checkDatabaseConnection();

  res.json({
    status: 'ok',
    service: 'cloudlens-backend',
    version: '0.1.0',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: dbHealth
  });
}

export async function getDbTest(req, res) {
  const result = await checkDatabaseConnection();

  if (result.connected) {
    return res.status(200).json({
      status: 'success',
      message: 'Connected to Neon PostgreSQL database successfully',
      data: {
        provider: 'Neon PostgreSQL (Cloud)',
        database: result.database || 'neondb',
        serverTime: result.serverTime,
        version: result.version
      }
    });
  }

  const statusCode = result.notConfigured ? 503 : 500;
  return res.status(statusCode).json({
    status: 'error',
    message: result.message || 'Failed to connect to Neon PostgreSQL',
    error: result.error || null,
    hint: result.hint || 'Please check your DATABASE_URL in backend/.env'
  });
}
