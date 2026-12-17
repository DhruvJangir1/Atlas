import { Router } from 'express';

import { asyncHandler } from '../lib/http';
import { HttpError } from '../lib/httpError';
import { authenticate, getAuthContext } from '../middleware/authenticate';
import {
  createEventForUser,
  parseCreateEventInput,
  viewOwnData,
  viewOwnEvent,
} from '../services/eventService';

export const eventRouter = Router();

eventRouter.use(authenticate);

eventRouter.get(
  '/events',
  asyncHandler(async (req, res) => {
    const { user } = getAuthContext(req);

    res.status(200).json(await viewOwnData(user));
  }),
);

eventRouter.post(
  '/events',
  asyncHandler(async (req, res) => {
    const { user } = getAuthContext(req);
    const input = parseCreateEventInput(req.body);
    const event = await createEventForUser(user.id, input);

    res.status(201).json({ event });
  }),
);

eventRouter.get(
  '/events/:eventId',
  asyncHandler(async (req, res) => {
    const { user } = getAuthContext(req);
    const rawEventId = req.params.eventId;
    const eventId = Array.isArray(rawEventId) ? rawEventId[0] : rawEventId;

    if (!eventId) {
      throw new HttpError(400, 'Missing event id');
    }

    const event = await viewOwnEvent(user.id, eventId);

    res.status(200).json({ event });
  }),
);
