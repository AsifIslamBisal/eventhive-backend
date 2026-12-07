import { pool } from '../../config/db';
import { AppError } from '../../utils/AppError';
import type { BookingInput } from './booking.validation';

interface Actor {
  id: number;
  role: 'attendee' | 'organizer';
}

interface EventForBooking {
  id: number;
  organizer_id: number;
  available_seats: number;
  price: string;
  date: Date;
}

export interface BookingRecord {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: 'confirmed' | 'cancelled';
  created_at: Date;
  updated_at: Date;
}

export interface UserBooking {
  id: number;
  event: {
    id: number;
    title: string;
    date: Date;
    location: string;
  };
  tickets_booked: number;
  total_price: string;
  status: 'confirmed' | 'cancelled';
  created_at: Date;
}

interface UserBookingRow {
  id: number;
  tickets_booked: number;
  total_price: string;
  status: 'confirmed' | 'cancelled';
  created_at: Date;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
}

const BOOKING_COLUMNS = `id, event_id, attendee_id, tickets_booked,
  total_price, status, created_at, updated_at`;

function calculateTotalPrice(price: string, tickets: number): string {
  const [whole = '0', fraction = '00'] = price.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2));
  const totalCents = cents * tickets;

  return `${Math.trunc(totalCents / 100)}.${String(totalCents % 100).padStart(2, '0')}`;
}

export async function bookTickets(
  input: BookingInput,
  actor: Actor,
): Promise<BookingRecord> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const eventResult = await client.query<EventForBooking>(
      `SELECT id, organizer_id, available_seats, price, date
       FROM events WHERE id = $1 FOR UPDATE`,
      [input.event_id],
    );

    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, 'Event not found');
    }

    if (event.organizer_id === actor.id) {
      throw new AppError(403, 'Organizers cannot book their own event');
    }

    if (event.date.getTime() < Date.now()) {
      throw new AppError(400, 'Event has already passed');
    }

    if (event.available_seats < input.tickets_booked) {
      throw new AppError(400, 'Insufficient seats available');
    }

    const totalPrice = calculateTotalPrice(event.price, input.tickets_booked);

    await client.query(
      'UPDATE events SET available_seats = available_seats - $1 WHERE id = $2',
      [input.tickets_booked, input.event_id],
    );

    const bookingResult = await client.query<BookingRecord>(
      `INSERT INTO bookings
        (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING ${BOOKING_COLUMNS}`,
      [input.event_id, actor.id, input.tickets_booked, totalPrice],
    );

    await client.query('COMMIT');

    const booking = bookingResult.rows[0];

    if (!booking) {
      throw new AppError(500, 'Failed to create booking');
    }

    return booking;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function listUserBookings(userId: number): Promise<UserBooking[]> {
  const result = await pool.query<UserBookingRow>(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
      e.id AS event_id, e.title AS event_title,
      e.date AS event_date, e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [userId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
}

export async function cancelBooking(
  id: number,
  actor: Actor,
): Promise<BookingRecord> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const bookingResult = await client.query<{
      id: number;
      attendee_id: number;
      event_id: number;
      tickets_booked: number;
      status: 'confirmed' | 'cancelled';
    }>(
      `SELECT id, attendee_id, event_id, tickets_booked, status
       FROM bookings WHERE id = $1 FOR UPDATE`,
      [id],
    );

    const booking = bookingResult.rows[0];

    if (!booking) {
      throw new AppError(404, 'Booking not found');
    }

    if (booking.attendee_id !== actor.id) {
      throw new AppError(403, 'Booking belongs to another user');
    }

    if (booking.status === 'cancelled') {
      throw new AppError(409, 'Booking already cancelled');
    }

    const eventResult = await client.query<{ date: Date }>(
      'SELECT date FROM events WHERE id = $1 FOR UPDATE',
      [booking.event_id],
    );

    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, 'Event not found');
    }

    if (event.date.getTime() < Date.now()) {
      throw new AppError(400, 'Event has already passed');
    }

    const updatedResult = await client.query<BookingRecord>(
      `UPDATE bookings SET status = 'cancelled'
       WHERE id = $1
       RETURNING ${BOOKING_COLUMNS}`,
      [id],
    );

    await client.query(
      'UPDATE events SET available_seats = available_seats + $1 WHERE id = $2',
      [booking.tickets_booked, booking.event_id],
    );

    await client.query('COMMIT');

    const updated = updatedResult.rows[0];

    if (!updated) {
      throw new AppError(500, 'Failed to cancel booking');
    }

    return updated;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
