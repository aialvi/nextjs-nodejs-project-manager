import { notFound } from "next/navigation";
import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/getQueryClient";
import { taskQueryOptions, taskCommentsQueryOptions } from "@/lib/queries";
import { TaskDetailModal } from "@/components/task/TaskDetailModal";

interface TaskModalPageProps {
  params: Promise<{ id: string; projectId: string }>;
}

export default async function TaskModalPage({ params }: TaskModalPageProps) {
  const { id: taskId, projectId } = await params;
  const queryClient = getQueryClient();

  try {
    // Prefetch task data server-side
    await Promise.all([
      queryClient.prefetchQuery(taskQueryOptions(taskId)),
      queryClient.prefetchQuery(taskCommentsQueryOptions(taskId)),
    ]);

    const dehydratedState = dehydrate(queryClient);

    return (
      <HydrationBoundary state={dehydratedState}>
        <TaskDetailModal taskId={taskId} projectId={projectId} />
      </HydrationBoundary>
    );
  } catch {
    notFound();
  }
}
