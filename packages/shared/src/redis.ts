/**
 * Shared Redis client factory and utilities
 * All services use this to create consistent Redis connections
 */

import Redis from 'ioredis';
import { z } from 'zod';

/**
 * Redis configuration schema
 */
export const redisConfigSchema = z.object({
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().optional().default(''),
  REDIS_DB: z.coerce.number().int().min(0).max(15).default(0),
  REDIS_MAX_RETRIES: z.coerce.number().int().positive().default(3),
  REDIS_RETRY_STRATEGY_DELAY: z.coerce.number().int().positive().default(100),
});

export type RedisConfig = z.infer<typeof redisConfigSchema>;

/**
 * Redis client options
 */
export interface RedisClientOptions {
  db?: number;
  keyPrefix?: string;
  maxRetriesPerRequest?: number;
  retryStrategy?: (times: number) => number | void;
  lazyConnect?: boolean;
}

/**
 * Create a Redis client with standard configuration
 * @param config - Redis connection config
 * @param options - Additional client options
 * @returns Configured Redis client instance
 */
export function createRedisClient(
  config: RedisConfig,
  options: RedisClientOptions = {}
): Redis {
  const {
    db = config.REDIS_DB,
    keyPrefix,
    maxRetriesPerRequest = config.REDIS_MAX_RETRIES,
    retryStrategy,
    lazyConnect = false,
  } = options;

  const redis = new Redis({
    host: config.REDIS_HOST,
    port: config.REDIS_PORT,
    password: config.REDIS_PASSWORD || undefined,
    db,
    maxRetriesPerRequest,
    retryStrategy: retryStrategy || ((times) => {
      if (times > config.REDIS_MAX_RETRIES) {
        return null; // Stop retrying
      }
      return Math.min(times * config.REDIS_RETRY_STRATEGY_DELAY, 2000);
    }),
    lazyConnect,
    enableReadyCheck: true,
    enableOfflineQueue: true,
    reconnectOnError: (err) => {
      const targetError = 'READONLY';
      if (err.message.includes(targetError)) {
        // Only reconnect when the error contains "READONLY"
        return true;
      }
      return false;
    },
  });

  // Add key prefix if specified
  if (keyPrefix) {
    redis.options.keyPrefix = keyPrefix;
  }

  // Event handlers for monitoring
  redis.on('connect', () => {
    // Silent connect - let consumers decide logging
  });

  redis.on('ready', () => {
    // Silent ready
  });

  redis.on('error', (err) => {
    // Log errors but don't crash
    console.error('[Redis] Error:', err.message);
  });

  redis.on('close', () => {
    // Silent close
  });

  redis.on('reconnecting', (ms: number) => {
    // Silent reconnecting
  });

  return redis;
}

/**
 * Redis client manager for maintaining singleton connections per service
 */
export class RedisClientManager {
  private static instances: Map<string, Redis> = new Map();

  /**
   * Get or create a Redis client
   * @param name - Unique name for this client instance
   * @param config - Redis configuration
   * @param options - Client options
   * @returns Redis client instance
   */
  static getOrCreate(
    name: string,
    config: RedisConfig,
    options: RedisClientOptions = {}
  ): Redis {
    if (!this.instances.has(name)) {
      const client = createRedisClient(config, { ...options, lazyConnect: true });
      this.instances.set(name, client);
    }
    return this.instances.get(name)!;
  }

  /**
   * Close a specific client
   * @param name - Client name to close
   */
  static async close(name: string): Promise<void> {
    const client = this.instances.get(name);
    if (client) {
      await client.quit();
      this.instances.delete(name);
    }
  }

  /**
   * Close all managed clients
   */
  static async closeAll(): Promise<void> {
    const closePromises = Array.from(this.instances.values()).map((client) =>
      client.quit().catch(() => client.disconnect())
    );
    await Promise.all(closePromises);
    this.instances.clear();
  }
}

/**
 * Redis key helpers for consistent key naming
 */
export const RedisKeys = {
  // Auth service keys
  refreshToken: (userId: string, tokenId: string) =>
    `refresh:${userId}:${tokenId}`,
  session: (userId: string) => `session:${userId}`,

  // Rate limiting keys
  rateLimit: (ip: string, window: string) => `ratelimit:${ip}:${window}`,

  // Task service cache keys
  task: (id: string) => `task:${id}`,
  project: (id: string) => `project:${id}`,
  projectMembers: (projectId: string) => `project:${projectId}:members`,
  projectTasks: (projectId: string) => `project:${projectId}:tasks`,

  // BullMQ queue keys (managed by BullMQ)
  queue: (name: string) => `bull:${name}`,

  // Pub/Sub channels
  channel: (event: string) => `events:${event}`,

  // Locks
  lock: (resource: string) => `lock:${resource}`,
};

/**
 * Redis TTL constants (in seconds)
 */
export const RedisTTL = {
  // Auth: 7 days for refresh tokens
  REFRESH_TOKEN: 604800,
  // Auth: 15 minutes for session cache
  SESSION: 900,
  // Rate limiting: 15 minutes
  RATE_LIMIT: 900,
  // Task cache: 5 minutes
  TASK: 300,
  // Project members cache: 10 minutes
  PROJECT_MEMBERS: 600,
  // Lock: 30 seconds
  LOCK: 30,
};

/**
 * Cache operations helper
 */
export class CacheOps {
  constructor(private redis: Redis) {}

  /**
   * Get JSON value from cache
   */
  async getJson<T>(key: string): Promise<T | null> {
    const value = await this.redis.get(key);
    if (!value) return null;
    try {
      return JSON.parse(value) as T;
    } catch {
      return null;
    }
  }

  /**
   * Set JSON value in cache
   */
  async setJson(key: string, value: unknown, ttl?: number): Promise<void> {
    const serialized = JSON.stringify(value);
    if (ttl) {
      await this.redis.setex(key, ttl, serialized);
    } else {
      await this.redis.set(key, serialized);
    }
  }

  /**
   * Delete multiple keys
   */
  async del(pattern: string): Promise<number> {
    const keys = await this.redis.keys(pattern);
    if (keys.length === 0) return 0;
    return await this.redis.del(...keys);
  }

  /**
   * Invalidate cache by pattern
   */
  async invalidatePattern(pattern: string): Promise<void> {
    const stream = this.redis.scanStream({ match: pattern, count: 100 });
    const keys: string[] = [];

    for await (const key of stream) {
      keys.push(key);
    }

    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }
}

/**
 * Pub/Sub utilities
 */
export class RedisPubSub {
  constructor(private redis: Redis) {}

  /**
   * Publish event to channel
   */
  async publish(channel: string, data: unknown): Promise<number> {
    const message = JSON.stringify({
      data,
      timestamp: new Date().toISOString(),
    });
    return await this.redis.publish(channel, message);
  }

  /**
   * Subscribe to channel
   */
  async subscribe(
    channels: string | string[],
    callback: (channel: string, message: unknown) => void
  ): Promise<void> {
    const subscriber = this.redis.duplicate();

    subscriber.on('message', (channel, message) => {
      try {
        const parsed = JSON.parse(message);
        callback(channel, parsed);
      } catch {
        callback(channel, message);
      }
    });

    if (Array.isArray(channels)) {
      await subscriber.subscribe(...channels);
    } else {
      await subscriber.subscribe(channels);
    }
  }
}
