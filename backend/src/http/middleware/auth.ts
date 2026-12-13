import type { RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../../domain/errors';
import type { AuthUser, Role } from '../../domain/user';
import type { TokenService } from '../../services/tokenService';

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

/** Requires a valid `Authorization: Bearer <jwt>` header and attaches `req.user`. */
export const authenticate =
  (tokens: TokenService): RequestHandler =>
  (req, _res, next) => {
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedError();
    req.user = tokens.verify(token);
    next();
  };

/** Must run after `authenticate`. */
export const requireRole =
  (role: Role): RequestHandler =>
  (req, _res, next) => {
    if (req.user?.role !== role) throw new ForbiddenError();
    next();
  };

/** Narrowing helper for handlers mounted behind `authenticate`. */
export const currentUser = (req: { user?: AuthUser }): AuthUser => {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
};
