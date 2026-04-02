/**
 * Audit event types and interfaces
 */

export type AuditAction =
  | "task.created"
  | "task.updated"
  | "task.deleted"
  | "task.assigned"
  | "task.completed"
  | "task.moved"
  | "comment.created"
  | "comment.deleted"
  | "project.created"
  | "project.updated"
  | "project.deleted"
  | "project.member_added"
  | "project.member_removed"
  | "user.login"
  | "user.logout"
  | "user.registered";

export type EntityType = "task" | "comment" | "project" | "user" | "label";

export interface BaseAuditData {
  entityType: EntityType;
  entityId: string;
  action: AuditAction;
  userId: string;
  projectId?: string;
  changes?: Record<string, { from: unknown; to: unknown }>;
  metadata?: Record<string, unknown>;
}

export interface TaskCreatedData extends BaseAuditData {
  entityType: "task";
  action: "task.created";
  changes: {
    title: { from: null; to: string };
    status?: { from: null; to: string };
    priority?: { from: null; to: string };
  };
}

export interface TaskUpdatedData extends BaseAuditData {
  entityType: "task";
  action: "task.updated";
  changes: Record<string, { from: unknown; to: unknown }>;
}

export interface TaskAssignedData extends BaseAuditData {
  entityType: "task";
  action: "task.assigned";
  changes: {
    assigneeId: { from: string | null; to: string };
  };
}

export interface TaskCompletedData extends BaseAuditData {
  entityType: "task";
  action: "task.completed";
  changes: {
    status: { from: string; to: "DONE" };
  };
}

export interface TaskMovedData extends BaseAuditData {
  entityType: "task";
  action: "task.moved";
  changes: {
    status: { from: string; to: string };
    position: { from: number; to: number };
  };
}

export interface CommentCreatedData extends BaseAuditData {
  entityType: "comment";
  action: "comment.created";
  metadata: {
    taskId: string;
    contentLength: number;
  };
}

export interface ProjectCreatedData extends BaseAuditData {
  entityType: "project";
  action: "project.created";
  changes: {
    name: { from: null; to: string };
  };
}

export interface ProjectMemberAddedData extends BaseAuditData {
  entityType: "project";
  action: "project.member_added";
  metadata: {
    memberId: string;
    memberRole: string;
  };
}

export interface UserLoginData extends BaseAuditData {
  entityType: "user";
  action: "user.login";
  metadata: {
    ip: string;
    userAgent: string;
  };
}

export type AuditData =
  | TaskCreatedData
  | TaskUpdatedData
  | TaskAssignedData
  | TaskCompletedData
  | TaskMovedData
  | CommentCreatedData
  | ProjectCreatedData
  | ProjectMemberAddedData
  | UserLoginData;

export interface AuditJobData {
  audit: AuditData;
  timestamp: string;
}
