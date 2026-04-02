/**
 * Redis cache service for task-service
 * Implements cache-aside pattern with Redis backing
 */

import { createRedisClient, redisConfigSchema, RedisKeys, RedisTTL } from '@project-manager/shared';
import { env } from '../config/env';

// Create Redis client for caching
const redisConfig = redisConfigSchema.parse({
  REDIS_HOST: env.REDIS_HOST,
  REDIS_PORT: env.REDIS_PORT,
  REDIS_PASSWORD: env.REDIS_PASSWORD,
});

export const cacheRedis = createRedisClient(redisConfig, {
  keyPrefix: 'task:',
  lazyConnect: true,
}) as ReturnType<typeof createRedisClient>;

// Ensure connection
let isConnected = false;
async function ensureConnected() {
  if (!isConnected) {
    await cacheRedis.connect();
    isConnected = true;
  }
}

/**
 * Cache result wrapper
 */
export interface CacheResult<T> {
  hit: boolean;
  data: T | null;
}

/**
 * Get JSON from cache
 */
export async function getCache<T>(key: string): Promise<T | null> {
  await ensureConnected();
  const data = await cacheRedis.get(key);
  if (!data) return null;
  try {
    return JSON.parse(data) as T;
  } catch {
    return null;
  }
}

/**
 * Set JSON in cache with TTL
 */
export async function setCache(key: string, value: unknown, ttl?: number): Promise<void> {
  await ensureConnected();
  const serialized = JSON.stringify(value);
  if (ttl) {
    await cacheRedis.setex(key, ttl, serialized);
  } else {
    await cacheRedis.set(key, serialized);
  }
}

/**
 * Delete from cache
 */
export async function deleteCache(...keys: string[]): Promise<void> {
  await ensureConnected();
  if (keys.length > 0) {
    await cacheRedis.del(...keys);
  }
}

/**
 * Delete by pattern
 */
export async function deletePattern(pattern: string): Promise<number> {
  await ensureConnected();
  const keys = await cacheRedis.keys(pattern);
  if (keys.length === 0) return 0;
  return await cacheRedis.del(...keys);
}

/**
 * Invalidate all caches for a project
 */
export async function invalidateProject(projectId: string): Promise<void> {
  await ensureConnected();
  const patterns = [
    `task:project:${projectId}*`,
    `task:project:${projectId}:members*`,
    `task:project:${projectId}:tasks*`,
    `task:project:${projectId}:counts*`,
  ];

  for (const pattern of patterns) {
    await deletePattern(pattern);
  }
}

/**
 * Invalidate task cache
 */
export async function invalidateTask(taskId: string): Promise<void> {
  await ensureConnected();
  await deleteCache(`task:${taskId}`);
}

/**
 * Invalidate user's project list cache
 */
export async function invalidateUserProjects(userId: string): Promise<void> {
  await ensureConnected();
  await deletePattern(`task:user:${userId}:projects*`);
}

/**
 * Cache wrapper - implements cache-aside pattern
 */
export async function cacheAside<T>(
  key: string,
  ttl: number | undefined,
  fetch: () => Promise<T>
): Promise<T> {
  // Try cache first
  const cached = await getCache<T>(key);
  if (cached !== null) {
    return cached;
  }

  // Cache miss - fetch from source
  const data = await fetch();

  // Store in cache
  await setCache(key, data, ttl);

  return data;
}

/**
 * Get multiple cache values at once
 */
export async function getMultiCache<T>(keys: string[]): Promise<Map<string, T>> {
  await ensureConnected();
  const result = new Map<string, T>();

  if (keys.length === 0) return result;

  const values = await cacheRedis.mget(...keys);

  for (let i = 0; i < keys.length; i++) {
    const value = values[i];
    if (value) {
      try {
        result.set(keys[i], JSON.parse(value) as T);
      } catch {
        // Skip invalid JSON
      }
    }
  }

  return result;
}

/**
 * Set multiple cache values at once
 */
export async function setMultiCache(
  entries: Map<string, unknown>,
  ttl?: number
): Promise<void> {
  await ensureConnected();

  const pipeline = cacheRedis.pipeline();

  for (const [key, value] of entries.entries()) {
    const serialized = JSON.stringify(value);
    if (ttl) {
      pipeline.setex(key, ttl, serialized);
    } else {
      pipeline.set(key, serialized);
    }
  }

  await pipeline.exec();
}

// Graceful shutdown
process.on('beforeExit', async () => {
  await cacheRedis.quit();
});
