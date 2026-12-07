import type { Response } from 'express';

import type { ValidationIssue } from './AppError';

export interface SuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface ErrorResponse {
  success: false;
  message: string;
  errors?: ValidationIssue[];
}

export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  message: string,
  data: T,
): Response {
  const body: SuccessResponse<T> = { success: true, message, data };

  return res.status(statusCode).json(body);
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  errors?: ValidationIssue[],
): Response {
  const body: ErrorResponse = errors
    ? { success: false, message, errors }
    : { success: false, message };

  return res.status(statusCode).json(body);
}
