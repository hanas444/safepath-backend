import argon2 from 'argon2';
import crypto from 'crypto';
import { AuthTokenPurpose, Role, User } from '@prisma/client';
import { prisma } from '../../shared/prisma.js';
import { createTokenId, hashToken, signAccessToken, signRefreshToken, verifyRefreshToken } from '../../core/auth/jwt.utils.js';
import { config } from '../../config/index.js';
import { z } from 'zod';
import { AbuseDetectionService } from '../../shared/services/abuse-detection.service.js';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export const requestPasswordResetSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8),
});

export const activateAccountSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8),
});

type PublicUser = Pick<User, 'id' | 'email' | 'role' | 'isActive' | 'mustChangePassword'>;
type SessionMetadata = {
  ipAddress?: string;
  userAgent?: string;
  deviceName?: string;
};

const refreshTokenLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const oneHourMs = 60 * 60 * 1000;
const oneDayMs = 24 * 60 * 60 * 1000;

const publicUserSelect = {
  id: true,
  email: true,
  role: true,
  isActive: true,
  mustChangePassword: true,
  student: true,
  parent: true,
  mentor: true,
  psychologist: true,
  schoolAdmin: true,
} as const;

const createSecureRandomToken = () => crypto.randomBytes(32).toString('hex');

export class AuthService {
  private async getPublicUser(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: publicUserSelect,
    });
  }

  private async createRefreshSession(user: { id: string; role: Role }, metadata: SessionMetadata = {}) {
    const tokenId = createTokenId();
    const refreshToken = signRefreshToken({ userId: user.id, role: user.role, tokenId });

    await prisma.authToken.create({
      data: {
        userId: user.id,
        purpose: AuthTokenPurpose.REFRESH,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + refreshTokenLifetimeMs),
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
        deviceName: metadata.deviceName,
        lastUsedAt: new Date(),
      },
    });

    return refreshToken;
  }

  private async revokeRefreshToken(refreshToken: string) {
    const tokenHash = hashToken(refreshToken);

    await prisma.authToken.updateMany({
      where: {
        tokenHash,
        purpose: AuthTokenPurpose.REFRESH,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  private async createOneTimeToken(userId: string, purpose: AuthTokenPurpose, expiresInMs: number) {
    const rawToken = createSecureRandomToken();

    await prisma.authToken.create({
      data: {
        userId,
        purpose,
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + expiresInMs),
      },
    });

    return rawToken;
  }

  async login(data: z.infer<typeof loginSchema>, metadata: SessionMetadata = {}) {
    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!user || !(await argon2.verify(user.passwordHash, data.password))) {
      await AbuseDetectionService.recordLoginFailure({
        userId: user?.id,
        resource: '/auth/login',
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
        payload: { email: data.email },
      });
      throw new Error('Invalid credentials');
    }

    if (!user.isActive) {
      throw new Error('Account is deactivated');
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const payload = { userId: user.id, role: user.role };
    const accessToken = signAccessToken(payload);
    const refreshToken = await this.createRefreshSession(user, metadata);
    const sessionUser = await this.getPublicUser(user.id);

    if (!sessionUser) {
      throw new Error('User profile not found');
    }

    return { user: sessionUser, accessToken, refreshToken };
  }

  async refresh(refreshToken: string, metadata: SessionMetadata = {}) {
    const payload = verifyRefreshToken(refreshToken);
    const tokenHash = hashToken(refreshToken);

    const storedToken = await prisma.authToken.findUnique({
      where: { tokenHash },
    });

    if (!storedToken || storedToken.purpose !== AuthTokenPurpose.REFRESH) {
      throw new Error('Invalid refresh token');
    }

    if (storedToken.revokedAt || storedToken.usedAt) {
      await AbuseDetectionService.recordRefreshTokenReuse({
        userId: storedToken.userId,
        resource: '/auth/refresh',
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
        payload: { tokenId: storedToken.id, revokedAt: storedToken.revokedAt, usedAt: storedToken.usedAt },
      });
      throw new Error('Invalid refresh token');
    }

    if (storedToken.expiresAt < new Date()) {
      throw new Error('Invalid refresh token');
    }

    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user || !user.isActive) {
      throw new Error('Account is inactive');
    }

    const rotatedRefreshToken = await prisma.$transaction(async (tx) => {
      await tx.authToken.update({
        where: { tokenHash },
        data: {
          revokedAt: new Date(),
          usedAt: new Date(),
          lastUsedAt: new Date(),
          ipAddress: metadata.ipAddress ?? storedToken.ipAddress,
          userAgent: metadata.userAgent ?? storedToken.userAgent,
        },
      });

      const newTokenId = createTokenId();
      const newRefreshToken = signRefreshToken({ userId: user.id, role: user.role, tokenId: newTokenId });

      await tx.authToken.create({
        data: {
          userId: user.id,
          purpose: AuthTokenPurpose.REFRESH,
          tokenHash: hashToken(newRefreshToken),
          expiresAt: new Date(Date.now() + refreshTokenLifetimeMs),
          ipAddress: metadata.ipAddress ?? storedToken.ipAddress,
          userAgent: metadata.userAgent ?? storedToken.userAgent,
          deviceName: storedToken.deviceName,
          lastUsedAt: new Date(),
        },
      });

      return newRefreshToken;
    });

    const accessToken = signAccessToken({ userId: user.id, role: user.role });

    return {
      accessToken,
      refreshToken: rotatedRefreshToken,
      user: await this.getPublicUser(user.id),
    };
  }

  async logout(refreshToken?: string) {
    if (refreshToken) {
      await this.revokeRefreshToken(refreshToken);
    }
  }

  async listSessions(userId: string) {
    return prisma.authToken.findMany({
      where: {
        userId,
        purpose: AuthTokenPurpose.REFRESH,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        ipAddress: true,
        userAgent: true,
        deviceName: true,
        lastUsedAt: true,
        createdAt: true,
        expiresAt: true,
      },
      orderBy: { lastUsedAt: 'desc' },
    });
  }

  async revokeSession(userId: string, sessionId: string) {
    const updated = await prisma.authToken.updateMany({
      where: {
        id: sessionId,
        userId,
        purpose: AuthTokenPurpose.REFRESH,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    if (updated.count === 0) {
      throw new Error('Session not found');
    }

    return updated;
  }

  async requestPasswordReset(data: z.infer<typeof requestPasswordResetSchema>) {
    const user = await prisma.user.findUnique({ where: { email: data.email } });

    if (!user) {
      return { message: 'If the account exists, a reset token has been generated.' };
    }

    const token = await this.createOneTimeToken(user.id, AuthTokenPurpose.PASSWORD_RESET, oneHourMs);

    return {
      message: 'If the account exists, a reset token has been generated.',
      resetToken: config.nodeEnv === 'production' ? undefined : token,
    };
  }

  async resetPassword(data: z.infer<typeof resetPasswordSchema>) {
    const tokenHash = hashToken(data.token);
    const authToken = await prisma.authToken.findUnique({ where: { tokenHash } });

    if (
      !authToken ||
      authToken.purpose !== AuthTokenPurpose.PASSWORD_RESET ||
      authToken.revokedAt ||
      authToken.usedAt ||
      authToken.expiresAt < new Date()
    ) {
      throw new Error('Invalid password reset token');
    }

    const passwordHash = await argon2.hash(data.newPassword);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: authToken.userId },
        data: {
          passwordHash,
          passwordChangedAt: new Date(),
          mustChangePassword: false,
          isActive: true,
        },
      });

      await tx.authToken.update({
        where: { tokenHash },
        data: { usedAt: new Date(), revokedAt: new Date() },
      });

      await tx.authToken.updateMany({
        where: {
          userId: authToken.userId,
          purpose: AuthTokenPurpose.REFRESH,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });
    });

    return { message: 'Password reset successfully' };
  }

  async requestAccountActivation(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return { message: 'If the account exists, an activation token has been generated.' };
    }

    const token = await this.createOneTimeToken(user.id, AuthTokenPurpose.ACTIVATION, oneDayMs);

    return {
      message: 'If the account exists, an activation token has been generated.',
      activationToken: config.nodeEnv === 'production' ? undefined : token,
    };
  }

  async activateAccount(data: z.infer<typeof activateAccountSchema>) {
    const tokenHash = hashToken(data.token);
    const authToken = await prisma.authToken.findUnique({ where: { tokenHash } });

    if (
      !authToken ||
      authToken.purpose !== AuthTokenPurpose.ACTIVATION ||
      authToken.revokedAt ||
      authToken.usedAt ||
      authToken.expiresAt < new Date()
    ) {
      throw new Error('Invalid activation token');
    }

    const passwordHash = await argon2.hash(data.password);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: authToken.userId },
        data: {
          passwordHash,
          isActive: true,
          mustChangePassword: false,
          passwordChangedAt: new Date(),
        },
      });

      await tx.authToken.update({
        where: { tokenHash },
        data: { usedAt: new Date(), revokedAt: new Date() },
      });
    });

    return { message: 'Account activated successfully' };
  }
}
