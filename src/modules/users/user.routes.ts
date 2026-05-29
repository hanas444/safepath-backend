import { Router } from 'express';
import { UserController } from './user.controller.js';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { auditLog } from '../../middleware/audit.middleware.js';
import { Role } from '@prisma/client';

const router = Router();
const userController = new UserController();

router.get('/me', authenticate, userController.getMe);

router.get(
  '/',
  authenticate,
  authorize([Role.SUPER_ADMIN, Role.SCHOOL_ADMIN]),
  userController.listUsers
);

router.patch(
  '/:id/status',
  authenticate,
  authorize([Role.SUPER_ADMIN, Role.SCHOOL_ADMIN]),
  auditLog('UPDATE_USER_STATUS'),
  userController.toggleStatus
);

export default router;
