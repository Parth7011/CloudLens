import { Router } from 'express';
import { getProviders, syncAws } from '../controllers/providerController.js';

const router = Router();

router.get('/', getProviders);
router.post('/aws/sync', syncAws);

export default router;
