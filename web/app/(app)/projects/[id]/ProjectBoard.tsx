"use client";

import { useQuery } from "@tanstack/react-query";
import { tasksQueryOptions, projectQueryOptions } from "@/lib/queries";
import { KanbanBoard } from "@/components/board";
import { AIAssistantPanel } from "@/components/ai";
import { useAuth } from "@/contexts/AuthContext";
import { useSocket } from "@/lib/socket";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";

interface ProjectBoardProps {
  projectId: string;
}

export function ProjectBoard({ projectId }: ProjectBoardProps) {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [isAIOpen, setIsAIOpen] = useState(false);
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
    <div className="h-full flex">
      {/* Main Content */}
      <div className={`flex-1 flex flex-col transition-all ${isAIOpen ? "mr-80" : ""}`}>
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
            <button
              onClick={() => setIsAIOpen(!isAIOpen)}
              className={`flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                isAIOpen
                  ? "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400"
                  : "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              <Sparkles className="h-4 w-4" />
              AI Assistant
            </button>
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

      {/* AI Assistant Panel */}
      {isAIOpen && (
        <div className="fixed right-0 top-0 h-full w-80 z-40">
          <AIAssistantPanel
            projectId={projectId}
            projectDescription={project.description || undefined}
            tasks={tasks ?? []}
            onClose={() => setIsAIOpen(false)}
          />
        </div>
      )}
    </div>
  );
}
