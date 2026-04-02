import { Counter, Histogram, Registry, Gauge, collectDefaultMetrics } from "prom-client";

// Create a custom registry
export const register = new Registry();

// Enable default metrics collection (CPU, memory, etc.)
collectDefaultMetrics({ register });

/**
 * HTTP request counter
 */
export const httpRequestCounter = new Counter({
  name: "http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status_code"],
  registers: [register],
});

/**
 * HTTP request duration histogram
 */
export const httpRequestDuration = new Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code"],
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [register],
});

/**
 * Task operations counter
 */
export const taskOperationsCounter = new Counter({
  name: "task_operations_total",
  help: "Total number of task operations",
  labelNames: ["operation", "success"],
  registers: [register],
});

/**
 * Cache hit/miss counter
 */
export const cacheCounter = new Counter({
  name: "cache_operations_total",
  help: "Total number of cache operations",
  labelNames: ["operation", "hit"],
  registers: [register],
});

/**
 * Database query duration histogram
 */
export const dbQueryDuration = new Histogram({
  name: "db_query_duration_seconds",
  help: "Duration of database queries in seconds",
  labelNames: ["operation", "table"],
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1],
  registers: [register],
});

/**
 * Active projects gauge
 */
export const activeProjectsGauge = new Gauge({
  name: "active_projects_total",
  help: "Total number of active projects",
  registers: [register],
});
