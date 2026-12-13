import { Router, type RequestHandler } from 'express';
import { toBookingResponse } from '../../domain/booking';
import type { BookingService } from '../../services/bookingService';
import { validate } from '../../validation/validate';
import { idParamSchema } from '../../validation/commonSchemas';
import { bookTicketsSchema } from '../../validation/bookingSchemas';
import { currentUser } from '../middleware/auth';

/**
 * Booking endpoints, mounted at /api. Authentication is applied per route (not to the
 * whole /api prefix) so unknown routes still fall through to a 404.
 */
export function bookingRoutes(bookings: BookingService, requireAuth: RequestHandler): Router {
  const router = Router();

  router.post('/events/:id/book', requireAuth, (req, res) => {
    const { id } = validate(idParamSchema, req.params);
    const { tickets } = validate(bookTicketsSchema, req.body);
    const { booking, event } = bookings.book(currentUser(req).id, id, tickets);
    res.status(201).json(toBookingResponse(booking, event));
  });

  return router;
}
