/**
 * Label controllers
 */

import type { Response } from 'express';
import { asyncHandler } from '../utils/errorHandler';
import type { AuthenticatedRequest } from '../middleware/auth.middleware';
import * as labelService from '../services/label.service';
import { createLabelSchema, updateLabelSchema } from '../validators/task.validators';

/**
 * GET /labels - Get labels by project
 */
export const getLabelsController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const projectId = req.query.projectId as string;
  const labels = await labelService.getLabels(projectId, req.user.userId);

  res.status(200).json({
    success: true,
    data: labels,
  });
});

/**
 * GET /labels/:id - Get label by ID
 */
export const getLabelController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const { findLabelById } = await import('../repositories/label.repository');
  const label = await findLabelById(req.params.id);

  if (!label) {
    return res.status(404).json({
      success: false,
      error: 'Label not found',
    });
  }

  // Verify access
  const { isProjectMember } = await import('../repositories/project.repository');
  const hasAccess = await isProjectMember(req.user.userId, label.projectId);
  if (!hasAccess) {
    return res.status(403).json({
      success: false,
      error: 'Not a member of this project',
    });
  }

  res.status(200).json({
    success: true,
    data: label,
  });
});

/**
 * POST /labels - Create a new label
 */
export const createLabelController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const input = createLabelSchema.parse(req.body);
  const label = await labelService.createLabel(input, req.user.userId);

  res.status(201).json({
    success: true,
    data: label,
  });
});

/**
 * PUT /labels/:id - Update a label
 */
export const updateLabelController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const input = updateLabelSchema.parse(req.body);
  const label = await labelService.updateLabel(req.params.id, input, req.user.userId);

  res.status(200).json({
    success: true,
    data: label,
  });
});

/**
 * DELETE /labels/:id - Delete a label
 */
export const deleteLabelController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  await labelService.deleteLabel(req.params.id, req.user.userId);

  res.status(200).json({
    success: true,
    message: 'Label deleted successfully',
  });
});

/**
 * POST /tasks/:taskId/labels/:labelId - Add label to task
 */
export const addLabelToTaskController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  await labelService.addLabelToTask(req.params.taskId, req.params.labelId, req.user.userId);

  res.status(200).json({
    success: true,
    message: 'Label added to task',
  });
});

/**
 * DELETE /tasks/:taskId/labels/:labelId - Remove label from task
 */
export const removeLabelFromTaskController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  await labelService.removeLabelFromTask(req.params.taskId, req.params.labelId, req.user.userId);

  res.status(200).json({
    success: true,
    message: 'Label removed from task',
  });
});

/**
 * PUT /tasks/:taskId/labels - Set task labels
 */
export const setTaskLabelsController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new Error('Authentication required');
  }

  const { labelIds } = req.body;
  if (!Array.isArray(labelIds)) {
    return res.status(400).json({
      success: false,
      error: 'labelIds must be an array',
    });
  }

  await labelService.setTaskLabels(req.params.taskId, labelIds, req.user.userId);

  res.status(200).json({
    success: true,
    message: 'Task labels updated',
  });
});
