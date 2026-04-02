"use client";

import { useState } from "react";
import { Sparkles, X, Loader2, Lightbulb, FileText } from "lucide-react";
import { useAIGeneration } from "@/hooks/useAIGeneration";
import type { Task } from "@/lib/queries";

interface AIAssistantPanelProps {
// projectId: string;
  projectDescription?: string;
  tasks: Task[];
  onApplyDescription?: (description: string) => void;
  onApplySubtasks?: (subtasks: string[]) => void;
  onClose?: () => void;
}

export function AIAssistantPanel({
// projectId,
  projectDescription,
  tasks,
  onApplyDescription,
  onApplySubtasks,
  onClose,
}: AIAssistantPanelProps) {
  const [mode, setMode] = useState<"description" | "subtasks">("description");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const { isGenerating, generatedText, error, generateDescription, suggestSubtasks, reset } =
    useAIGeneration();

  const handleGenerate = async () => {
    if (!taskTitle.trim()) return;

    reset();

    const existingTasks = tasks.slice(0, 5).map((t) => `- ${t.title}: ${t.description || ""}`);

    if (mode === "description") {
      await generateDescription({
        title: taskTitle,
        projectContext: projectDescription,
        existingTasks,
      });
    } else {
      const subtasks = await suggestSubtasks({
        title: taskTitle,
        description: taskDescription || undefined,
        projectContext: projectDescription,
      });
      if (subtasks && onApplySubtasks) {
        onApplySubtasks(subtasks);
      }
    }
  };

  const handleApply = () => {
    if (mode === "description" && onApplyDescription && generatedText) {
      onApplyDescription(generatedText);
    }
  };

  return (
    <div className="w-80 bg-gray-50 dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-purple-500" />
          <h2 className="font-semibold text-gray-900 dark:text-white">AI Assistant</h2>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Mode Selector */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex gap-2">
          <button
            onClick={() => setMode("description")}
            className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
              mode === "description"
                ? "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400"
                : "bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-600"
            }`}
          >
            <FileText className="h-4 w-4" />
            Description
          </button>
          <button
            onClick={() => setMode("subtasks")}
            className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
              mode === "subtasks"
                ? "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400"
                : "bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-600"
            }`}
          >
            <Lightbulb className="h-4 w-4" />
            Subtasks
          </button>
        </div>
      </div>

      {/* Input Form */}
      <div className="p-4 space-y-4">
        <div>
          <label htmlFor="task-title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Task Title
          </label>
          <input
            id="task-title"
            type="text"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="e.g., Implement user authentication"
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        {mode === "subtasks" && (
          <div>
            <label htmlFor="task-desc" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description (optional)
            </label>
            <textarea
              id="task-desc"
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
              placeholder="Add more context about the task..."
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
            />
          </div>
        )}

        <button
          onClick={handleGenerate}
          disabled={!taskTitle.trim() || isGenerating}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              {mode === "description" ? "Generate Description" : "Suggest Subtasks"}
            </>
          )}
        </button>
      </div>

      {/* Output */}
      {(generatedText || error) && (
        <div className="flex-1 px-4 pb-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
            {error ? (
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            ) : (
              <>
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                    {generatedText}
                    {isGenerating && (
                      <span className="inline-block w-2 h-4 bg-purple-500 animate-pulse ml-1" />
                    )}
                  </p>
                </div>
                {!isGenerating && mode === "description" && onApplyDescription && (
                  <button
                    onClick={handleApply}
                    className="mt-3 w-full px-3 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors"
                  >
                    Apply Description
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!generatedText && !error && !isGenerating && (
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center">
            <Sparkles className="h-12 w-12 text-purple-400 mx-auto mb-3" />
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Enter a task title and let AI help you create descriptions or break down tasks into subtasks.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
