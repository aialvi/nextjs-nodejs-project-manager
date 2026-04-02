/**
 * @project-manager/auth-service
 *
 * Authentication service - register, login, JWT, refresh tokens
 * Port: 3001
 */

import { app } from './app';
import { env } from './config/env';
import { redisClient } from './services/redis.service';

async function main() {
  // Connect to Redis
  try {
    await redisClient.connect();
    console.log('[Auth Service] Redis connected');
  } catch (error) {
    console.error('[Auth Service] Failed to connect to Redis:', error);
    process.exit(1);
  }

  // Start server
  const server = app.listen(env.PORT, () => {
    console.log(`[Auth Service] Listening on port ${env.PORT}`);
    console.log(`[Auth Service] Environment: ${env.NODE_ENV}`);
  });

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    console.log(`[Auth Service] ${signal} received, shutting down...`);

    server.close(async () => {
      console.log('[Auth Service] HTTP server closed');

      try {
        await redisClient.quit();
        console.log('[Auth Service] Redis connection closed');
      } catch (error) {
        console.error('[Auth Service] Error closing Redis:', error);
      }

      process.exit(0);
    });

    // Force shutdown after 10 seconds
    setTimeout(() => {
      console.error('[Auth Service] Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((error) => {
  console.error('[Auth Service] Failed to start:', error);
  process.exit(1);
});
