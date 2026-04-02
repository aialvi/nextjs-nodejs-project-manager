import { Counter, Histogram, Registry, collectDefaultMetrics } from "prom-client";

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
 * Authentication events counter
 */
export const authEventsCounter = new Counter({
  name: "auth_events_total",
  help: "Total number of authentication events",
  labelNames: ["event_type", "success"],
  registers: [register],
});

/**
 * Active sessions gauge
 */
export const activeSessionsGauge = new Counter({
  name: "active_sessions_total",
  help: "Total number of active sessions",
  registers: [register],
});

/**
 * Token operations counter
 */
export const tokenOperationsCounter = new Counter({
  name: "token_operations_total",
  help: "Total number of token operations",
  labelNames: ["operation", "success"],
  registers: [register],
});
