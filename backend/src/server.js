import { app } from './app.js';
import { config } from './config/env.js';

let activePort = config.port;

const server = app.listen(activePort, () => {
  console.log(`[CloudLens Backend] Running on http://localhost:${activePort}`);
  console.log(`[CloudLens Backend] Environment: ${config.env}`);
  console.log(`[CloudLens Backend] Health check: http://localhost:${activePort}/api/v1/health`);
  console.log(`[CloudLens Backend] Database test: http://localhost:${activePort}/api/v1/db-test`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    const fallbackPort = activePort === 5000 ? 5001 : activePort + 1;
    console.warn(`[CloudLens Backend] Port ${activePort} is busy (often macOS AirPlay receiver).`);
    console.log(`[CloudLens Backend] Trying fallback port http://localhost:${fallbackPort}...`);
    activePort = fallbackPort;
    server.listen(activePort, () => {
      console.log(`[CloudLens Backend] Running on http://localhost:${activePort}`);
      console.log(`[CloudLens Backend] Health check: http://localhost:${activePort}/api/v1/health`);
      console.log(`[CloudLens Backend] Database test: http://localhost:${activePort}/api/v1/db-test`);
    });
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
