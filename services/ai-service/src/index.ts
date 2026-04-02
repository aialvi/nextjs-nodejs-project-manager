/**
 * @project-manager/ai-service
 *
 * AI service - Claude-powered task description + subtask generation
 * Port: 3003
 */

import express, { type Request, type Response, type NextFunction } from "express";
import type { Express } from "express";
import helmet from "helmet";
import cors from "cors";
import aiRoutes from "./routes/ai";
import { errorHandler, notFound } from "./middleware/errorHandler";
import {
  register,
  httpRequestCounter,
  httpRequestDuration,
} from "./metrics/prometheus";

const app: Express = express();
const PORT = process.env.PORT || 3003;

// Security middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGINS?.split(",") || "*",
    credentials: true,
  }),
);

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request ID middleware
app.use((req: Request, _res: Response, next: NextFunction) => {
  req.headers["x-request-id"] = req.headers["x-request-id"] || `req_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  next();
});

// Metrics middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();

  res.on("finish", () => {
    const duration = (Date.now() - start) / 1000;
    const route = req.route?.path || req.path;

    httpRequestCounter.inc({
      method: req.method,
      route,
      status_code: res.statusCode,
    });

    httpRequestDuration.observe(
      {
        method: req.method,
        route,
        status_code: res.statusCode,
      },
      duration,
    );
  });

  next();
});

// Request logging
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    console.log(
      JSON.stringify({
        level: "info",
        method: req.method,
        path: req.path,
        status: res.statusCode,
        duration: `${duration}ms`,
        requestId: req.headers["x-request-id"],
        service: "ai-service",
        timestamp: new Date().toISOString(),
      }),
    );
  });
  next();
});

// Health check
app.get("/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    service: "ai-service",
    timestamp: new Date().toISOString(),
  });
});

// Metrics endpoint for Prometheus
app.get("/metrics", async (_req: Request, res: Response) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});

// AI routes
app.use("/ai", aiRoutes);

// 404 handler
app.use(notFound);

// Error handler
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`AI service listening on port ${PORT}`);
});

export default app;
