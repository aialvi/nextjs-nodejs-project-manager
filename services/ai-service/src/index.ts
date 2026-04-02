/**
 * @project-manager/ai-service
 *
 * AI service - Claude-powered task description + subtask generation
 * Port: 3003
 */

import express from "express";
import helmet from "helmet";
import cors from "cors";
import aiRoutes from "./routes/ai";
import { errorHandler, notFound } from "./middleware/errorHandler";

const app = express();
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

// Request logging
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "ai-service",
    timestamp: new Date().toISOString(),
  });
});

// Metrics endpoint
app.get("/metrics", (req, res) => {
  res.json({
    service: "ai-service",
    uptime: process.uptime(),
  });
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
