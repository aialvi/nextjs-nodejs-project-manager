/**
 * Task service - Business logic for tasks
 * Uses Redis cache-aside pattern for performance
 */

import * as taskRepo from '../repositories/task.repository';
import * as taskCache from '../cache/task.cache';
import * as labelRepo from '../repositories/label.repository';
import * as projectRepo from '../repositories/project.repository';
import { CreateTaskInput, UpdateTaskInput, ReorderTasksInput } from '../validators/task.validators';
import { AppError } from '../utils/errorHandler';

/**
 * Get task by ID (cached)
 */
export async function getTask(id: string) {
  const task = await taskCache.findTaskByIdCached(id);

  if (!task) {
    throw new AppError(404, 'Task not found');
  }

  return task;
}

/**
 * Get tasks by query parameters (cached)
 */
export async function getTasks(query: any, userId?: string) {
  const parsedQuery = {
    projectId: query.projectId,
    status: query.status,
    assigneeId: query.assigneeId,
    parentId: query.parentId,
    search: query.search,
    limit: query.limit || 50,
    offset: query.offset || 0,
  };

  // If userId provided, verify project access
  if (userId && parsedQuery.projectId) {
    const { isProjectMemberCached } = await import('../cache/project.cache');
    const isMember = await isProjectMemberCached(userId, parsedQuery.projectId);
    if (!isMember) {
      throw new AppError(403, 'Not a member of this project');
    }
  }

  return await taskCache.findTasksByProjectIdCached(parsedQuery.projectId || '', parsedQuery);
}

/**
 * Create a new task (invalidates cache)
 */
export async function createTask(input: CreateTaskInput, userId: string) {
  const { isProjectMemberCached } = await import('../cache/project.cache');

  // Verify user is a member of the project
  const isMember = await isProjectMemberCached(userId, input.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  // If assigneeId provided, verify they are also a member
  if (input.assigneeId) {
    const assigneeMember = await isProjectMemberCached(input.assigneeId, input.projectId);
    if (!assigneeMember) {
      throw new AppError(400, 'Assignee is not a member of this project');
    }
  }

  // If parentId provided, verify it exists and is in the same project
  if (input.parentId) {
    const parentTask = await taskCache.findTaskByIdCached(input.parentId);
    if (!parentTask || parentTask.projectId !== input.projectId) {
      throw new AppError(400, 'Invalid parent task');
    }
  }

  // Get the next position if not provided
  let position = input.position;
  if (position === undefined) {
    const lastTask = await taskCache.findTasksByProjectIdCached(input.projectId, { limit: 1, offset: 0 });
    position = lastTask.tasks.length > 0 ? Math.max(...lastTask.tasks.map(t => t.position)) + 1 : 0;
  }

  // Create the task
  const task = await taskCache.createTaskCached({
    projectId: input.projectId,
    title: input.title,
    description: input.description,
    status: input.status || 'BACKLOG',
    priority: input.priority || 'NO_PRIORITY',
    assigneeId: input.assigneeId || null,
    dueDate: input.dueDate ? new Date(input.dueDate) : null,
    position,
    parentId: input.parentId || null,
  });

  // Add labels if provided
  if (input.labelIds && input.labelIds.length > 0) {
    await labelRepo.setTaskLabels(task.id, input.labelIds);
    // Invalidate task cache to refetch with labels
    const { invalidateTask } = await import('../cache/cache.service');
    await invalidateTask(task.id);
    return await taskCache.findTaskByIdCached(task.id);
  }

  return task;
}

/**
 * Update a task (invalidates cache)
 */
export async function updateTask(id: string, input: UpdateTaskInput, userId: string) {
  // Get the task first to check project access
  const existingTask = await taskCache.findTaskByIdCached(id);
  if (!existingTask) {
    throw new AppError(404, 'Task not found');
  }

  const { isProjectMemberCached } = await import('../cache/project.cache');

  // Verify user is a member of the project
  const isMember = await isProjectMemberCached(userId, existingTask.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  // If changing assignee, verify they are a member
  if (input.assigneeId !== undefined && input.assigneeId !== existingTask.assigneeId) {
    if (input.assigneeId === null) {
      // Unassigning is allowed
    } else {
      const assigneeMember = await isProjectMemberCached(input.assigneeId, existingTask.projectId);
      if (!assigneeMember) {
        throw new AppError(400, 'Assignee is not a member of this project');
      }
    }
  }

  // If changing parent, verify it's valid
  if (input.parentId !== undefined) {
    if (input.parentId === null) {
      // Unsetting parent is allowed
    } else if (input.parentId === id) {
      throw new AppError(400, 'Task cannot be its own parent');
    } else {
      const parentTask = await taskCache.findTaskByIdCached(input.parentId);
      if (!parentTask || parentTask.projectId !== existingTask.projectId) {
        throw new AppError(400, 'Invalid parent task');
      }
    }
  }

  // Prepare update data
  const updateData: any = {};

  if (input.title !== undefined) updateData.title = input.title;
  if (input.description !== undefined) updateData.description = input.description;
  if (input.status !== undefined) updateData.status = input.status;
  if (input.priority !== undefined) updateData.priority = input.priority;
  if (input.assigneeId !== undefined) updateData.assigneeId = input.assigneeId;
  if (input.dueDate !== undefined) updateData.dueDate = input.dueDate ? new Date(input.dueDate) : null;
  if (input.position !== undefined) updateData.position = input.position;
  if (input.parentId !== undefined) updateData.parent = input.parentId ? { connect: { id: input.parentId } } : { disconnect: true };

  return await taskCache.updateTaskCached(id, updateData);
}

/**
 * Update task status (invalidates cache)
 */
export async function updateTaskStatus(id: string, status: string, userId: string) {
  const task = await getTask(id);

  const { isProjectMemberCached } = await import('../cache/project.cache');

  // Verify user is a member of the project
  const isMember = await isProjectMemberCached(userId, task.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  return await taskCache.updateTaskCached(id, { status });
}

/**
 * Reorder tasks (invalidates cache)
 */
export async function reorderTasks(input: ReorderTasksInput, userId: string) {
  // Verify user has access to all projects being modified
  const taskIds = input.tasks.map(t => t.id);
  const tasks = await Promise.all(taskIds.map(id => taskCache.findTaskByIdCached(id)));

  const { isProjectMemberCached } = await import('../cache/project.cache');

  for (const task of tasks) {
    if (!task) {
      throw new AppError(404, 'One or more tasks not found');
    }

    const isMember = await isProjectMemberCached(userId, task.projectId);
    if (!isMember) {
      throw new AppError(403, 'Not a member of one or more projects');
    }
  }

  await taskRepo.reorderTasks(input.tasks);

  // Invalidate all affected projects
  const projectIds = new Set(tasks.map(t => t.projectId));
  for (const projectId of projectIds) {
    const { invalidateProject } = await import('../cache/cache.service');
    await invalidateProject(projectId);
  }

  return { success: true };
}

/**
 * Delete a task (invalidates cache)
 */
export async function deleteTask(id: string, userId: string) {
  const task = await getTask(id);

  const { isProjectMemberCached } = await import('../cache/project.cache');

  // Verify user is a member of the project
  const isMember = await isProjectMemberCached(userId, task.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  await taskCache.deleteTaskCached(id);
}

/**
 * Get task counts by status for a project (cached)
 */
export async function getTaskCounts(projectId: string, userId: string) {
  const { isProjectMemberCached } = await import('../cache/project.cache');

  // Verify user is a member of the project
  const isMember = await isProjectMemberCached(userId, projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  return await taskCache.getTaskCountsCached(projectId);
}
