/**
 * Task event handlers
 * Broadcasts task-related events to project rooms
 */

import type { Server as SocketIOServer, Socket } from 'socket.io';
import { getProjectRoom, getTaskRoom } from '../socket/rooms';
import { SocketEventType, TaskEventPayload } from '../socket/events';

/**
 * Handle task creation event
 */
export async function handleTaskCreated(io: SocketIOServer, data: TaskEventPayload) {
  const { projectId, task } = data;
  const room = getProjectRoom(projectId);

  io.to(room).emit(SocketEventType.TASK_CREATED, {
    taskId: task.id,
    projectId,
    task,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Handle task update event
 */
export async function handleTaskUpdated(io: SocketIOServer, data: TaskEventPayload) {
  const { projectId, taskId, task, changes } = data;
  const projectRoom = getProjectRoom(projectId);
  const taskRoom = getTaskRoom(taskId);

  const payload = {
    taskId,
    projectId,
    task,
    changes,
    timestamp: new Date().toISOString(),
  };

  io.to(projectRoom).emit(SocketEventType.TASK_UPDATED, payload);
  io.to(taskRoom).emit(SocketEventType.TASK_UPDATED, payload);
}

/**
 * Handle task deletion event
 */
export async function handleTaskDeleted(io: SocketIOServer, data: TaskEventPayload) {
  const { projectId, taskId } = data;
  const projectRoom = getProjectRoom(projectId);
  const taskRoom = getTaskRoom(taskId);

  io.to(projectRoom).emit(SocketEventType.TASK_DELETED, {
    taskId,
    projectId,
    timestamp: new Date().toISOString(),
  });

  // Remove task room
  const sockets = await io.in(taskRoom).fetchSockets();
  sockets.forEach((socket) => {
    socket.leave(taskRoom);
  });
}

/**
 * Handle task assignment event
 */
export async function handleTaskAssigned(io: SocketIOServer, data: TaskEventPayload) {
  const { projectId, taskId, task, userId: assigneeId } = data;
  const projectRoom = getProjectRoom(projectId);
  const taskRoom = getTaskRoom(taskId);

  io.to(projectRoom).emit(SocketEventType.TASK_ASSIGNED, {
    taskId,
    projectId,
    task,
    assignedTo: assigneeId,
    timestamp: new Date().toISOString(),
  });

  // Also notify the assignee specifically
  if (assigneeId) {
    const userRoom = `user:${assigneeId}`;
    io.to(userRoom).emit(SocketEventType.TASK_ASSIGNED, {
      taskId,
      projectId,
      task,
      timestamp: new Date().toISOString(),
    });
  }
}

/**
 * Handle task status change event
 */
export async function handleTaskStatusChanged(io: SocketIOServer, data: TaskEventPayload) {
  const { projectId, taskId, task } = data;
  const projectRoom = getProjectRoom(projectId);
  const taskRoom = getTaskRoom(taskId);

  const payload = {
    taskId,
    projectId,
    task,
    timestamp: new Date().toISOString(),
  };

  io.to(projectRoom).emit(SocketEventType.TASK_STATUS_CHANGED, payload);
  io.to(taskRoom).emit(SocketEventType.TASK_STATUS_CHANGED, payload);
}

/**
 * Handle task move/reorder event
 */
export async function handleTaskMoved(io: SocketIOServer, data: TaskEventPayload) {
  const { projectId, task } = data;
  const room = getProjectRoom(projectId);

  io.to(room).emit(SocketEventType.TASK_MOVED, {
    taskId: task.id,
    projectId,
    task,
    timestamp: new Date().toISOString(),
  });
}
