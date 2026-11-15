import { Router } from 'express';
import { getHealth } from './healthController.js';

const router = Router();

router.get('/', getHealth);

export default router;
