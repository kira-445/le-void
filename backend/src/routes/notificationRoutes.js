import { Router } from 'express';
import {
  deleteUserNotification,
  getUserNotifications,
  markAllUserNotificationsRead,
  markUserNotificationRead,
  streamUserNotifications,
} from '../controllers/notificationController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', getUserNotifications);
router.get('/stream', streamUserNotifications);
router.put('/read-all', markAllUserNotificationsRead);
router.put('/:id/read', markUserNotificationRead);
router.delete('/:id', deleteUserNotification);

export default router;
