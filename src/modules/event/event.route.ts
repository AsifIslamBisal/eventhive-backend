import { Router } from 'express';

import { authenticate, requireOrganizer } from '../../middleware/auth.middleware';
import {
  createEventController,
  deleteEventController,
  getEventController,
  listEventsController,
  updateEventController,
} from './event.controller';

export const eventRouter = Router();

eventRouter.post('/', authenticate, requireOrganizer, createEventController);
eventRouter.get('/', listEventsController);
eventRouter.get('/:id', getEventController);
eventRouter.patch('/:id', authenticate, updateEventController);
eventRouter.delete('/:id', authenticate, deleteEventController);
