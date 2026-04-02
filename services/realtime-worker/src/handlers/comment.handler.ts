/**
 * Comment event handlers
 * Broadcasts comment-related events
 */

import type { Server as SocketIOServer } from 'socket.io';
import { getProjectRoom, getTaskRoom } from '../socket/rooms';
import { SocketEventType, CommentEventPayload } from '../socket/events';

/**
 * Handle comment creation event
 */
export async function handleCommentCreated(io: SocketIOServer, data: CommentEventPayload) {
  const { projectId, taskId, comment } = data;
  const projectRoom = getProjectRoom(projectId);
  const taskRoom = getTaskRoom(taskId);

  const payload = {
    commentId: comment.id,
    taskId,
    projectId,
    comment,
    timestamp: new Date().toISOString(),
  };

  io.to(projectRoom).emit(SocketEventType.COMMENT_CREATED, payload);
  io.to(taskRoom).emit(SocketEventType.COMMENT_CREATED, payload);
}

/**
 * Handle comment update event
 */
export async function handleCommentUpdated(io: SocketIOServer, data: CommentEventPayload) {
  const { projectId, taskId, comment } = data;
  const projectRoom = getProjectRoom(projectId);
  const taskRoom = getTaskRoom(taskId);

  const payload = {
    commentId: comment.id,
    taskId,
    projectId,
    comment,
    timestamp: new Date().toISOString(),
  };

  io.to(projectRoom).emit(SocketEventType.COMMENT_UPDATED, payload);
  io.to(taskRoom).emit(SocketEventType.COMMENT_UPDATED, payload);
}

/**
 * Handle comment deletion event
 */
export async function handleCommentDeleted(io: SocketIOServer, data: CommentEventPayload) {
  const { projectId, taskId, commentId } = data;
  const projectRoom = getProjectRoom(projectId);
  const taskRoom = getTaskRoom(taskId);

  const payload = {
    commentId,
    taskId,
    projectId,
    timestamp: new Date().toISOString(),
  };

  io.to(projectRoom).emit(SocketEventType.COMMENT_DELETED, payload);
  io.to(taskRoom).emit(SocketEventType.COMMENT_DELETED, payload);
}
