/**
 * Redis service for auth-service
 * Handles refresh token storage and session caching
 */

import { createRedisClient, RedisKeys, RedisTTL, redisConfigSchema } from '@project-manager/shared';
import { env } from '../config/env';

// Parse Redis config from environment
const redisConfig = redisConfigSchema.parse({
  REDIS_HOST: env.REDIS_HOST,
  REDIS_PORT: env.REDIS_PORT,
  REDIS_PASSWORD: env.REDIS_PASSWORD,
});

// Create Redis client
export const redisClient: ReturnType<typeof createRedisClient> = createRedisClient(redisConfig, {
  keyPrefix: 'auth:',
  lazyConnect: true,
});

// Connect on first use
let isConnected = false;
async function ensureConnected() {
  if (!isConnected) {
    await redisClient.connect();
    isConnected = true;
  }
}

/**
 * Store refresh token in Redis
 * @param userId - User ID
 * @param tokenId - Unique token ID (jti)
 * @param metadata - Token metadata (device, IP, etc.)
 */
export async function storeRefreshToken(
  userId: string,
  tokenId: string,
  metadata: { deviceId?: string; userAgent?: string; ip?: string } = {}
): Promise<void> {
  await ensureConnected();
  const key = RedisKeys.refreshToken(userId, tokenId);
  await redisClient.setex(
    key,
    RedisTTL.REFRESH_TOKEN,
    JSON.stringify({
      tokenId,
      userId,
      ...metadata,
      createdAt: new Date().toISOString(),
    })
  );
}

/**
 * Verify refresh token exists in Redis
 */
export async function verifyRefreshToken(userId: string, tokenId: string): Promise<boolean> {
  await ensureConnected();
  const key = RedisKeys.refreshToken(userId, tokenId);
  const result = await redisClient.exists(key);
  return result === 1;
}

/**
 * Delete refresh token (logout)
 */
export async function deleteRefreshToken(userId: string, tokenId: string): Promise<void> {
  await ensureConnected();
  const key = RedisKeys.refreshToken(userId, tokenId);
  await redisClient.del(key);
}

/**
 * Delete all refresh tokens for a user (logout from all devices)
 */
export async function deleteAllRefreshTokens(userId: string): Promise<number> {
  await ensureConnected();
  const pattern = `auth:refresh:${userId}:*`;
  const keys = await redisClient.keys(pattern);
  if (keys.length === 0) return 0;
  return await redisClient.del(...keys);
}

/**
 * Store session data in cache
 */
export async function storeSession(userId: string, sessionData: Record<string, unknown>): Promise<void> {
  await ensureConnected();
  const key = RedisKeys.session(userId);
  await redisClient.setex(key, RedisTTL.SESSION, JSON.stringify(sessionData));
}

/**
 * Get session data from cache
 */
export async function getSession(userId: string): Promise<Record<string, unknown> | null> {
  await ensureConnected();
  const key = RedisKeys.session(userId);
  const data = await redisClient.get(key);
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

/**
 * Delete session from cache
 */
export async function deleteSession(userId: string): Promise<void> {
  await ensureConnected();
  const key = RedisKeys.session(userId);
  await redisClient.del(key);
}

// Graceful shutdown
process.on('beforeExit', async () => {
  await redisClient.quit();
});
