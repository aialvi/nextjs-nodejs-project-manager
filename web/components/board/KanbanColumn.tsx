"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { Task } from "@/lib/queries";
import { TaskCard } from "./TaskCard";

interface KanbanColumnProps {
  id: string;
  title: string;
  tasks: Task[];
  status: Task["status"];
}

const columnStyles: Record<Task["status"], { bg: string; border: string; count: string }> = {
  backlog: {
    bg: "bg-gray-50 dark:bg-gray-800/50",
    border: "border-gray-200 dark:border-gray-700",
    count: "text-gray-600 dark:text-gray-400",
  },
  todo: {
    bg: "bg-slate-50 dark:bg-slate-800/50",
    border: "border-slate-200 dark:border-slate-700",
    count: "text-slate-600 dark:text-slate-400",
  },
  in_progress: {
    bg: "bg-blue-50 dark:bg-blue-900/10",
    border: "border-blue-200 dark:border-blue-800",
    count: "text-blue-600 dark:text-blue-400",
  },
  done: {
    bg: "bg-green-50 dark:bg-green-900/10",
    border: "border-green-200 dark:border-green-800",
    count: "text-green-600 dark:text-green-400",
  },
  cancelled: {
    bg: "bg-red-50 dark:bg-red-900/10",
    border: "border-red-200 dark:border-red-800",
    count: "text-red-600 dark:text-red-400",
  },
};

const columnTitles: Record<Task["status"], string> = {
  backlog: "Backlog",
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
  cancelled: "Cancelled",
};

export function KanbanColumn({ id, tasks, status }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id,
  });

  const styles = columnStyles[status];
  const title = columnTitles[status];

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col h-full rounded-lg ${styles.bg} ${isOver ? styles.border + " ring-2 ring-blue-500 ring-opacity-50" : styles.border} border transition-all`}
    >
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-900 dark:text-white">{title}</h2>
          <span className={`text-sm font-medium ${styles.count}`}>{tasks.length}</span>
        </div>
      </div>

      <div className="flex-1 p-3 overflow-y-auto min-h-[200px]">
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-3">
            {tasks.map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
            {tasks.length === 0 && (
              <div className="text-center py-8 text-sm text-gray-500 dark:text-gray-400">
                No tasks
              </div>
            )}
          </div>
        </SortableContext>
      </div>
    </div>
  );
}
