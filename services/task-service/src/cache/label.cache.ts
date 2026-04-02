/**
 * Label cache - Cached label operations
 */

import {
  findLabelsByProjectId as findLabelsByProjectIdDb,
  createLabel as createLabelDb,
  updateLabel as updateLabelDb,
  deleteLabel as deleteLabelDb,
} from '../repositories/label.repository';
import { cacheAside, invalidateProject } from './cache.service';
import type { Label } from '../repositories/label.repository';

/**
 * Cache TTLs (in seconds)
 */
const CACHE_TTL = {
  LABELS: 600, // 10 minutes
};

/**
 * Get labels by project with cache
 */
export async function findLabelsByProjectIdCached(projectId: string): Promise<Label[]> {
  return await cacheAside(
    `project:${projectId}:labels`,
    CACHE_TTL.LABELS,
    () => findLabelsByProjectIdDb(projectId)
  );
}

/**
 * Create label and invalidate project cache
 */
export async function createLabelCached(data: any): Promise<Label> {
  const label = await createLabelDb(data);

  // Invalidate project labels cache
  await invalidateProject(label.projectId);

  return label;
}

/**
 * Update label and invalidate project cache
 */
export async function updateLabelCached(id: string, data: any): Promise<Label> {
  const { findLabelById } = await import('../repositories/label.repository');
  const existingLabel = await findLabelById(id);
  const label = await updateLabelDb(id, data);

  // Invalidate project labels cache
  if (existingLabel) {
    await invalidateProject(existingLabel.projectId);
  }

  return label;
}

/**
 * Delete label and invalidate project cache
 */
export async function deleteLabelCached(id: string): Promise<void> {
  const { findLabelById } = await import('../repositories/label.repository');
  const label = await findLabelById(id);

  await deleteLabelDb(id);

  // Invalidate project labels cache
  if (label) {
    await invalidateProject(label.projectId);
  }
}
