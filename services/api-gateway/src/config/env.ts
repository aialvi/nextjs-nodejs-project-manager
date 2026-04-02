/**
 * Environment variables validation for api-gateway
 */

import { createEnvSchema } from '@project-manager/shared';
import { z } from 'zod';

const envSchema = createEnvSchema({
  // Server
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),

  // CORS
  ALLOWED_ORIGINS: z.string().default('http://localhost:3005'),

  // Services
  AUTH_SERVICE_URL: z.string().default('http://localhost:3001'),
  TASK_SERVICE_URL: z.string().default('http://localhost:3002'),
  AI_SERVICE_URL: z.string().default('http://localhost:3003'),

  // Redis (for rate limiting)
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().optional().default(''),

  // JWT
  JWT_ACCESS_SECRET: z.string().min(32),

  // Rate limiting
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000), // 15 minutes
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(100),
  RATE_LIMIT_AUTH_MAX_REQUESTS: z.coerce.number().int().positive().default(10),
});

export const env = envSchema.parse(process.env);

export type Env = typeof env;
