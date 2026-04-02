/**
 * Validation schemas for task-service
 */

import { z } from 'zod';
import { TaskStatus, TaskPriority, ProjectRole } from '@project-manager/shared';

/**
 * Create project schema
 */
export const createProjectSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(1000).optional(),
});

/**
 * Update project schema
 */
export const updateProjectSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(1000).optional(),
});

/**
 * Create task schema
 */
export const createTaskSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  assigneeId: z.string().uuid().optional(),
  dueDate: z.string().datetime().optional(),
  position: z.number().optional(),
  parentId: z.string().uuid().optional(),
  labelIds: z.array(z.string().uuid()).optional(),
});

/**
 * Update task schema
 */
export const updateTaskSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  position: z.number().optional(),
  parentId: z.string().uuid().nullable().optional(),
});

/**
 * Update task status schema
 */
export const updateTaskStatusSchema = z.object({
  status: z.nativeEnum(TaskStatus),
});

/**
 * Reorder tasks schema
 */
export const reorderTasksSchema = z.object({
  tasks: z.array(z.object({
    id: z.string().uuid(),
    position: z.number(),
  })),
});

/**
 * Create label schema
 */
export const createLabelSchema = z.object({
  projectId: z.string().uuid(),
  name: z.string().min(1).max(50),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

/**
 * Update label schema
 */
export const updateLabelSchema = z.object({
  name: z.string().min(1).max(50).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

/**
 * Create comment schema
 */
export const createCommentSchema = z.object({
  taskId: z.string().uuid(),
  content: z.string().min(1).max(5000),
});

/**
 * Update comment schema
 */
export const updateCommentSchema = z.object({
  content: z.string().min(1).max(5000),
});

/**
 * Add member to project schema
 */
export const addMemberSchema = z.object({
  userId: z.string().uuid(),
  role: z.nativeEnum(ProjectRole).optional(),
});

/**
 * Update member role schema
 */
export const updateMemberRoleSchema = z.object({
  role: z.nativeEnum(ProjectRole),
});

/**
 * Query parameters schema
 */
export const taskQuerySchema = z.object({
  projectId: z.string().uuid().optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  assigneeId: z.string().uuid().optional(),
  parentId: z.string().uuid().optional(),
  search: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).default(50),
  offset: z.coerce.number().int().nonnegative().default(0),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type UpdateTaskStatusInput = z.infer<typeof updateTaskStatusSchema>;
export type ReorderTasksInput = z.infer<typeof reorderTasksSchema>;
export type CreateLabelInput = z.infer<typeof createLabelSchema>;
export type UpdateLabelInput = z.infer<typeof updateLabelSchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type UpdateCommentInput = z.infer<typeof updateCommentSchema>;
export type AddMemberInput = z.infer<typeof addMemberSchema>;
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
export type TaskQueryInput = z.infer<typeof taskQuerySchema>;
