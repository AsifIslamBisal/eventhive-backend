import type { Request, Response } from 'express';

import { AppError } from '../../utils/AppError';
import { parseId } from '../../utils/params';
import { sendSuccess } from '../../utils/response';
import { validate } from '../../utils/validate';
import { bookTickets, cancelBooking, listUserBookings } from './booking.service';
import { bookingSchema } from './booking.validation';

function requireUser(req: Request): { id: number; role: 'attendee' | 'organizer' } {
  if (!req.user) {
    throw new AppError(401, 'Authentication required');
  }

  return req.user;
}

export async function bookTicketsController(
  req: Request,
  res: Response,
): Promise<void> {
  const input = validate(bookingSchema, req.body);
  const user = requireUser(req);
  const booking = await bookTickets(input, user);

  sendSuccess(res, 201, 'Tickets booked successfully', booking);
}

export async function listBookingsController(
  req: Request,
  res: Response,
): Promise<void> {
  const user = requireUser(req);
  const bookings = await listUserBookings(user.id);

  sendSuccess(res, 200, 'Bookings retrieved successfully', bookings);
}

export async function cancelBookingController(
  req: Request,
  res: Response,
): Promise<void> {
  const id = parseId(req.params.id);
  const user = requireUser(req);
  const booking = await cancelBooking(id, user);

  sendSuccess(res, 200, 'Booking cancelled successfully', booking);
}
