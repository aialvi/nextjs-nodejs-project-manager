import { Router } from "express";
import {
  generateDescription,
  suggestSubtasks,
  streamGenerateDescription,
  streamSuggestSubtasks,
} from "../providers/claude";

const router = Router();

/**
 * POST /generate-description
 * Generate a task description using Claude
 * Body: { title: string, projectContext?: string, existingTasks?: string[] }
 */
router.post("/generate-description", async (req, res) => {
  try {
    const { title, projectContext, existingTasks } = req.body;

    if (!title || typeof title !== "string") {
      return res.status(400).json({ error: "Title is required" });
    }

    const description = await generateDescription({
      title,
      projectContext,
      existingTasks,
    });

    res.json({ description });
  } catch (error) {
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
    const { title, description, projectContext } = req.body;

    if (!title || typeof title !== "string") {
      return res.status(400).json({ error: "Title is required" });
    }

    const subtasks = await suggestSubtasks({
      title,
      description,
      projectContext,
    });

    res.json({ subtasks });
  } catch (error) {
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
    const { title, projectContext, existingTasks } = req.body;

    if (!title || typeof title !== "string") {
      return res.status(400).json({ error: "Title is required" });
    }

    // Set headers for SSE
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = streamGenerateDescription({
      title,
      projectContext,
      existingTasks,
    });

    for await (const chunk of stream) {
      res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
    }

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (error) {
    console.error("Error streaming description:", error);
    res.write(
      `data: ${JSON.stringify({ error: "Failed to generate description" })}\n\n`,
    );
    res.end();
  }
});

/**
 * POST /stream/suggest-subtasks
 * Stream subtask suggestions using Claude (Server-Sent Events)
 * Body: { title: string, description?: string, projectContext?: string }
 */
router.post("/stream/suggest-subtasks", async (req, res) => {
  try {
    const { title, description, projectContext } = req.body;

    if (!title || typeof title !== "string") {
      return res.status(400).json({ error: "Title is required" });
    }

    // Set headers for SSE
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = streamSuggestSubtasks({
      title,
      description,
      projectContext,
    });

    for await (const chunk of stream) {
      res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
    }

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (error) {
    console.error("Error streaming subtasks:", error);
    res.write(
      `data: ${JSON.stringify({ error: "Failed to suggest subtasks" })}\n\n`,
    );
    res.end();
  }
});

export default router;
