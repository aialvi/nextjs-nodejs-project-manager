/**
 * Project controllers
 */

import type { Response } from 'express';
import { asyncHandler } from '../utils/errorHandler';
import type { AuthenticatedRequest } from '../middleware/auth.middleware';
import * as projectService from '../services/project.service';
import {
  createProjectSchema,
  updateProjectSchema,
  addMemberSchema,
  updateMemberRoleSchema,
} from '../validators/task.validators';

/**
 * GET /projects - Get user's projects
 */
export const getProjectsController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const limit = req.query.limit ? Number(req.query.limit) : 50;
  const offset = req.query.offset ? Number(req.query.offset) : 0;

  const result = await projectService.getUserProjects(req.user.userId, { limit, offset });

  res.status(200).json({
    success: true,
    data: result.projects,
    meta: {
      total: result.total,
      limit,
      offset,
    },
  });
});

/**
 * GET /projects/:id - Get project by ID
 */
export const getProjectController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const project = await projectService.getProject(req.params.id, req.user.userId);

  res.status(200).json({
    success: true,
    data: project,
  });
});

/**
 * POST /projects - Create a new project
 */
export const createProjectController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const input = createProjectSchema.parse(req.body);
  const project = await projectService.createProject(input, req.user.userId);

  res.status(201).json({
    success: true,
    data: project,
  });
});

/**
 * PUT /projects/:id - Update a project
 */
export const updateProjectController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const input = updateProjectSchema.parse(req.body);
  const project = await projectService.updateProject(req.params.id, input, req.user.userId);

  res.status(200).json({
    success: true,
    data: project,
  });
});

/**
 * DELETE /projects/:id - Delete a project
 */
export const deleteProjectController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  await projectService.deleteProject(req.params.id, req.user.userId);

  res.status(200).json({
    success: true,
    message: 'Project deleted successfully',
  });
});

/**
 * POST /projects/:projectId/members - Add member to project
 */
export const addMemberController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const input = addMemberSchema.parse(req.body);
  const member = await projectService.addMember(
    req.params.projectId,
    input.userId,
    input.role || 'MEMBER',
    req.user.userId
  );

  res.status(201).json({
    success: true,
    data: member,
  });
});

/**
 * PUT /projects/:projectId/members/:userId - Update member role
 */
export const updateMemberRoleController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const input = updateMemberRoleSchema.parse(req.body);
  const member = await projectService.updateMemberRole(
    req.params.projectId,
    req.params.userId,
    input.role,
    req.user.userId
  );

  res.status(200).json({
    success: true,
    data: member,
  });
});

/**
 * DELETE /projects/:projectId/members/:userId - Remove member from project
 */
export const removeMemberController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  await projectService.removeMember(req.params.projectId, req.params.userId, req.user.userId);

  res.status(200).json({
    success: true,
    message: 'Member removed successfully',
  });
});

/**
 * GET /projects/:projectId/members - Get project members
 */
export const getMembersController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const members = await projectService.getMembers(req.params.projectId, req.user.userId);

  res.status(200).json({
    success: true,
    data: members,
    count: members.length,
  });
});
