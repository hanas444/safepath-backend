import { Router } from 'express';
import { AppointmentController } from './appointment.controller.js';
import { authenticate, authorize, requirePermission } from '../../middleware/auth.middleware.js';
import { Role } from '@prisma/client';
import { Permission } from '../../config/permissions.js';

const router = Router();
const appointmentController = new AppointmentController();

router.post(
  '/request',
  authenticate,
  authorize([Role.STUDENT]),
  requirePermission(Permission.REQUEST_APPOINTMENT),
  appointmentController.request
);

router.get(
  '/',
  authenticate,
  appointmentController.list
);

router.patch(
  '/:id/status',
  authenticate,
  authorize([Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.PSYCHOLOGIST, Role.MENTOR]),
  requirePermission(Permission.MANAGE_APPOINTMENTS),
  appointmentController.updateStatus
);

export default router;
