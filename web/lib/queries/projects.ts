import { api, type PaginatedResponse } from "../api";
import { queryOptions } from "@tanstack/react-query";

// Types
export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: "active" | "archived";
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  members: ProjectMember[];
  _count?: {
    tasks: number;
  };
}

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  role: "admin" | "member" | "viewer";
  user: {
    id: string;
    name: string | null;
    email: string;
  };
}

// Query options following TanStack Query v5 patterns
export const projectsQueryOptions = queryOptions({
  queryKey: ["projects"] as const,
  queryFn: () => api.get<Project[]>("/projects"),
  staleTime: 30 * 1000, // 30 seconds
});

export const projectQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ["projects", id] as const,
    queryFn: () => api.get<Project>(`/projects/${id}`),
    staleTime: 60 * 1000, // 60 seconds for single entity
  });

export const projectMembersQueryOptions = (projectId: string) =>
  queryOptions({
    queryKey: ["projects", projectId, "members"] as const,
    queryFn: () => api.get<ProjectMember[]>(`/projects/${projectId}/members`),
    staleTime: 60 * 1000,
  });
