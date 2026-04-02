/**
 * Enhanced session cache service
 * Manages user sessions in Redis with improved caching strategies
 */

import { redisClient } from './redis.service';
import { RedisKeys, RedisTTL } from '@project-manager/shared';
import { PrismaClient } from '@prisma/client';

// Prisma client singleton
let prisma: PrismaClient | null = null;
function getPrisma(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient();
  }
  return prisma;
}

export interface SessionData {
  userId: string;
  email: string;
  name: string;
  role: string;
  createdAt: string;
  lastSeenAt: string;
  activeSessions?: number;
}

export interface CachedProjectMembership {
  projectId: string;
  roleName: string;
  joinedAt: string;
}

/**
 * Get or create user session in cache
 */
export async function getOrCreateSession(userId: string): Promise<SessionData | null> {
  // Try to get from cache first
  const cachedSession = await redisClient.get(RedisKeys.session(userId));

  if (cachedSession) {
    const session = JSON.parse(cachedSession) as SessionData;
    // Update last seen time asynchronously
    updateLastSeen(userId).catch(() => {});
    return session;
  }

  // Cache miss - fetch from database
  const user = await getPrisma().user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
    },
  });

  if (!user) {
    return null;
  }

  const sessionData: SessionData = {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    lastSeenAt: new Date().toISOString(),
  };

  // Store in cache
  await storeSession(userId, sessionData);

  return sessionData;
}

/**
 * Store session data in cache
 */
async function storeSession(userId: string, data: SessionData): Promise<void> {
  const key = RedisKeys.session(userId);
  await redisClient.setex(key, RedisTTL.SESSION, JSON.stringify(data));
}

/**
 * Update user's last seen timestamp
 */
export async function updateLastSeen(userId: string): Promise<void> {
  const key = RedisKeys.session(userId);
  const sessionData = await redisClient.get(key);

  if (sessionData) {
    const session = JSON.parse(sessionData) as SessionData;
    session.lastSeenAt = new Date().toISOString();
    await redisClient.setex(key, RedisTTL.SESSION, JSON.stringify(session));
  }
}

/**
 * Invalidate session cache
 */
export async function invalidateSession(userId: string): Promise<void> {
  await redisClient.del(RedisKeys.session(userId));
}

/**
 * Cache user's project memberships
 */
export async function cacheProjectMemberships(
  userId: string,
  memberships: Array<{ projectId: string; role: string; joinedAt: Date }>
): Promise<void> {
  const key = `user:${userId}:projects`;
  const data = memberships.map(m => ({
    projectId: m.projectId,
    roleName: m.role,
    joinedAt: m.joinedAt.toISOString(),
  }));

  await redisClient.setex(key, RedisTTL.PROJECT_MEMBERS, JSON.stringify(data));
}

/**
 * Get cached project memberships
 */
export async function getCachedProjectMemberships(
  userId: string
): Promise<CachedProjectMembership[] | null> {
  const key = `user:${userId}:projects`;
  const data = await redisClient.get(key);

  if (!data) return null;

  return JSON.parse(data) as CachedProjectMembership[];
}

/**
 * Check if user has access to a project (with cache)
 */
export async function hasProjectAccess(userId: string, projectId: string): Promise<boolean> {
  const memberships = await getCachedProjectMemberships(userId);

  if (memberships) {
    return memberships.some(m => m.projectId === projectId);
  }

  // Cache miss - check database and cache result
  const membership = await getPrisma().projectMember.findUnique({
    where: {
      userId_projectId: {
        userId,
        projectId,
      },
    },
  });

  const hasAccess = !!membership;

  // If user has access, refresh their project memberships cache
  if (hasAccess) {
    const allMemberships = await getPrisma().projectMember.findMany({
      where: { userId },
      select: {
        projectId: true,
        role: true,
        joinedAt: true,
      },
    });

    await cacheProjectMemberships(userId, allMemberships);
  }

  return hasAccess;
}

/**
 * Get user's role in a project (with cache)
 */
export async function getProjectRole(
  userId: string,
  projectId: string
): Promise<string | null> {
  const memberships = await getCachedProjectMemberships(userId);

  if (memberships) {
    const membership = memberships.find(m => m.projectId === projectId);
    return membership?.roleName || null;
  }

  // Cache miss - check database
  const membership = await getPrisma().projectMember.findUnique({
    where: {
      userId_projectId: {
        userId,
        projectId,
      },
    },
    select: {
      role: true,
    },
  });

  return membership?.role || null;
}

/**
 * Invalidate all caches for a user
 */
export async function invalidateUserCaches(userId: string): Promise<void> {
  await invalidateSession(userId);
  await redisClient.del(`user:${userId}:projects`);

  // Also invalidate all refresh tokens
  const pattern = `auth:refresh:${userId}:*`;
  const keys = await redisClient.keys(pattern);
  if (keys.length > 0) {
    await redisClient.del(...keys);
  }
}

/**
 * Get active session count for a user
 */
export async function getActiveSessionCount(userId: string): Promise<number> {
  const pattern = `auth:refresh:${userId}:*`;
  const keys = await redisClient.keys(pattern);
  return keys.length;
}

/**
 * Clean up expired sessions (runs periodically)
 */
export async function cleanupExpiredSessions(): Promise<number> {
  // Redis handles TTL automatically, but we can count remaining sessions
  const keys = await redisClient.keys('auth:session:*');
  return keys.length;
}

// Graceful shutdown
process.on('beforeExit', async () => {
  if (prisma) {
    await prisma.$disconnect();
  }
});
