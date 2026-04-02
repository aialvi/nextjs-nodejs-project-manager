/**
 * RBAC (Role-Based Access Control) Middleware
 * Enforces role-based permissions on protected routes
 */

import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth.middleware';
import { UserRole, ProjectRole } from '@project-manager/shared';
import { AppError } from '../utils/errorHandler';

/**
 * Role hierarchy - higher roles inherit lower role permissions
 */
const ROLE_HIERARCHY: Record<UserRole, number> = {
  [UserRole.ADMIN]: 3,
  [UserRole.MEMBER]: 2,
  [UserRole.VIEWER]: 1,
};

/**
 * Project role hierarchy
 */
const PROJECT_ROLE_HIERARCHY: Record<ProjectRole, number> = {
  [ProjectRole.OWNER]: 4,
  [ProjectRole.ADMIN]: 3,
  [ProjectRole.MEMBER]: 2,
  [ProjectRole.VIEWER]: 1,
};

/**
 * Check if user's role meets the minimum required level
 */
function hasRequiredRole(userRole: UserRole, requiredRole: UserRole): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

/**
 * Check if user's project role meets the minimum required level
 */
function hasRequiredProjectRole(userRole: ProjectRole, requiredRole: ProjectRole): boolean {
  return PROJECT_ROLE_HIERARCHY[userRole] >= PROJECT_ROLE_HIERARCHY[requiredRole];
}

/**
 * Require specific user role (global)
 * Usage: router.post('/admin-only', requireRole(UserRole.ADMIN), handler)
 */
export function requireRole(requiredRole: UserRole) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    if (!hasRequiredRole(req.user.role as UserRole, requiredRole)) {
      throw new AppError(403, `Requires ${requiredRole} role or higher`);
    }

    next();
  };
}

/**
 * Require any of the specified roles
 * Usage: router.post('/admin-or-member', requireAnyRole([UserRole.ADMIN, UserRole.MEMBER]), handler)
 */
export function requireAnyRole(allowedRoles: UserRole[]) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    if (!allowedRoles.includes(req.user.role as UserRole)) {
      throw new AppError(403, `Requires one of: ${allowedRoles.join(', ')}`);
    }

    next();
  };
}

/**
 * Require all of the specified roles (user must have all)
 * Usage: router.post('/must-be-admin', requireAllRoles([UserRole.ADMIN]), handler)
 */
export function requireAllRoles(requiredRoles: UserRole[]) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const hasAll = requiredRoles.every(role => req.user?.role === role);

    if (!hasAll) {
      throw new AppError(403, `Requires all roles: ${requiredRoles.join(', ')}`);
    }

    next();
  };
}

/**
 * Require admin role
 * Shorthand for requireRole(UserRole.ADMIN)
 */
export const requireAdmin = requireRole(UserRole.ADMIN);

/**
 * Require member or higher
 * Shorthand for requireRole(UserRole.MEMBER)
 */
export const requireMember = requireRole(UserRole.MEMBER);

/**
 * Project-specific RBAC middleware
 * Checks both global role AND project membership role
 */
export interface ProjectRoleCheckOptions {
  /**
   * Where to find the projectId in the request
   */
  projectIdFrom?: 'params' | 'body' | 'query';
  /**
   * The key name for projectId
   */
  projectIdKey?: string;
  /**
   * Minimum project role required
   */
  requireProjectRole?: ProjectRole;
  /**
   * Allow global admins to bypass project checks
   */
  allowGlobalAdmin?: boolean;
}

/**
 * Require project membership with specific role
 * Usage: router.put('/projects/:id', requireProjectRole({ requireProjectRole: ProjectRole.ADMIN }), handler)
 */
export function requireProjectRole(options: ProjectRoleCheckOptions = {}) {
  const {
    projectIdFrom = 'params',
    projectIdKey = 'projectId',
    requireProjectRole = ProjectRole.MEMBER,
    allowGlobalAdmin = true,
  } = options;

  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    // Global admins bypass project checks if enabled
    if (allowGlobalAdmin && req.user.role === UserRole.ADMIN) {
      return next();
    }

    // Get projectId from request
    const projectId = (req as any)[projectIdFrom][projectIdKey] || req.params.id;

    if (!projectId) {
      throw new AppError(400, 'Project ID is required');
    }

    // Import here to avoid circular dependency
    const { getUserProjectRole } = await import('../services/project.service');

    // Check if user is member of the project
    const projectRole = await getUserProjectRole(req.user.userId, projectId);

    if (!projectRole) {
      throw new AppError(403, 'Not a member of this project');
    }

    // Check if user has required project role
    if (!hasRequiredProjectRole(projectRole, requireProjectRole)) {
      throw new AppError(403, `Requires ${requireProjectRole} role or higher in this project`);
    }

    // Attach project role to request for use in handlers
    (req as any).projectRole = projectRole;

    next();
  };
}

/**
 * Resource ownership check middleware
 * Verifies the user owns the resource (e.g., their own user profile)
 */
export function requireOwnership(
  getResourceOwnerId: (req: AuthenticatedRequest) => string | Promise<string>
) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    // Global admins can access any resource
    if (req.user.role === UserRole.ADMIN) {
      return next();
    }

    const resourceOwnerId = await getResourceOwnerId(req);

    if (req.user.userId !== resourceOwnerId) {
      throw new AppError(403, 'You do not own this resource');
    }

    next();
  };
}

/**
 * Combine multiple role requirements
 * Usage: router.use(combineRoles(requireMember, requireProjectRole({ requireProjectRole: ProjectRole.ADMIN })))
 */
export function combineRoles(...middlewares: ((req: Request, res: Response, next: NextFunction) => void)[]) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    for (const middleware of middlewares) {
      await new Promise<void>((resolve, reject) => {
        middleware(req, res, (err?: any) => {
          if (err) reject(err);
          else resolve();
        });
      });
    }
    next();
  };
}

// Export role enums for convenience
export { UserRole, ProjectRole };
