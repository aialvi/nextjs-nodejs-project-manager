/**
 * Authentication service
 * Handles user registration, login, and token management
 */

import bcrypt from 'bcrypt';
import { PrismaClient, UserRole as PrismaUserRole } from '@prisma/client';
import { generateId, UserRole } from '@project-manager/shared';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken as verifyJwtRefreshToken,
} from '../utils/jwt';
import {
  storeRefreshToken,
  deleteRefreshToken,
  deleteAllRefreshTokens,
  verifyRefreshToken as verifyRedisRefreshToken,
  storeSession,
} from './redis.service';
import { z } from 'zod';

// Prisma client singleton
let prisma: PrismaClient | null = null;
function getPrisma(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient();
  }
  return prisma;
}

// Validation schemas
export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: PrismaUserRole;
  };
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

/**
 * Hash a password using bcrypt
 */
async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 12);
}

/**
 * Compare a password with a hash
 */
async function comparePassword(password: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}

/**
 * Register a new user
 */
export async function register(input: RegisterInput): Promise<AuthResponse> {
  const prisma = getPrisma();

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (existingUser) {
    throw new Error('Email already registered');
  }

  // Hash password
  const hashedPassword = await hashPassword(input.password);

  // Create user
  const user = await prisma.user.create({
    data: {
      id: generateId('user'),
      email: input.email,
      password: hashedPassword,
      name: input.name,
      role: PrismaUserRole.MEMBER,
    },
  });

  // Generate tokens
  return generateAuthResponse(user);
}

/**
 * Login a user
 */
export async function login(input: LoginInput, metadata?: { ip?: string; userAgent?: string }): Promise<AuthResponse> {
  const prisma = getPrisma();

  // Find user by email
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!user) {
    throw new Error('Invalid email or password');
  }

  // Verify password
  const isValid = await comparePassword(input.password, user.password);
  if (!isValid) {
    throw new Error('Invalid email or password');
  }

  // Generate tokens
  return generateAuthResponse(user, metadata);
}

/**
 * Generate auth response with tokens
 */
async function generateAuthResponse(
  user: { id: string; email: string; name: string; role: PrismaUserRole },
  metadata?: { ip?: string; userAgent?: string }
): Promise<AuthResponse> {
  const tokenId = generateId('token');

  // Convert PrismaUserRole to shared UserRole
  const getSharedRole = (role: PrismaUserRole): UserRole => {
    switch (role) {
      case 'ADMIN': return UserRole.ADMIN;
      case 'MEMBER': return UserRole.MEMBER;
      case 'VIEWER': return UserRole.VIEWER;
      default: return UserRole.MEMBER;
    }
  };

  const tokenPayload = {
    userId: user.id,
    email: user.email,
    role: getSharedRole(user.role),
  };

  const accessToken = generateAccessToken({ ...tokenPayload, tokenId });
  const refreshToken = generateRefreshToken({ ...tokenPayload, tokenId });

  // Store refresh token in Redis
  await storeRefreshToken(user.id, tokenId, {
    deviceId: metadata?.userAgent,
    ip: metadata?.ip,
  });

  // Cache session
  await storeSession(user.id, {
    email: user.email,
    name: user.name,
    role: user.role,
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  };
}

/**
 * Refresh access token using refresh token
 */
export async function refreshAccessToken(input: RefreshTokenInput): Promise<TokenPair> {
  // Verify refresh token
  const payload = verifyJwtRefreshToken(input.refreshToken);
  const tokenId = payload.tokenId || '';

  // Check if token exists in Redis
  const tokenExists = await verifyRedisRefreshToken(payload.userId, tokenId);
  if (!tokenExists) {
    throw new Error('Invalid or expired refresh token');
  }

  // Get user to verify they still exist
  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
  });

  if (!user) {
    throw new Error('User not found');
  }

  // Delete old refresh token
  await deleteRefreshToken(user.id, tokenId);

  // Generate new tokens
  const newTokenId = generateId('token');

  // Convert PrismaUserRole to shared UserRole
  const getSharedRole = (role: PrismaUserRole): UserRole => {
    switch (role) {
      case 'ADMIN': return UserRole.ADMIN;
      case 'MEMBER': return UserRole.MEMBER;
      case 'VIEWER': return UserRole.VIEWER;
      default: return UserRole.MEMBER;
    }
  };

  const tokenPayload = {
    userId: user.id,
    email: user.email,
    role: getSharedRole(user.role),
  };

  const accessToken = generateAccessToken({ ...tokenPayload, tokenId: newTokenId });
  const refreshToken = generateRefreshToken({ ...tokenPayload, tokenId: newTokenId });

  // Store new refresh token
  await storeRefreshToken(user.id, newTokenId);

  return { accessToken, refreshToken };
}

/**
 * Logout a user (delete their refresh token)
 */
export async function logout(userId: string, tokenId: string): Promise<void> {
  await deleteRefreshToken(userId, tokenId);
  // Note: We don't delete the session cache here as it will expire naturally
  // and can be used for read operations
}

/**
 * Logout from all devices
 */
export async function logoutAll(userId: string): Promise<number> {
  return await deleteAllRefreshTokens(userId);
}

/**
 * Get user by ID
 */
export async function getUserById(userId: string) {
  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return user;
}

// Graceful shutdown
process.on('beforeExit', async () => {
  if (prisma) {
    await prisma.$disconnect();
  }
});
