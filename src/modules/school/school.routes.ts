import { Router } from 'express';
import { ImportController } from './import.controller.js';
import { upload } from '../../middleware/upload.middleware.js';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { Role } from '@prisma/client';

const router = Router();
const importController = new ImportController();

router.post(
  '/students',
  authenticate,
  authorize([Role.SUPER_ADMIN, Role.SCHOOL_ADMIN]),
  upload.single('file'),
  importController.importStudents
);

export default router;
