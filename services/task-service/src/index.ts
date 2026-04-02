/**
 * @project-manager/task-service
 *
 * Task service - projects, tasks, boards, labels, comments
 * Port: 3002
 */

import { app } from './app';
import { env } from './config/env';

async function main() {
  const server = app.listen(env.PORT, () => {
    console.log(`[Task Service] Listening on port ${env.PORT}`);
    console.log(`[Task Service] Environment: ${env.NODE_ENV}`);
  });

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    console.log(`[Task Service] ${signal} received, shutting down...`);

    server.close(async () => {
      console.log('[Task Service] HTTP server closed');

      // Disconnect Prisma
      const { getPrisma } = await import('./repositories/task.repository');
      const prisma = getPrisma();
      await prisma.$disconnect();
      console.log('[Task Service] Database connection closed');

      process.exit(0);
    });

    // Force shutdown after 10 seconds
    setTimeout(() => {
      console.error('[Task Service] Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((error) => {
  console.error('[Task Service] Failed to start:', error);
  process.exit(1);
});
