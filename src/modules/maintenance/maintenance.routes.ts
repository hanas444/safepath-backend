import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { MaintenanceController } from './maintenance.controller.js';

const router = Router();
const maintenanceController = new MaintenanceController();

router.post(
  '/retention/run',
  authenticate,
  authorize([Role.SUPER_ADMIN]),
  maintenanceController.runRetentionCleanup
);

export default router;
