import { Router } from 'express';

import { authenticate } from '../../middleware/auth.middleware';
import {
  bookTicketsController,
  cancelBookingController,
  listBookingsController,
} from './booking.controller';

export const bookingRouter = Router();

bookingRouter.post('/', authenticate, bookTicketsController);
bookingRouter.get('/', authenticate, listBookingsController);
bookingRouter.patch('/:id/cancel', authenticate, cancelBookingController);
