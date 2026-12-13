import express, { type Express } from 'express';
import cors from 'cors';
import type { Container } from './container';
import { errorHandler, notFoundHandler } from './http/middleware/errorHandler';

export interface AppOptions {
  corsOrigin?: string | string[];
}

/** Builds the Express application from an already-wired container. */
export function createApp(_container: Container, options: AppOptions = {}): Express {
  const app = express();

  app.use(cors({ origin: options.corsOrigin ?? true }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
