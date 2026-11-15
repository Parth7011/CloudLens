import { Router } from 'express';
import { getNotifications, markNotificationRead } from './notificationController.js';

const router = Router();

router.get('/', getNotifications);
router.patch('/:id', markNotificationRead);

export default router;
