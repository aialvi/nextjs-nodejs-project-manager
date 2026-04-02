"use client";

import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useState } from "react";
import type { Task } from "@/lib/queries";
import { KanbanColumn } from "./KanbanColumn";
import { TaskCard } from "./TaskCard";
import { useMoveTask } from "@/hooks/useOptimisticTask";

interface KanbanBoardProps {
  projectId: string;
  tasks: Task[];
}

const STATUSES: Task["status"][] = ["backlog", "todo", "in_progress", "done", "cancelled"];

export function KanbanBoard({ projectId, tasks }: KanbanBoardProps) {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const moveTask = useMoveTask(projectId);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 8px movement required to start dragging
      },
    }),
  );

  const tasksByStatus = STATUSES.reduce(
    (acc, status) => {
      acc[status] = tasks.filter((task) => task.status === status);
      return acc;
    },
    {} as Record<Task["status"], Task[]>,
  );

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find((t) => t.id === event.active.id);
    if (task) {
      setActiveTask(task);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const taskId = active.id as string;
    const overId = over.id as string;

    // Find the status of the column we dropped on
    const targetStatus = STATUSES.find((status) => `column-${status}` === overId);
    if (!targetStatus) return;

    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === targetStatus) return;

    // Calculate new position
    const targetColumnTasks = tasksByStatus[targetStatus];
    const newPosition = targetColumnTasks.length;

    // Optimistic update
    moveTask.mutate({
      taskId,
      newStatus: targetStatus,
      newPosition,
    });
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 min-h-[600px] overflow-x-auto pb-4">
        {STATUSES.map((status) => (
          <div key={status} className="flex-shrink-0 w-80">
            <KanbanColumn
              id={`column-${status}`}
              title={status}
              tasks={tasksByStatus[status]}
              status={status}
            />
          </div>
        ))}
      </div>

      <DragOverlay>
        {activeTask && (
          <div className="rotate-3 opacity-90">
            <TaskCard task={activeTask} isDragging />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
