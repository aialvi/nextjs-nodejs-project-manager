/**
 * Task cache - Cached task operations
 */

import { findTaskById as findTaskByIdDb, findTasksByProjectId as findTasksByProjectIdDb, createTask as createTaskDb, updateTask as updateTaskDb, deleteTask as deleteTaskDb } from '../repositories/task.repository';
import { cacheAside, invalidateProject, invalidateTask, setCache } from './cache.service';
import type { TaskWithRelations } from '../repositories/task.repository';

/**
 * Cache TTLs (in seconds)
 */
const CACHE_TTL = {
  TASK: 300, // 5 minutes
  TASK_LIST: 180, // 3 minutes
  TASK_COUNTS: 120, // 2 minutes
};

/**
 * Get task by ID with cache
 */
export async function findTaskByIdCached(id: string): Promise<TaskWithRelations | null> {
  return await cacheAside(
    `task:${id}`,
    CACHE_TTL.TASK,
    () => findTaskByIdDb(id)
  );
}

/**
 * Get tasks by project with cache
 */
export async function findTasksByProjectIdCached(
  projectId: string,
  options: {
    status?: string;
    assigneeId?: string;
    parentId?: string;
    search?: string;
    limit?: number;
    offset?: number;
  } = {}
): Promise<{ tasks: TaskWithRelations[]; total: number }> {
  // Create cache key based on query options
  const cacheKey = `project:${projectId}:tasks:${JSON.stringify(options)}`;

  return await cacheAside(
    cacheKey,
    CACHE_TTL.TASK_LIST,
    () => findTasksByProjectIdDb(projectId, options)
  );
}

/**
 * Create task and invalidate caches
 */
export async function createTaskCached(data: any): Promise<TaskWithRelations> {
  const task = await createTaskDb(data);

  // Invalidate project task list cache
  await invalidateProject(task.projectId);

  return task;
}

/**
 * Update task and invalidate caches
 */
export async function updateTaskCached(id: string, data: any): Promise<TaskWithRelations> {
  const existingTask = await findTaskByIdDb(id);
  const task = await updateTaskDb(id, data);

  // Invalidate task cache
  await invalidateTask(id);

  // Invalidate project caches
  await invalidateProject(existingTask.projectId);

  // If project changed, invalidate old project too
  if (data.projectId && data.projectId !== existingTask.projectId) {
    await invalidateProject(data.projectId);
  }

  return task;
}

/**
 * Delete task and invalidate caches
 */
export async function deleteTaskCached(id: string): Promise<void> {
  const task = await findTaskByIdDb(id);
  await deleteTaskDb(id);

  // Invalidate caches
  await invalidateTask(id);
  await invalidateProject(task.projectId);
}

/**
 * Get task counts by status with cache
 */
export async function getTaskCountsCached(projectId: string): Promise<Record<string, number>> {
  return await cacheAside(
    `project:${projectId}:counts`,
    CACHE_TTL.TASK_COUNTS,
    async () => {
      const { countTasksByStatus } = await import('../repositories/task.repository');
      return await countTasksByStatus(projectId);
    }
  );
}

/**
 * Warm up cache for a project (preload frequently accessed data)
 */
export async function warmProjectCache(projectId: string): Promise<void> {
  // Preload task counts
  const { countTasksByStatus } = await import('../repositories/task.repository');
  const counts = await countTasksByStatus(projectId);
  await setCache(`project:${projectId}:counts`, counts, CACHE_TTL.TASK_COUNTS);

  // Preload recent tasks
  const tasks = await findTasksByProjectIdDb(projectId, { limit: 50, offset: 0 });
  await setCache(`project:${projectId}:tasks:${JSON.stringify({ limit: 50, offset: 0 })}`, tasks, CACHE_TTL.TASK_LIST);
}
