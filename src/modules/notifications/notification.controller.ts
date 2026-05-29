import { Response } from 'express';
import { NotificationService } from './notification.service.js';
import { AuthRequest } from '../../middleware/auth.middleware.js';

const notificationService = new NotificationService();

export class NotificationController {
  async listNotifications(req: AuthRequest, res: Response) {
    try {
      const notifications = await notificationService.getNotificationsForUser(req.user!.userId);
      res.status(200).json(notifications);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  async markRead(req: AuthRequest, res: Response) {
    const id = req.params.id as string;
    try {
      await notificationService.markAsRead(id, req.user!.userId);
      res.status(200).json({ message: 'Notification marked as read' });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }
}
