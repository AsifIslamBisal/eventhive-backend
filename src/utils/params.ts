import { z } from 'zod';

import { AppError } from './AppError';

const idSchema = z.coerce.number().int().positive('ID must be a positive integer');

export function parseId(value: unknown): number {
  const result = idSchema.safeParse(value);

  if (!result.success) {
    throw new AppError(400, 'Validation Error', [
      { field: 'id', message: 'Invalid ID' },
    ]);
  }

  return result.data;
}
