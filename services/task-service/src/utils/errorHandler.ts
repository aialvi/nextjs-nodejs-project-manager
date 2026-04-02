/**
 * Error handling utilities for task-service
 */

import type { Request, Response, NextFunction } from 'express';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public isOperational = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

/**
 * Async handler wrapper
 */
export function asyncHandler(fn: Function) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Error response formatter
 */
export interface ErrorResponse {
  error: string;
  message: string;
  details?: unknown;
  requestId?: string;
}

/**
 * Global error handler
 */
export function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const requestId = req.headers['x-request-id'] as string | undefined;

  // Handle known AppErrors
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.name,
      message: err.message,
      requestId,
    } as ErrorResponse);
    return;
  }

  // Handle Zod validation errors
  if (err.name === 'ZodError') {
    res.status(400).json({
      error: 'Validation Error',
      message: 'Invalid request data',
      details: (err as any).issues,
      requestId,
    } as ErrorResponse);
    return;
  }

  // Handle Prisma errors
  if (err.name === 'PrismaClientKnownRequestError') {
    const prismaErr = err as any;
    if (prismaErr.code === 'P2002') {
      res.status(409).json({
        error: 'Conflict',
        message: 'Resource already exists',
        requestId,
      } as ErrorResponse);
      return;
    }
    if (prismaErr.code === 'P2025') {
      res.status(404).json({
        error: 'Not Found',
        message: 'Resource not found',
        requestId,
      } as ErrorResponse);
      return;
    }
  }

  // Log unexpected errors
  console.error('[Task Service] Unexpected error:', {
    message: err.message,
    stack: err.stack,
    requestId,
  });

  // Generic server error
  res.status(500).json({
    error: 'Internal Server Error',
    message: 'An unexpected error occurred',
    requestId,
  } as ErrorResponse);
}
