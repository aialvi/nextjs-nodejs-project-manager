/**
 * Shared JWT utilities
 * Token generation, verification, and extraction
 */

import jwt from 'jsonwebtoken';

// Re-export types from types.ts
export type { JwtPayload, TokenPair } from './types';

/**
 * Generate a JWT token
 */
export function generateToken(
  payload: Record<string, unknown>,
  secret: string,
  expiresIn: string | number
): string {
  return jwt.sign(payload, secret, { expiresIn: expiresIn as any });
}

/**
 * Verify a JWT token with a specific secret
 */
export function verifyToken(token: string, secret: string): any {
  return jwt.verify(token, secret);
}

/**
 * Extract token from Authorization header
 */
export function extractToken(authHeader: string | undefined): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.substring(7);
}

/**
 * Decode token without verification
 */
export function decodeToken(token: string): any {
  return jwt.decode(token);
}
