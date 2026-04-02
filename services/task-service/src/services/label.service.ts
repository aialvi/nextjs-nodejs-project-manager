/**
 * Label service - Business logic for labels
 * Uses Redis cache-aside pattern for performance
 */

import * as labelRepo from '../repositories/label.repository';
import * as labelCache from '../cache/label.cache';
import * as projectCache from '../cache/project.cache';
import * as taskCache from '../cache/task.cache';
import * as projectRepo from '../repositories/project.repository';
import { CreateLabelInput, UpdateLabelInput } from '../validators/task.validators';
import { AppError } from '../utils/errorHandler';
import { findLabelById } from '../repositories/label.repository';
import { invalidateTask } from '../cache/cache.service';

/**
 * Get labels by project ID (cached)
 */
export async function getLabels(projectId: string, userId: string) {
  // Verify user is a member
  const isMember = await projectCache.isProjectMemberCached(userId, projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  return await labelCache.findLabelsByProjectIdCached(projectId);
}

/**
 * Create a label (invalidates cache)
 */
export async function createLabel(input: CreateLabelInput, userId: string) {
  // Verify user is a member
  const isMember = await projectCache.isProjectMemberCached(userId, input.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  return await labelCache.createLabelCached({
    projectId: input.projectId,
    name: input.name,
    color: input.color || '#3B82F6',
  });
}

/**
 * Update a label (invalidates cache)
 */
export async function updateLabel(id: string, input: UpdateLabelInput, userId: string) {
  // Verify access by fetching the label first
  const label = await findLabelById(id);
  if (!label) {
    throw new AppError(404, 'Label not found');
  }

  // Verify user is a member
  const isMember = await projectCache.isProjectMemberCached(userId, label.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  return await labelCache.updateLabelCached(id, input);
}

/**
 * Delete a label (invalidates cache)
 */
export async function deleteLabel(id: string, userId: string) {
  // Verify access by fetching the label first
  const label = await findLabelById(id);
  if (!label) {
    throw new AppError(404, 'Label not found');
  }

  // Verify user is a member
  const isMember = await projectCache.isProjectMemberCached(userId, label.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  return await labelCache.deleteLabelCached(id);
}

/**
 * Add label to task (invalidates cache)
 */
export async function addLabelToTask(taskId: string, labelId: string, userId: string) {
  // Get task to verify access
  const task = await taskCache.findTaskByIdCached(taskId);
  if (!task) {
    throw new AppError(404, 'Task not found');
  }

  // Verify user is a member
  const isMember = await projectCache.isProjectMemberCached(userId, task.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  await labelRepo.addLabelToTask(taskId, labelId);

  // Invalidate task cache
  await invalidateTask(taskId);
}

/**
 * Remove label from task (invalidates cache)
 */
export async function removeLabelFromTask(taskId: string, labelId: string, userId: string) {
  // Get task to verify access
  const task = await taskCache.findTaskByIdCached(taskId);
  if (!task) {
    throw new AppError(404, 'Task not found');
  }

  // Verify user is a member
  const isMember = await projectCache.isProjectMemberCached(userId, task.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  await labelRepo.removeLabelFromTask(taskId, labelId);

  // Invalidate task cache
  await invalidateTask(taskId);
}

/**
 * Set task labels (invalidates cache)
 */
export async function setTaskLabels(taskId: string, labelIds: string[], userId: string) {
  // Get task to verify access
  const task = await taskCache.findTaskByIdCached(taskId);
  if (!task) {
    throw new AppError(404, 'Task not found');
  }

  // Verify user is a member
  const isMember = await projectCache.isProjectMemberCached(userId, task.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  await labelRepo.setTaskLabels(taskId, labelIds);

  // Invalidate task cache
  await invalidateTask(taskId);
}
