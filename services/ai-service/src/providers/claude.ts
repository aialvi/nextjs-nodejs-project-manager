import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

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

export async function generateDescription(
  options: GenerateDescriptionOptions,
): Promise<string> {
  const { title, projectContext, existingTasks } = options;

  const systemPrompt =
    "You are a helpful project management assistant. Generate clear, concise task descriptions based on the task title and project context.";

  let userPrompt = `Generate a description for a task titled: "${title}"`;

  if (projectContext) {
    userPrompt += `\n\nProject context: ${projectContext}`;
  }

  if (existingTasks && existingTasks.length > 0) {
    userPrompt += `\n\nRelated tasks:\n${existingTasks.join("\n")}`;
  }

  userPrompt +=
    "\n\nProvide a 2-3 sentence description that explains the purpose of this task and what needs to be done.";

  const message = await anthropic.messages.create({
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 500,
    system: systemPrompt,
    messages: [
      {
        role: "user",
        content: userPrompt,
      },
    ],
  });

  return message.content[0].type === "text" ? message.content[0].text : "";
}

export async function suggestSubtasks(
  options: SuggestSubtasksOptions,
): Promise<string[]> {
  const { title, description, projectContext } = options;

  const systemPrompt =
    "You are a helpful project management assistant. Break down tasks into actionable subtasks.";

  let userPrompt = `Suggest 3-5 subtasks for: "${title}"`;

  if (description) {
    userPrompt += `\n\nDescription: ${description}`;
  }

  if (projectContext) {
    userPrompt += `\n\nProject context: ${projectContext}`;
  }

  userPrompt += `\n\nReturn each subtask on a new line, starting with a dash (-). Make them specific and actionable.`;

  const message = await anthropic.messages.create({
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 1000,
    system: systemPrompt,
    messages: [
      {
        role: "user",
        content: userPrompt,
      },
    ],
  });

  const content = message.content[0].type === "text" ? message.content[0].text : "";

  // Parse subtasks from response
  const subtasks = content
    .split("\n")
    .map((line) => line.replace(/^-\s*/, "").trim())
    .filter((line) => line.length > 0);

  return subtasks.slice(0, 5); // Max 5 subtasks
}

// Streaming version for real-time responses
export async function* streamGenerateDescription(
  options: GenerateDescriptionOptions,
): AsyncGenerator<string> {
  const { title, projectContext, existingTasks } = options;

  const systemPrompt =
    "You are a helpful project management assistant. Generate clear, concise task descriptions based on the task title and project context.";

  let userPrompt = `Generate a description for a task titled: "${title}"`;

  if (projectContext) {
    userPrompt += `\n\nProject context: ${projectContext}`;
  }

  if (existingTasks && existingTasks.length > 0) {
    userPrompt += `\n\nRelated tasks:\n${existingTasks.join("\n")}`;
  }

  userPrompt +=
    "\n\nProvide a 2-3 sentence description that explains the purpose of this task and what needs to be done.";

  const stream = await anthropic.messages.create({
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 500,
    system: systemPrompt,
    messages: [
      {
        role: "user",
        content: userPrompt,
      },
    ],
    stream: true,
  });

  for await (const event of stream) {
    if (
      event.type === "content_block_delta" &&
      event.delta.type === "text_delta"
    ) {
      yield event.delta.text;
    }
  }
}

export async function* streamSuggestSubtasks(
  options: SuggestSubtasksOptions,
): AsyncGenerator<string> {
  const { title, description, projectContext } = options;

  const systemPrompt =
    "You are a helpful project management assistant. Break down tasks into actionable subtasks.";

  let userPrompt = `Suggest 3-5 subtasks for: "${title}"`;

  if (description) {
    userPrompt += `\n\nDescription: ${description}`;
  }

  if (projectContext) {
    userPrompt += `\n\nProject context: ${projectContext}`;
  }

  userPrompt += `\n\nReturn each subtask on a new line, starting with a dash (-). Make them specific and actionable.`;

  const stream = await anthropic.messages.create({
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 1000,
    system: systemPrompt,
    messages: [
      {
        role: "user",
        content: userPrompt,
      },
    ],
    stream: true,
  });

  for await (const event of stream) {
    if (
      event.type === "content_block_delta" &&
      event.delta.type === "text_delta"
    ) {
      yield event.delta.text;
    }
  }
}
