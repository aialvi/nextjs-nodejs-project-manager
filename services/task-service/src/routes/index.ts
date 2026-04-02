/**
 * Task service routes
 */

import { Router, type Router as ExpressRouter } from 'express';
import * as taskControllers from '../controllers/task.controller';
import * as projectControllers from '../controllers/project.controller';
import * as labelControllers from '../controllers/label.controller';
import * as commentControllers from '../controllers/comment.controller';
import { authenticate } from '../middleware/auth.middleware';

const router: ExpressRouter = Router();

/**
 * Health check
 */
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'task-service',
    timestamp: new Date().toISOString(),
  });
});

/**
 * Apply authentication middleware to all routes
 */
router.use(authenticate);

/**
 * Task routes
 */
router.get('/tasks', taskControllers.getTasksController);
router.get('/tasks/:id', taskControllers.getTaskController);
router.post('/tasks', taskControllers.createTaskController);
router.put('/tasks/:id', taskControllers.updateTaskController);
router.patch('/tasks/:id/status', taskControllers.updateTaskStatusController);
router.post('/tasks/reorder', taskControllers.reorderTasksController);
router.delete('/tasks/:id', taskControllers.deleteTaskController);

/**
 * Task counts (for project dashboards)
 */
router.get('/projects/:id/counts', taskControllers.getTaskCountsController);

/**
 * Project routes
 */
router.get('/projects', projectControllers.getProjectsController);
router.get('/projects/:id', projectControllers.getProjectController);
router.post('/projects', projectControllers.createProjectController);
router.put('/projects/:id', projectControllers.updateProjectController);
router.delete('/projects/:id', projectControllers.deleteProjectController);

/**
 * Project member routes
 */
router.post('/projects/:projectId/members', projectControllers.addMemberController);
router.put('/projects/:projectId/members/:userId', projectControllers.updateMemberRoleController);
router.delete('/projects/:projectId/members/:userId', projectControllers.removeMemberController);
router.get('/projects/:projectId/members', projectControllers.getMembersController);

/**
 * Label routes
 */
router.get('/labels', labelControllers.getLabelsController);
router.get('/labels/:id', labelControllers.getLabelController);
router.post('/labels', labelControllers.createLabelController);
router.put('/labels/:id', labelControllers.updateLabelController);
router.delete('/labels/:id', labelControllers.deleteLabelController);

/**
 * Task label routes
 */
router.post('/tasks/:taskId/labels/:labelId', labelControllers.addLabelToTaskController);
router.delete('/tasks/:taskId/labels/:labelId', labelControllers.removeLabelFromTaskController);
router.put('/tasks/:taskId/labels', labelControllers.setTaskLabelsController);

/**
 * Comment routes
 */
router.get('/tasks/:taskId/comments', commentControllers.getCommentsController);
router.get('/comments/:id', commentControllers.getCommentController);
router.post('/tasks/:taskId/comments', commentControllers.createCommentController);
router.put('/comments/:id', commentControllers.updateCommentController);
router.delete('/comments/:id', commentControllers.deleteCommentController);

export { router };
