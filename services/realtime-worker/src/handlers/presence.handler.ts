/**
 * Presence event handlers
 * Manages user online/offline status and typing indicators
 */

import type { Server as SocketIOServer, Socket } from 'socket.io';
import { getUserRoom, getProjectRoom } from '../socket/rooms';
import { SocketEventType, PresenceEventPayload } from '../socket/events';

// Track online users per project
const projectUsers = new Map<string, Set<string>>();

/**
 * Track user joining a project
 */
export function trackUserOnline(userId: string, userName: string, projectId: string) {
  if (!projectUsers.has(projectId)) {
    projectUsers.set(projectId, new Set());
  }
  projectUsers.get(projectId)!.add(userId);
}

/**
 * Track user leaving a project
 */
export function trackUserOffline(userId: string, projectId: string) {
  const users = projectUsers.get(projectId);
  if (users) {
    users.delete(userId);
    if (users.size === 0) {
      projectUsers.delete(projectId);
    }
  }
}

/**
 * Get online users for a project
 */
export function getOnlineUsers(projectId: string): Set<string> {
  return projectUsers.get(projectId) || new Set();
}

/**
 * Handle user online event
 */
export async function handleUserOnline(io: SocketIOServer, socket: Socket, data: PresenceEventPayload) {
  const { userId, userName, projectId } = data;

  if (!projectId) {
    return; // Cannot handle without a projectId
  }

  const room = getProjectRoom(projectId);

  trackUserOnline(userId, userName ?? '', projectId);

  socket.join(room);

  // Broadcast user online to project room (excluding sender)
  socket.to(room).emit(SocketEventType.USER_ONLINE, {
    userId,
    userName,
    projectId,
    timestamp: new Date().toISOString(),
  });

  // Send current online users to the new user
  socket.emit(SocketEventType.USER_ONLINE, {
    onlineUsers: Array.from(getOnlineUsers(projectId)),
    projectId,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Handle user offline event
 */
export async function handleUserOffline(io: SocketIOServer, socket: Socket, data: PresenceEventPayload) {
  const { userId, projectId } = data;

  if (!projectId) {
    return; // Cannot handle without a projectId
  }

  const room = getProjectRoom(projectId);

  trackUserOffline(userId, projectId);

  socket.leave(room);

  // Broadcast user offline to project room
  io.to(room).emit(SocketEventType.USER_OFFLINE, {
    userId,
    projectId,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Handle typing indicator
 */
export async function handleTyping(io: SocketIOServer, socket: Socket, data: { projectId: string; taskId?: string }) {
  const { userId } = socket as any;
  const { projectId, taskId } = data;
  const room = getProjectRoom(projectId);

  socket.to(room).emit(SocketEventType.USER_TYPING, {
    userId,
    projectId,
    taskId,
    timestamp: new Date().toISOString(),
  });
}
