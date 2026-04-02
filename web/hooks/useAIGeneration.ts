"use client";

import { useState, useCallback, useRef } from "react";
import {
  streamGenerateDescription,
  streamSuggestSubtasks,
  type GenerateDescriptionOptions,
  type SuggestSubtasksOptions,
} from "@/lib/ai";

export function useAIGeneration() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedText, setGeneratedText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const generateDescription = useCallback(async (options: GenerateDescriptionOptions) => {
    setIsGenerating(true);
    setGeneratedText("");
    setError(null);

    try {
      const stream = streamGenerateDescription(options);
      let fullText = "";

      for await (const chunk of stream) {
        fullText += chunk;
        setGeneratedText(fullText);
      }

      return fullText;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to generate";
      setError(message);
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const suggestSubtasks = useCallback(async (options: SuggestSubtasksOptions) => {
    setIsGenerating(true);
    setGeneratedText("");
    setError(null);

    try {
      const stream = streamSuggestSubtasks(options);
      let fullText = "";

      for await (const chunk of stream) {
        fullText += chunk;
        setGeneratedText(fullText);
      }

      // Parse subtasks from response
      const subtasks = fullText
        .split("\n")
        .map((line) => line.replace(/^-\s*/, "").trim())
        .filter((line) => line.length > 0);

      return subtasks;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to generate";
      setError(message);
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const reset = useCallback(() => {
    setGeneratedText("");
    setError(null);
  }, []);

  return {
    isGenerating,
    generatedText,
    error,
    generateDescription,
    suggestSubtasks,
    reset,
  };
}
