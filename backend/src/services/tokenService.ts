import jwt, { type SignOptions } from 'jsonwebtoken';
import type { AuthUser, Role } from '../domain/user';
import { UnauthorizedError } from '../domain/errors';

/** Issues and verifies the JWTs used for bearer authentication. */
export class TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  issue(user: AuthUser): string {
    return jwt.sign({ role: user.role }, this.secret, {
      subject: String(user.id),
      expiresIn: this.expiresIn as SignOptions['expiresIn'],
    });
  }

  verify(token: string): AuthUser {
    try {
      const payload = jwt.verify(token, this.secret) as jwt.JwtPayload;
      return { id: Number(payload.sub), role: payload.role as Role };
    } catch {
      throw new UnauthorizedError('Invalid or expired token', 'INVALID_TOKEN');
    }
  }
}
