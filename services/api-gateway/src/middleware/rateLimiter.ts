/**
 * Redis-based sliding window rate limiter
 * Uses INCR and EXPIRE for atomic operations
 */

import type { Request, Response, NextFunction } from 'express';

import { createRedisClient, redisConfigSchema, getUserIp } from '@project-manager/shared';
import { env } from '../config/env';

// Create Redis client for rate limiting
const redisConfig = redisConfigSchema.parse({
  REDIS_HOST: env.REDIS_HOST,
  REDIS_PORT: env.REDIS_PORT,
  REDIS_PASSWORD: env.REDIS_PASSWORD,
});

export const rateLimitRedis: ReturnType<typeof createRedisClient> = createRedisClient(redisConfig, {
  keyPrefix: 'ratelimit:',
  lazyConnect: true,
});

// Ensure connection
let isConnected = false;
async function ensureConnected() {
  if (!isConnected) {
    await rateLimitRedis.connect();
    isConnected = true;
  }
}

/**
 * Rate limit check result
 */
interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: number;
}

/**
 * Check rate limit for a given key
 */
async function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<RateLimitResult> {
  await ensureConnected();

  const now = Date.now();
  const windowStart = now - windowMs;

  // Use a sorted set for sliding window
  const pipeline = rateLimitRedis.pipeline();

  // Remove old entries outside the window
  pipeline.zremrangebyscore(key, 0, windowStart);

  // Count current requests
  pipeline.zcard(key);

  // Add current request
  pipeline.zadd(key, now, `${now}:${Math.random()}`);

  // Set expiration
  pipeline.expire(key, Math.ceil(windowMs / 1000));

  const results = await pipeline.exec();

  if (!results || results.length < 4) {
    // Fallback to allow if Redis fails
    return { allowed: true, remaining: maxRequests, resetTime: now + windowMs };
  }

  const currentCount = (results[1][1] as number) + 1; // +1 for the current request

  return {
    allowed: currentCount <= maxRequests,
    remaining: Math.max(0, maxRequests - currentCount),
    resetTime: now + windowMs,
  };
}

/**
 * Rate limiter options
 */
export interface RateLimitOptions {
  /**
   * Maximum requests per window
   */
  maxRequests?: number;
  /**
   * Window duration in milliseconds
   */
  windowMs?: number;
  /**
   * Whether to skip successful requests (only count 4xx/5xx)
   */
  skipSuccessfulRequests?: boolean;
  /**
   * Custom key generator
   */
  keyGenerator?: (req: Request) => string;
  /**
   * Custom handler when rate limit is exceeded
   */
  handler?: (req: Request, res: Response) => void;
}

/**
 * Rate limiter middleware factory
 * Uses Redis INCR + EXPIRE for sliding window rate limiting
 */
export function rateLimit(options: RateLimitOptions = {}) {
  const {
    maxRequests = env.RATE_LIMIT_MAX_REQUESTS,
    windowMs = env.RATE_LIMIT_WINDOW_MS,
    skipSuccessfulRequests = false,
    keyGenerator,
    handler,
  } = options;

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Generate key for rate limiting
      const key = keyGenerator
        ? keyGenerator(req)
        : `${getUserIp(req.headers as any)}:${windowMs}`;

      // Check rate limit
      const result = await checkRateLimit(key, maxRequests, windowMs);

      // Set rate limit headers
      res.setHeader('X-RateLimit-Limit', maxRequests);
      res.setHeader('X-RateLimit-Remaining', result.remaining);
      res.setHeader('X-RateLimit-Reset', new Date(result.resetTime).toISOString());

      if (!result.allowed) {
        // Rate limit exceeded
        res.setHeader('Retry-After', Math.ceil((result.resetTime - Date.now()) / 1000));

        if (handler) {
          return handler(req, res);
        }

        return res.status(429).json({
          error: 'Too Many Requests',
          message: `Rate limit exceeded. Try again in ${Math.ceil((result.resetTime - Date.now()) / 1000)} seconds.`,
          retryAfter: Math.ceil((result.resetTime - Date.now()) / 1000),
        });
      }

      // Track if response was successful for skipSuccessfulRequests option
      if (skipSuccessfulRequests) {
        const originalJson = res.json;
        res.json = function(this: Response, body: any) {
          if (res.statusCode < 400) {
            // Remove the request we added
            rateLimitRedis
              .zremrangebyscore(key, Date.now(), Date.now() + 1)
              .catch(() => {});
          }
          return originalJson.call(this, body);
        };
      }

      next();
    } catch (error) {
      // On error, allow the request (fail open)
      console.error('[Rate Limiter] Error:', error);
      next();
    }
  };
}

/**
 * Stricter rate limit for auth endpoints
 */
export const authRateLimit = rateLimit({
  maxRequests: env.RATE_LIMIT_AUTH_MAX_REQUESTS,
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  keyGenerator: (req) => {
    // Rate limit by IP for auth endpoints
    return `auth:${getUserIp(req.headers as any)}`;
  },
});

/**
 * Standard rate limit for general API
 */
export const apiRateLimit = rateLimit({
  maxRequests: env.RATE_LIMIT_MAX_REQUESTS,
  windowMs: env.RATE_LIMIT_WINDOW_MS,
});

/**
 * Rate limit by user ID (requires authentication)
 */
export function userRateLimit(maxRequests: number = 100) {
  return rateLimit({
    maxRequests,
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    keyGenerator: (req) => {
      const userId = (req as any).user?.userId || getUserIp(req.headers as any);
      return `user:${userId}`;
    },
  });
}

// Graceful shutdown
process.on('beforeExit', async () => {
  await rateLimitRedis.quit();
});
