/**
 * Project repository - Database operations for projects
 */

import { PrismaClient, Project, Prisma } from '@prisma/client';
import { getPrisma } from './task.repository';

/**
 * Project with members and task counts
 */
export type ProjectWithDetails = Prisma.ProjectGetPayload<{
  include: {
    members: {
      include: {
        user: { select: { id: true; name: true; email: true; role: true } };
      };
    };
    labels: true;
    _count: { select: { tasks: true; members: true } };
  };
}>;

/**
 * Find project by ID
 */
export async function findProjectById(id: string): Promise<ProjectWithDetails | null> {
  return await getPrisma().project.findUnique({
    where: { id },
    include: {
      members: {
        include: {
          user: { select: { id: true, name: true, email: true, role: true } },
        },
        orderBy: { joinedAt: 'asc' },
      },
      labels: true,
      _count: { select: { tasks: true, members: true } },
    },
  });
}

/**
 * Find all projects for a user
 */
export async function findProjectsByUserId(
  userId: string,
  options: { limit?: number; offset?: number } = {}
): Promise<{ projects: ProjectWithDetails[]; total: number }> {
  const { limit = 50, offset = 0 } = options;

  const where: Prisma.ProjectWhereInput = {
    members: {
      some: { userId },
    },
  };

  const [projects, total] = await Promise.all([
    getPrisma().project.findMany({
      where,
      include: {
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, role: true } },
          },
          orderBy: { joinedAt: 'asc' },
        },
        labels: true,
        _count: { select: { tasks: true, members: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: limit,
      skip: offset,
    }),
    getPrisma().project.count({ where }),
  ]);

  return { projects, total };
}

/**
 * Create a new project
 */
export async function createProject(
  data: Prisma.ProjectCreateInput & { ownerId: string }
): Promise<ProjectWithDetails> {
  return await getPrisma().project.create({
    data: {
      ...data,
      members: {
        create: {
          userId: data.ownerId,
          role: 'OWNER',
        },
      },
    },
    include: {
      members: {
        include: {
          user: { select: { id: true, name: true, email: true, role: true } },
        },
      },
      labels: true,
      _count: { select: { tasks: true, members: true } },
    },
  });
}

/**
 * Update a project
 */
export async function updateProject(
  id: string,
  data: Prisma.ProjectUpdateInput
): Promise<ProjectWithDetails> {
  return await getPrisma().project.update({
    where: { id },
    data,
    include: {
      members: {
        include: {
          user: { select: { id: true, name: true, email: true, role: true } },
        },
      },
      labels: true,
      _count: { select: { tasks: true, members: true } },
    },
  });
}

/**
 * Delete a project
 */
export async function deleteProject(id: string): Promise<void> {
  await getPrisma().project.delete({
    where: { id },
  });
}

/**
 * Check if user is member of project
 */
export async function isProjectMember(userId: string, projectId: string): Promise<boolean> {
  const member = await getPrisma().projectMember.findUnique({
    where: {
      userId_projectId: { userId, projectId },
    },
  });

  return member !== null;
}

/**
 * Get user's role in project
 */
export async function getProjectMemberRole(userId: string, projectId: string): Promise<string | null> {
  const member = await getPrisma().projectMember.findUnique({
    where: {
      userId_projectId: { userId, projectId },
    },
    select: { role: true },
  });

  return member?.role || null;
}

/**
 * Add member to project
 */
export async function addProjectMember(
  projectId: string,
  userId: string,
  role: string = 'MEMBER'
) {
  return await getPrisma().projectMember.create({
    data: { projectId, userId, role: role as any },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  });
}

/**
 * Update member role
 */
export async function updateProjectMemberRole(
  projectId: string,
  userId: string,
  role: string
) {
  return await getPrisma().projectMember.update({
    where: {
      userId_projectId: { userId, projectId },
    },
    data: { role: role as any },
  });
}

/**
 * Remove member from project
 */
export async function removeProjectMember(projectId: string, userId: string): Promise<void> {
  await getPrisma().projectMember.delete({
    where: {
      userId_projectId: { userId, projectId },
    },
  });
}

/**
 * Get project members
 */
export async function getProjectMembers(projectId: string) {
  return await getPrisma().projectMember.findMany({
    where: { projectId },
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
    },
    orderBy: { joinedAt: 'asc' },
  });
}
