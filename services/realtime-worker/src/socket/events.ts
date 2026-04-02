/**
 * Event types for realtime communication
 */

export enum SocketEventType {
  // Task events
  TASK_CREATED = 'task.created',
  TASK_UPDATED = 'task.updated',
  TASK_DELETED = 'task.deleted',
  TASK_ASSIGNED = 'task.assigned',
  TASK_STATUS_CHANGED = 'task.status_changed',
  TASK_MOVED = 'task.moved',

  // Project events
  PROJECT_UPDATED = 'project.updated',
  PROJECT_MEMBER_ADDED = 'project.member_added',
  PROJECT_MEMBER_REMOVED = 'project.member_removed',

  // Comment events
  COMMENT_CREATED = 'comment.created',
  COMMENT_UPDATED = 'comment.updated',
  COMMENT_DELETED = 'comment.deleted',

  // Presence events
  USER_ONLINE = 'user.online',
  USER_OFFLINE = 'user.offline',
  USER_TYPING = 'user.typing',

  // Error events
  ERROR = 'error',
}

export interface TaskEventPayload {
  type: SocketEventType;
  taskId: string;
  projectId: string;
  task?: any;
  changes?: Record<string, { from: unknown; to: unknown }>;
  userId?: string;
}

export interface ProjectEventPayload {
  type: SocketEventType;
  projectId: string;
  project?: any;
  userId?: string;
}

export interface CommentEventPayload {
  type: SocketEventType;
  commentId: string;
  taskId: string;
  projectId: string;
  comment?: any;
  userId?: string;
}

export interface PresenceEventPayload {
  type: SocketEventType;
  userId: string;
  userName?: string;
  projectId?: string;
  timestamp: string;
}
