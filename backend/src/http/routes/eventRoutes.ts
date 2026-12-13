import { Router, type RequestHandler } from 'express';
import { toEventResponse } from '../../domain/event';
import type { EventService } from '../../services/eventService';
import { validate } from '../../validation/validate';
import { eventInputSchema } from '../../validation/eventSchemas';
import { requireRole } from '../middleware/auth';

/** All routes here are mounted behind `authenticate`. */
export function eventRoutes(events: EventService): Router {
  const router = Router();
  const adminOnly: RequestHandler = requireRole('admin');

  router.post('/', adminOnly, (req, res) => {
    const input = validate(eventInputSchema, req.body);
    res.status(201).json(toEventResponse(events.create(input)));
  });

  return router;
}
