import { Router } from 'express';
import { getNotifications, markNotificationRead } from '../controllers/notificationController.js';

const router = Router();

router.get('/', getNotifications);
router.patch('/:id', markNotificationRead);

export default router;
