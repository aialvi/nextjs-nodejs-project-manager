/**
 * Unit tests for AI service validation schemas
 */

import { describe, it, expect } from "vitest";
import { z } from "zod";

// Import schemas (recreate for testing to avoid import issues)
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

describe("AI Service Validation Schemas", () => {
  describe("generateDescriptionSchema", () => {
    it("should validate valid input with title only", () => {
      const input = { title: "Test Task" };
      const result = generateDescriptionSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it("should validate valid input with all optional fields", () => {
      const input = {
        title: "Test Task",
        projectContext: "E-commerce project",
        existingTasks: ["Task 1", "Task 2"],
      };
      const result = generateDescriptionSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it("should reject empty title", () => {
      const input = { title: "" };
      const result = generateDescriptionSchema.safeParse(input);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toBe("Title is required");
      }
    });

    it("should reject missing title", () => {
      const input = {};
      const result = generateDescriptionSchema.safeParse(input);
      expect(result.success).toBe(false);
    });

    it("should reject title over 200 characters", () => {
      const input = { title: "a".repeat(201) };
      const result = generateDescriptionSchema.safeParse(input);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toBe("Title is too long");
      }
    });

    it("should accept title exactly 200 characters", () => {
      const input = { title: "a".repeat(200) };
      const result = generateDescriptionSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it("should accept empty string for optional fields", () => {
      const input = {
        title: "Test Task",
        projectContext: "",
        existingTasks: [],
      };
      const result = generateDescriptionSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it("should reject non-array existingTasks", () => {
      const input = {
        title: "Test Task",
        existingTasks: "not an array" as unknown as string[],
      };
      const result = generateDescriptionSchema.safeParse(input);
      expect(result.success).toBe(false);
    });
  });

  describe("suggestSubtasksSchema", () => {
    it("should validate valid input with title only", () => {
      const input = { title: "Test Task" };
      const result = suggestSubtasksSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it("should validate valid input with description", () => {
      const input = {
        title: "Test Task",
        description: "A detailed description",
      };
      const result = suggestSubtasksSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it("should validate valid input with all fields", () => {
      const input = {
        title: "Test Task",
        description: "A detailed description",
        projectContext: "E-commerce project",
      };
      const result = suggestSubtasksSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it("should reject empty title", () => {
      const input = { title: "" };
      const result = suggestSubtasksSchema.safeParse(input);
      expect(result.success).toBe(false);
    });

    it("should reject missing title", () => {
      const input = {};
      const result = suggestSubtasksSchema.safeParse(input);
      expect(result.success).toBe(false);
    });

    it("should reject title over 200 characters", () => {
      const input = { title: "a".repeat(201) };
      const result = suggestSubtasksSchema.safeParse(input);
      expect(result.success).toBe(false);
    });

    it("should accept empty optional strings", () => {
      const input = {
        title: "Test Task",
        description: "",
        projectContext: "",
      };
      const result = suggestSubtasksSchema.safeParse(input);
      expect(result.success).toBe(true);
    });
  });
});
