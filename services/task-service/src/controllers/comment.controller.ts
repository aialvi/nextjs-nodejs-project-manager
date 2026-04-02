/**
 * Comment controllers
 */

import type { Response } from 'express';
import { asyncHandler } from '../utils/errorHandler';
import type { AuthenticatedRequest } from '../middleware/auth.middleware';
import * as commentService from '../services/comment.service';
import { createCommentSchema, updateCommentSchema } from '../validators/task.validators';

/**
 * GET /tasks/:taskId/comments - Get comments for a task
 */
export const getCommentsController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const limit = req.query.limit ? Number(req.query.limit) : 50;
  const offset = req.query.offset ? Number(req.query.offset) : 0;

  const result = await commentService.getComments(req.params.taskId, req.user.userId, { limit, offset });

  res.status(200).json({
    success: true,
    data: result.comments,
    meta: {
      total: result.total,
      limit,
      offset,
    },
  });
});

/**
 * GET /comments/:id - Get comment by ID
 */
export const getCommentController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const comment = await commentService.getComment(req.params.id, req.user.userId);

  res.status(200).json({
    success: true,
    data: comment,
  });
});

/**
 * POST /tasks/:taskId/comments - Create a comment
 */
export const createCommentController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const input = createCommentSchema.parse({ ...req.body, taskId: req.params.taskId });
  const comment = await commentService.createComment(input, req.user.userId);

  res.status(201).json({
    success: true,
    data: comment,
  });
});

/**
 * PUT /comments/:id - Update a comment
 */
export const updateCommentController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const input = updateCommentSchema.parse(req.body);
  const comment = await commentService.updateComment(req.params.id, input, req.user.userId);

  res.status(200).json({
    success: true,
    data: comment,
  });
});

/**
 * DELETE /comments/:id - Delete a comment
 */
export const deleteCommentController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  await commentService.deleteComment(req.params.id, req.user.userId);

  res.status(200).json({
    success: true,
    message: 'Comment deleted successfully',
  });
});
