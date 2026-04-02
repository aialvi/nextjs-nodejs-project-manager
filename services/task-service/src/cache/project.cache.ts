/**
 * Project cache - Cached project operations
 */

import {
  findProjectById as findProjectByIdDb,
  findProjectsByUserId as findProjectsByUserIdDb,
  createProject as createProjectDb,
  updateProject as updateProjectDb,
  deleteProject as deleteProjectDb,
  isProjectMember,
  getProjectMembers,
} from '../repositories/project.repository';
import { cacheAside, invalidateProject, invalidateUserProjects, setCache } from './cache.service';
import type { ProjectWithDetails } from '../repositories/project.repository';

/**
 * Cache TTLs (in seconds)
 */
const CACHE_TTL = {
  PROJECT: 600, // 10 minutes
  PROJECT_LIST: 300, // 5 minutes
  MEMBERS: 600, // 10 minutes
};

/**
 * Get project by ID with cache
 */
export async function findProjectByIdCached(id: string): Promise<ProjectWithDetails | null> {
  return await cacheAside(
    `project:${id}`,
    CACHE_TTL.PROJECT,
    () => findProjectByIdDb(id)
  );
}

/**
 * Get user's projects with cache
 */
export async function findProjectsByUserIdCached(
  userId: string,
  options: { limit?: number; offset?: number } = {}
): Promise<{ projects: ProjectWithDetails[]; total: number }> {
  const cacheKey = `user:${userId}:projects:${JSON.stringify(options)}`;

  return await cacheAside(
    cacheKey,
    CACHE_TTL.PROJECT_LIST,
    () => findProjectsByUserIdDb(userId, options)
  );
}

/**
 * Create project and invalidate caches
 */
export async function createProjectCached(data: any): Promise<ProjectWithDetails> {
  const project = await createProjectDb(data);

  // Invalidate user's project list
  await invalidateUserProjects(data.ownerId);

  return project;
}

/**
 * Update project and invalidate caches
 */
export async function updateProjectCached(id: string, data: any): Promise<ProjectWithDetails> {
  const project = await updateProjectDb(id, data);

  // Invalidate project cache
  await invalidateProject(id);

  // Invalidate all members' project lists
  const members = await getProjectMembers(id);
  for (const member of members) {
    await invalidateUserProjects(member.userId);
  }

  return project;
}

/**
 * Delete project and invalidate all related caches
 */
export async function deleteProjectCached(id: string): Promise<void> {
  // Get members first to invalidate their lists
  const members = await getProjectMembers(id);

  await deleteProjectDb(id);

  // Invalidate project cache
  await invalidateProject(id);

  // Invalidate all members' project lists
  for (const member of members) {
    await invalidateUserProjects(member.userId);
  }
}

/**
 * Check if user is project member (cached)
 */
export async function isProjectMemberCached(userId: string, projectId: string): Promise<boolean> {
  const cacheKey = `project:${projectId}:member:${userId}`;

  return await cacheAside(
    cacheKey,
    CACHE_TTL.MEMBERS,
    () => isProjectMember(userId, projectId)
  );
}

/**
 * Get project members (cached)
 */
export async function getProjectMembersCached(projectId: string) {
  const cacheKey = `project:${projectId}:members`;

  return await cacheAside(
    cacheKey,
    CACHE_TTL.MEMBERS,
    () => getProjectMembers(projectId)
  );
}
