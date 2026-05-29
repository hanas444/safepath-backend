import { Router } from 'express';
import { AuthController } from './auth.controller.js';
import { authRateLimiter } from '../../middleware/rate-limit.middleware.js';

const router = Router();
const authController = new AuthController();

router.post('/login', authRateLimiter, authController.login);
router.post('/logout', authController.logout);

export default router;
