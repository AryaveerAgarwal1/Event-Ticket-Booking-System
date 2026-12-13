import jwt from 'jsonwebtoken';
import { api, createTestContext, JWT_SECRET, type TestContext } from './helpers/testContext';

const validUser = { name: 'Asha Rao', email: 'asha@example.com', password: 'S3cret!pass' };

describe('Auth API', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => ctx.close());

  describe('POST /api/auth/register', () => {
    it('creates a user with the "user" role and returns a JWT', async () => {
      const res = await api(ctx).post('/api/auth/register').send(validUser);

      expect(res.status).toBe(201);
      expect(res.body.user).toEqual({
        id: expect.any(Number),
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'user',
      });
      const payload = jwt.verify(res.body.token, JWT_SECRET) as jwt.JwtPayload;
      expect(payload.sub).toBe(String(res.body.user.id));
      expect(payload.role).toBe('user');
    });

    it('never returns the password or its hash', async () => {
      const res = await api(ctx).post('/api/auth/register').send(validUser);

      expect(JSON.stringify(res.body)).not.toContain(validUser.password);
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.password_hash).toBeUndefined();
    });

    it('ignores any attempt to self-assign the admin role', async () => {
      const res = await api(ctx).post('/api/auth/register').send({ ...validUser, role: 'admin' });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    it('normalises email to lower case', async () => {
      const res = await api(ctx).post('/api/auth/register').send({ ...validUser, email: 'Asha@Example.COM' });

      expect(res.body.user.email).toBe('asha@example.com');
    });

    it('rejects a duplicate email (case-insensitive) with 409', async () => {
      await api(ctx).post('/api/auth/register').send(validUser);
      const res = await api(ctx).post('/api/auth/register').send({ ...validUser, email: 'ASHA@example.com' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_TAKEN');
    });

    it.each([
      ['missing name', { email: 'a@b.com', password: 'longenough' }],
      ['invalid email', { name: 'A', email: 'not-an-email', password: 'longenough' }],
      ['short password', { name: 'A', email: 'a@b.com', password: 'short' }],
    ])('rejects %s with 400', async (_label, body) => {
      const res = await api(ctx).post('/api/auth/register').send(body);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await api(ctx).post('/api/auth/register').send(validUser);
    });

    it('returns a token for valid credentials', async () => {
      const res = await api(ctx)
        .post('/api/auth/login')
        .send({ email: 'ASHA@example.com', password: validUser.password });

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe('asha@example.com');
      expect(typeof res.body.token).toBe('string');
    });

    it('rejects a wrong password with 401', async () => {
      const res = await api(ctx).post('/api/auth/login').send({ email: validUser.email, password: 'wrong-pass' });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('rejects an unknown email with the same 401 (no user enumeration)', async () => {
      const res = await api(ctx).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'whatever1' });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('rejects a malformed body with 400', async () => {
      const res = await api(ctx).post('/api/auth/login').send({ email: 'asha@example.com' });

      expect(res.status).toBe(400);
    });
  });
});
