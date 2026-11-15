import { AppError } from '../../shared/errors/AppError.js';

let MOCK_NOTIFICATIONS = [
  {
    id: 'notif_001',
    title: 'EC2 Anomaly Detected',
    message: 'Burst spend detected on compute cluster in us-east-1 ($335.50 above expected)',
    type: 'anomaly',
    isRead: false,
    createdAt: '2026-10-31T08:35:00Z'
  },
  {
    id: 'notif_002',
    title: 'Budget Alert (90%)',
    message: 'ML & Data Pipelines Budget has reached 95% of its $12,000 threshold',
    type: 'budget',
    isRead: false,
    createdAt: '2026-10-30T16:00:00Z'
  }
];

export async function getNotifications(req, res) {
  res.json({ data: MOCK_NOTIFICATIONS });
}

export async function markNotificationRead(req, res, next) {
  try {
    const item = MOCK_NOTIFICATIONS.find(n => n.id === req.params.id);
    if (!item) {
      throw new AppError(`Notification with id ${req.params.id} not found`, 404, 'NOT_FOUND');
    }
    item.isRead = true;
    res.json({ message: 'Notification marked as read', data: item });
  } catch (err) {
    next(err);
  }
}
