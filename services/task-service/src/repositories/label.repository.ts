/**
 * Label repository - Database operations for labels
 */

import { PrismaClient, Label, Prisma } from '@prisma/client';
import { getPrisma } from './task.repository';

/**
 * Create a new label
 */
export async function createLabel(data: Prisma.LabelCreateInput): Promise<Label> {
  return await getPrisma().label.create({
    data,
  });
}

/**
 * Find label by ID
 */
export async function findLabelById(id: string): Promise<Label | null> {
  return await getPrisma().label.findUnique({
    where: { id },
  });
}

/**
 * Find labels by project ID
 */
export async function findLabelsByProjectId(projectId: string): Promise<Label[]> {
  return await getPrisma().label.findMany({
    where: { projectId },
    orderBy: [{ name: 'asc' }],
  });
}

/**
 * Update a label
 */
export async function updateLabel(id: string, data: Prisma.LabelUpdateInput): Promise<Label> {
  return await getPrisma().label.update({
    where: { id },
    data,
  });
}

/**
 * Delete a label
 */
export async function deleteLabel(id: string): Promise<void> {
  await getPrisma().label.delete({
    where: { id },
  });
}

/**
 * Add label to task
 */
export async function addLabelToTask(taskId: string, labelId: string): Promise<void> {
  await getPrisma().taskLabel.create({
    data: { taskId, labelId },
  });
}

/**
 * Remove label from task
 */
export async function removeLabelFromTask(taskId: string, labelId: string): Promise<void> {
  await getPrisma().taskLabel.delete({
    where: {
      taskId_labelId: { taskId, labelId },
    },
  });
}

/**
 * Set task labels (replaces all existing labels)
 */
export async function setTaskLabels(taskId: string, labelIds: string[]): Promise<void> {
  await getPrisma().$transaction([
    // Remove existing labels
    getPrisma().taskLabel.deleteMany({
      where: { taskId },
    }),
    // Add new labels
    getPrisma().taskLabel.createMany({
      data: labelIds.map((labelId) => ({ taskId, labelId })),
    }),
  ]);
}
