import { Router } from "express";
import type { Router as ExpressRouter } from "express";
import { z } from "zod";
import {
  generateDescription,
  suggestSubtasks,
  streamGenerateDescription,
  streamSuggestSubtasks,
} from "../providers/claude";

const router: ExpressRouter = Router();

// Validation schemas
const generateDescriptionSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title is too long"),
  projectContext: z.string().optional(),
  existingTasks: z.array(z.string()).optional(),
});

const suggestSubtasksSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title is too long"),
  description: z.string().optional(),
  projectContext: z.string().optional(),
});

/**
 * POST /generate-description
 * Generate a task description using Claude
 * Body: { title: string, projectContext?: string, existingTasks?: string[] }
 */
router.post("/generate-description", async (req, res) => {
  try {
    const input = generateDescriptionSchema.parse(req.body);

    const description = await generateDescription(input);

    res.json({ description });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: "Validation failed",
        details: error.errors,
      });
    }

    console.error("Error generating description:", error);
    res.status(500).json({
      error: "Failed to generate description",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

/**
 * POST /suggest-subtasks
 * Suggest subtasks for a task using Claude
 * Body: { title: string, description?: string, projectContext?: string }
 */
router.post("/suggest-subtasks", async (req, res) => {
  try {
    const input = suggestSubtasksSchema.parse(req.body);

    const subtasks = await suggestSubtasks(input);

    res.json({ subtasks });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: "Validation failed",
        details: error.errors,
      });
    }

    console.error("Error suggesting subtasks:", error);
    res.status(500).json({
      error: "Failed to suggest subtasks",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

/**
 * POST /stream/generate-description
 * Stream a task description using Claude (Server-Sent Events)
 * Body: { title: string, projectContext?: string, existingTasks?: string[] }
 */
router.post("/stream/generate-description", async (req, res) => {
  try {
    const input = generateDescriptionSchema.parse(req.body);

    // Set headers for SSE
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = streamGenerateDescription(input);

    for await (const chunk of stream) {
      res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
    }

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: "Validation failed",
        details: error.errors,
      });
    }

    console.error("Error streaming description:", error);
    res.status(500).json({
      error: "Failed to generate description",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

/**
 * POST /stream/suggest-subtasks
 * Stream subtask suggestions using Claude (Server-Sent Events)
 * Body: { title: string, description?: string, projectContext?: string }
 */
router.post("/stream/suggest-subtasks", async (req, res) => {
  try {
    const input = suggestSubtasksSchema.parse(req.body);

    // Set headers for SSE
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = streamSuggestSubtasks(input);

    for await (const chunk of stream) {
      res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
    }

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: "Validation failed",
        details: error.errors,
      });
    }

    console.error("Error streaming subtasks:", error);
    res.status(500).json({
      error: "Failed to suggest subtasks",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

export default router;
