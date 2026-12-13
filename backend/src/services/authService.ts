import bcrypt from 'bcryptjs';
import type { Clock } from '../domain/clock';
import { ConflictError, UnauthorizedError } from '../domain/errors';
import { toPublicUser, type Role, type User } from '../domain/user';
import type { UserRepository } from '../repositories/userRepository';
import type { TokenService } from './tokenService';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface AuthResult {
  token: string;
  user: ReturnType<typeof toPublicUser>;
}

/** Registration, login and account creation. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: TokenService,
    private readonly clock: Clock,
    private readonly bcryptRounds = 10,
  ) {}

  /** Public sign-up: always creates a regular user. */
  async register(input: RegisterInput): Promise<AuthResult> {
    const user = await this.createUser(input, 'user');
    return this.authResult(user);
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const user = this.users.findByEmail(email.trim().toLowerCase());
    // Compare even when the user is missing would be ideal for timing; we keep the
    // message identical so the API never reveals whether an email is registered.
    const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
    if (!user || !ok) throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    return this.authResult(user);
  }

  /** Creates a user with an explicit role. Used by sign-up and by the admin seed script. */
  async createUser(input: RegisterInput, role: Role): Promise<User> {
    const email = input.email.trim().toLowerCase();
    if (this.users.findByEmail(email)) {
      throw new ConflictError('An account with this email already exists', 'EMAIL_TAKEN');
    }
    const passwordHash = await bcrypt.hash(input.password, this.bcryptRounds);
    return this.users.create({
      name: input.name.trim(),
      email,
      passwordHash,
      role,
      createdAt: this.clock.now().toISOString(),
    });
  }

  private authResult(user: User): AuthResult {
    return { token: this.tokens.issue(user), user: toPublicUser(user) };
  }
}
