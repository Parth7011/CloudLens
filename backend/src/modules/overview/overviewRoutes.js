import { Router } from 'express';
import { getOverview } from './overviewController.js';

const router = Router();

router.get('/', getOverview);

export default router;
