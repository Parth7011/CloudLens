import { app } from './app.js';
import { config } from './config/env.js';

const server = app.listen(config.port, () => {
  console.log(`[CloudLens Backend] Running on http://localhost:${config.port}`);
  console.log(`[CloudLens Backend] Environment: ${config.env}`);
  console.log(`[CloudLens Backend] Health check: http://localhost:${config.port}/api/v1/health`);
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
