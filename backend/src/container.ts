import type { DB } from './db/database';
import type { Clock } from './domain/clock';
import { UserRepository } from './repositories/userRepository';
import { AuthService } from './services/authService';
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
}

export function buildContainer(options: ContainerOptions): Container {
  const { db, clock } = options;
  const userRepository = new UserRepository(db);
  const tokenService = new TokenService(options.jwtSecret, options.jwtExpiresIn);
  const authService = new AuthService(userRepository, tokenService, clock, options.bcryptRounds);

  return { db, clock, tokenService, authService, userRepository };
}
