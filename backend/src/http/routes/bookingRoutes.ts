import { Router, type RequestHandler } from 'express';
import { toBookingResponse } from '../../domain/booking';
import type { Clock } from '../../domain/clock';
import type { BookingService, BookingWithEvent } from '../../services/bookingService';
import { validate } from '../../validation/validate';
import { idParamSchema } from '../../validation/commonSchemas';
import { bookTicketsSchema } from '../../validation/bookingSchemas';
import { currentUser } from '../middleware/auth';

/**
 * Booking endpoints, mounted at /api. Authentication is applied per route (not to the
 * whole /api prefix) so unknown routes still fall through to a 404.
 */
export function bookingRoutes(bookings: BookingService, clock: Clock, requireAuth: RequestHandler): Router {
  const router = Router();
  const respond = ({ booking, event }: BookingWithEvent) => toBookingResponse(booking, event, clock.now());

  router.post('/events/:id/book', requireAuth, (req, res) => {
    const { id } = validate(idParamSchema, req.params);
    const { tickets } = validate(bookTicketsSchema, req.body);
    res.status(201).json(respond(bookings.book(currentUser(req).id, id, tickets)));
  });

  router.get('/bookings/me', requireAuth, (req, res) => {
    res.json(bookings.listForUser(currentUser(req).id).map(respond));
  });

  router.post('/bookings/:id/cancel', requireAuth, (req, res) => {
    const { id } = validate(idParamSchema, req.params);
    res.json(respond(bookings.cancel(currentUser(req).id, id)));
  });

  return router;
}
