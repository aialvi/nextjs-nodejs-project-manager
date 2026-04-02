import { env } from "./env";

const AI_SERVICE_URL = env.NEXT_PUBLIC_API_URL.replace(":3000", ":3003");

export interface GenerateDescriptionOptions {
  title: string;
  projectContext?: string;
  existingTasks?: string[];
}

export interface SuggestSubtasksOptions {
  title: string;
  description?: string;
  projectContext?: string;
}

/**
 * Generate a task description using AI
 */
export async function generateDescription(
  options: GenerateDescriptionOptions,
): Promise<string> {
  const response = await fetch(`${AI_SERVICE_URL}/ai/generate-description`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(options),
  });

  if (!response.ok) {
    throw new Error("Failed to generate description");
  }

  const data = await response.json();
  return data.description;
}

/**
 * Suggest subtasks using AI
 */
export async function suggestSubtasks(
  options: SuggestSubtasksOptions,
): Promise<string[]> {
  const response = await fetch(`${AI_SERVICE_URL}/ai/suggest-subtasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(options),
  });

  if (!response.ok) {
    throw new Error("Failed to suggest subtasks");
  }

  const data = await response.json();
  return data.subtasks;
}

/**
 * Stream a task description using AI (Server-Sent Events)
 */
export async function* streamGenerateDescription(
  options: GenerateDescriptionOptions,
): AsyncGenerator<string> {
  const response = await fetch(`${AI_SERVICE_URL}/ai/stream/generate-description`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(options),
  });

  if (!response.ok) {
    throw new Error("Failed to generate description");
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error("No response body");
  }

  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6);
          if (data === "[DONE]") return;

          try {
            const parsed = JSON.parse(data);
            if (parsed.chunk) {
              yield parsed.chunk;
            } else if (parsed.error) {
              throw new Error(parsed.error);
            }
          } catch {
            // Skip invalid JSON
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Stream subtask suggestions using AI (Server-Sent Events)
 */
export async function* streamSuggestSubtasks(
  options: SuggestSubtasksOptions,
): AsyncGenerator<string> {
  const response = await fetch(`${AI_SERVICE_URL}/ai/stream/suggest-subtasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(options),
  });

  if (!response.ok) {
    throw new Error("Failed to suggest subtasks");
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error("No response body");
  }

  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6);
          if (data === "[DONE]") return;

          try {
            const parsed = JSON.parse(data);
            if (parsed.chunk) {
              yield parsed.chunk;
            } else if (parsed.error) {
              throw new Error(parsed.error);
            }
          } catch {
            // Skip invalid JSON
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
