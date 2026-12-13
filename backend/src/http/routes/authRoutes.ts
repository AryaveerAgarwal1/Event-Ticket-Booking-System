import { Router } from 'express';
import type { AuthService } from '../../services/authService';
import { validate } from '../../validation/validate';
import { loginSchema, registerSchema } from '../../validation/authSchemas';

export function authRoutes(auth: AuthService): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    const input = validate(registerSchema, req.body);
    res.status(201).json(await auth.register(input));
  });

  router.post('/login', async (req, res) => {
    const { email, password } = validate(loginSchema, req.body);
    res.json(await auth.login(email, password));
  });

  return router;
}
