"use client";

import { useMutation, useQueryClient, type UseMutationOptions } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Task } from "@/lib/queries";

type TaskContext = {
  previousTasks?: Task[];
};

type TaskUpdate = Partial<Task> & { id: string };

// Optimistic mutation hook for task updates
export function useUpdateTask(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: TaskUpdate) => {
      return api.patch<Task>(`/tasks/${id}`, updates);
    },
    onMutate: async (variables) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["tasks", { projectId }] });

      // Snapshot previous value
      const previousTasks = queryClient.getQueryData<Task[]>([
        "tasks",
        { projectId },
      ]);

      // Optimistically update to the new value
      queryClient.setQueryData<Task[]>(["tasks", { projectId }], (old) =>
        old?.map((task) =>
          task.id === variables.id ? { ...task, ...variables } : task,
        ) ?? [],
      );

      // Return context with previous value
      return { previousTasks };
    },
    onError: (err, variables, context) => {
      // Rollback to previous value on error
      if (context?.previousTasks) {
        queryClient.setQueryData(["tasks", { projectId }], context.previousTasks);
      }
    },
    onSettled: () => {
      // Refetch to ensure server state
      queryClient.invalidateQueries({ queryKey: ["tasks", { projectId }] });
    },
  });
}

// Optimistic mutation hook for task creation
export function useCreateTask(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Omit<Task, "id" | "createdAt" | "updatedAt">) => {
      return api.post<Task>("/tasks", data);
    },
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: ["tasks", { projectId }] });

      const previousTasks = queryClient.getQueryData<Task[]>([
        "tasks",
        { projectId },
      ]);

      // Create optimistic task with temp ID
      const optimisticTask: Task = {
        ...variables,
        id: `temp-${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      queryClient.setQueryData<Task[]>(["tasks", { projectId }], (old) => [
        ...(old ?? []),
        optimisticTask,
      ]);

      return { previousTasks };
    },
    onError: (err, variables, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(["tasks", { projectId }], context.previousTasks);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", { projectId }] });
    },
  });
}

// Optimistic mutation hook for task deletion
export function useDeleteTask(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (taskId: string) => {
      return api.delete(`/tasks/${taskId}`);
    },
    onMutate: async (taskId) => {
      await queryClient.cancelQueries({ queryKey: ["tasks", { projectId }] });

      const previousTasks = queryClient.getQueryData<Task[]>([
        "tasks",
        { projectId },
      ]);

      queryClient.setQueryData<Task[]>(["tasks", { projectId }], (old) =>
        old?.filter((task) => task.id !== taskId) ?? [],
      );

      return { previousTasks };
    },
    onError: (err, variables, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(["tasks", { projectId }], context.previousTasks);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", { projectId }] });
    },
  });
}

// Optimistic mutation hook for task position changes (drag and drop)
export function useMoveTask(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      taskId,
      newStatus,
      newPosition,
    }: {
      taskId: string;
      newStatus: Task["status"];
      newPosition: number;
    }) => {
      return api.patch<Task>(`/tasks/${taskId}`, {
        status: newStatus,
        position: newPosition,
      });
    },
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: ["tasks", { projectId }] });

      const previousTasks = queryClient.getQueryData<Task[]>([
        "tasks",
        { projectId },
      ]);

      // Optimistically update task position
      queryClient.setQueryData<Task[]>(["tasks", { projectId }], (old) => {
        if (!old) return [];
        const taskIndex = old.findIndex((t) => t.id === variables.taskId);
        if (taskIndex === -1) return old;

        const task = old[taskIndex];
        const newTasks = [...old];
        newTasks.splice(taskIndex, 1);
        newTasks.splice(variables.newPosition, 0, {
          ...task,
          status: variables.newStatus,
          position: variables.newPosition,
        });
        return newTasks;
      });

      return { previousTasks };
    },
    onError: (err, variables, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(["tasks", { projectId }], context.previousTasks);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", { projectId }] });
    },
  });
}
