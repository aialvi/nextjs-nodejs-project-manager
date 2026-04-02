import { api } from "../api";
import { queryOptions } from "@tanstack/react-query";

// Types
export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: "backlog" | "todo" | "in_progress" | "done" | "cancelled";
  priority: "low" | "medium" | "high" | "urgent";
  projectId: string;
  assigneeId: string | null;
  labels: Label[];
  position: number;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  assignee?: {
    id: string;
    name: string | null;
    email: string;
  };
}

export interface Label {
  id: string;
  name: string;
  color: string;
  projectId: string;
}

export interface Comment {
  id: string;
  content: string;
  taskId: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string | null;
    email: string;
  };
}

// Query options following TanStack Query v5 patterns
export const tasksQueryOptions = (projectId: string) =>
  queryOptions({
    queryKey: ["tasks", { projectId }] as const,
    queryFn: () => api.get<Task[]>(`/projects/${projectId}/tasks`),
    staleTime: 30 * 1000,
  });

export const taskQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ["tasks", id] as const,
    queryFn: () => api.get<Task>(`/tasks/${id}`),
    staleTime: 60 * 1000,
  });

export const taskCommentsQueryOptions = (taskId: string) =>
  queryOptions({
    queryKey: ["tasks", taskId, "comments"] as const,
    queryFn: () => api.get<Comment[]>(`/tasks/${taskId}/comments`),
    staleTime: 30 * 1000,
  });

export const labelsQueryOptions = (projectId: string) =>
  queryOptions({
    queryKey: ["labels", { projectId }] as const,
    queryFn: () => api.get<Label[]>(`/projects/${projectId}/labels`),
    staleTime: 60 * 1000,
  });
