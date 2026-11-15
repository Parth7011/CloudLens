import { Router } from 'express';
import { getRecommendations } from './recommendationController.js';

const router = Router();

router.get('/', getRecommendations);

export default router;
