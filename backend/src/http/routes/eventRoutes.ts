import { Router, type RequestHandler } from 'express';
import { toEventResponse } from '../../domain/event';
import type { EventService } from '../../services/eventService';
import { validate } from '../../validation/validate';
import { addSeatsSchema, eventInputSchema, eventSearchSchema, eventUpdateSchema } from '../../validation/eventSchemas';
import { idParamSchema } from '../../validation/commonSchemas';
import { toCents } from '../../domain/money';
import { requireRole } from '../middleware/auth';

/** All routes here are mounted behind `authenticate`. */
export function eventRoutes(events: EventService): Router {
  const router = Router();
  const adminOnly: RequestHandler = requireRole('admin');

  router.get('/', (_req, res) => {
    res.json(events.listUpcoming().map(toEventResponse));
  });

  router.get('/search', (req, res) => {
    const q = validate(eventSearchSchema, req.query);
    const results = events.search(
      {
        name: q.name,
        venue: q.venue,
        category: q.category,
        from: q.dateFrom,
        to: q.dateTo,
        minPriceCents: q.minPrice === undefined ? undefined : toCents(q.minPrice),
        maxPriceCents: q.maxPrice === undefined ? undefined : toCents(q.maxPrice),
      },
      q.includePast,
    );
    res.json(results.map(toEventResponse));
  });

  router.post('/', adminOnly, (req, res) => {
    const input = validate(eventInputSchema, req.body);
    res.status(201).json(toEventResponse(events.create(input)));
  });

  router.put('/:id', adminOnly, (req, res) => {
    const { id } = validate(idParamSchema, req.params);
    const changes = validate(eventUpdateSchema, req.body);
    res.json(toEventResponse(events.update(id, changes)));
  });

  router.post('/:id/add-seats', adminOnly, (req, res) => {
    const { id } = validate(idParamSchema, req.params);
    const { seats } = validate(addSeatsSchema, req.body);
    res.json(toEventResponse(events.addSeats(id, seats)));
  });

  router.delete('/:id', adminOnly, (req, res) => {
    const { id } = validate(idParamSchema, req.params);
    events.delete(id);
    res.status(204).end();
  });

  return router;
}
