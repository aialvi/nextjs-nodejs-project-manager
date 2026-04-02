/**
 * Comment service - Business logic for comments
 */

import * as commentRepo from '../repositories/comment.repository';
import * as projectRepo from '../repositories/project.repository';
import { CreateCommentInput, UpdateCommentInput } from '../validators/task.validators';
import { AppError } from '../utils/errorHandler';

/**
 * Get comments for a task
 */
export async function getComments(taskId: string, userId: string, options: { limit?: number; offset?: number } = {}) {
  // Verify user has access to the task
  const { findTaskById } = await import('../repositories/task.repository');
  const task = await findTaskById(taskId);
  if (!task) {
    throw new AppError(404, 'Task not found');
  }

  const isMember = await projectRepo.isProjectMember(userId, task.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  return await commentRepo.findCommentsByTaskId(taskId, options);
}

/**
 * Get a single comment
 */
export async function getComment(id: string, userId: string) {
  const comment = await commentRepo.findCommentById(id);
  if (!comment) {
    throw new AppError(404, 'Comment not found');
  }

  // Verify user has access to the task
  const { findTaskById } = await import('../repositories/task.repository');
  const task = await findTaskById(comment.taskId);
  if (!task) {
    throw new AppError(404, 'Task not found');
  }

  const isMember = await projectRepo.isProjectMember(userId, task.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  return comment;
}

/**
 * Create a comment
 */
export async function createComment(input: CreateCommentInput, userId: string) {
  // Verify user has access to the task
  const { findTaskById } = await import('../repositories/task.repository');
  const task = await findTaskById(input.taskId);
  if (!task) {
    throw new AppError(404, 'Task not found');
  }

  const isMember = await projectRepo.isProjectMember(userId, task.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  return await commentRepo.createComment({
    taskId: input.taskId,
    userId,
    content: input.content,
  });
}

/**
 * Update a comment
 */
export async function updateComment(id: string, input: UpdateCommentInput, userId: string) {
  const comment = await commentRepo.findCommentById(id);
  if (!comment) {
    throw new AppError(404, 'Comment not found');
  }

  // Only the author can update
  if (comment.userId !== userId) {
    throw new AppError(403, 'You can only edit your own comments');
  }

  return await commentRepo.updateComment(id, { content: input.content });
}

/**
 * Delete a comment
 */
export async function deleteComment(id: string, userId: string) {
  const comment = await commentRepo.findCommentById(id);
  if (!comment) {
    throw new AppError(404, 'Comment not found');
  }

  // Only the author can delete
  if (comment.userId !== userId) {
    throw new AppError(403, 'You can only delete your own comments');
  }

  await commentRepo.deleteComment(id);
}
