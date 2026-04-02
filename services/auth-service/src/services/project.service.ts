/**
 * Project service for auth-service
 * Handles project membership queries for RBAC
 */

import { PrismaClient, ProjectRole, UserRole } from '@prisma/client';

// Prisma client singleton
let prisma: PrismaClient | null = null;
function getPrisma(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient();
  }
  return prisma;
}

/**
 * Get user's role in a specific project
 * Returns null if user is not a member
 */
export async function getUserProjectRole(
  userId: string,
  projectId: string
): Promise<ProjectRole | null> {
  const prisma = getPrisma();

  const membership = await prisma.projectMember.findUnique({
    where: {
      userId_projectId: {
        userId,
        projectId,
      },
    },
    select: {
      role: true,
    },
  });

  return membership?.role || null;
}

/**
 * Check if user is a member of a project
 */
export async function isProjectMember(
  userId: string,
  projectId: string
): Promise<boolean> {
  const role = await getUserProjectRole(userId, projectId);
  return role !== null;
}

/**
 * Get all projects for a user with their roles
 */
export async function getUserProjects(userId: string) {
  const prisma = getPrisma();

  const memberships = await prisma.projectMember.findMany({
    where: { userId },
    include: {
      project: {
        select: {
          id: true,
          name: true,
          description: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
    orderBy: {
      joinedAt: 'asc',
    },
  });

  return memberships.map(m => ({
    project: m.project,
    role: m.role,
    joinedAt: m.joinedAt,
  }));
}

/**
 * Add a user to a project with a specific role
 */
export async function addProjectMember(
  projectId: string,
  userId: string,
  role: ProjectRole = ProjectRole.MEMBER
) {
  const prisma = getPrisma();

  const membership = await prisma.projectMember.create({
    data: {
      projectId,
      userId,
      role,
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
  });

  return membership;
}

/**
 * Update a user's role in a project
 */
export async function updateProjectMemberRole(
  projectId: string,
  userId: string,
  newRole: ProjectRole
) {
  const prisma = getPrisma();

  const membership = await prisma.projectMember.update({
    where: {
      userId_projectId: {
        userId,
        projectId,
      },
    },
    data: {
      role: newRole,
    },
  });

  return membership;
}

/**
 * Remove a user from a project
 */
export async function removeProjectMember(
  projectId: string,
  userId: string
): Promise<void> {
  const prisma = getPrisma();

  await prisma.projectMember.delete({
    where: {
      userId_projectId: {
        userId,
        projectId,
      },
    },
  });
}

/**
 * Get all members of a project
 */
export async function getProjectMembers(projectId: string) {
  const prisma = getPrisma();

  const members = await prisma.projectMember.findMany({
    where: { projectId },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
        },
      },
    },
    orderBy: {
      joinedAt: 'asc',
    },
  });

  return members.map(m => ({
    id: m.id,
    user: m.user,
    role: m.role,
    joinedAt: m.joinedAt,
  }));
}

// Graceful shutdown
process.on('beforeExit', async () => {
  if (prisma) {
    await prisma.$disconnect();
  }
});
