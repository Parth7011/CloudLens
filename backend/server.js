import { app } from './app.js';
import { config } from './config/env.js';

let activePort = config.port;

const server = app.listen(activePort, '0.0.0.0', () => {
  console.log(`[CloudLens Backend] Running on http://localhost:${activePort}`);
  console.log(`[CloudLens Backend] Environment: ${config.env}`);
  console.log(`[CloudLens Backend] Health check: http://localhost:${activePort}/api/v1/health`);
  console.log(`[CloudLens Backend] Database test: http://localhost:${activePort}/api/v1/db-test`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[CloudLens Backend] Port ${activePort} is already in use.`);
    console.error(`[CloudLens Backend] On macOS, port 5000 is frequently occupied by AirPlay Receiver.`);
    console.error(`[CloudLens Backend] To resolve this:`);
    console.error(`  1. Disable AirPlay Receiver: System Settings -> General -> AirDrop & AirPlay -> Turn off 'AirPlay Receiver'`);
    console.error(`  2. Or set a custom port in backend/.env: e.g. PORT=5001`);
    process.exit(1);
  } else {
    console.error('[CloudLens Backend] Server startup error:', err);
    process.exit(1);
  }
});

// Graceful shutdown
function shutdown(signal) {
  console.log(`\n[CloudLens Backend] Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    console.log('[CloudLens Backend] HTTP server closed.');
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
