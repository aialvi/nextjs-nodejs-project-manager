/**
 * Socket.io middleware
 */

import type { Socket } from 'socket.io';
import { verifyToken } from '@project-manager/shared';
import { env } from '../config/env';

/**
 * Extended socket with user info
 */
export interface AuthenticatedSocket extends Socket {
  userId?: string;
  email?: string;
  role?: string;
}

/**
 * Authentication middleware for Socket.io
 * Validates JWT token from handshake auth
 */
export async function authenticateSocket(socket: AuthenticatedSocket, next: (err?: Error) => void) {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return next(new Error('Authentication required'));
    }

    // Verify token
    const payload = verifyToken(token, env.JWT_ACCESS_SECRET || process.env.JWT_ACCESS_SECRET || 'dev-secret');

    // Attach user info to socket
    socket.userId = payload.userId;
    socket.email = payload.email;
    socket.role = payload.role;

    next();
  } catch (error) {
    next(new Error('Invalid token'));
  }
}

/**
 * Project room middleware
 * Ensures user is a member before joining a project room
 */
export async function validateProjectRoom(socket: AuthenticatedSocket, projectId: string, next: (err?: Error) => void) {
  try {
    if (!socket.userId) {
      return next(new Error('Authentication required'));
    }

    // Verify user is a member of the project
    const response = await fetch(`${env.TASK_SERVICE_URL}/projects/${projectId}/members`, {
      headers: {
        'x-user-id': socket.userId,
        'x-user-email': socket.email || '',
        'x-user-role': socket.role || 'MEMBER',
      },
    });

    if (response.status === 403) {
      return next(new Error('Not a member of this project'));
    }

    if (response.status === 404) {
      return next(new Error('Project not found'));
    }

    next();
  } catch (error) {
    next(new Error('Failed to verify project membership'));
  }
}
