/**
 * Unit tests for JWT utilities
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  extractToken,
  decodeToken,
  type TokenPayload,
} from "../utils/jwt";

// Mock environment variables
const mockEnv = {
  JWT_ACCESS_SECRET: "test_access_secret",
  JWT_REFRESH_SECRET: "test_refresh_secret",
  JWT_ACCESS_TTL: "15m",
  JWT_REFRESH_TTL: "7d",
};

vi.mock("../config/env", () => ({
  env: mockEnv,
}));

describe("JWT Utilities", () => {
  const mockPayload: Omit<TokenPayload, "iat" | "exp"> = {
    userId: "user_123",
    email: "test@example.com",
    role: "member",
    tokenId: "token_123",
  };

  describe("generateAccessToken", () => {
    it("should generate a valid access token", () => {
      const token = generateAccessToken(mockPayload);
      expect(token).toBeDefined();
      expect(typeof token).toBe("string");
      expect(token.split(".")).toHaveLength(3); // JWT has 3 parts
    });

    it("should include correct payload in token", () => {
      const token = generateAccessToken(mockPayload);
      const decoded = decodeToken(token);
      expect(decoded?.userId).toBe(mockPayload.userId);
      expect(decoded?.email).toBe(mockPayload.email);
      expect(decoded?.role).toBe(mockPayload.role);
    });
  });

  describe("generateRefreshToken", () => {
    it("should generate a valid refresh token", () => {
      const token = generateRefreshToken(mockPayload);
      expect(token).toBeDefined();
      expect(typeof token).toBe("string");
      expect(token.split(".")).toHaveLength(3);
    });
  });

  describe("verifyAccessToken", () => {
    it("should verify a valid access token", () => {
      const token = generateAccessToken(mockPayload);
      const decoded = verifyAccessToken(token);
      expect(decoded.userId).toBe(mockPayload.userId);
      expect(decoded.email).toBe(mockPayload.email);
      expect(decoded.role).toBe(mockPayload.role);
    });

    it("should throw on invalid token", () => {
      expect(() => verifyAccessToken("invalid.token.here")).toThrow();
    });

    it("should throw on token signed with wrong secret", () => {
      const token = generateAccessToken(mockPayload);
      // Change secret to wrong one
      vi.mocked(require("../config/env").env).JWT_ACCESS_SECRET = "wrong_secret";
      expect(() => verifyAccessToken(token)).toThrow();
      // Restore
      vi.mocked(require("../config/env").env).JWT_ACCESS_SECRET = mockEnv.JWT_ACCESS_SECRET;
    });
  });

  describe("verifyRefreshToken", () => {
    it("should verify a valid refresh token", () => {
      const token = generateRefreshToken(mockPayload);
      const decoded = verifyRefreshToken(token);
      expect(decoded.userId).toBe(mockPayload.userId);
      expect(decoded.email).toBe(mockPayload.email);
    });

    it("should throw on invalid token", () => {
      expect(() => verifyRefreshToken("invalid.token.here")).toThrow();
    });
  });

  describe("extractToken", () => {
    it("should extract token from valid Bearer header", () => {
      const token = "valid.jwt.token";
      const header = `Bearer ${token}`;
      expect(extractToken(header)).toBe(token);
    });

    it("should return null for missing header", () => {
      expect(extractToken(undefined)).toBeNull();
    });

    it("should return null for malformed header", () => {
      expect(extractToken("InvalidFormat token")).toBeNull();
    });

    it("should return null for header without Bearer prefix", () => {
      expect(extractToken("justa.token")).toBeNull();
    });
  });

  describe("decodeToken", () => {
    it("should decode token without verification", () => {
      const token = generateAccessToken(mockPayload);
      const decoded = decodeToken(token);
      expect(decoded).not.toBeNull();
      expect(decoded?.userId).toBe(mockPayload.userId);
    });

    it("should return null for invalid token", () => {
      expect(decodeToken("invalid")).toBeNull();
    });
  });
});
