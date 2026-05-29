import { Router } from 'express';
import { ReportController } from './report.controller.js';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { auditLog } from '../../middleware/audit.middleware.js';
import { Role } from '@prisma/client';

const router = Router();
const reportController = new ReportController();

router.post(
  '/',
  authenticate,
  authorize([Role.STUDENT]),
  reportController.createReport
);

router.get(
  '/',
  authenticate,
  reportController.listReports
);

router.get(
  '/:id',
  authenticate,
  auditLog('VIEW_REPORT_DETAILS'),
  reportController.getReport
);

router.patch(
  '/:id/assign',
  authenticate,
  authorize([Role.SUPER_ADMIN, Role.SCHOOL_ADMIN]),
  auditLog('ASSIGN_REPORT'),
  reportController.assignReport
);

router.patch(
  '/:id/status',
  authenticate,
  authorize([Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.PSYCHOLOGIST]),
  auditLog('UPDATE_REPORT_STATUS'),
  reportController.updateStatus
);

export default router;
