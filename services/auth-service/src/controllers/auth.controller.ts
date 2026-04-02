/**
 * Authentication controllers
 */

import { Response } from 'express';
import { register, login, refreshAccessToken, logout, logoutAll } from '../services/auth.service';
import { asyncHandler, AppError } from '../utils/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { z } from 'zod';

/**
 * POST /auth/register
 * Register a new user
 */
export const registerController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  // Validate input (will be done by middleware in real implementation)
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(8),
    name: z.string().min(2).max(100),
  });

  const input = schema.parse(req.body);

  const result = await register(input);

  res.status(201).json({
    success: true,
    data: result,
  });
});

/**
 * POST /auth/login
 * Login a user
 */
export const loginController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string(),
  });

  const input = schema.parse(req.body);

  const metadata = {
    ip: req.ip,
    userAgent: req.headers['user-agent'],
  };

  const result = await login(input, metadata);

  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * POST /auth/refresh
 * Refresh access token
 */
export const refreshController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const schema = z.object({
    refreshToken: z.string(),
  });

  const input = schema.parse(req.body);

  const result = await refreshAccessToken(input);

  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * POST /auth/logout
 * Logout user (invalidate refresh token)
 */
export const logoutController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required');
  }

  await logout(req.user.userId, req.user.tokenId);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

/**
 * POST /auth/logout-all
 * Logout from all devices
 */
export const logoutAllController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required');
  }

  const count = await logoutAll(req.user.userId);

  res.status(200).json({
    success: true,
    message: `Logged out from ${count} device(s)`,
  });
});

/**
 * GET /auth/me
 * Get current user info
 */
export const meController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required');
  }

  const user = await req.services?.auth?.getUserById(req.user.userId);

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  res.status(200).json({
    success: true,
    data: user,
  });
});
