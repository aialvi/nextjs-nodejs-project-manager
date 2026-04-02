"use client";

import { useQuery } from "@tanstack/react-query";
import { projectsQueryOptions } from "@/lib/queries";
import { ProjectList } from "@/components/ProjectList";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function DashboardContent() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const { data: projects, isLoading, error } = useQuery(projectsQueryOptions);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded">
        Failed to load projects: {error.message}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Welcome back, {user?.name || user?.email}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Here&apos;s what&apos;s happening with your projects
          </p>
        </div>
      </div>

      <ProjectList projects={projects || []} />
    </div>
  );
}
