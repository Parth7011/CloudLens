import { Router } from 'express';
import { getAnomalies, updateAnomalyStatus } from './anomalyController.js';

const router = Router();

router.get('/', getAnomalies);
router.patch('/:id', updateAnomalyStatus);

export default router;
