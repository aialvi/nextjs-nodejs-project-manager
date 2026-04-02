/**
 * API Gateway routes
 */

import { Router, Request, Response } from 'express';
import { asyncHandler } from '../utils/errorHandler';
import { serviceProxies, checkServiceHealth } from '../proxy/serviceProxy';
import { env } from '../config/env';
import { authenticate, optionalAuthenticate } from '../middleware/authProxy';
import { authRateLimit, apiRateLimit, userRateLimit } from '../middleware/rateLimiter';

const router: Router = Router();

/**
 * GET /health - Gateway health check with service status
 */
router.get('/health', asyncHandler(async (req: Request, res: Response) => {

  const checks = await Promise.allSettled([
    checkServiceHealth(env.AUTH_SERVICE_URL),
    checkServiceHealth(env.TASK_SERVICE_URL),
    checkServiceHealth(env.AI_SERVICE_URL),
  ]);

  res.status(200).json({
    status: 'healthy',
    service: 'api-gateway',
    timestamp: new Date().toISOString(),
    services: {
      auth: checks[0].status === 'fulfilled' ? checks[0].value : false,
      tasks: checks[1].status === 'fulfilled' ? checks[1].value : false,
      ai: checks[2].status === 'fulfilled' ? checks[2].value : false,
    },
  });
}));

/**
 * Auth routes (public endpoints with strict rate limiting)
 * POST /api/auth/register
 * POST /api/auth/login
 * POST /api/auth/refresh
 */
router.post('/api/auth/register', authRateLimit, serviceProxies.auth);
router.post('/api/auth/login', authRateLimit, serviceProxies.auth);
router.post('/api/auth/refresh', authRateLimit, serviceProxies.auth);

/**
 * Auth routes (protected endpoints)
 * POST /api/auth/logout
 * POST /api/auth/logout-all
 * GET /api/auth/me
 */
router.post('/api/auth/logout', authenticate, serviceProxies.auth);
router.post('/api/auth/logout-all', authenticate, serviceProxies.auth);
router.get('/api/auth/me', authenticate, serviceProxies.auth);

/**
 * Admin routes (require admin role)
 * POST /api/admin/seed
 * PUT /api/admin/users/:userId/role
 * GET /api/admin/users
 */
router.post('/api/admin/seed', authenticate, serviceProxies.auth);
router.put('/api/admin/users/:userId/role', authenticate, serviceProxies.auth);
router.get('/api/admin/users', authenticate, serviceProxies.auth);

/**
 * Project management routes (authenticated)
 * POST /api/projects/:projectId/members
 * PUT /api/projects/:projectId/members/:userId
 * DELETE /api/projects/:projectId/members/:userId
 * GET /api/projects/:projectId/members
 * GET /api/users/me/projects
 */
router.post('/api/projects/:projectId/members', authenticate, serviceProxies.auth);
router.put('/api/projects/:projectId/members/:userId', authenticate, serviceProxies.auth);
router.delete('/api/projects/:projectId/members/:userId', authenticate, serviceProxies.auth);
router.get('/api/projects/:projectId/members', authenticate, serviceProxies.auth);
router.get('/api/users/me/projects', authenticate, serviceProxies.auth);

/**
 * Task routes (authenticated)
 * GET /api/tasks - List tasks
 * POST /api/tasks - Create task
 * GET /api/tasks/:id - Get task
 * PUT /api/tasks/:id - Update task
 * DELETE /api/tasks/:id - Delete task
 * PATCH /api/tasks/:id/status - Update status
 */
router.get('/api/tasks', authenticate, apiRateLimit, serviceProxies.tasks);
router.post('/api/tasks', authenticate, userRateLimit(50), serviceProxies.tasks);
router.get('/api/tasks/:id', authenticate, apiRateLimit, serviceProxies.tasks);
router.put('/api/tasks/:id', authenticate, userRateLimit(50), serviceProxies.tasks);
router.delete('/api/tasks/:id', authenticate, userRateLimit(20), serviceProxies.tasks);
router.patch('/api/tasks/:id/status', authenticate, userRateLimit(50), serviceProxies.tasks);

/**
 * Project routes (authenticated)
 * GET /api/projects - List projects
 * POST /api/projects - Create project
 * GET /api/projects/:id - Get project
 * PUT /api/projects/:id - Update project
 * DELETE /api/projects/:id - Delete project
 */
router.get('/api/projects', authenticate, apiRateLimit, serviceProxies.tasks);
router.post('/api/projects', authenticate, userRateLimit(20), serviceProxies.tasks);
router.get('/api/projects/:id', authenticate, apiRateLimit, serviceProxies.tasks);
router.put('/api/projects/:id', authenticate, userRateLimit(20), serviceProxies.tasks);
router.delete('/api/projects/:id', authenticate, userRateLimit(10), serviceProxies.tasks);

/**
 * AI routes (authenticated)
 * POST /api/ai/generate-description - Generate task description
 * POST /api/ai/suggest-subtasks - Suggest subtasks for a task
 */
router.post('/api/ai/generate-description', authenticate, userRateLimit(10), serviceProxies.ai);
router.post('/api/ai/suggest-subtasks', authenticate, userRateLimit(10), serviceProxies.ai);

/**
 * Metrics endpoint (for Prometheus scraping)
 */
router.get('/metrics', asyncHandler(async (req: Request, res: Response) => {
  // TODO: Implement actual metrics collection
  res.set('Content-Type', 'text/plain');
  res.send('# Metrics endpoint - to be implemented\n');
}));

export { router };
