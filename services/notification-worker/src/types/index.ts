/**
 * Notification types and interfaces
 */

export type NotificationType = "task_assigned" | "task_completed" | "comment_added" | "project_updated";

export interface BaseNotificationData {
  userId: string;
  type: NotificationType;
}

export interface TaskAssignedData extends BaseNotificationData {
  type: "task_assigned";
  taskId: string;
  taskTitle: string;
  projectId: string;
  projectName: string;
  assignedBy: string;
  assigneeEmail: string;
}

export interface TaskCompletedData extends BaseNotificationData {
  type: "task_completed";
  taskId: string;
  taskTitle: string;
  projectId: string;
  projectName: string;
  completedBy: string;
}

export interface CommentAddedData extends BaseNotificationData {
  type: "comment_added";
  taskId: string;
  taskTitle: string;
  projectId: string;
  projectName: string;
  commentId: string;
  commentContent: string;
  commentedBy: string;
}

export interface ProjectUpdatedData extends BaseNotificationData {
  type: "project_updated";
  projectId: string;
  projectName: string;
  updatedBy: string;
  changes: string[];
}

export type NotificationData =
  | TaskAssignedData
  | TaskCompletedData
  | CommentAddedData
  | ProjectUpdatedData;

export interface NotificationJobData {
  notification: NotificationData;
  sendEmail: boolean;
  inApp: boolean;
}

export interface EmailContext {
  recipientName: string;
  recipientEmail: string;
  subject: string;
  previewText: string;
  appName: string;
  appUrl: string;
}

export interface InAppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  data?: {
    taskId?: string;
    projectId?: string;
    commentId?: string;
  };
}
