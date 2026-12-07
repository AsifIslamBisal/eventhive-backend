import { z } from 'zod';

const dateField = z
  .string()
  .datetime({ message: 'Invalid event date' })
  .transform((value) => new Date(value));

const titleField = z
  .string()
  .trim()
  .min(1, 'Title is required')
  .max(200, 'Title must be at most 200 characters');

const descriptionField = z
  .string()
  .trim()
  .min(1, 'Description is required');

const categoryField = z
  .string()
  .trim()
  .min(1, 'Category is required')
  .max(50, 'Category must be at most 50 characters');

const locationField = z
  .string()
  .trim()
  .min(1, 'Location is required')
  .max(255, 'Location must be at most 255 characters');

const totalSeatsField = z
  .number()
  .int('total_seats must be an integer')
  .positive('total_seats must be greater than 0');

const priceField = z.number().min(0, 'price cannot be negative');

export const createEventSchema = z
  .object({
    title: titleField,
    description: descriptionField,
    category: categoryField,
    date: dateField,
    location: locationField,
    total_seats: totalSeatsField,
    price: priceField,
  })
  .strict();

export const updateEventSchema = z
  .object({
    title: titleField.optional(),
    description: descriptionField.optional(),
    category: categoryField.optional(),
    date: dateField.optional(),
    location: locationField.optional(),
    total_seats: totalSeatsField.optional(),
    price: priceField.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
    path: [],
  });

export const searchSchema = z
  .object({
    search: z.string().trim().max(100, 'Search query is too long').optional(),
  })
  .strict();

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchInput = z.infer<typeof searchSchema>;
