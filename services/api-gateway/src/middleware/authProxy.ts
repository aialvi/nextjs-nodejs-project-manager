/**
 * Auth proxy middleware
 * Validates JWT tokens and proxies auth headers to backend services
 */

import type { Request, Response, NextFunction } from 'express';
import { verifyToken, extractToken } from '@project-manager/shared';
import { AppError } from '../utils/errorHandler';
import { env } from '../config/env';

/**
 * Extended request with user info
 */
export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: string;
    tokenId: string;
  };
}

/**
 * Verify access token using JWT_ACCESS_SECRET
 */
function verifyAccessToken(token: string): any {
  return verifyToken(token, env.JWT_ACCESS_SECRET);
}

/**
 * Authentication middleware
 * Validates JWT and attaches user info to request
 */
export function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    const token = extractToken(req.headers.authorization);

    if (!token) {
      throw new AppError(401, 'Authentication required');
    }

    // Verify token
    const payload = verifyAccessToken(token);

    // Attach user to request
    req.user = {
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
      tokenId: payload.tokenId || '',
    };

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Optional authentication - doesn't error if no token
 */
export function optionalAuthenticate(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    const token = extractToken(req.headers.authorization);

    if (token) {
      const payload = verifyAccessToken(token);
      req.user = {
        userId: payload.userId,
        email: payload.email,
        role: payload.role,
        tokenId: payload.tokenId || '',
      };
    }

    next();
  } catch {
    // Silently fail for optional auth
    next();
  }
}

/**
 * Role-based authorization middleware
 */
export function requireRole(...allowedRoles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(403, `Requires one of: ${allowedRoles.join(', ')}`);
    }

    next();
  };
}

/**
 * Add auth headers to proxy requests
 */
export function addAuthHeaders(
  req: AuthenticatedRequest,
  headers: Record<string, string>
): Record<string, string> {
  if (req.user) {
    return {
      ...headers,
      'x-user-id': req.user.userId,
      'x-user-email': req.user.email,
      'x-user-role': req.user.role,
    };
  }
  return headers;
}
