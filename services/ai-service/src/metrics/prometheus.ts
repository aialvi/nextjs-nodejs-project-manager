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
 * AI API request counter
 */
export const aiRequestCounter = new Counter({
  name: "ai_requests_total",
  help: "Total number of AI API requests",
  labelNames: ["endpoint", "model", "success"],
  registers: [register],
});

/**
 * AI API request duration histogram
 */
export const aiRequestDuration = new Histogram({
  name: "ai_request_duration_seconds",
  help: "Duration of AI API requests in seconds",
  labelNames: ["endpoint", "model"],
  buckets: [0.5, 1, 2, 5, 10, 30, 60, 120],
  registers: [register],
});

/**
 * AI tokens counter
 */
export const aiTokensCounter = new Counter({
  name: "ai_tokens_total",
  help: "Total number of AI tokens processed",
  labelNames: ["type", "model"],
  registers: [register],
});

/**
 * Streaming response duration histogram
 */
export const streamingDuration = new Histogram({
  name: "ai_streaming_duration_seconds",
  help: "Duration of AI streaming responses in seconds",
  labelNames: ["endpoint"],
  buckets: [0.5, 1, 2, 5, 10, 30, 60, 120],
  registers: [register],
});
