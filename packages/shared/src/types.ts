/**
 * Shared type definitions across all microservices
 */

// User roles for RBAC
export enum UserRole {
  ADMIN = 'admin',
  MEMBER = 'member',
  VIEWER = 'viewer'
}

// Task status and priority
export enum TaskStatus {
  BACKLOG = 'backlog',
  TODO = 'todo',
  IN_PROGRESS = 'in_progress',
  DONE = 'done',
  CANCELLED = 'cancelled'
}

export enum TaskPriority {
  URGENT = 'urgent',
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
  NO_PRIORITY = 'no_priority'
}

// Project roles
export enum ProjectRole {
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
  MEMBER = 'MEMBER',
  VIEWER = 'VIEWER'
}

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
  tokenId?: string;
  iat?: number;
  exp?: number;
}

// Token pair response
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

// Auth response
export interface AuthResponse extends TokenPair {
  user: {
    id: string;
    email: string;
    name: string;
    role: UserRole;
  };
}

// API error response
export interface ApiErrorResponse {
  error: string;
  message: string;
  details?: unknown;
  requestId?: string;
}

// Redis event types for pub/sub
export enum RedisEventType {
  TASK_CREATED = 'task.created',
  TASK_UPDATED = 'task.updated',
  TASK_ASSIGNED = 'task.assigned',
  TASK_COMPLETED = 'task.completed',
  PROJECT_UPDATED = 'project.updated',
  USER_JOINED_PROJECT = 'project.user_joined',
  USER_LEFT_PROJECT = 'project.user_left'
}

export interface RedisEvent {
  type: RedisEventType;
  data: unknown;
  timestamp: string;
  version: number;
}

// Project member structure
export interface ProjectMember {
  userId: string;
  projectId: string;
  role: 'owner' | 'admin' | 'member' | 'viewer';
  joinedAt: Date;
}

// Base entity with timestamps
export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

// Audit log entry
export interface AuditLogEntry {
  id: string;
  entityType: 'user' | 'project' | 'task' | 'comment';
  entityId: string;
  action: 'create' | 'update' | 'delete' | 'assign' | 'complete';
  userId: string;
  projectId?: string;
  changes?: Record<string, { from: unknown; to: unknown }>;
  timestamp: Date;
}
