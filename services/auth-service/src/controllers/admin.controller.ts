/**
 * Admin controllers for user and role management
 */

import { Response } from 'express';
import { asyncHandler, AppError } from '../utils/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import {
  requireAdmin,
  requireRole,
  requireProjectRole,
} from '../middleware/rbac.middleware';
import { UserRole, ProjectRole } from '@project-manager/shared';
import { z } from 'zod';
import * as seed from '../seeds/seed';
import {
  addProjectMember,
  updateProjectMemberRole,
  removeProjectMember,
  getProjectMembers,
  getUserProjects,
} from '../services/project.service';

/**
 * POST /admin/seed
 * Run database seed (admin only)
 */
export const seedDatabaseController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user || req.user.role !== UserRole.ADMIN) {
    throw new AppError(403, 'Admin access required');
  }

  const schema = z.object({
    adminEmail: z.string().email().optional(),
    adminPassword: z.string().min(8).optional(),
    adminName: z.string().optional(),
    createDemoProject: z.boolean().optional(),
  });

  const input = schema.parse(req.body);

  await seed(input);

  res.status(200).json({
    success: true,
    message: 'Database seeded successfully',
  });
});

/**
 * PUT /admin/users/:userId/role
 * Update user role (admin only)
 */
export const updateUserRoleController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user || req.user.role !== UserRole.ADMIN) {
    throw new AppError(403, 'Admin access required');
  }

  const schema = z.object({
    role: z.nativeEnum(UserRole),
  });

  const { userId } = req.params;
  const input = schema.parse(req.body);

  // Prevent admin from changing their own role
  if (userId === req.user.userId) {
    throw new AppError(400, 'Cannot change your own role');
  }

  // Import here to avoid circular dependency
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { role: input.role },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      updatedAt: true,
    },
  });

  // Invalidate user's session cache
  const { invalidateUserCaches } = await import('../services/session.service');
  await invalidateUserCaches(userId);

  res.status(200).json({
    success: true,
    data: updatedUser,
  });
});

/**
 * GET /admin/users
 * List all users (admin only)
 */
export const listUsersController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user || req.user.role !== UserRole.ADMIN) {
    throw new AppError(403, 'Admin access required');
  }

  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();

  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  res.status(200).json({
    success: true,
    data: users,
    count: users.length,
  });
});

/**
 * POST /projects/:projectId/members
 * Add member to project
 */
export const addProjectMemberController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required');
  }

  const schema = z.object({
    userId: z.string(),
    role: z.nativeEnum(ProjectRole).default(ProjectRole.MEMBER),
  });

  const { projectId } = req.params;
  const input = schema.parse(req.body);

  // Verify requester has admin or owner role in project
  const requesterRole = await getProjectRole(req.user.userId, projectId);

  if (
    requesterRole !== ProjectRole.OWNER &&
    requesterRole !== ProjectRole.ADMIN &&
    req.user.role !== UserRole.ADMIN
  ) {
    throw new AppError(403, 'Must be project owner or admin to add members');
  }

  // Prevent non-admins from adding owner-level members
  if (input.role === ProjectRole.OWNER && req.user.role !== UserRole.ADMIN) {
    throw new AppError(403, 'Only admins can add owner-level members');
  }

  const membership = await addProjectMember(projectId, input.userId, input.role);

  // Invalidate project membership cache
  const { invalidateUserCaches } = await import('../services/session.service');
  await invalidateUserCaches(input.userId);

  res.status(201).json({
    success: true,
    data: membership,
  });
});

/**
 * PUT /projects/:projectId/members/:userId
 * Update project member role
 */
export const updateProjectMemberController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required');
  }

  const schema = z.object({
    role: z.nativeEnum(ProjectRole),
  });

  const { projectId, userId } = req.params;
  const input = schema.parse(req.body);

  // Verify requester has owner or admin role
  const requesterRole = await getProjectRole(req.user.userId, projectId);

  if (
    requesterRole !== ProjectRole.OWNER &&
    requesterRole !== ProjectRole.ADMIN &&
    req.user.role !== UserRole.ADMIN
  ) {
    throw new AppError(403, 'Must be project owner or admin to update member roles');
  }

  // Prevent removing/downgrading the last owner
  if (input.role !== ProjectRole.OWNER) {
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();

    const ownerCount = await prisma.projectMember.count({
      where: {
        projectId,
        role: ProjectRole.OWNER,
      },
    });

    if (ownerCount <= 1) {
      const memberRole = await getProjectRole(userId, projectId);
      if (memberRole === ProjectRole.OWNER) {
        throw new AppError(400, 'Cannot remove or downgrade the last owner');
      }
    }
  }

  // Prevent non-owners from changing owner roles
  if (input.role === ProjectRole.OWNER && requesterRole !== ProjectRole.OWNER && req.user.role !== UserRole.ADMIN) {
    throw new AppError(403, 'Only owners can grant owner role');
  }

  const membership = await updateProjectMemberRole(projectId, userId, input.role);

  // Invalidate member's cache
  const { invalidateUserCaches } = await import('../services/session.service');
  await invalidateUserCaches(userId);

  res.status(200).json({
    success: true,
    data: membership,
  });
});

/**
 * DELETE /projects/:projectId/members/:userId
 * Remove member from project
 */
export const removeProjectMemberController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required');
  }

  const { projectId, userId } = req.params;

  // Verify requester has owner or admin role
  const requesterRole = await getProjectRole(req.user.userId, projectId);

  if (
    requesterRole !== ProjectRole.OWNER &&
    requesterRole !== ProjectRole.ADMIN &&
    req.user.role !== UserRole.ADMIN
  ) {
    throw new AppError(403, 'Must be project owner or admin to remove members');
  }

  // Prevent removing the last owner
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();

  const ownerCount = await prisma.projectMember.count({
    where: {
      projectId,
      role: ProjectRole.OWNER,
    },
  });

  if (ownerCount <= 1) {
    const memberRole = await getProjectRole(userId, projectId);
    if (memberRole === ProjectRole.OWNER) {
      throw new AppError(400, 'Cannot remove the last owner');
    }
  }

  await removeProjectMember(projectId, userId);

  // Invalidate member's cache
  const { invalidateUserCaches } = await import('../services/session.service');
  await invalidateUserCaches(userId);

  res.status(200).json({
    success: true,
    message: 'Member removed successfully',
  });
});

/**
 * GET /projects/:projectId/members
 * List project members
 */
export const getProjectMembersController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required');
  }

  const { projectId } = req.params;

  // Verify user is a member
  const isMember = await getProjectRole(req.user.userId, projectId);

  if (!isMember && req.user.role !== UserRole.ADMIN) {
    throw new AppError(403, 'Not a member of this project');
  }

  const members = await getProjectMembers(projectId);

  res.status(200).json({
    success: true,
    data: members,
    count: members.length,
  });
});

/**
 * GET /users/me/projects
 * Get current user's projects
 */
export const getUserProjectsController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required');
  }

  const projects = await getUserProjects(req.user.userId);

  res.status(200).json({
    success: true,
    data: projects,
    count: projects.length,
  });
});
