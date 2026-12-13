import { api, createTestContext, type TestContext } from './helpers/testContext';
import { bearer, createAdmin, createEvent, registerUser } from './helpers/fixtures';

describe('POST /api/events/:id/book', () => {
  let ctx: TestContext;
  let adminToken: string;
  let user: { token: string; user: { id: number } };
  let event: { id: number };

  beforeEach(async () => {
    ctx = createTestContext(); // now = 2030-01-01T10:00Z
    adminToken = (await createAdmin(ctx)).token;
    user = await registerUser(ctx);
    event = await createEvent(ctx, adminToken, {
      code: 'COMEDY-1', category: 'comedy', price: 499.99, seatsAvailable: 10, startsAt: '2030-01-03T18:00:00.000Z',
    });
  });

  afterEach(() => ctx.close());

  const book = (body: unknown, token = user.token, id = event.id) =>
    api(ctx).post(`/api/events/${id}/book`).set(bearer(token)).send(body as object);

  const seatsLeft = async () => {
    const res = await api(ctx).get('/api/events/search').query({ includePast: 'true' }).set(bearer(user.token));
    return res.body.find((e: { id: number }) => e.id === event.id).seatsAvailable;
  };

  it('books tickets, stores a confirmed booking and decreases seats by that amount', async () => {
    const res = await book({ tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(Number),
      userId: user.user.id,
      eventId: event.id,
      tickets: 3,
      totalPrice: 1499.97,
      bookedAt: '2030-01-01T10:00:00.000Z',
      status: 'confirmed',
      cancelledAt: null,
      event: { id: event.id, code: 'COMEDY-1', seatsAvailable: 7 },
    });
    expect(await seatsLeft()).toBe(7);
  });

  it('allows booking exactly the remaining seats, leaving the event sold out', async () => {
    const res = await book({ tickets: 10 });

    expect(res.status).toBe(201);
    expect(await seatsLeft()).toBe(0);
  });

  it.each([
    ['zero tickets', { tickets: 0 }],
    ['negative tickets', { tickets: -2 }],
    ['fractional tickets', { tickets: 1.5 }],
    ['tickets as a string', { tickets: '2' }],
    ['missing tickets', {}],
  ])('rejects %s with 400 and leaves seats unchanged', async (_label, body) => {
    const res = await book(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toMatch(/whole number|at least 1|tickets/i);
    expect(await seatsLeft()).toBe(10);
  });

  it('rejects more tickets than seats available with 409 and leaves seats unchanged', async () => {
    const res = await book({ tickets: 11 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');
    expect(res.body.error.message).toMatch(/only 10 seat/i);
    expect(await seatsLeft()).toBe(10);
  });

  it('rejects booking a sold-out event', async () => {
    await book({ tickets: 10 });
    const other = await registerUser(ctx);

    const res = await book({ tickets: 1 }, other.token);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');
  });

  it('rejects booking an event whose start time has passed', async () => {
    ctx.clock.set('2030-01-03T18:00:00.000Z');

    const res = await book({ tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    expect(await seatsLeft()).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await book({ tickets: 1 }, user.token, 4242);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('requires authentication', async () => {
    const res = await api(ctx).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(res.status).toBe(401);
  });

  it('charges the price at the time of booking', async () => {
    const first = await book({ tickets: 2 });
    await api(ctx).put(`/api/events/${event.id}`).set(bearer(adminToken)).send({ price: 1000 });
    const second = await book({ tickets: 2 });

    expect(first.body.totalPrice).toBe(999.98);
    expect(second.body.totalPrice).toBe(2000);
  });
});
