import { Router } from 'express';
import { getCosts, getCostTrends, getCostBreakdown } from './costController.js';

const router = Router();

router.get('/', getCosts);
router.get('/trends', getCostTrends);
router.get('/breakdown', getCostBreakdown);

export default router;
