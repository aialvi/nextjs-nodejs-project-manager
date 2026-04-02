/**
 * Authentication middleware for task-service
 * Validates JWT tokens from API gateway headers
 */

import type { Request, Response, NextFunction } from 'express';
import { UserRole } from '@project-manager/shared';
import { AppError } from '../utils/errorHandler';

/**
 * Extended request with user info from API gateway
 */
export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: UserRole;
  };
}

/**
 * Authentication middleware
 * Trusts headers from API gateway (service-to-service communication)
 */
export function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const userId = req.headers['x-user-id'] as string;
  const userEmail = req.headers['x-user-email'] as string;
  const userRole = req.headers['x-user-role'] as UserRole;

  if (!userId) {
    throw new AppError(401, 'Authentication required');
  }

  req.user = {
    userId,
    email: userEmail || '',
    role: userRole || UserRole.MEMBER,
  };

  next();
}

/**
 * Require specific role
 */
export function requireRole(...allowedRoles: UserRole[]) {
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
