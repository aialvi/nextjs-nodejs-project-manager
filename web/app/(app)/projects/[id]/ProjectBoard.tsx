"use client";

import { useQuery } from "@tanstack/react-query";
import { tasksQueryOptions, projectQueryOptions } from "@/lib/queries";
import { KanbanBoard } from "@/components/board";
import { useAuth } from "@/contexts/AuthContext";
import { useSocket } from "@/lib/socket";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Link from "next/link";

interface ProjectBoardProps {
  projectId: string;
}

export function ProjectBoard({ projectId }: ProjectBoardProps) {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const { data: project, isLoading: projectLoading } = useQuery(projectQueryOptions(projectId));
  const { data: tasks, isLoading: tasksLoading } = useQuery(tasksQueryOptions(projectId));

  // Connect to Socket.io for realtime updates
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  useSocket({ projectId, authToken: token });

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  if (authLoading || projectLoading || tasksLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Project not found</h2>
        <Link href="/dashboard" className="mt-4 inline-block text-blue-600 hover:text-blue-700">
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{project.name}</h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
              {project.status}
            </span>
          </div>
          {project.description && (
            <p className="mt-1 text-gray-600 dark:text-gray-400">{project.description}</p>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex -space-x-2">
            {project.members.slice(0, 3).map((member) => (
              <div
                key={member.id}
                className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-medium border-2 border-white dark:border-gray-800"
                title={member.user.name || member.user.email}
              >
                {member.user.name?.[0] || member.user.email[0].toUpperCase()}
              </div>
            ))}
            {project.members.length > 3 && (
              <div className="h-8 w-8 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center text-gray-700 dark:text-gray-300 text-xs font-medium border-2 border-white dark:border-gray-800">
                +{project.members.length - 3}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="flex-1 overflow-hidden">
        <KanbanBoard projectId={projectId} tasks={tasks ?? []} />
      </div>
    </div>
  );
}
