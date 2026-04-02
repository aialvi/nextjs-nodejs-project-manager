/**
 * Task service - Business logic for tasks
 */

import * as taskRepo from '../repositories/task.repository';
import * as labelRepo from '../repositories/label.repository';
import * as projectRepo from '../repositories/project.repository';
import { CreateTaskInput, UpdateTaskInput, ReorderTasksInput } from '../validators/task.validators';
import { AppError } from '../utils/errorHandler';

/**
 * Get task by ID
 */
export async function getTask(id: string) {
  const task = await taskRepo.findTaskById(id);

  if (!task) {
    throw new AppError(404, 'Task not found');
  }

  return task;
}

/**
 * Get tasks by query parameters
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
    const isMember = await projectRepo.isProjectMember(userId, parsedQuery.projectId);
    if (!isMember) {
      throw new AppError(403, 'Not a member of this project');
    }
  }

  return await taskRepo.findTasksByProjectId(parsedQuery.projectId || '', parsedQuery);
}

/**
 * Create a new task
 */
export async function createTask(input: CreateTaskInput, userId: string) {
  // Verify user is a member of the project
  const isMember = await projectRepo.isProjectMember(userId, input.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  // If assigneeId provided, verify they are also a member
  if (input.assigneeId) {
    const assigneeMember = await projectRepo.isProjectMember(input.assigneeId, input.projectId);
    if (!assigneeMember) {
      throw new AppError(400, 'Assignee is not a member of this project');
    }
  }

  // If parentId provided, verify it exists and is in the same project
  if (input.parentId) {
    const parentTask = await taskRepo.findTaskById(input.parentId);
    if (!parentTask || parentTask.projectId !== input.projectId) {
      throw new AppError(400, 'Invalid parent task');
    }
  }

  // Get the next position if not provided
  let position = input.position;
  if (position === undefined) {
    const lastTask = await taskRepo.findTasksByProjectId(input.projectId, { limit: 1, offset: 0 });
    position = lastTask.tasks.length > 0 ? Math.max(...lastTask.tasks.map(t => t.position)) + 1 : 0;
  }

  // Create the task
  const task = await taskRepo.createTask({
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
    // Refetch to include labels
    return await taskRepo.findTaskById(task.id);
  }

  return task;
}

/**
 * Update a task
 */
export async function updateTask(id: string, input: UpdateTaskInput, userId: string) {
  // Get the task first to check project access
  const existingTask = await taskRepo.findTaskById(id);
  if (!existingTask) {
    throw new AppError(404, 'Task not found');
  }

  // Verify user is a member of the project
  const isMember = await projectRepo.isProjectMember(userId, existingTask.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  // If changing assignee, verify they are a member
  if (input.assigneeId !== undefined && input.assigneeId !== existingTask.assigneeId) {
    if (input.assigneeId === null) {
      // Unassigning is allowed
    } else {
      const assigneeMember = await projectRepo.isProjectMember(input.assigneeId, existingTask.projectId);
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
      const parentTask = await taskRepo.findTaskById(input.parentId);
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

  return await taskRepo.updateTask(id, updateData);
}

/**
 * Update task status
 */
export async function updateTaskStatus(id: string, status: string, userId: string) {
  const task = await getTask(id);

  // Verify user is a member of the project
  const isMember = await projectRepo.isProjectMember(userId, task.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  return await taskRepo.updateTask(id, { status });
}

/**
 * Reorder tasks
 */
export async function reorderTasks(input: ReorderTasksInput, userId: string) {
  // Verify user has access to all projects being modified
  const taskIds = input.tasks.map(t => t.id);
  const tasks = await Promise.all(taskIds.map(id => taskRepo.findTaskById(id)));

  for (const task of tasks) {
    if (!task) {
      throw new AppError(404, 'One or more tasks not found');
    }

    const isMember = await projectRepo.isProjectMember(userId, task.projectId);
    if (!isMember) {
      throw new AppError(403, 'Not a member of one or more projects');
    }
  }

  await taskRepo.reorderTasks(input.tasks);
  return { success: true };
}

/**
 * Delete a task
 */
export async function deleteTask(id: string, userId: string) {
  const task = await getTask(id);

  // Verify user is a member of the project
  const isMember = await projectRepo.isProjectMember(userId, task.projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  await taskRepo.deleteTask(id);
}

/**
 * Get task counts by status for a project
 */
export async function getTaskCounts(projectId: string, userId: string) {
  // Verify user is a member of the project
  const isMember = await projectRepo.isProjectMember(userId, projectId);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this project');
  }

  return await taskRepo.countTasksByStatus(projectId);
}
