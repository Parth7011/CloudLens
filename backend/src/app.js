import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';

// Domain module routes
import healthRoutes from './modules/health/healthRoutes.js';
import authRoutes from './modules/auth/authRoutes.js';
import overviewRoutes from './modules/overview/overviewRoutes.js';
import costRoutes from './modules/costs/costRoutes.js';
import budgetRoutes from './modules/budgets/budgetRoutes.js';
import anomalyRoutes from './modules/anomalies/anomalyRoutes.js';
import recommendationRoutes from './modules/recommendations/recommendationRoutes.js';
import providerRoutes from './modules/providers/providerRoutes.js';
import notificationRoutes from './modules/notifications/notificationRoutes.js';
import settingRoutes from './modules/settings/settingRoutes.js';

export const app = express();

// Global Middleware
app.use(cors({
  origin: config.clientUrl,
  credentials: true
}));
app.use(express.json());

// Request tracking ID
app.use((req, res, next) => {
  req.headers['x-request-id'] = req.headers['x-request-id'] || `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  res.setHeader('X-Request-Id', req.headers['x-request-id']);
  next();
});

// Top-level root health endpoint
app.use('/health', healthRoutes);

// API v1 Router
const apiV1Router = express.Router();
apiV1Router.use('/health', healthRoutes);
apiV1Router.use('/auth', authRoutes);
apiV1Router.use('/overview', overviewRoutes);
apiV1Router.use('/costs', costRoutes);
apiV1Router.use('/budgets', budgetRoutes);
apiV1Router.use('/anomalies', anomalyRoutes);
apiV1Router.use('/recommendations', recommendationRoutes);
apiV1Router.use('/providers', providerRoutes);
apiV1Router.use('/notifications', notificationRoutes);
apiV1Router.use('/settings', settingRoutes);

app.use('/api/v1', apiV1Router);

// Root route friendly welcome
app.get('/', (req, res) => {
  res.json({
    message: 'CloudLens API modular monolith operational',
    version: '0.1.0',
    documentation: '/api/v1/health',
    endpoints: '/api/v1'
  });
});

// 404 & Error Handlers
app.use(notFoundHandler);
app.use(errorHandler);
