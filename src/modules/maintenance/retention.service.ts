import { prisma } from '../../shared/prisma.js';
import { config } from '../../config/index.js';

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

export class RetentionService {
  async runCleanup() {
    const authTokenCutoff = daysAgo(config.retention.authTokenDays);
    const auditLogCutoff = daysAgo(config.retention.auditLogDays);
    const notificationCutoff = daysAgo(config.retention.notificationDays);

    const [authTokens, auditLogs, notifications] = await prisma.$transaction([
      prisma.authToken.deleteMany({
        where: {
          OR: [
            { expiresAt: { lt: authTokenCutoff } },
            { revokedAt: { lt: authTokenCutoff } },
            { usedAt: { lt: authTokenCutoff } },
          ],
        },
      }),
      prisma.auditLog.deleteMany({
        where: {
          timestamp: { lt: auditLogCutoff },
        },
      }),
      prisma.notification.deleteMany({
        where: {
          createdAt: { lt: notificationCutoff },
          isRead: true,
        },
      }),
    ]);

    return {
      authTokensDeleted: authTokens.count,
      auditLogsDeleted: auditLogs.count,
      notificationsDeleted: notifications.count,
    };
  }
}
