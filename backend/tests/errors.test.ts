import { api, createTestContext, type TestContext } from './helpers/testContext';
import { bearer, createAdmin, createEvent, registerUser } from './helpers/fixtures';

describe('Cross-cutting behaviour', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => ctx.close());

  it('rejects malformed JSON with 400 INVALID_JSON', async () => {
    const res = await api(ctx)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('rejects a non-Bearer authorization scheme', async () => {
    const res = await api(ctx).get('/api/events').set('Authorization', 'Basic abc');

    expect(res.status).toBe(401);
  });

  it('hides internal errors behind a generic 500', async () => {
    const { token } = await registerUser(ctx);
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.spyOn(ctx.container.eventService, 'listUpcoming').mockImplementation(() => {
      throw new Error('database exploded');
    });

    const res = await api(ctx).get('/api/events').set(bearer(token));

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } });
  });

  it('removes an event\'s bookings when the event is deleted', async () => {
    const admin = await createAdmin(ctx);
    const user = await registerUser(ctx);
    const event = await createEvent(ctx, admin.token);
    await api(ctx).post(`/api/events/${event.id}/book`).set(bearer(user.token)).send({ tickets: 1 });

    await api(ctx).delete(`/api/events/${event.id}`).set(bearer(admin.token));
    const res = await api(ctx).get('/api/bookings/me').set(bearer(user.token));

    expect(res.body).toEqual([]);
  });

  it('keeps data across database re-opens (file-backed)', async () => {
    const { createDatabase } = await import('../src/db/database');
    await registerUser(ctx, { email: 'persist@example.com' });

    const reopened = createDatabase(ctx.dbPath);
    const row = reopened.prepare('SELECT email FROM users WHERE email = ?').get('persist@example.com');
    reopened.close();

    expect(row).toEqual({ email: 'persist@example.com' });
  });
});
