/**
 * Task repository - Database operations for tasks
 */

import { PrismaClient, Task, Prisma } from '@prisma/client';

// Prisma client singleton
let prisma: PrismaClient | null = null;
export function getPrisma(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient();
  }
  return prisma;
}

/**
 * Task with relations
 */
export type TaskWithRelations = Prisma.TaskGetPayload<{
  include: {
    assignee: { select: { id: true; name: true; email: true } };
    labels: { include: { label: true } };
    parent: { select: { id: true; title: true } };
    subtasks: { select: { id: true; title: true; status: true } };
    _count: { select: { comments: true; subtasks: true } };
  };
}>;

/**
 * Find task by ID with relations
 */
export async function findTaskById(id: string): Promise<TaskWithRelations | null> {
  return await getPrisma().task.findUnique({
    where: { id },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      labels: { include: { label: true } },
      parent: { select: { id: true, title: true } },
      subtasks: { select: { id: true, title: true, status: true } },
      _count: { select: { comments: true, subtasks: true } },
    },
  });
}

/**
 * Find tasks by project ID
 */
export async function findTasksByProjectId(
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
  const { status, assigneeId, parentId, search, limit = 50, offset = 0 } = options;

  const where: Prisma.TaskWhereInput = { projectId };

  if (status) {
    where.status = status as any;
  }

  if (assigneeId) {
    where.assigneeId = assigneeId;
  }

  if (parentId !== undefined) {
    where.parentId = parentId === null ? null : parentId;
  }

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [tasks, total] = await Promise.all([
    getPrisma().task.findMany({
      where,
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        labels: { include: { label: true } },
        parent: { select: { id: true, title: true } },
        subtasks: { select: { id: true, title: true, status: true } },
        _count: { select: { comments: true, subtasks: true } },
      },
      orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
      take: limit,
      skip: offset,
    }),
    getPrisma().task.count({ where }),
  ]);

  return { tasks, total };
}

/**
 * Create a new task
 */
export async function createTask(
  data: Prisma.TaskCreateInput
): Promise<TaskWithRelations> {
  return await getPrisma().task.create({
    data,
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      labels: { include: { label: true } },
      parent: { select: { id: true, title: true } },
      subtasks: { select: { id: true, title: true, status: true } },
      _count: { select: { comments: true, subtasks: true } },
    },
  });
}

/**
 * Update a task
 */
export async function updateTask(
  id: string,
  data: Prisma.TaskUpdateInput
): Promise<TaskWithRelations> {
  return await getPrisma().task.update({
    where: { id },
    data,
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      labels: { include: { label: true } },
      parent: { select: { id: true, title: true } },
      subtasks: { select: { id: true, title: true, status: true } },
      _count: { select: { comments: true, subtasks: true } },
    },
  });
}

/**
 * Delete a task
 */
export async function deleteTask(id: string): Promise<void> {
  await getPrisma().task.delete({
    where: { id },
  });
}

/**
 * Reorder tasks in a project
 */
export async function reorderTasks(updates: Array<{ id: string; position: number }>): Promise<void> {
  await getPrisma().$transaction(
    updates.map((update) =>
      getPrisma().task.update({
        where: { id: update.id },
        data: { position: update.position },
      })
    )
  );
}

/**
 * Count tasks by status for a project
 */
export async function countTasksByStatus(projectId: string): Promise<Record<string, number>> {
  const results = await getPrisma().task.groupBy({
    by: ['status'],
    where: { projectId, parentId: null },
    _count: true,
  });

  return results.reduce((acc, result) => {
    acc[result.status] = result._count;
    return acc;
  }, {} as Record<string, number>);
}

// Graceful shutdown
process.on('beforeExit', async () => {
  if (prisma) {
    await prisma.$disconnect();
  }
});
