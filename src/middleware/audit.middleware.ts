import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware.js';
import { AuditService } from '../shared/services/audit.service.js';

export const auditLog = (action: string) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    // We hook into the finish event to log after the response is sent
    res.on('finish', async () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        if (req.user) {
          await AuditService.logAction({
            userId: req.user.userId,
            action,
            resource: req.originalUrl,
            payload: {
                method: req.method,
                params: req.params,
                query: req.query,
                // Avoid logging sensitive body data like passwords
            },
            ipAddress: req.ip,
          });
        }
      }
    });
    next();
  };
};
