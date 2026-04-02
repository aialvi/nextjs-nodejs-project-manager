import { Counter, Histogram, Registry } from "prom-client";

// Create a custom registry for the audit worker
export const register = new Registry();

// Add default metrics (CPU, memory, etc.)
// import { collectDefaultMetrics } from 'prom-client';
// collectDefaultMetrics({ register });

/**
 * Audit events counter
 * Labels: action, entity_type, project_id (optional)
 */
export const auditEventsCounter = new Counter({
  name: "audit_events_total",
  help: "Total number of audit events processed",
  labelNames: ["action", "entity_type", "has_project"] as const,
  registers: [register],
});

/**
 * Audit processing duration histogram
 * Labels: action, entity_type
 */
export const auditProcessingDuration = new Histogram({
  name: "audit_processing_duration_seconds",
  help: "Duration of audit event processing in seconds",
  labelNames: ["action", "entity_type"] as const,
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [register],
});

/**
 * Audit write errors counter
 * Labels: error_type, action
 */
export const auditErrorsCounter = new Counter({
  name: "audit_errors_total",
  help: "Total number of audit event processing errors",
  labelNames: ["error_type", "action"] as const,
  registers: [register],
});

/**
 * BullMQ job metrics
 */
export const bullmqJobsProcessed = new Counter({
  name: "audit_bullmq_jobs_processed_total",
  help: "Total number of BullMQ jobs processed",
  labelNames: ["status"] as const,
  registers: [register],
});

export const bullmqJobDuration = new Histogram({
  name: "audit_bullmq_job_duration_seconds",
  help: "Duration of BullMQ job processing in seconds",
  labelNames: ["status"] as const,
  buckets: [0.1, 0.5, 1, 2, 5, 10, 30, 60],
  registers: [register],
});

/**
 * Database write metrics
 */
export const dbWriteDuration = new Histogram({
  name: "audit_db_write_duration_seconds",
  help: "Duration of database writes in seconds",
  labelNames: ["operation"] as const,
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1],
  registers: [register],
});

export const dbWriteErrors = new Counter({
  name: "audit_db_write_errors_total",
  help: "Total number of database write errors",
  labelNames: ["operation", "error_type"] as const,
  registers: [register],
});
