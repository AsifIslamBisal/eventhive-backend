import { z } from 'zod';

import { AppError, type ValidationIssue } from './AppError';

export function validate<S extends z.ZodType>(
  schema: S,
  data: unknown,
): z.output<S> {
  const result = schema.safeParse(data);

  if (!result.success) {
    const errors: ValidationIssue[] = result.error.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join('.') : 'body',
      message: issue.message,
    }));

    throw new AppError(400, 'Validation Error', errors);
  }

  return result.data;
}
