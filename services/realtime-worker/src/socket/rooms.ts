/**
 * Room management utilities
 */

export const RoomPrefix = {
  PROJECT: 'project:',
  TASK: 'task:',
  USER: 'user:',
} as const;

/**
 * Get project room name
 */
export function getProjectRoom(projectId: string): string {
  return `${RoomPrefix.PROJECT}${projectId}`;
}

/**
 * Get task room name
 */
export function getTaskRoom(taskId: string): string {
  return `${RoomPrefix.TASK}${taskId}`;
}

/**
 * Get user room name (for direct messages/presence)
 */
export function getUserRoom(userId: string): string {
  return `${RoomPrefix.USER}${userId}`;
}

/**
 * Parse project ID from room name
 */
export function parseProjectRoom(room: string): string | null {
  if (room.startsWith(RoomPrefix.PROJECT)) {
    return room.substring(RoomPrefix.PROJECT.length);
  }
  return null;
}

/**
 * Parse task ID from room name
 */
export function parseTaskRoom(room: string): string | null {
  if (room.startsWith(RoomPrefix.TASK)) {
    return room.substring(RoomPrefix.TASK.length);
  }
  return null;
}

/**
 * Get all room names for a project (project + tasks)
 */
export function getProjectRelatedRooms(projectId: string, taskIds: string[]): string[] {
  return [
    getProjectRoom(projectId),
    ...taskIds.map(getTaskRoom),
  ];
}
