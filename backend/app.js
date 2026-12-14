import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import healthRoutes from './routes/healthRoutes.js';
import apiRoutes from './routes/index.js';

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

// Root diagnostic & API v1 routes
app.use('/', healthRoutes);
app.use('/api/v1', apiRoutes);

// Root route friendly welcome
app.get('/', (req, res) => {
  res.json({
    message: 'CloudLens FinOps Modular Monolith Backend Operational',
    version: '0.1.0',
    health: '/api/v1/health',
    endpoints: {
      auth: '/api/v1/auth',
      overview: '/api/v1/overview',
      costs: '/api/v1/costs',
      anomalies: '/api/v1/anomalies',
      budgets: '/api/v1/budgets',
      recommendations: '/api/v1/recommendations',
      providers: '/api/v1/providers'
    }
  });
});

// Fallback 404 & Centralized Error Handlers
app.use(notFoundHandler);
app.use(errorHandler);
