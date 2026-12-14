import { Router } from 'express';
import { getAnomalies, scanAnomalies, updateAnomalyStatus } from '../controllers/anomalyController.js';

const router = Router();

router.get('/', getAnomalies);
router.post('/scan', scanAnomalies);
router.patch('/:id', updateAnomalyStatus);

export default router;
