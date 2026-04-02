import { api } from "../api";
import { queryOptions } from "@tanstack/react-query";

// Types
export interface ActivityLog {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  userId: string;
  projectId: string | null;
  changes: Record<string, { from: unknown; to: unknown }> | null;
  timestamp: string;
  user?: {
    id: string;
    name: string | null;
    email: string;
  };
}

export interface ActivityFeedResponse {
  data: ActivityLog[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}

// Format activity log for display
export function formatActivityMessage(activity: ActivityLog): string {
  const userName = activity.user?.name || activity.user?.email || "Someone";
//  const entityName = activity.entityType;

  switch (activity.action) {
    case "task.created":
      return `${userName} created a task`;
    case "task.updated":
      return `${userName} updated a task`;
    case "task.assigned":
      return `${userName} assigned a task`;
    case "task.completed":
      return `${userName} completed a task`;
    case "task.moved":
      return `${userName} moved a task`;
    case "task.deleted":
      return `${userName} deleted a task`;
    case "comment.created":
      return `${userName} added a comment`;
    case "comment.deleted":
      return `${userName} deleted a comment`;
    case "project.created":
      return `${userName} created the project`;
    case "project.updated":
      return `${userName} updated the project`;
    case "project.member_added":
      return `${userName} added a member to the project`;
    case "project.member_removed":
      return `${userName} removed a member from the project`;
    case "user.login":
      return `${userName} logged in`;
    case "user.logout":
      return `${userName} logged out`;
    default:
      return `${userName} performed an action`;
  }
}

// Query options for activity feed (supports pagination)
export const activityFeedQueryOptions = (projectId: string, page: number = 1, limit: number = 20) =>
  queryOptions({
    queryKey: ["activity", { projectId, page, limit }] as const,
    queryFn: () =>
      api.get<ActivityFeedResponse>(
        `/projects/${projectId}/activity?page=${page}&limit=${limit}`,
      ),
    staleTime: 10 * 1000, // 10 seconds for activity feed
  });

// Infinite query options for activity feed
export const activityFeedInfiniteOptions = (projectId: string, limit: number = 20) => ({
  queryKey: ["activity", "infinite", { projectId, limit }] as const,
  queryFn: ({ pageParam = 1 }: { pageParam?: number }) =>
    api.get<ActivityFeedResponse>(
      `/projects/${projectId}/activity?page=${pageParam}&limit=${limit}`,
    ),
  getNextPageParam: (lastPage: ActivityFeedResponse) => {
    if (lastPage.meta.hasMore) {
      return lastPage.meta.page + 1;
    }
    return undefined;
  },
  initialPageParam: 1,
  staleTime: 10 * 1000,
});

// Global activity feed (across all projects) for dashboard
export const globalActivityQueryOptions = (page: number = 1, limit: number = 20) =>
  queryOptions({
    queryKey: ["activity", "global", { page, limit }] as const,
    queryFn: () => api.get<ActivityFeedResponse>(`/activity?page=${page}&limit=${limit}`),
    staleTime: 30 * 1000,
  });
