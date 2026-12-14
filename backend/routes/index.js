import { Router } from 'express';
import { optionalAuthenticateToken } from '../middleware/authMiddleware.js';
import { getHealth, getDbTest } from '../controllers/healthController.js';
import authRoutes from './authRoutes.js';
import overviewRoutes from './overviewRoutes.js';
import costRoutes from './costRoutes.js';
import anomalyRoutes from './anomalyRoutes.js';
import budgetRoutes from './budgetRoutes.js';
import recommendationRoutes from './recommendationRoutes.js';
import providerRoutes from './providerRoutes.js';

const router = Router();

// Diagnostic routes
router.get('/health', getHealth);
router.get('/db-test', getDbTest);

// Domain routes
router.use('/auth', authRoutes);
router.use('/overview', optionalAuthenticateToken, overviewRoutes);
router.use('/costs', optionalAuthenticateToken, costRoutes);
router.use('/anomalies', optionalAuthenticateToken, anomalyRoutes);
router.use('/budgets', optionalAuthenticateToken, budgetRoutes);
router.use('/recommendations', optionalAuthenticateToken, recommendationRoutes);
router.use('/providers', optionalAuthenticateToken, providerRoutes);

export default router;
