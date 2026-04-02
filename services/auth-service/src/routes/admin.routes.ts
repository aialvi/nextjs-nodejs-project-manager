/**
 * Admin and project management routes
 */

import type { Router as ExpressRouter } from 'express';
import { Router } from 'express';
import {
  seedDatabaseController,
  updateUserRoleController,
  listUsersController,
  addProjectMemberController,
  updateProjectMemberController,
  removeProjectMemberController,
  getProjectMembersController,
  getUserProjectsController,
} from '../controllers/admin.controller';
import { authenticate, AuthenticatedRequest } from '../middleware/auth.middleware';
import { requireAdmin, requireProjectRole } from '../middleware/rbac.middleware';

const router: ExpressRouter = Router();

/**
 * Admin routes (require admin role)
 */

// POST /admin/seed - Run database seed
router.post('/seed', authenticate, requireAdmin, seedDatabaseController);

// PUT /admin/users/:userId/role - Update user role
router.put('/users/:userId/role', authenticate, requireAdmin, updateUserRoleController);

// GET /admin/users - List all users
router.get('/users', authenticate, requireAdmin, listUsersController);

/**
 * Project membership routes
 */

// POST /projects/:projectId/members - Add member to project
router.post('/projects/:projectId/members', authenticate, addProjectMemberController);

// PUT /projects/:projectId/members/:userId - Update member role
router.put('/projects/:projectId/members/:userId', authenticate, updateProjectMemberController);

// DELETE /projects/:projectId/members/:userId - Remove member
router.delete('/projects/:projectId/members/:userId', authenticate, removeProjectMemberController);

// GET /projects/:projectId/members - List project members
router.get('/projects/:projectId/members', authenticate, getProjectMembersController);

// GET /users/me/projects - Get current user's projects
router.get('/users/me/projects', authenticate, getUserProjectsController);

export { router as adminRoutes };
