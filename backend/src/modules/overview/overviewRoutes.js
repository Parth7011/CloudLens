import { Router } from 'express';
import { getOverview, scanServices } from './overviewController.js';

const router = Router();

router.get('/', getOverview);
router.post('/scan', scanServices);

export default router;
