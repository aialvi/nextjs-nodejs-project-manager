/**
 * @project-manager/audit-worker
 *
 * Audit worker - BullMQ consumer for audit queue
 * Port: 3007
 */

import express from "express";
import { createAuditWorker, closePrisma, getMetrics } from "./processors/auditProcessor";
import { redisConfigSchema } from "@project-manager/shared/redis";
import { collectDefaultMetrics } from "prom-client";
import { register as metricsRegistry } from "./metrics/prometheus";

// Enable default metrics collection (CPU, memory, etc.)
collectDefaultMetrics({ register: metricsRegistry });

// Validate environment
const redisConfig = redisConfigSchema.parse(process.env);

// Log configuration
console.log("[AuditWorker] Starting audit worker...");
console.log("[AuditWorker] Redis:", `${redisConfig.REDIS_HOST}:${redisConfig.REDIS_PORT}`);
console.log("[AuditWorker] Database:", process.env.DATABASE_URL ? "Configured" : "Not configured");
console.log("[AuditWorker] Queue:", "audit");

// Create and start worker
const worker = createAuditWorker();

// Create Express app for health/metrics endpoints
const app = express();
const PORT = process.env.PORT || 3007;

// Health check endpoint
app.get("/health", (_, res) => {
  res.json({
    status: "ok",
    service: "audit-worker",
    timestamp: new Date().toISOString(),
  });
});

// Metrics endpoint for Prometheus
app.get("/metrics", async (_, res) => {
  try {
    const metrics = await getMetrics();
    res.set("Content-Type", metricsRegistry.contentType);
    res.end(metrics);
  } catch (error) {
    console.error("[AuditWorker] Metrics error:", error);
    res.status(500).json({ error: "Failed to collect metrics" });
  }
});

// Start HTTP server
const server = app.listen(PORT, () => {
  console.log(`[AuditWorker] HTTP server listening on port ${PORT}`);
  console.log(`[AuditWorker] Metrics available at http://localhost:${PORT}/metrics`);
});

// Graceful shutdown
async function shutdown() {
  console.log("[AuditWorker] Shutting down gracefully...");

  // Close HTTP server
  server.close(() => {
    console.log("[AuditWorker] HTTP server closed");
  });

  // Close BullMQ worker
  await worker.close();
  console.log("[AuditWorker] Worker closed");

  // Close Prisma connection
  await closePrisma();
  console.log("[AuditWorker] Prisma connection closed");

  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

export default worker;
