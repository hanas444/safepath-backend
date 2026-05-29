import { AuditService } from './audit.service.js';
import { prisma } from '../prisma.js';

type AbuseSignal = {
  userId?: string;
  schoolId?: string;
  resource: string;
  ipAddress?: string;
  userAgent?: string;
  payload?: Record<string, unknown>;
};

export class AbuseDetectionService {
  static async recordLoginFailure(signal: AbuseSignal) {
    await AuditService.logAction({
      ...signal,
      action: 'AUTH_LOGIN_FAILURE',
      entityType: 'User',
    });

    if (signal.ipAddress) {
      const since = new Date(Date.now() - 15 * 60 * 1000);
      const failureCount = await prisma.auditLog.count({
        where: {
          action: 'AUTH_LOGIN_FAILURE',
          ipAddress: signal.ipAddress,
          timestamp: { gte: since },
        },
      });

      if (failureCount >= 10) {
        await AuditService.logAction({
          ...signal,
          action: 'AUTH_LOGIN_BURST_DETECTED',
          entityType: 'User',
          payload: { ...signal.payload, failureCount, windowMinutes: 15 },
        });
      }
    }
  }

  static async recordRefreshTokenReuse(signal: AbuseSignal) {
    await AuditService.logAction({
      ...signal,
      action: 'AUTH_REFRESH_TOKEN_REUSE',
      entityType: 'AuthToken',
    });
  }

  static async recordImportAttempt(signal: AbuseSignal) {
    await AuditService.logAction({
      ...signal,
      action: 'SCHOOL_IMPORT_ATTEMPT',
      entityType: 'Import',
    });
  }
}
