import { prisma } from '../prisma.js';

export interface AuditLogData {
  userId?: string;
  action: string;
  resource: string;
  schoolId?: string;
  entityType?: string;
  entityId?: string;
  payload?: any;
  ipAddress?: string;
  userAgent?: string;
}

export class AuditService {
  static async logAction(data: AuditLogData) {
    try {
      return await prisma.auditLog.create({
        data: {
          userId: data.userId,
          schoolId: data.schoolId,
          action: data.action,
          resource: data.resource,
          entityType: data.entityType,
          entityId: data.entityId,
          payload: data.payload || {},
          ipAddress: data.ipAddress,
          userAgent: data.userAgent,
        },
      });
    } catch (error) {
      console.error('[AuditService Error]: Failed to log action', error);
    }
  }
}
