import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('3000'),
  DATABASE_URL: z.string(),
  JWT_ACCESS_SECRET: z.string(),
  JWT_REFRESH_SECRET: z.string(),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  AES_KEY: z.string(),
  REDIS_URL: z.string().optional(),
  CORS_ORIGINS: z.string().optional(),
  AUTH_TOKEN_RETENTION_DAYS: z.string().default('30'),
  AUDIT_LOG_RETENTION_DAYS: z.string().default('365'),
  NOTIFICATION_RETENTION_DAYS: z.string().default('90'),
  UPLOAD_SCAN_COMMAND: z.string().optional(),
});

const env = envSchema.parse(process.env);

const parseSecretList = (value: string, name: string, minLength = 32): string[] => {
  const secrets = value.split(',').map((secret) => secret.trim()).filter(Boolean);
  if (!secrets.length || secrets.some((secret) => Buffer.byteLength(secret, 'utf8') < minLength)) {
    throw new Error(`${name} must contain at least one secret with ${minLength}+ bytes`);
  }

  return secrets;
};

const parseAesKeys = (value: string): Buffer[] => {
  const keys = value.split(',').map((key) => key.trim()).filter(Boolean);
  const buffers = keys.map((key) => Buffer.from(key, 'utf8'));

  if (!buffers.length || buffers.some((key) => key.length !== 32)) {
    throw new Error('AES_KEY must contain one or more comma-separated 32-byte keys');
  }

  return buffers;
};

export const config = {
  port: parseInt(env.PORT, 10),
  databaseUrl: env.DATABASE_URL,
  redisUrl: env.REDIS_URL,
  corsOrigins: env.CORS_ORIGINS
    ? env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
    : [],
  jwt: {
    accessSecrets: parseSecretList(env.JWT_ACCESS_SECRET, 'JWT_ACCESS_SECRET'),
    refreshSecrets: parseSecretList(env.JWT_REFRESH_SECRET, 'JWT_REFRESH_SECRET'),
    accessExpiresIn: '15m',
    refreshExpiresIn: '7d',
  },
  nodeEnv: env.NODE_ENV,
  aesKeys: parseAesKeys(env.AES_KEY),
  retention: {
    authTokenDays: parseInt(env.AUTH_TOKEN_RETENTION_DAYS, 10),
    auditLogDays: parseInt(env.AUDIT_LOG_RETENTION_DAYS, 10),
    notificationDays: parseInt(env.NOTIFICATION_RETENTION_DAYS, 10),
  },
  uploads: {
    scanCommand: env.UPLOAD_SCAN_COMMAND,
  },
};
