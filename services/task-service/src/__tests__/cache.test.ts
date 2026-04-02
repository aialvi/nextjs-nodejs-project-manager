/**
 * Unit tests for cache service
 */

import { describe, it, expect, beforeEach, vi } from "vitest";

// Mock Redis client
const mockRedis = {
  connect: vi.fn(),
  get: vi.fn(),
  set: vi.fn(),
  setex: vi.fn(),
  del: vi.fn(),
  keys: vi.fn(),
  mget: vi.fn(),
  pipeline: vi.fn(() => ({
    set: vi.fn(),
    setex: vi.fn(),
    exec: vi.fn(),
  })),
  quit: vi.fn(),
};

vi.mock("@project-manager/shared", () => ({
  createRedisClient: () => mockRedis,
  redisConfigSchema: {
    parse: vi.fn((v) => v),
  },
  RedisKeys: {},
  RedisTTL: {},
}));

vi.mock("../config/env", () => ({
  env: {
    REDIS_HOST: "localhost",
    REDIS_PORT: 6379,
    REDIS_PASSWORD: "",
  },
}));

import {
  getCache,
  setCache,
  deleteCache,
  deletePattern,
  invalidateProject,
  invalidateTask,
  invalidateUserProjects,
  cacheAside,
  getMultiCache,
  setMultiCache,
} from "../cache/cache.service";

describe("Cache Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getCache", () => {
    it("should return parsed JSON data on cache hit", async () => {
      const testData = { id: "1", name: "Test" };
      mockRedis.get.mockResolvedValueOnce(JSON.stringify(testData));

      const result = await getCache("test:key");
      expect(result).toEqual(testData);
      expect(mockRedis.connect).toHaveBeenCalled();
    });

    it("should return null on cache miss", async () => {
      mockRedis.get.mockResolvedValueOnce(null);

      const result = await getCache("test:key");
      expect(result).toBeNull();
    });

    it("should return null for invalid JSON", async () => {
      mockRedis.get.mockResolvedValueOnce("invalid json{");

      const result = await getCache("test:key");
      expect(result).toBeNull();
    });
  });

  describe("setCache", () => {
    it("should set cache with TTL", async () => {
      mockRedis.setex.mockResolvedValueOnce("OK");

      await setCache("test:key", { data: "test" }, 60);
      expect(mockRedis.setex).toHaveBeenCalledWith("test:key", 60, '{"data":"test"}');
    });

    it("should set cache without TTL", async () => {
      mockRedis.set.mockResolvedValueOnce("OK");

      await setCache("test:key", { data: "test" });
      expect(mockRedis.set).toHaveBeenCalledWith("test:key", '{"data":"test"}');
    });
  });

  describe("deleteCache", () => {
    it("should delete provided keys", async () => {
      mockRedis.del.mockResolvedValueOnce(1);

      await deleteCache("key1", "key2");
      expect(mockRedis.del).toHaveBeenCalledWith("key1", "key2");
    });

    it("should not call del if no keys provided", async () => {
      await deleteCache();
      expect(mockRedis.del).not.toHaveBeenCalled();
    });
  });

  describe("deletePattern", () => {
    it("should delete keys matching pattern", async () => {
      mockRedis.keys.mockResolvedValueOnce(["key1", "key2"]);
      mockRedis.del.mockResolvedValueOnce(2);

      const count = await deletePattern("task:project:123*");
      expect(count).toBe(2);
      expect(mockRedis.keys).toHaveBeenCalledWith("task:project:123*");
      expect(mockRedis.del).toHaveBeenCalledWith("key1", "key2");
    });

    it("should return 0 when no keys match", async () => {
      mockRedis.keys.mockResolvedValueOnce([]);

      const count = await deletePattern("nonexistent*");
      expect(count).toBe(0);
      expect(mockRedis.del).not.toHaveBeenCalled();
    });
  });

  describe("invalidateProject", () => {
    it("should delete all project-related cache patterns", async () => {
      mockRedis.keys.mockResolvedValueOnce(["key1"]);
      mockRedis.del.mockResolvedValueOnce(1);

      await invalidateProject("proj_123");
      expect(mockRedis.keys).toHaveBeenCalledWith("task:project:proj_123*");
    });
  });

  describe("invalidateTask", () => {
    it("should delete task cache", async () => {
      mockRedis.del.mockResolvedValueOnce(1);

      await invalidateTask("task_123");
      expect(mockRedis.del).toHaveBeenCalledWith("task:task_123");
    });
  });

  describe("invalidateUserProjects", () => {
    it("should delete user projects cache", async () => {
      mockRedis.keys.mockResolvedValueOnce(["key1"]);
      mockRedis.del.mockResolvedValueOnce(1);

      await invalidateUserProjects("user_123");
      expect(mockRedis.keys).toHaveBeenCalledWith("task:user:user_123:projects*");
    });
  });

  describe("cacheAside", () => {
    it("should return cached value on hit", async () => {
      const cachedData = { id: "1", name: "Cached" };
      mockRedis.get.mockResolvedValueOnce(JSON.stringify(cachedData));

      const fetchFn = vi.fn().mockResolvedValue({ id: "1", name: "Fresh" });
      const result = await cacheAside("test:key", 60, fetchFn);

      expect(result).toEqual(cachedData);
      expect(fetchFn).not.toHaveBeenCalled();
    });

    it("should fetch and cache on miss", async () => {
      const freshData = { id: "1", name: "Fresh" };
      mockRedis.get.mockResolvedValueOnce(null);
      mockRedis.setex.mockResolvedValueOnce("OK");

      const fetchFn = vi.fn().mockResolvedValue(freshData);
      const result = await cacheAside("test:key", 60, fetchFn);

      expect(result).toEqual(freshData);
      expect(fetchFn).toHaveBeenCalled();
      expect(mockRedis.setex).toHaveBeenCalledWith("test:key", 60, JSON.stringify(freshData));
    });
  });

  describe("getMultiCache", () => {
    it("should return map of cached values", async () => {
      mockRedis.mget.mockResolvedValueOnce([
        JSON.stringify({ id: "1" }),
        null,
        JSON.stringify({ id: "2" }),
      ]);

      const result = await getMultiCache(["key1", "key2", "key3"]);

      expect(result.size).toBe(2);
      expect(result.get("key1")).toEqual({ id: "1" });
      expect(result.get("key3")).toEqual({ id: "2" });
    });

    it("should return empty map for empty keys", async () => {
      const result = await getMultiCache([]);
      expect(result.size).toBe(0);
      expect(mockRedis.mget).not.toHaveBeenCalled();
    });
  });

  describe("setMultiCache", () => {
    it("should set multiple cache values", async () => {
      const pipeline = {
        setex: vi.fn(),
        set: vi.fn(),
        exec: vi.fn().mockResolvedValueOnce([]),
      };
      mockRedis.pipeline.mockReturnValueOnce(pipeline);

      const entries = new Map([
        ["key1", { id: "1" }],
        ["key2", { id: "2" }],
      ]);

      await setMultiCache(entries, 60);

      expect(pipeline.setex).toHaveBeenCalledTimes(2);
      expect(pipeline.exec).toHaveBeenCalled();
    });
  });
});
