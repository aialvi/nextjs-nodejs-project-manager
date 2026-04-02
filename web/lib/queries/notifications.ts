import { api, type PaginatedResponse } from "../api";
import { queryOptions } from "@tanstack/react-query";

// Types
export interface Notification {
  id: string;
  userId: string;
  type: "task_assigned" | "task_completed" | "comment_added" | "project_updated";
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

// Query options following TanStack Query v5 patterns
// Notifications have staleTime: 0 since they update frequently
export const notificationsQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["notifications", userId] as const,
    queryFn: () => api.get<Notification[]>(`/notifications`),
    staleTime: 0, // Always refetch notifications
  });

export const unreadCountQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["notifications", userId, "unread"] as const,
    queryFn: async () => {
      const notifications = await api.get<Notification[]>("/notifications");
      return notifications.filter((n) => !n.read).length;
    },
    staleTime: 0,
  });
