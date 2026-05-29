import { Router } from 'express';
import { AppointmentController } from './appointment.controller.js';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { Role } from '@prisma/client';

const router = Router();
const appointmentController = new AppointmentController();

router.post(
  '/request',
  authenticate,
  authorize([Role.STUDENT]),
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
  appointmentController.updateStatus
);

export default router;
