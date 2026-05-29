import { Request, Response } from 'express';
import { AuthService, activateAccountSchema, loginSchema, refreshSchema, requestPasswordResetSchema, resetPasswordSchema } from './auth.service.js';
import { AuthRequest } from '../../middleware/auth.middleware.js';

const authService = new AuthService();

const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export class AuthController {
  async login(req: Request, res: Response) {
    try {
      const validatedData = loginSchema.parse(req.body);
      const { user, accessToken, refreshToken } = await authService.login(validatedData, {
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        deviceName: req.body.deviceName,
      });

      res.cookie('refreshToken', refreshToken, refreshCookieOptions);

      res.status(200).json({
        message: 'Login successful',
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
        accessToken,
      });
    } catch (error: any) {
      res.status(401).json({ message: error.message || 'Authentication failed' });
    }
  }

  async refresh(req: Request, res: Response) {
    try {
      const validatedData = refreshSchema.parse({
        refreshToken: req.cookies?.refreshToken ?? req.body.refreshToken,
      });

      const session = await authService.refresh(validatedData.refreshToken, {
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      res.cookie('refreshToken', session.refreshToken, refreshCookieOptions);

      res.status(200).json({
        message: 'Token refreshed successfully',
        accessToken: session.accessToken,
        user: session.user,
      });
    } catch (error: any) {
      res.status(401).json({ message: error.message || 'Token refresh failed' });
    }
  }

  async logout(req: Request, res: Response) {
    const refreshToken = req.cookies?.refreshToken ?? req.body.refreshToken;

    try {
      await authService.logout(refreshToken);
    } finally {
      res.clearCookie('refreshToken', refreshCookieOptions);
      res.status(200).json({ message: 'Logged out successfully' });
    }
  }

  async listSessions(req: AuthRequest, res: Response) {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    try {
      const sessions = await authService.listSessions(req.user.userId);
      res.status(200).json(sessions);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  async revokeSession(req: AuthRequest, res: Response) {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    try {
      await authService.revokeSession(req.user.userId, req.params.id as string);
      res.status(200).json({ message: 'Session revoked successfully' });
    } catch (error: any) {
      res.status(404).json({ message: error.message });
    }
  }

  async forgotPassword(req: Request, res: Response) {
    try {
      const validatedData = requestPasswordResetSchema.parse(req.body);
      const result = await authService.requestPasswordReset(validatedData);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  async resetPassword(req: Request, res: Response) {
    try {
      const validatedData = resetPasswordSchema.parse(req.body);
      const result = await authService.resetPassword(validatedData);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  async activateAccount(req: Request, res: Response) {
    try {
      const validatedData = activateAccountSchema.parse(req.body);
      const result = await authService.activateAccount(validatedData);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }
}
