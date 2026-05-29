import { Router } from 'express';
import { ImportController } from './import.controller.js';
import { upload } from '../../middleware/upload.middleware.js';
import { authenticate, authorize, requirePermission } from '../../middleware/auth.middleware.js';
import { Role } from '@prisma/client';
import { Permission } from '../../config/permissions.js';

const router = Router();
const importController = new ImportController();

router.post(
  '/students',
  authenticate,
  authorize([Role.SUPER_ADMIN, Role.SCHOOL_ADMIN]),
  requirePermission(Permission.IMPORT_SCHOOL_DATA),
  upload.single('file'),
  importController.importStudents
);

export default router;
