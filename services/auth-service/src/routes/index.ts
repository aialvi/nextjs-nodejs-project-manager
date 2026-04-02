/**
 * Routes index
 */

import { Router } from 'express';
import { authRoutes } from './auth.routes';
import { adminRoutes } from './admin.routes';

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'auth-service',
    timestamp: new Date().toISOString(),
  });
});

// Auth routes
router.use('/auth', authRoutes);

// Admin and project management routes
router.use('/admin', adminRoutes);

// Project routes (non-admin)
router.use('/projects', adminRoutes);
router.use('/users', adminRoutes);

export { router };
