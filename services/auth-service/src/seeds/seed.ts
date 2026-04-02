/**
 * Database seeding utilities
 * Creates initial admin user and sets up roles
 */

import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcrypt';
import { generateId } from '@project-manager/shared';

const prisma = new PrismaClient();

/**
 * Seed options
 */
export interface SeedOptions {
  /**
   * Email for the admin user
   */
  adminEmail?: string;
  /**
   * Password for the admin user
   */
  adminPassword?: string;
  /**
   * Name for the admin user
   */
  adminName?: string;
  /**
   * Whether to create a demo project
   */
  createDemoProject?: boolean;
}

/**
 * Run the database seed
 */
export async function seed(options: SeedOptions = {}): Promise<void> {
  const {
    adminEmail = process.env.ADMIN_EMAIL || 'admin@projectmanager.local',
    adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!',
    adminName = process.env.ADMIN_NAME || 'System Admin',
    createDemoProject = true,
  } = options;

  console.log('[Seed] Starting database seed...');

  // Check if admin user already exists
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  let adminUserId: string;

  if (existingAdmin) {
    console.log('[Seed] Admin user already exists, skipping creation');
    adminUserId = existingAdmin.id;
  } else {
    // Create admin user
    const hashedPassword = await bcrypt.hash(adminPassword, 12);

    const adminUser = await prisma.user.create({
      data: {
        id: generateId('user'),
        email: adminEmail,
        password: hashedPassword,
        name: adminName,
        role: UserRole.ADMIN,
      },
    });

    adminUserId = adminUser.id;
    console.log(`[Seed] Created admin user: ${adminEmail}`);
  }

  // Create demo project if requested
  if (createDemoProject) {
    const existingProject = await prisma.project.findFirst({
      where: { name: 'Demo Project' },
    });

    if (!existingProject) {
      const demoProject = await prisma.project.create({
        data: {
          id: generateId('project'),
          name: 'Demo Project',
          description: 'A sample project to get you started',
          members: {
            create: {
              userId: adminUserId,
              role: 'OWNER', // ProjectRole.OWNER
            },
          },
        },
      });

      console.log(`[Seed] Created demo project: ${demoProject.id}`);

      // Create some sample tasks
      await prisma.task.createMany({
        data: [
          {
            id: generateId('task'),
            projectId: demoProject.id,
            title: 'Welcome to Project Manager!',
            description: 'This is your first task. Try dragging it to a different column.',
            status: 'TODO', // TaskStatus.TODO
            priority: 'HIGH', // TaskPriority.HIGH
            position: 1,
          },
          {
            id: generateId('task'),
            projectId: demoProject.id,
            title: 'Explore the features',
            description: 'Check out the Kanban board, task details, and real-time updates.',
            status: 'BACKLOG', // TaskStatus.BACKLOG
            priority: 'MEDIUM', // TaskPriority.MEDIUM
            position: 2,
          },
          {
            id: generateId('task'),
            projectId: demoProject.id,
            title: 'Invite your team',
            description: 'Add team members to collaborate on projects.',
            status: 'TODO', // TaskStatus.TODO
            priority: 'LOW', // TaskPriority.LOW
            position: 3,
          },
        ],
      });

      console.log('[Seed] Created sample tasks');

      // Create some sample labels
      await prisma.label.createMany({
        data: [
          {
            id: generateId('label'),
            projectId: demoProject.id,
            name: 'Bug',
            color: '#EF4444',
          },
          {
            id: generateId('label'),
            projectId: demoProject.id,
            name: 'Feature',
            color: '#3B82F6',
          },
          {
            id: generateId('label'),
            projectId: demoProject.id,
            name: 'Enhancement',
            color: '#10B981',
          },
        ],
      });

      console.log('[Seed] Created sample labels');
    } else {
      console.log('[Seed] Demo project already exists, skipping creation');
    }
  }

  console.log('[Seed] Database seed completed successfully');
}

/**
 * Reset the database (CAUTION: deletes all data)
 */
export async function resetDatabase(): Promise<void> {
  console.log('[Seed] Resetting database...');

  // Delete in order due to foreign key constraints
  await prisma.taskLabel.deleteMany({});
  await prisma.comment.deleteMany({});
  await prisma.task.deleteMany({});
  await prisma.label.deleteMany({});
  await prisma.projectMember.deleteMany({});
  await prisma.project.deleteMany({});
  await prisma.activityLog.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('[Seed] Database reset completed');
}

/**
 * Run seed when executed directly
 */
if (require.main === module) {
  const args = process.argv.slice(2);
  const shouldReset = args.includes('--reset');
  const skipDemo = args.includes('--no-demo');

  (async () => {
    try {
      if (shouldReset) {
        await resetDatabase();
      }
      await seed({ createDemoProject: !skipDemo });
      await prisma.$disconnect();
      process.exit(0);
    } catch (error) {
      console.error('[Seed] Error:', error);
      await prisma.$disconnect();
      process.exit(1);
    }
  })();
}
