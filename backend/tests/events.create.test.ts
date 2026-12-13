import { api, createTestContext, type TestContext } from './helpers/testContext';
import { bearer, createAdmin, eventPayload, registerUser } from './helpers/fixtures';

describe('POST /api/events (admin only)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestContext();
    adminToken = (await createAdmin(ctx)).token;
    userToken = (await registerUser(ctx)).token;
  });

  afterEach(() => ctx.close());

  it('creates an event and returns it with a generated id', async () => {
    const payload = eventPayload({ code: 'ROCK-2030' });
    const res = await api(ctx).post('/api/events').set(bearer(adminToken)).send(payload);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(Number),
      code: 'ROCK-2030',
      name: payload.name,
      venue: payload.venue,
      category: 'concert',
      startsAt: payload.startsAt,
      price: 1499.5,
      seatsAvailable: 100,
    });
  });

  it('normalises the event code to upper case', async () => {
    const res = await api(ctx).post('/api/events').set(bearer(adminToken)).send(eventPayload({ code: 'tech-conf' }));

    expect(res.body.code).toBe('TECH-CONF');
  });

  it('rejects a duplicate event code (case-insensitive) with a clear 409 error', async () => {
    await api(ctx).post('/api/events').set(bearer(adminToken)).send(eventPayload({ code: 'DUP-1' }));
    const res = await api(ctx).post('/api/events').set(bearer(adminToken)).send(eventPayload({ code: 'dup-1' }));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    expect(res.body.error.message).toMatch(/DUP-1/);
  });

  it('requires authentication', async () => {
    const res = await api(ctx).post('/api/events').send(eventPayload());

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects an invalid token', async () => {
    const res = await api(ctx).post('/api/events').set(bearer('not.a.jwt')).send(eventPayload());

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });

  it('forbids regular users', async () => {
    const res = await api(ctx).post('/api/events').set(bearer(userToken)).send(eventPayload());

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it.each([
    ['missing name', { name: undefined }],
    ['blank venue', { venue: '   ' }],
    ['unknown category', { category: 'karaoke' }],
    ['invalid date', { startsAt: 'next friday' }],
    ['negative price', { price: -1 }],
    ['price with more than 2 decimals', { price: 10.999 }],
    ['fractional seats', { seats: undefined, seatsAvailable: 10.5 }],
    ['negative seats', { seatsAvailable: -5 }],
    ['invalid code characters', { code: 'has spaces!' }],
  ])('rejects %s with 400', async (_label, overrides) => {
    const res = await api(ctx).post('/api/events').set(bearer(adminToken)).send(eventPayload(overrides));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects an event that starts in the past', async () => {
    const res = await api(ctx)
      .post('/api/events')
      .set(bearer(adminToken))
      .send(eventPayload({ startsAt: '2029-12-31T10:00:00.000Z' }));

    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/future/i);
  });
});
