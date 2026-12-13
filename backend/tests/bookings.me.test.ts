import { api, createTestContext, type TestContext } from './helpers/testContext';
import { bearer, createAdmin, createEvent, registerUser } from './helpers/fixtures';

describe('GET /api/bookings/me', () => {
  let ctx: TestContext;
  let adminToken: string;
  let alice: { token: string; user: { id: number } };
  let bob: { token: string };
  let soon: { id: number };
  let later: { id: number };

  beforeEach(async () => {
    ctx = createTestContext(); // now = 2030-01-01T10:00Z
    adminToken = (await createAdmin(ctx)).token;
    alice = await registerUser(ctx, { name: 'Alice' });
    bob = await registerUser(ctx, { name: 'Bob' });
    soon = await createEvent(ctx, adminToken, { code: 'SOON', price: 100, startsAt: '2030-01-02T10:00:00.000Z' });
    later = await createEvent(ctx, adminToken, { code: 'LATER', price: 250, startsAt: '2030-03-01T10:00:00.000Z' });
  });

  afterEach(() => ctx.close());

  const book = (token: string, eventId: number, tickets: number) =>
    api(ctx).post(`/api/events/${eventId}/book`).set(bearer(token)).send({ tickets });

  it('returns an empty list when the user has no bookings', async () => {
    const res = await api(ctx).get('/api/bookings/me').set(bearer(alice.token));

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("lists only the logged-in user's bookings, newest first, with event details", async () => {
    await book(alice.token, soon.id, 1);
    ctx.clock.advanceHours(1);
    await book(bob.token, soon.id, 4);
    ctx.clock.advanceHours(1);
    await book(alice.token, later.id, 2);

    const res = await api(ctx).get('/api/bookings/me').set(bearer(alice.token));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.map((b: { event: { code: string } }) => b.event.code)).toEqual(['LATER', 'SOON']);
    expect(res.body[0]).toMatchObject({
      userId: alice.user.id,
      tickets: 2,
      totalPrice: 500,
      status: 'confirmed',
      bookedAt: '2030-01-01T12:00:00.000Z',
      canCancel: true,
      event: { code: 'LATER', price: 250 },
    });
  });

  it('marks bookings for events that have started as not cancellable', async () => {
    await book(alice.token, soon.id, 1);
    ctx.clock.set('2030-01-02T10:00:00.000Z');

    const res = await api(ctx).get('/api/bookings/me').set(bearer(alice.token));

    expect(res.body[0].canCancel).toBe(false);
  });

  it('requires authentication', async () => {
    const res = await api(ctx).get('/api/bookings/me');

    expect(res.status).toBe(401);
  });
});
