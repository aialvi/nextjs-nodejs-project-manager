/**
 * Environment variables validation for auth-service
 */

import { createEnvSchema } from '@project-manager/shared';
import { z } from 'zod';

const envSchema = createEnvSchema({
  // Server
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),

  // CORS
  ALLOWED_ORIGINS: z.string().default('http://localhost:3005'),

  // Database
  DATABASE_URL: z.string().url(),

  // Redis
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().optional().default(''),

  // JWT
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('7d'),
});

export const env = envSchema.parse(process.env);

export type Env = typeof env;
