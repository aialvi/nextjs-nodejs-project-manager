/**
 * Socket.io server setup and configuration
 */

import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import { env } from '../config/env';
import { authenticateSocket, AuthenticatedSocket, validateProjectRoom } from '../middleware/socket.middleware';
import { getProjectRoom, getTaskRoom } from '../socket/rooms';
import * as taskHandlers from '../handlers/task.handler';
import * as projectHandlers from '../handlers/project.handler';
import * as commentHandlers from '../handlers/comment.handler';
import * as presenceHandlers from '../handlers/presence.handler';
import { SocketEventType } from '../socket/events';

let io: SocketIOServer | null = null;

/**
 * Create and configure Socket.io server
 */
export function createIOServer(): SocketIOServer {
  const httpServer = createServer();

  // Create Redis adapter for multi-instance scaling
  const pubClient = new Redis({
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    password: env.REDIS_PASSWORD || undefined,
  });

  const subClient = pubClient.duplicate();

  const adapter = createAdapter(pubClient, subClient);

  // Create Socket.io server
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.ALLOWED_ORIGINS.split(','),
      credentials: true,
    },
    adapter,
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Authentication middleware
  io.use(async (socket: any, next) => {
    authenticateSocket(socket, next);
  });

  // Connection handler
  io.on('connection', (socket: AuthenticatedSocket) => {
    const userId = socket.userId || '';
    const email = socket.email || '';
    const role = socket.role || '';

    console.log(`[Realtime Worker] User connected: ${userId} (${email})`);

    // Join user's personal room
    socket.join(`user:${userId}`);

    // Send confirmation to client
    socket.emit('connected', {
      userId,
      timestamp: new Date().toISOString(),
    });

    // Handle project room join
    socket.on('join_project', async (data: { projectId: string }) => {
      const { projectId } = data;

      try {
        await validateProjectRoom(socket, projectId, (err?: Error) => {
          if (err) {
            socket.emit('error', { message: err.message, event: 'join_project' });
            return;
          }

          const room = getProjectRoom(projectId);
          socket.join(room);

          if (io) {
            presenceHandlers.handleUserOnline(io, socket, {
              type: SocketEventType.USER_ONLINE,
              userId,
              userName: email ?? '',
              projectId,
              timestamp: new Date().toISOString(),
            });
          }

          socket.emit('joined_project', { projectId, timestamp: new Date().toISOString() });
        });
      } catch (error: any) {
        socket.emit('error', { message: error.message, event: 'join_project' });
      }
    });

    // Handle project room leave
    socket.on('leave_project', async (data: { projectId: string }) => {
      const { projectId } = data;
      const room = getProjectRoom(projectId);

      if (io) {
        presenceHandlers.handleUserOffline(io, socket, {
          type: SocketEventType.USER_OFFLINE,
          userId,
          projectId,
          timestamp: new Date().toISOString(),
        });
      }

      socket.leave(room);
      socket.emit('left_project', { projectId, timestamp: new Date().toISOString() });
    });

    // Handle joining a specific task room for focused updates
    socket.on('join_task', async (data: { taskId: string; projectId: string }) => {
      const { taskId, projectId } = data;

      // Verify user is in the project
      const isInProject = socket.rooms.has(getProjectRoom(projectId));
      if (isInProject) {
        const taskRoom = getTaskRoom(taskId);
        socket.join(taskRoom);
        socket.emit('joined_task', { taskId, timestamp: new Date().toISOString() });
      } else {
        socket.emit('error', { message: 'Must join project first', event: 'join_task' });
      }
    });

    // Handle leaving a task room
    socket.on('leave_task', (data: { taskId: string }) => {
      const { taskId } = data;
      const taskRoom = getTaskRoom(taskId);
      socket.leave(taskRoom);
      socket.emit('left_task', { taskId, timestamp: new Date().toISOString() });
    });

    // Handle typing indicator
    socket.on('typing', async (data: { projectId: string; taskId?: string }) => {
      if (io) {
        await presenceHandlers.handleTyping(io, socket, data);
      }
    });

    // Handle disconnect
    socket.on('disconnecting', () => {
      console.log(`[Realtime Worker] User disconnecting: ${userId}`);
    });

    socket.on('disconnect', () => {
      console.log(`[Realtime Worker] User disconnected: ${userId}`);

      // Leave all project rooms
      const rooms = Array.from(socket.rooms);
      for (const room of rooms) {
        if (room.startsWith('project:') && io) {
          presenceHandlers.handleUserOffline(io, socket, {
            type: SocketEventType.USER_OFFLINE,
            userId,
            projectId: room.replace('project:', ''),
            timestamp: new Date().toISOString(),
          });
        }
      }
    });
  });

  return io;
}

/**
 * Get the Socket.io server instance
 */
export function getIOServer(): SocketIOServer | null {
  return io;
}

/**
 * Broadcast an event from external sources (e.g., from task-service)
 */
export async function broadcastEvent(eventType: SocketEventType, data: unknown): Promise<void> {
  if (!io) {
    console.warn('[Realtime Worker] Socket.io not initialized');
    return;
  }

  switch (eventType) {
    case SocketEventType.TASK_CREATED:
      await taskHandlers.handleTaskCreated(io, data as any);
      break;
    case SocketEventType.TASK_UPDATED:
      await taskHandlers.handleTaskUpdated(io, data as any);
      break;
    case SocketEventType.TASK_DELETED:
      await taskHandlers.handleTaskDeleted(io, data as any);
      break;
    case SocketEventType.TASK_ASSIGNED:
      await taskHandlers.handleTaskAssigned(io, data as any);
      break;
    case SocketEventType.TASK_STATUS_CHANGED:
      await taskHandlers.handleTaskStatusChanged(io, data as any);
      break;
    case SocketEventType.TASK_MOVED:
      await taskHandlers.handleTaskMoved(io, data as any);
      break;
    case SocketEventType.PROJECT_UPDATED:
      await projectHandlers.handleProjectUpdated(io, data as any);
      break;
    case SocketEventType.PROJECT_MEMBER_ADDED:
      await projectHandlers.handleProjectMemberAdded(io, data as any);
      break;
    case SocketEventType.PROJECT_MEMBER_REMOVED:
      await projectHandlers.handleProjectMemberRemoved(io, data as any);
      break;
    case SocketEventType.COMMENT_CREATED:
      await commentHandlers.handleCommentCreated(io, data as any);
      break;
    case SocketEventType.COMMENT_UPDATED:
      await commentHandlers.handleCommentUpdated(io, data as any);
      break;
    case SocketEventType.COMMENT_DELETED:
      await commentHandlers.handleCommentDeleted(io, data as any);
      break;
    default:
      console.warn(`[Realtime Worker] Unknown event type: ${eventType}`);
  }
}

/**
 * Get HTTP server for Socket.io attachment
 */
export function getHttpServer() {
  if (io) {
    return io.httpServer;
  }
  return null;
}
