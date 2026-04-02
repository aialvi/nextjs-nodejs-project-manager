/**
 * Authentication routes
 */

import type { Router as ExpressRouter } from 'express';
import { Router } from 'express';
import {
  registerController,
  loginController,
  refreshController,
  logoutController,
  logoutAllController,
  meController,
} from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';

const router: ExpressRouter = Router();

/**
 * POST /auth/register
 * Register a new user
 */
router.post('/register', registerController);

/**
 * POST /auth/login
 * Login a user
 */
router.post('/login', loginController);

/**
 * POST /auth/refresh
 * Refresh access token
 */
router.post('/refresh', refreshController);

/**
 * POST /auth/logout
 * Logout user (requires authentication)
 */
router.post('/logout', authenticate, logoutController);

/**
 * POST /auth/logout-all
 * Logout from all devices (requires authentication)
 */
router.post('/logout-all', authenticate, logoutAllController);

/**
 * GET /auth/me
 * Get current user info (requires authentication)
 */
router.get('/me', authenticate, meController);

export { router as authRoutes };
