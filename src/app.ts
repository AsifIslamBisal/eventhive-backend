import cors from 'cors';
import express from 'express';

import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { authRouter } from './modules/auth/auth.route';
import { bookingRouter } from './modules/booking/booking.route';
import { eventRouter } from './modules/event/event.route';
import { healthRouter } from './routes/health.route';

export const app = express();

app.use(cors());
app.use(express.json());

app.use('/health', healthRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/events', eventRouter);
app.use('/api/v1/bookings', bookingRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
