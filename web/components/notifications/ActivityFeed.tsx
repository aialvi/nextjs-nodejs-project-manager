"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  activityFeedInfiniteOptions,
  formatActivityMessage,
  type ActivityLog,
} from "@/lib/queries";
import { useSocket } from "@/lib/socket";
import { useAuth } from "@/contexts/AuthContext";
import { Clock } from "lucide-react";

interface ActivityFeedProps {
  projectId: string;
}

export function ActivityFeed({ projectId }: ActivityFeedProps) {
  const { user } = useAuth();
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;

  // Connect to Socket.io for realtime activity updates
  useSocket({ projectId, authToken: token });

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    refetch,
  } = useInfiniteQuery(activityFeedInfiniteOptions(projectId));

  // Flatten all pages into a single array
  const activities = data?.pages.flatMap((page) => page.data) ?? [];

  // Listen for socket events to refetch activity
  useEffect(() => {
    const handleActivityUpdate = () => {
      refetch();
    };

    // This would be triggered by Socket.io events
    // For now, we rely on the Socket.io setup in useSocket
  }, [refetch]);

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getActionColor = (action: string) => {
    if (action.includes("created")) return "text-green-600 dark:text-green-400";
    if (action.includes("deleted")) return "text-red-600 dark:text-red-400";
    if (action.includes("updated")) return "text-blue-600 dark:text-blue-400";
    return "text-gray-600 dark:text-gray-400";
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="text-center py-8 text-sm text-gray-500 dark:text-gray-400">
        Failed to load activity
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="text-center py-8 text-sm text-gray-500 dark:text-gray-400">
        No recent activity
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {activities.map((activity) => (
          <div
            key={activity.id}
            className="flex items-start gap-3 text-sm p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
          >
            {/* User avatar */}
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-medium shrink-0">
              {activity.user?.name?.[0] || activity.user?.email[0]?.toUpperCase() || "?"}
            </div>

            {/* Activity content */}
            <div className="flex-1 min-w-0">
              <p className="text-gray-900 dark:text-white">
                <span className="font-medium">{activity.user?.name || activity.user?.email || "Someone"}</span>{" "}
                <span className={getActionColor(activity.action)}>
                  {formatActivityMessage(activity)}
                </span>
              </p>
              <div className="flex items-center gap-2 mt-1 text-xs text-gray-500 dark:text-gray-400">
                <Clock className="h-3 w-3" />
                <span>{formatTime(activity.timestamp)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Load more */}
      {hasNextPage && (
        <div className="text-center pt-2">
          <button
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 disabled:opacity-50"
          >
            {isFetchingNextPage ? "Loading..." : "Load more activity"}
          </button>
        </div>
      )}
    </div>
  );
}
