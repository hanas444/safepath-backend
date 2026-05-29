import { Router } from 'express';
import { ReportController } from './report.controller.js';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { auditLog } from '../../middleware/audit.middleware.js';
import { Role } from '@prisma/client';
import { requirePermission } from '../../middleware/auth.middleware.js';
import { Permission } from '../../config/permissions.js';

const router = Router();
const reportController = new ReportController();

router.post(
  '/',
  authenticate,
  authorize([Role.STUDENT]),
  requirePermission(Permission.CREATE_REPORT),
  reportController.createReport
);

router.get(
  '/',
  authenticate,
  requirePermission(Permission.VIEW_OWN_REPORTS, Permission.VIEW_ASSIGNED_REPORTS, Permission.VIEW_ALL_REPORTS),
  reportController.listReports
);

router.get(
  '/:id',
  authenticate,
  requirePermission(Permission.VIEW_OWN_REPORTS, Permission.VIEW_ASSIGNED_REPORTS, Permission.VIEW_ALL_REPORTS),
  auditLog('VIEW_REPORT_DETAILS'),
  reportController.getReport
);

router.patch(
  '/:id/assign',
  authenticate,
  authorize([Role.SUPER_ADMIN, Role.SCHOOL_ADMIN]),
  requirePermission(Permission.ASSIGN_REPORTS),
  auditLog('ASSIGN_REPORT'),
  reportController.assignReport
);

router.patch(
  '/:id/status',
  authenticate,
  authorize([Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.PSYCHOLOGIST]),
  requirePermission(Permission.UPDATE_REPORT_STATUS),
  auditLog('UPDATE_REPORT_STATUS'),
  reportController.updateStatus
);

export default router;
