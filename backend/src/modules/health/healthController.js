import { checkDatabaseConnection } from '../../shared/database/db.js';

export async function getHealth(req, res) {
  const dbStatus = await checkDatabaseConnection();

  res.json({
    status: 'ok',
    service: 'cloudlens-backend',
    version: '0.1.0',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: {
      connected: dbStatus.connected,
      message: dbStatus.connected ? 'Connected to MySQL' : (dbStatus.error || 'Database unavailable / not yet started')
    }
  });
}
