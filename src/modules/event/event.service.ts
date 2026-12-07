import { pool } from '../../config/db';
import { AppError } from '../../utils/AppError';
import type { CreateEventInput, SearchInput, UpdateEventInput } from './event.validation';

interface Actor {
  id: number;
  role: 'attendee' | 'organizer';
}

export interface EventRecord {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

interface EventWithOrganizerRow extends EventRecord {
  organizer_name: string;
  organizer_email: string;
}

export interface EventDetail extends EventRecord {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
}

const EVENT_COLUMNS = `id, title, description, category, date, location,
  total_seats, available_seats, price, organizer_id, created_at, updated_at`;

const UPDATABLE_COLUMNS = [
  'title',
  'description',
  'category',
  'date',
  'location',
  'total_seats',
  'price',
] as const;

type UpdatableColumn = (typeof UPDATABLE_COLUMNS)[number];

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}

export async function createEvent(
  input: CreateEventInput,
  organizerId: number,
): Promise<EventRecord> {
  const result = await pool.query<EventRecord>(
    `INSERT INTO events
      (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING ${EVENT_COLUMNS}`,
    [
      input.title,
      input.description,
      input.category,
      input.date,
      input.location,
      input.total_seats,
      input.price,
      organizerId,
    ],
  );

  const event = result.rows[0];

  if (!event) {
    throw new AppError(500, 'Failed to create event');
  }

  return event;
}

export async function listEvents(searchInput: SearchInput): Promise<EventRecord[]> {
  const search = searchInput.search;

  if (!search) {
    const result = await pool.query<EventRecord>(
      `SELECT ${EVENT_COLUMNS} FROM events ORDER BY created_at DESC`,
    );

    return result.rows;
  }

  const pattern = `%${escapeLike(search)}%`;

  const result = await pool.query<EventRecord>(
    `SELECT ${EVENT_COLUMNS}
     FROM events
     WHERE title ILIKE $1 ESCAPE '\\' OR description ILIKE $1 ESCAPE '\\'
     ORDER BY created_at DESC`,
    [pattern],
  );

  return result.rows;
}

export async function getEventById(id: number): Promise<EventDetail | null> {
  const result = await pool.query<EventWithOrganizerRow>(
    `SELECT e.id, e.title, e.description, e.category, e.date, e.location,
      e.total_seats, e.available_seats, e.price, e.organizer_id,
      u.name AS organizer_name, u.email AS organizer_email,
      e.created_at, e.updated_at
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id],
  );

  const row = result.rows[0];

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function updateEvent(
  id: number,
  input: UpdateEventInput,
  actor: Actor,
): Promise<EventRecord> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existingResult = await client.query<EventRecord>(
      `SELECT ${EVENT_COLUMNS} FROM events WHERE id = $1 FOR UPDATE`,
      [id],
    );

    const existing = existingResult.rows[0];

    if (!existing) {
      throw new AppError(404, 'Event not found');
    }

    if (actor.role !== 'organizer' || existing.organizer_id !== actor.id) {
      throw new AppError(403, 'You are not the owner of this event');
    }

    const values: unknown[] = [];
    const assignments: string[] = [];

    for (const column of UPDATABLE_COLUMNS) {
      const value = input[column];

      if (value !== undefined) {
        values.push(value);
        assignments.push(`${column} = $${values.length}`);
      }
    }

    if (input.total_seats !== undefined) {
      const soldResult = await client.query<{ sold: string }>(
        `SELECT COALESCE(SUM(tickets_booked), 0)::text AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [id],
      );

      const sold = Number(soldResult.rows[0]?.sold ?? 0);
      const availableSeats = input.total_seats - sold;

      if (availableSeats < 0) {
        throw new AppError(400, 'New total_seats cannot be below confirmed tickets sold');
      }

      values.push(availableSeats);
      assignments.push(`available_seats = $${values.length}`);
    }

    values.push(id);

    const updatedResult = await client.query<EventRecord>(
      `UPDATE events SET ${assignments.join(', ')}
       WHERE id = $${values.length}
       RETURNING ${EVENT_COLUMNS}`,
      values,
    );

    await client.query('COMMIT');

    const updated = updatedResult.rows[0];

    if (!updated) {
      throw new AppError(500, 'Failed to update event');
    }

    return updated;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function deleteEvent(id: number, actor: Actor): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existingResult = await client.query<{ organizer_id: number }>(
      'SELECT organizer_id FROM events WHERE id = $1 FOR UPDATE',
      [id],
    );

    const existing = existingResult.rows[0];

    if (!existing) {
      throw new AppError(404, 'Event not found');
    }

    if (actor.role !== 'organizer' || existing.organizer_id !== actor.id) {
      throw new AppError(403, 'You are not the owner of this event');
    }

    const confirmedResult = await client.query<{ id: number }>(
      `SELECT id FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'
       LIMIT 1`,
      [id],
    );

    if ((confirmedResult.rowCount ?? 0) > 0) {
      throw new AppError(400, 'Event has confirmed bookings');
    }

    await client.query('DELETE FROM events WHERE id = $1', [id]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
