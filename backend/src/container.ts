import { transactionFor, type DB } from './db/database';
import type { Clock } from './domain/clock';
import { BookingRepository } from './repositories/bookingRepository';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';
import { AuthService } from './services/authService';
import { BookingService } from './services/bookingService';
import { EventService } from './services/eventService';
import { TokenService } from './services/tokenService';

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
  tokenService: TokenService;
  authService: AuthService;
  userRepository: UserRepository;
  eventService: EventService;
  bookingService: BookingService;
}

export function buildContainer(options: ContainerOptions): Container {
  const { db, clock } = options;
  const userRepository = new UserRepository(db);
  const tokenService = new TokenService(options.jwtSecret, options.jwtExpiresIn);
  const authService = new AuthService(userRepository, tokenService, clock, options.bcryptRounds);
  const eventRepository = new EventRepository(db);
  const eventService = new EventService(eventRepository, clock);
  const bookingService = new BookingService(new BookingRepository(db), eventRepository, clock, transactionFor(db));

  return { db, clock, tokenService, authService, userRepository, eventService, bookingService };
}
