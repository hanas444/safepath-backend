import { Router } from 'express';
import { AuthController } from './auth.controller.js';
import { authRateLimiter } from '../../middleware/rate-limit.middleware.js';

const router = Router();
const authController = new AuthController();

router.post('/login', authRateLimiter, authController.login);
router.post('/refresh', authRateLimiter, authController.refresh);
router.post('/logout', authController.logout);
router.post('/forgot-password', authRateLimiter, authController.forgotPassword);
router.post('/reset-password', authRateLimiter, authController.resetPassword);
router.post('/activate', authRateLimiter, authController.activateAccount);

export default router;
