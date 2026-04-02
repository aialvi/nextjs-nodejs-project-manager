import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/getQueryClient";
import { tasksQueryOptions, projectQueryOptions } from "@/lib/queries";
import { ProjectBoard } from "./ProjectBoard";

interface ProjectPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { id } = await params;
  const queryClient = getQueryClient();

  // Prefetch data server-side
  await Promise.all([
    queryClient.prefetchQuery(projectQueryOptions(id)),
    queryClient.prefetchQuery(tasksQueryOptions(id)),
  ]);

  const dehydratedState = dehydrate(queryClient);

  return (
    <HydrationBoundary state={dehydratedState}>
      <ProjectBoard projectId={id} />
    </HydrationBoundary>
  );
}
