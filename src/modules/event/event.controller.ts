import type { Request, Response } from 'express';

import { AppError } from '../../utils/AppError';
import { parseId } from '../../utils/params';
import { sendSuccess } from '../../utils/response';
import { validate } from '../../utils/validate';
import {
  createEvent,
  deleteEvent,
  getEventById,
  listEvents,
  updateEvent,
} from './event.service';
import {
  createEventSchema,
  searchSchema,
  updateEventSchema,
} from './event.validation';

function requireUser(req: Request): { id: number; role: 'attendee' | 'organizer' } {
  if (!req.user) {
    throw new AppError(401, 'Authentication required');
  }

  return req.user;
}

export async function createEventController(
  req: Request,
  res: Response,
): Promise<void> {
  const input = validate(createEventSchema, req.body);
  const user = requireUser(req);
  const event = await createEvent(input, user.id);

  sendSuccess(res, 201, 'Event created successfully', event);
}

export async function listEventsController(
  req: Request,
  res: Response,
): Promise<void> {
  const query = validate(searchSchema, req.query);
  const events = await listEvents(query);

  sendSuccess(res, 200, 'Events retrieved successfully', events);
}

export async function getEventController(
  req: Request,
  res: Response,
): Promise<void> {
  const id = parseId(req.params.id);
  const event = await getEventById(id);

  if (!event) {
    throw new AppError(404, 'Event not found');
  }

  sendSuccess(res, 200, 'Event retrieved successfully', event);
}

export async function updateEventController(
  req: Request,
  res: Response,
): Promise<void> {
  const id = parseId(req.params.id);
  const input = validate(updateEventSchema, req.body);
  const user = requireUser(req);
  const event = await updateEvent(id, input, user);

  sendSuccess(res, 200, 'Event updated successfully', event);
}

export async function deleteEventController(
  req: Request,
  res: Response,
): Promise<void> {
  const id = parseId(req.params.id);
  const user = requireUser(req);
  await deleteEvent(id, user);

  sendSuccess(res, 200, 'Event deleted successfully', null);
}
