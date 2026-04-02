/**
 * Environment variables validation for realtime-worker
 */

import { createEnvSchema } from '@project-manager/shared';
import { z } from 'zod';

const envSchema = createEnvSchema({
  // Server
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3004),

  // CORS
  ALLOWED_ORIGINS: z.string().default('http://localhost:3005'),

  // Redis (for Socket.io adapter)
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().optional().default(''),

  // Task service (for fetching data to broadcast)
  TASK_SERVICE_URL: z.string().default('http://localhost:3002'),
});

export const env = envSchema.parse(process.env);

export type Env = typeof env;
