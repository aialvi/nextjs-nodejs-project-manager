/**
 * Task controllers
 */

import type { Response } from 'express';
import { asyncHandler } from '../utils/errorHandler';
import type { AuthenticatedRequest } from '../middleware/auth.middleware';
import * as taskService from '../services/task.service';
import { ZodError } from 'zod';
import {
  createTaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
  reorderTasksSchema,
  taskQuerySchema,
} from '../validators/task.validators';

/**
 * GET /tasks - Get tasks
 */
export const getTasksController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const query = taskQuerySchema.parse(req.query);
  const result = await taskService.getTasks(query, req.user.userId);

  res.status(200).json({
    success: true,
    data: result.tasks,
    meta: {
      total: result.total,
      limit: query.limit,
      offset: query.offset,
    },
  });
});

/**
 * GET /tasks/:id - Get task by ID
 */
export const getTaskController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const task = await taskService.getTask(req.params.id);

  res.status(200).json({
    success: true,
    data: task,
  });
});

/**
 * POST /tasks - Create a new task
 */
export const createTaskController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const input = createTaskSchema.parse(req.body);
  const task = await taskService.createTask(input, req.user.userId);

  res.status(201).json({
    success: true,
    data: task,
  });
});

/**
 * PUT /tasks/:id - Update a task
 */
export const updateTaskController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const input = updateTaskSchema.parse(req.body);
  const task = await taskService.updateTask(req.params.id, input, req.user.userId);

  res.status(200).json({
    success: true,
    data: task,
  });
});

/**
 * PATCH /tasks/:id/status - Update task status
 */
export const updateTaskStatusController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const input = updateTaskStatusSchema.parse(req.body);
  const task = await taskService.updateTaskStatus(req.params.id, input.status, req.user.userId);

  res.status(200).json({
    success: true,
    data: task,
  });
});

/**
 * POST /tasks/reorder - Reorder tasks
 */
export const reorderTasksController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const input = reorderTasksSchema.parse(req.body);
  const result = await taskService.reorderTasks(input, req.user.userId);

  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * DELETE /tasks/:id - Delete a task
 */
export const deleteTaskController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  await taskService.deleteTask(req.params.id, req.user.userId);

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
  });
});

/**
 * GET /tasks/:id/counts - Get task counts by status for a project
 */
export const getTaskCountsController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const counts = await taskService.getTaskCounts(req.params.id, req.user.userId);

  res.status(200).json({
    success: true,
    data: counts,
  });
});
