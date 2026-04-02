/**
 * Project service - Business logic for projects
 */

import * as projectRepo from '../repositories/project.repository';
import * as labelRepo from '../repositories/label.repository';
import { CreateProjectInput, UpdateProjectInput } from '../validators/task.validators';
import { AppError } from '../utils/errorHandler';
import { generateId } from '@project-manager/shared';

/**
 * Get project by ID
 */
export async function getProject(id: string, userId: string) {
  // Verify user is a member
  const isMember = await projectRepo.isProjectMember(userId, id);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  const project = await projectRepo.findProjectById(id);
  if (!project) {
    throw new AppError(404, 'Project not found');
  }

  return project;
}

/**
 * Get all projects for a user
 */
export async function getUserProjects(userId: string, options: { limit?: number; offset?: number } = {}) {
  return await projectRepo.findProjectsByUserId(userId, options);
}

/**
 * Create a new project
 */
export async function createProject(input: CreateProjectInput, ownerId: string) {
  return await projectRepo.createProject({
    name: input.name,
    description: input.description,
    ownerId,
  });
}

/**
 * Update a project
 */
export async function updateProject(id: string, input: UpdateProjectInput, userId: string) {
  // Verify user is an admin or owner of the project
  const memberRole = await projectRepo.getProjectMemberRole(userId, id);
  if (!memberRole || (memberRole !== 'ADMIN' && memberRole !== 'OWNER')) {
    throw new AppError(403, 'Must be project owner or admin to update');
  }

  return await projectRepo.updateProject(id, input);
}

/**
 * Delete a project
 */
export async function deleteProject(id: string, userId: string) {
  // Verify user is the owner
  const memberRole = await projectRepo.getProjectMemberRole(userId, id);
  if (memberRole !== 'OWNER') {
    throw new AppError(403, 'Only project owners can delete projects');
  }

  await projectRepo.deleteProject(id);
}

/**
 * Add member to project
 */
export async function addMember(projectId: string, userId: string, role: string = 'MEMBER', requestUserId: string) {
  // Verify requester has permission
  const requesterRole = await projectRepo.getProjectMemberRole(requestUserId, projectId);
  if (!requesterRole) {
    throw new AppError(403, 'Not a member of this project');
  }

  // Only owners and admins can add members
  if (requesterRole !== 'OWNER' && requesterRole !== 'ADMIN') {
    throw new AppError(403, 'Must be project owner or admin to add members');
  }

  // Check if user is already a member
  const existingMember = await projectRepo.getProjectMemberRole(userId, projectId);
  if (existingMember) {
    throw new AppError(409, 'User is already a member of this project');
  }

  // Non-owners cannot add other owners
  if (role === 'OWNER' && requesterRole !== 'OWNER') {
    throw new AppError(403, 'Only owners can add other owners');
  }

  return await projectRepo.addProjectMember(projectId, userId, role);
}

/**
 * Update member role
 */
export async function updateMemberRole(projectId: string, userId: string, role: string, requestUserId: string) {
  // Verify requester has permission
  const requesterRole = await projectRepo.getProjectMemberRole(requestUserId, projectId);
  if (!requesterRole) {
    throw new AppError(403, 'Not a member of this project');
  }

  // Only owners and admins can change roles
  if (requesterRole !== 'OWNER' && requesterRole !== 'ADMIN') {
    throw new AppError(403, 'Must be project owner or admin to change roles');
  }

  // Prevent removing/changing the last owner
  if (role !== 'OWNER') {
    const member = await projectRepo.getProjectMemberRole(userId, projectId);
    if (member === 'OWNER') {
      // Count owners
      const allMembers = await projectRepo.getProjectMembers(projectId);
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

  return await projectRepo.updateProjectMemberRole(projectId, userId, role);
}

/**
 * Remove member from project
 */
export async function removeMember(projectId: string, userId: string, requestUserId: string) {
  // Verify requester has permission
  const requesterRole = await projectRepo.getProjectMemberRole(requestUserId, projectId);
  if (!requesterRole) {
    throw new AppError(403, 'Not a member of this project');
  }

  // Only owners and admins can remove members
  if (requesterRole !== 'OWNER' && requesterRole !== 'ADMIN') {
    throw new AppError(403, 'Must be project owner or admin to remove members');
  }

  // Prevent removing the last owner
  const memberRole = await projectRepo.getProjectMemberRole(userId, projectId);
  if (memberRole === 'OWNER') {
    const allMembers = await projectRepo.getProjectMembers(projectId);
    const ownerCount = allMembers.filter(m => m.role === 'OWNER').length;
    if (ownerCount <= 1) {
      throw new AppError(400, 'Cannot remove the last owner');
    }
  }

  await projectRepo.removeProjectMember(projectId, userId);
}

/**
 * Get project members
 */
export async function getMembers(projectId: string, userId: string) {
  // Verify user is a member
  const isMember = await projectRepo.isProjectMember(userId, projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  return await projectRepo.getProjectMembers(projectId);
}
