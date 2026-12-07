import type { NextFunction, Request, Response } from 'express';

import { AppError, type ValidationIssue } from '../utils/AppError';
import { sendError } from '../utils/response';

interface PostgresError {
  code?: string;
  constraint?: string;
}

function isPostgresError(error: unknown): error is PostgresError {
  return typeof error === 'object' && error !== null && 'code' in error;
}

function isJwtError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  return (
    error.name === 'JsonWebTokenError' ||
    error.name === 'TokenExpiredError' ||
    error.name === 'NotBeforeError'
  );
}

export function notFoundHandler(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    const issues: ValidationIssue[] | undefined = err.errors;
    sendError(res, err.statusCode, err.message, issues);
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    sendError(res, 400, 'Invalid JSON body');
    return;
  }

  if (isJwtError(err)) {
    sendError(res, 401, 'Invalid or expired token');
    return;
  }

  if (isPostgresError(err)) {
    if (err.code === '23505') {
      const isEmail =
        typeof err.constraint === 'string' && err.constraint.includes('email');
      sendError(res, 409, isEmail ? 'Email already registered' : 'Duplicate value');
      return;
    }

    if (err.code === '23503') {
      sendError(res, 400, 'Related record does not exist');
      return;
    }

    if (err.code === '23502' || err.code === '23514' || err.code === '22003') {
      sendError(res, 400, 'Invalid data');
      return;
    }
  }

  console.error('Unhandled error:', err);
  sendError(res, 500, 'Internal server error');
}
