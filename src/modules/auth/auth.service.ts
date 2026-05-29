import argon2 from 'argon2';
import { prisma } from '../../shared/prisma.js';
import { signAccessToken, signRefreshToken } from '../../core/auth/jwt.utils.js';
import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export class AuthService {
  async login(data: z.infer<typeof loginSchema>) {
    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!user || !(await argon2.verify(user.passwordHash, data.password))) {
      throw new Error('Invalid credentials');
    }

    if (!user.isActive) {
      throw new Error('Account is deactivated');
    }

    const payload = { userId: user.id, role: user.role };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    return { user, accessToken, refreshToken };
  }

  // Registration logic would go here, usually handled by Super Admin or School Admin imports
  // for this specific project as per requirements.
}
