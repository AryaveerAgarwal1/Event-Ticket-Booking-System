import type { DB } from './db/database';
import type { Clock } from './domain/clock';

export interface ContainerOptions {
  db: DB;
  clock: Clock;
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptRounds?: number;
}

/**
 * Composition root: wires repositories and services together.
 * Routes depend on the services exposed here, never on the database directly.
 */
export interface Container {
  db: DB;
  clock: Clock;
}

export function buildContainer(options: ContainerOptions): Container {
  return { db: options.db, clock: options.clock };
}
