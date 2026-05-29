import { prisma } from '../prisma.js';

export interface AuditLogData {
  userId: string;
  action: string;
  resource: string;
  payload?: any;
  ipAddress?: string;
}

export class AuditService {
  static async logAction(data: AuditLogData) {
    try {
      return await prisma.auditLog.create({
        data: {
          userId: data.userId,
          action: data.action,
          resource: data.resource,
          payload: data.payload || {},
          ipAddress: data.ipAddress,
        },
      });
    } catch (error) {
      console.error('[AuditService Error]: Failed to log action', error);
    }
  }
}
