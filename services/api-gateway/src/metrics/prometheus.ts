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
 * Rate limit counter
 */
export const rateLimitCounter = new Counter({
  name: "rate_limit_requests_total",
  help: "Total number of rate limited requests",
  labelNames: ["ip", "limit"],
  registers: [register],
});

/**
 * Proxy request counter
 */
export const proxyRequestCounter = new Counter({
  name: "proxy_requests_total",
  help: "Total number of proxied requests",
  labelNames: ["service", "method", "status_code"],
  registers: [register],
});

/**
 * Proxy request duration histogram
 */
export const proxyRequestDuration = new Histogram({
  name: "proxy_request_duration_seconds",
  help: "Duration of proxied requests in seconds",
  labelNames: ["service", "method", "status_code"],
  buckets: [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [register],
});
