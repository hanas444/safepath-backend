import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth.middleware.js';
import { RetentionService } from './retention.service.js';

const retentionService = new RetentionService();

export class MaintenanceController {
  async runRetentionCleanup(req: AuthRequest, res: Response) {
    try {
      const result = await retentionService.runCleanup();
      res.status(200).json(result);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }
}
