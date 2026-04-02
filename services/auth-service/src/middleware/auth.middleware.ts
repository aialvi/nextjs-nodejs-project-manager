/**
 * Authentication middleware
 */

import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, extractToken } from '../utils/jwt';
import { AppError } from '../utils/errorHandler';
import { getUserById } from '../services/auth.service';

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: string;
    tokenId: string;
  };
  services?: {
    auth?: {
      getUserById: (userId: string) => Promise<ReturnType<typeof import('../services/auth.service').getUserById>>;
    };
  };
}

/**
 * Authenticate request using JWT access token
 */
export async function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req.headers.authorization);

    if (!token) {
      throw new AppError(401, 'Authentication required');
    }

    // Verify token
    const payload = verifyAccessToken(token);

    // Verify user still exists
    const user = await getUserById(payload.userId);
    if (!user) {
      throw new AppError(401, 'User not found');
    }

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
 * Optional authentication - attaches user if token present, doesn't error if not
 */
export async function optionalAuthenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req.headers.authorization);

    if (token) {
      const payload = verifyAccessToken(token);
      const user = await getUserById(payload.userId);

      if (user) {
        req.user = {
          userId: payload.userId,
          email: payload.email,
          role: payload.role,
          tokenId: payload.tokenId || '',
        };
      }
    }

    next();
  } catch {
    // Silently fail for optional auth
    next();
  }
}
