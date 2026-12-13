import express, { type Express } from 'express';
import cors from 'cors';
import type { Container } from './container';
import { errorHandler, notFoundHandler } from './http/middleware/errorHandler';
import { authenticate } from './http/middleware/auth';
import { authRoutes } from './http/routes/authRoutes';
import { bookingRoutes } from './http/routes/bookingRoutes';
import { eventRoutes } from './http/routes/eventRoutes';

export interface AppOptions {
  corsOrigin?: string | string[];
}

/** Builds the Express application from an already-wired container. */
export function createApp(container: Container, options: AppOptions = {}): Express {
  const app = express();

  app.use(cors({ origin: options.corsOrigin ?? true }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes(container.authService));

  // Everything below requires a valid JWT.
  const requireAuth = authenticate(container.tokenService);
  app.use('/api/events', requireAuth, eventRoutes(container.eventService));
  app.use('/api', bookingRoutes(container.bookingService, container.clock, requireAuth));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
