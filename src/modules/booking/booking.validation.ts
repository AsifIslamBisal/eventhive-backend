import { z } from 'zod';

export const bookingSchema = z
  .object({
    event_id: z.coerce
      .number()
      .int('event_id must be an integer')
      .positive('event_id must be a positive integer'),
    tickets_booked: z
      .number()
      .int('tickets_booked must be an integer')
      .positive('tickets_booked must be at least 1'),
  })
  .strict();

export type BookingInput = z.infer<typeof bookingSchema>;
