import { prisma } from '../../shared/prisma.js';

export class NotificationService {
  async notify(userId: string, title: string, message: string) {
    return prisma.notification.create({
      data: {
        userId,
        title,
        message,
      },
    });
  }

  async getNotificationsForUser(userId: string) {
    return prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async markAsRead(notificationId: string, userId: string) {
    return prisma.notification.update({
      where: { 
        id: notificationId,
        userId: userId // Ensure user can only mark their own as read
      },
      data: { isRead: true },
    });
  }
}
