export interface ValidationIssue {
  field: string;
  message: string;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errors?: ValidationIssue[];
  public readonly isOperational = true;

  constructor(
    statusCode: number,
    message: string,
    errors?: ValidationIssue[],
  ) {
    super(message);

    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errors = errors;

    Error.captureStackTrace?.(this, AppError);
  }
}
