"use client";

import { useQuery } from "@tanstack/react-query";
import { taskQueryOptions, taskCommentsQueryOptions, type Task, type Comment } from "@/lib/queries";
import { useRouter } from "next/navigation";
import { X, MessageSquare, Paperclip, MoreVertical } from "lucide-react";
import { useState } from "react";
import { useUpdateTask } from "@/hooks/useOptimisticTask";
import { api } from "@/lib/api";

interface TaskDetailModalProps {
  taskId: string;
  projectId: string;
}

const priorityColors = {
  low: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
  medium: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
  high: "bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400",
  urgent: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
};

const statusColors = {
  backlog: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
  todo: "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300",
  in_progress: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  done: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  cancelled: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

const statusLabels: Record<Task["status"], string> = {
  backlog: "Backlog",
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
  cancelled: "Cancelled",
};

export function TaskDetailModal({ taskId, projectId }: TaskDetailModalProps) {
  const router = useRouter();
  const { data: task, isLoading } = useQuery(taskQueryOptions(taskId));
  const { data: comments } = useQuery(taskCommentsQueryOptions(taskId));
  const updateTask = useUpdateTask(projectId);
  const [newComment, setNewComment] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  const handleClose = () => {
    router.back();
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  const handleStatusChange = (status: Task["status"]) => {
    updateTask.mutate({ id: taskId, status });
  };

  const handlePriorityChange = (priority: Task["priority"]) => {
    updateTask.mutate({ id: taskId, priority });
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setIsSubmittingComment(true);
    try {
      await api.post(`/tasks/${taskId}/comments`, { content: newComment });
      setNewComment("");
      // Refetch comments
      router.refresh();
    } catch (error) {
      console.error("Failed to submit comment:", error);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (!task) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${priorityColors[task.priority]}`}
            >
              {task.priority}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[task.status]}`}
            >
              {statusLabels[task.status]}
            </span>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Title */}
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              {task.title}
            </h2>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              {task.description || "No description provided."}
            </p>
          </div>

          {/* Labels */}
          {task.labels.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Labels
              </h3>
              <div className="flex flex-wrap gap-2">
                {task.labels.map((label) => (
                  <span
                    key={label.id}
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                    style={{
                      backgroundColor: label.color,
                      color: "white",
                    }}
                  >
                    {label.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Meta */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500 dark:text-gray-400">Assignee</span>
              <p className="text-gray-900 dark:text-white mt-1">
                {task.assignee ? task.assignee.name || task.assignee.email : "Unassigned"}
              </p>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400">Due date</span>
              <p className="text-gray-900 dark:text-white mt-1">
                {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "No due date"}
              </p>
            </div>
          </div>

          {/* Comments */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Comments ({comments?.length ?? 0})
            </h3>

            <form onSubmit={handleSubmitComment} className="mb-4">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                disabled={isSubmittingComment}
              />
              <div className="mt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmittingComment || !newComment.trim()}
                  className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmittingComment ? "Posting..." : "Post comment"}
                </button>
              </div>
            </form>

            <div className="space-y-3">
              {comments?.map((comment) => (
                <div
                  key={comment.id}
                  className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {comment.user.name || comment.user.email}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(comment.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {comment.content}
                  </p>
                </div>
              ))}
              {comments?.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
                  No comments yet. Be the first to comment!
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleStatusChange("todo")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                task.status === "todo"
                  ? "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300"
                  : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
              }`}
            >
              To Do
            </button>
            <button
              onClick={() => handleStatusChange("in_progress")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                task.status === "in_progress"
                  ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                  : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
              }`}
            >
              In Progress
            </button>
            <button
              onClick={() => handleStatusChange("done")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                task.status === "done"
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
              }`}
            >
              Done
            </button>
          </div>
          <button className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <MoreVertical className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
