/**
 * @project-manager/api-gateway
 *
 * API Gateway service - rate limiting, auth proxy, service routing
 * Port: 3000
 */

import { app } from './app';
import { env } from './config/env';
import { rateLimitRedis } from './middleware/rateLimiter';

async function main() {
  // Connect to Redis for rate limiting
  try {
    await rateLimitRedis.connect();
    console.log('[API Gateway] Redis connected');
  } catch (error) {
    console.error('[API Gateway] Failed to connect to Redis:', error);
    // Don't exit, we'll fail open on rate limiting
  }

  // Start server
  const server = app.listen(env.PORT, () => {
    console.log(`[API Gateway] Listening on port ${env.PORT}`);
    console.log(`[API Gateway] Environment: ${env.NODE_ENV}`);
    console.log(`[API Gateway] Auth service: ${env.AUTH_SERVICE_URL}`);
    console.log(`[API Gateway] Task service: ${env.TASK_SERVICE_URL}`);
    console.log(`[API Gateway] AI service: ${env.AI_SERVICE_URL}`);
  });

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    console.log(`[API Gateway] ${signal} received, shutting down...`);

    server.close(async () => {
      console.log('[API Gateway] HTTP server closed');

      try {
        await rateLimitRedis.quit();
        console.log('[API Gateway] Redis connection closed');
      } catch (error) {
        console.error('[API Gateway] Error closing Redis:', error);
      }

      process.exit(0);
    });

    // Force shutdown after 10 seconds
    setTimeout(() => {
      console.error('[API Gateway] Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((error) => {
  console.error('[API Gateway] Failed to start:', error);
  process.exit(1);
});
