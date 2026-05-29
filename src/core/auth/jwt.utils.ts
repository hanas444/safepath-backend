import jwt, { SignOptions } from 'jsonwebtoken';
import crypto from 'crypto';
import { config } from '../../config/index.js';

export interface TokenPayload {
  userId: string;
  role: string;
  tokenId?: string;
}

export const signAccessToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, config.jwt.accessSecrets[0], {
    expiresIn: config.jwt.accessExpiresIn as SignOptions['expiresIn'],
  });
};

export const signRefreshToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, config.jwt.refreshSecrets[0], {
    expiresIn: config.jwt.refreshExpiresIn as SignOptions['expiresIn'],
  });
};

const verifyWithAnySecret = (token: string, secrets: string[]): TokenPayload => {
  let lastError: unknown;

  for (const secret of secrets) {
    try {
      return jwt.verify(token, secret) as TokenPayload;
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError;
};

export const verifyAccessToken = (token: string): TokenPayload => {
  return verifyWithAnySecret(token, config.jwt.accessSecrets);
};

export const verifyRefreshToken = (token: string): TokenPayload => {
  return verifyWithAnySecret(token, config.jwt.refreshSecrets);
};

export const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

export const createTokenId = (): string => crypto.randomUUID();
