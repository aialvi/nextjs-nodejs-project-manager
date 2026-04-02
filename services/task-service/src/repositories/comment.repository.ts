/**
 * Comment repository - Database operations for comments
 */

import { PrismaClient, Comment, Prisma } from '@prisma/client';
import { getPrisma } from './task.repository';

/**
 * Comment with user info
 */
export type CommentWithUser = Prisma.CommentGetPayload<{
  include: {
    user: { select: { id: true; name: true; email: true } };
  };
}>;

/**
 * Find comments by task ID
 */
export async function findCommentsByTaskId(
  taskId: string,
  options: { limit?: number; offset?: number } = {}
): Promise<{ comments: CommentWithUser[]; total: number }> {
  const { limit = 50, offset = 0 } = options;

  const [comments, total] = await Promise.all([
    getPrisma().comment.findMany({
      where: { taskId },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'asc' },
      take: limit,
      skip: offset,
    }),
    getPrisma().comment.count({ where: { taskId } }),
  ]);

  return { comments, total };
}

/**
 * Find comment by ID
 */
export async function findCommentById(id: string): Promise<CommentWithUser | null> {
  return await getPrisma().comment.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  });
}

/**
 * Create a comment
 */
export async function createComment(
  data: Prisma.CommentCreateInput
): Promise<CommentWithUser> {
  return await getPrisma().comment.create({
    data,
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  });
}

/**
 * Update a comment
 */
export async function updateComment(
  id: string,
  data: Prisma.CommentUpdateInput
): Promise<CommentWithUser> {
  return await getPrisma().comment.update({
    where: { id },
    data,
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  });
}

/**
 * Delete a comment
 */
export async function deleteComment(id: string): Promise<void> {
  await getPrisma().comment.delete({
    where: { id },
  });
}
