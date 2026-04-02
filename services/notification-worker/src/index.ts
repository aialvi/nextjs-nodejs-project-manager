/**
 * @project-manager/notification-worker
 *
 * Notification worker - BullMQ consumer for notifications queue
 * Port: 3006
 */

import { createNotificationWorker } from "./processors/notificationProcessor";
import { redisConfigSchema } from "@project-manager/shared/redis";

// Validate environment
const redisConfig = redisConfigSchema.parse(process.env);

// Log configuration
console.log("[NotificationWorker] Starting notification worker...");
console.log("[NotificationWorker] Redis:", `${redisConfig.REDIS_HOST}:${redisConfig.REDIS_PORT}`);
console.log("[NotificationWorker] SMTP:", process.env.SMTP_HOST || "localhost");
console.log("[NotificationWorker] Queue:", "notifications");

// Create and start worker
const worker = createNotificationWorker();

// Graceful shutdown
async function shutdown() {
  console.log("[NotificationWorker] Shutting down gracefully...");
  await worker.close();
  console.log("[NotificationWorker] Worker closed");
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

// Health check endpoint (if running as HTTP server)
if (process.env.ENABLE_HEALTH_SERVER === "true") {
  (async () => {
    const express = await import("express");
    const app = express.default();

    app.get("/health", (_, res) => {
      res.json({
        status: "ok",
        service: "notification-worker",
        timestamp: new Date().toISOString(),
      });
    });

    const PORT = process.env.PORT || 3006;
    app.listen(PORT, () => {
      console.log(`[NotificationWorker] Health server listening on port ${PORT}`);
    });
  })();
}

export default worker;
