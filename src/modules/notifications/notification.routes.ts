import { Router } from 'express';
import { NotificationController } from './notification.controller.js';
import { authenticate, requirePermission } from '../../middleware/auth.middleware.js';
import { Permission } from '../../config/permissions.js';

const router = Router();
const notificationController = new NotificationController();

router.get('/', authenticate, requirePermission(Permission.VIEW_NOTIFICATIONS), notificationController.listNotifications);
router.patch('/:id/read', authenticate, requirePermission(Permission.VIEW_NOTIFICATIONS), notificationController.markRead);

export default router;
