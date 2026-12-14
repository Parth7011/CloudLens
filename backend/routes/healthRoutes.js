import { Router } from 'express';
import { getHealth, getDbTest } from '../controllers/healthController.js';

const router = Router();

router.get('/health', getHealth);
router.get('/db-test', getDbTest);

export default router;
