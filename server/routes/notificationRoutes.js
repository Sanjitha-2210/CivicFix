import { Router } from 'express';
import {
  getNotifications,
  getUnreadCount,
  markAllAsRead,
  markAsRead,
  removeNotification,
} from '../controllers/notificationController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireDatabase } from '../middleware/dbMiddleware.js';
import { validateObjectIdParam } from '../middleware/validationMiddleware.js';

const router = Router();

router.use(requireAuth, requireDatabase);

router.get('/', getNotifications);
router.get('/unread-count', getUnreadCount);
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', validateObjectIdParam('id'), markAsRead);
router.delete('/:id', validateObjectIdParam('id'), removeNotification);

export default router;
