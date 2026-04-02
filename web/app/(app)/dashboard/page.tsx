import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/getQueryClient";
import { projectsQueryOptions } from "@/lib/queries";
import { DashboardContent } from "./DashboardContent";

export default async function DashboardPage() {
  const queryClient = getQueryClient();

  // Prefetch projects data server-side
  await queryClient.prefetchQuery(projectsQueryOptions());

  const dehydratedState = dehydrate(queryClient);

  return (
    <HydrationBoundary state={dehydratedState}>
      <DashboardContent />
    </HydrationBoundary>
  );
}
