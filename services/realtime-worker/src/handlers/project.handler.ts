/**
 * Project event handlers
 * Broadcasts project-related events
 */

import type { Server as SocketIOServer } from 'socket.io';
import { getProjectRoom } from '../socket/rooms';
import { SocketEventType, ProjectEventPayload } from '../socket/events';

/**
 * Handle project update event
 */
export async function handleProjectUpdated(io: SocketIOServer, data: ProjectEventPayload) {
  const { projectId, project } = data;
  const room = getProjectRoom(projectId);

  io.to(room).emit(SocketEventType.PROJECT_UPDATED, {
    projectId,
    project,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Handle project member added event
 */
export async function handleProjectMemberAdded(io: SocketIOServer, data: ProjectEventPayload) {
  const { projectId, userId } = data;
  const room = getProjectRoom(projectId);

  io.to(room).emit(SocketEventType.PROJECT_MEMBER_ADDED, {
    projectId,
    userId,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Handle project member removed event
 */
export async function handleProjectMemberRemoved(io: SocketIOServer, data: ProjectEventPayload) {
  const { projectId, userId } = data;
  const room = getProjectRoom(projectId);

  io.to(room).emit(SocketEventType.PROJECT_MEMBER_REMOVED, {
    projectId,
    userId,
    timestamp: new Date().toISOString(),
  });

  // Remove user from project room
  const sockets = await io.in(room).fetchSockets();
  for (const socket of sockets) {
    if ((socket as any).userId === userId) {
      socket.leave(room);
    }
  }
}
