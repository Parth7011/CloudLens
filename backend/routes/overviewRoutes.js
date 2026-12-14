import { Router } from 'express';
import { getOverview, scanServices } from '../controllers/overviewController.js';

const router = Router();

router.get('/', getOverview);
router.post('/scan', scanServices);

export default router;
