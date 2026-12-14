import { Router } from 'express';
import { getCosts, getCostTrends, getDimensions } from '../controllers/costController.js';

const router = Router();

router.get('/', getCosts);
router.get('/trends', getCostTrends);
router.get('/dimensions', getDimensions);

export default router;
