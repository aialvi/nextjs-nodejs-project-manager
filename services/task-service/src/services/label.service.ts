/**
 * Label service - Business logic for labels
 */

import * as labelRepo from '../repositories/label.repository';
import * as projectRepo from '../repositories/project.repository';
import { CreateLabelInput, UpdateLabelInput } from '../validators/task.validators';
import { AppError } from '../utils/errorHandler';

/**
 * Get labels by project ID
 */
export async function getLabels(projectId: string, userId: string) {
  // Verify user is a member
  const isMember = await projectRepo.isProjectMember(userId, projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  return await labelRepo.findLabelsByProjectId(projectId);
}

/**
 * Create a label
 */
export async function createLabel(input: CreateLabelInput, userId: string) {
  // Verify user is a member
  const isMember = await projectRepo.isProjectMember(userId, input.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  return await labelRepo.createLabel({
    projectId: input.projectId,
    name: input.name,
    color: input.color || '#3B82F6',
  });
}

/**
 * Update a label
 */
export async function updateLabel(id: string, input: UpdateLabelInput, userId: string) {
  // Get the label first
  const label = await labelRepo.findLabelById(id);
  if (!label) {
    throw new AppError(404, 'Label not found');
  }

  // Verify user is a member
  const isMember = await projectRepo.isProjectMember(userId, label.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  return await labelRepo.updateLabel(id, input);
}

/**
 * Delete a label
 */
export async function deleteLabel(id: string, userId: string) {
  // Get the label first
  const label = await labelRepo.findLabelById(id);
  if (!label) {
    throw new AppError(404, 'Label not found');
  }

  // Verify user is a member
  const isMember = await projectRepo.isProjectMember(userId, label.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  await labelRepo.deleteLabel(id);
}

/**
 * Add label to task
 */
export async function addLabelToTask(taskId: string, labelId: string, userId: string) {
  // Get task and label to verify access
  const { findTaskById } = await import('../repositories/task.repository');
  const task = await findTaskById(taskId);
  if (!task) {
    throw new AppError(404, 'Task not found');
  }

  // Verify user is a member
  const isMember = await projectRepo.isProjectMember(userId, task.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  await labelRepo.addLabelToTask(taskId, labelId);
}

/**
 * Remove label from task
 */
export async function removeLabelFromTask(taskId: string, labelId: string, userId: string) {
  // Get task to verify access
  const { findTaskById } = await import('../repositories/task.repository');
  const task = await findTaskById(taskId);
  if (!task) {
    throw new AppError(404, 'Task not found');
  }

  // Verify user is a member
  const isMember = await projectRepo.isProjectMember(userId, task.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  await labelRepo.removeLabelFromTask(taskId, labelId);
}

/**
 * Set task labels
 */
export async function setTaskLabels(taskId: string, labelIds: string[], userId: string) {
  // Get task to verify access
  const { findTaskById } = await import('../repositories/task.repository');
  const task = await findTaskById(taskId);
  if (!task) {
    throw new AppError(404, 'Task not found');
  }

  // Verify user is a member
  const isMember = await projectRepo.isProjectMember(userId, task.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  await labelRepo.setTaskLabels(taskId, labelIds);
}
