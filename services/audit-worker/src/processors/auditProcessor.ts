import { Job, Worker } from "bullmq";
import { PrismaClient } from "@prisma/client";
import { createRedisClient, redisConfigSchema } from "@project-manager/shared/redis";
import type { AuditJobData, AuditData } from "../types";
import {
  auditEventsCounter,
  auditProcessingDuration,
  auditErrorsCounter,
  bullmqJobsProcessed,
  bullmqJobDuration,
  dbWriteDuration,
  dbWriteErrors,
  register,
} from "../metrics/prometheus";

// Load Redis config
const redisConfig = redisConfigSchema.parse(process.env);

// Create Redis connection for BullMQ
const connection = {
  host: redisConfig.REDIS_HOST,
  port: redisConfig.REDIS_PORT,
  password: redisConfig.REDIS_PASSWORD || undefined,
};

// Create Prisma client for ActivityLog writes
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

/**
 * Write audit event to database (ActivityLog)
 */
async function writeActivityLog(audit: AuditData): Promise<void> {
  const end = dbWriteDuration.startTimer({ operation: "activity_log_insert" });

  try {
    await prisma.activityLog.create({
      data: {
        entityType: audit.entityType,
        entityId: audit.entityId,
        action: audit.action,
        userId: audit.userId,
        projectId: audit.projectId || null,
        changes: (audit.changes as any) ?? undefined,
      },
    });

    end();
  } catch (error) {
    end();
    dbWriteErrors.inc({
      operation: "activity_log_insert",
      error_type: error instanceof Error ? error.name : "unknown",
    });
    throw error;
  }
}

/**
 * Process audit job
 */
export async function processAuditJob(job: Job<AuditJobData>) {
  const start = Date.now();
  const { audit } = job.data;

  console.log(`[AuditWorker] Processing ${audit.action} for ${audit.entityType}:${audit.entityId}`);

  const processingEnd = auditProcessingDuration.startTimer({
    action: audit.action,
    entity_type: audit.entityType,
  });

  try {
    // Write to ActivityLog table
    await writeActivityLog(audit);

    // Update metrics
    auditEventsCounter.inc({
      action: audit.action,
      entity_type: audit.entityType,
      has_project: audit.projectId ? "true" : "false",
    });

    processingEnd();

    const duration = (Date.now() - start) / 1000;
    bullmqJobsProcessed.inc({ status: "success" });
    bullmqJobDuration.observe({ status: "success" }, duration);

    console.log(`[AuditWorker] Completed ${audit.action} for ${audit.entityType}:${audit.entityId}`);

    return {
      success: true,
      duration,
    };
  } catch (error) {
    processingEnd();

    const duration = (Date.now() - start) / 1000;
    bullmqJobsProcessed.inc({ status: "error" });
    bullmqJobDuration.observe({ status: "error" }, duration);

    auditErrorsCounter.inc({
      error_type: error instanceof Error ? error.name : "unknown",
      action: audit.action,
    });

    console.error(`[AuditWorker] Failed ${audit.action}:`, error);

    throw error;
  }
}

/**
 * Create audit worker
 */
export function createAuditWorker() {
  const worker = new Worker<AuditJobData>(
    "audit",
    async (job) => {
      return await processAuditJob(job);
    },
    {
      connection,
      concurrency: parseInt(process.env.WORKER_CONCURRENCY || "10"),
    }
  );

  worker.on("completed", (job, result) => {
    console.log(`[AuditWorker] Job ${job.id} completed:`, result);
  });

  worker.on("failed", (job, err) => {
    console.error(`[AuditWorker] Job ${job?.id} failed:`, err.message);
  });

  worker.on("error", (err) => {
    console.error("[AuditWorker] Worker error:", err);
  });

  return worker;
}

/**
 * Get metrics for scraping
 */
export async function getMetrics(): Promise<string> {
  return await register.metrics();
}

/**
 * Close Prisma connection
 */
export async function closePrisma(): Promise<void> {
  await prisma.$disconnect();
}
