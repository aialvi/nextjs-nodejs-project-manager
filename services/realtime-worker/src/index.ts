/**
 * @project-manager/realtime-worker
 *
 * Realtime worker - Socket.io with Redis adapter
 * Port: 3004
 */

import { createIOServer, getHttpServer } from './socket/server';
import { env } from './config/env';

async function main() {
  // Create Socket.io server
  const io = createIOServer();

  const server = getHttpServer();

  if (!server) {
    console.error('[Realtime Worker] Failed to create HTTP server');
    process.exit(1);
  }

  server.listen(env.PORT, () => {
    console.log(`[Realtime Worker] Listening on port ${env.PORT}`);
    console.log(`[Realtime Worker] Environment: ${env.NODE_ENV}`);
    console.log(`[Realtime Worker] Redis: ${env.REDIS_HOST}:${env.REDIS_PORT}`);
  });

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    console.log(`[Realtime Worker] ${signal} received, shutting down...`);

    server.close(async () => {
      console.log('[Realtime Worker] HTTP server closed');

      // Close Socket.io
      await io.close();
      console.log('[Realtime Worker] Socket.io closed');

      process.exit(0);
    });

    // Force shutdown after 10 seconds
    setTimeout(() => {
      console.error('[Realtime Worker] Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((error) => {
  console.error('[Realtime Worker] Failed to start:', error);
  process.exit(1);
});
