import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { checkDatabaseConnection } from './config/db.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';

export const app = express();

// Global Middleware
app.use(cors({
  origin: config.clientUrl,
  credentials: true
}));
app.use(express.json());

// Request tracking ID & basic logging
app.use((req, res, next) => {
  req.headers['x-request-id'] = req.headers['x-request-id'] || `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  res.setHeader('X-Request-Id', req.headers['x-request-id']);
  next();
});

// Health check endpoint (Task 1 & Task 2)
async function healthHandler(req, res) {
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

// Health routes
app.get('/health', healthHandler);
app.get('/api/v1/health', healthHandler);

// Root route friendly welcome
app.get('/', (req, res) => {
  res.json({
    message: 'CloudLens FinOps Modular Monolith Backend Operational',
    version: '0.1.0',
    health: '/api/v1/health',
    endpoints: '/api/v1'
  });
});

// Fallback 404 & Centralized Error Handlers
app.use(notFoundHandler);
app.use(errorHandler);
