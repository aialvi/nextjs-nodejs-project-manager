/**
 * Project service - Business logic for projects
 * Uses Redis cache-aside pattern for performance
 */

import * as projectRepo from '../repositories/project.repository';
import * as projectCache from '../cache/project.cache';
import * as labelRepo from '../repositories/label.repository';
import { CreateProjectInput, UpdateProjectInput } from '../validators/task.validators';
import { AppError } from '../utils/errorHandler';
import { generateId } from '@project-manager/shared';

/**
 * Get project by ID (cached)
 */
export async function getProject(id: string, userId: string) {
  // Verify user is a member
  const isMember = await projectCache.isProjectMemberCached(userId, id);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  const project = await projectCache.findProjectByIdCached(id);
  if (!project) {
    throw new AppError(404, 'Project not found');
  }

  return project;
}

/**
 * Get all projects for a user (cached)
 */
export async function getUserProjects(userId: string, options: { limit?: number; offset?: number } = {}) {
  return await projectCache.findProjectsByUserIdCached(userId, options);
}

/**
 * Create a new project (invalidates cache)
 */
export async function createProject(input: CreateProjectInput, ownerId: string) {
  return await projectCache.createProjectCached({
    name: input.name,
    description: input.description,
    ownerId,
  });
}

/**
 * Update a project (invalidates cache)
 */
export async function updateProject(id: string, input: UpdateProjectInput, userId: string) {
  // Verify user is an admin or owner of the project
  const memberRole = await projectRepo.getProjectMemberRole(userId, id);
  if (!memberRole || (memberRole !== 'ADMIN' && memberRole !== 'OWNER')) {
    throw new AppError(403, 'Must be project owner or admin to update');
  }

  return await projectCache.updateProjectCached(id, input);
}

/**
 * Delete a project (invalidates cache)
 */
export async function deleteProject(id: string, userId: string) {
  // Verify user is the owner
  const memberRole = await projectRepo.getProjectMemberRole(userId, id);
  if (memberRole !== 'OWNER') {
    throw new AppError(403, 'Only project owners can delete projects');
  }

  await projectCache.deleteProjectCached(id);
}

/**
 * Add member to project (invalidates cache)
 */
export async function addMember(projectId: string, userId: string, role: string = 'MEMBER', requestUserId: string) {
  const { getProjectMemberRole } = await import('../repositories/project.repository');
  const { invalidateUserProjects } = await import('../cache/cache.service');

  // Verify requester has permission
  const requesterRole = await getProjectMemberRole(requestUserId, projectId);
  if (!requesterRole) {
    throw new AppError(403, 'Not a member of this project');
  }

  // Only owners and admins can add members
  if (requesterRole !== 'OWNER' && requesterRole !== 'ADMIN') {
    throw new AppError(403, 'Must be project owner or admin to add members');
  }

  // Check if user is already a member
  const existingMember = await getProjectMemberRole(userId, projectId);
  if (existingMember) {
    throw new AppError(409, 'User is already a member of this project');
  }

  // Non-owners cannot add other owners
  if (role === 'OWNER' && requesterRole !== 'OWNER') {
    throw new AppError(403, 'Only owners can add other owners');
  }

  const member = await projectRepo.addProjectMember(projectId, userId, role);

  // Invalidate project member cache and user's project list
  const { invalidateProject } = await import('../cache/cache.service');
  await invalidateProject(projectId);
  await invalidateUserProjects(userId);

  return member;
}

/**
 * Update member role (invalidates cache)
 */
export async function updateMemberRole(projectId: string, userId: string, role: string, requestUserId: string) {
  const { getProjectMemberRole, getProjectMembers } = await import('../repositories/project.repository');
  const { invalidateProject } = await import('../cache/cache.service');

  // Verify requester has permission
  const requesterRole = await getProjectMemberRole(requestUserId, projectId);
  if (!requesterRole) {
    throw new AppError(403, 'Not a member of this project');
  }

  // Only owners and admins can change roles
  if (requesterRole !== 'OWNER' && requesterRole !== 'ADMIN') {
    throw new AppError(403, 'Must be project owner or admin to change roles');
  }

  // Prevent removing/changing the last owner
  if (role !== 'OWNER') {
    const member = await getProjectMemberRole(userId, projectId);
    if (member === 'OWNER') {
      // Count owners
      const allMembers = await getProjectMembers(projectId);
      const ownerCount = allMembers.filter(m => m.role === 'OWNER').length;
      if (ownerCount <= 1) {
        throw new AppError(400, 'Cannot remove or downgrade the last owner');
      }
    }
  }

  // Non-owners cannot grant owner role
  if (role === 'OWNER' && requesterRole !== 'OWNER') {
    throw new AppError(403, 'Only owners can grant owner role');
  }

  const member = await projectRepo.updateProjectMemberRole(projectId, userId, role);

  // Invalidate caches
  await invalidateProject(projectId);

  return member;
}

/**
 * Remove member from project (invalidates cache)
 */
export async function removeMember(projectId: string, userId: string, requestUserId: string) {
  const { getProjectMemberRole, getProjectMembers } = await import('../repositories/project.repository');
  const { invalidateProject, invalidateUserProjects } = await import('../cache/cache.service');

  // Verify requester has permission
  const requesterRole = await getProjectMemberRole(requestUserId, projectId);
  if (!requesterRole) {
    throw new AppError(403, 'Not a member of this project');
  }

  // Only owners and admins can remove members
  if (requesterRole !== 'OWNER' && requesterRole !== 'ADMIN') {
    throw new AppError(403, 'Must be project owner or admin to remove members');
  }

  // Prevent removing the last owner
  const memberRole = await getProjectMemberRole(userId, projectId);
  if (memberRole === 'OWNER') {
    const allMembers = await getProjectMembers(projectId);
    const ownerCount = allMembers.filter(m => m.role === 'OWNER').length;
    if (ownerCount <= 1) {
      throw new AppError(400, 'Cannot remove the last owner');
    }
  }

  await projectRepo.removeProjectMember(projectId, userId);

  // Invalidate caches
  await invalidateProject(projectId);
  await invalidateUserProjects(userId);
}

/**
 * Get project members (cached)
 */
export async function getMembers(projectId: string, userId: string) {
  // Verify user is a member
  const isMember = await projectCache.isProjectMemberCached(userId, projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  return await projectCache.getProjectMembersCached(projectId);
}
