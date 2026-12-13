import { api, createTestContext, type TestContext } from './helpers/testContext';
import { bearer, createAdmin, createEvent, registerUser } from './helpers/fixtures';

describe('POST /api/bookings/:id/cancel', () => {
  let ctx: TestContext;
  let adminToken: string;
  let owner: { token: string };
  let event: { id: number };
  let bookingId: number;

  beforeEach(async () => {
    ctx = createTestContext(); // now = 2030-01-01T10:00Z
    adminToken = (await createAdmin(ctx)).token;
    owner = await registerUser(ctx);
    event = await createEvent(ctx, adminToken, { seatsAvailable: 10, startsAt: '2030-01-05T18:00:00.000Z' });
    const res = await api(ctx).post(`/api/events/${event.id}/book`).set(bearer(owner.token)).send({ tickets: 4 });
    bookingId = res.body.id;
  });

  afterEach(() => ctx.close());

  const cancel = (token: string, id = bookingId) => api(ctx).post(`/api/bookings/${id}/cancel`).set(bearer(token));

  const seatsLeft = async () => {
    const res = await api(ctx).get('/api/events/search').query({ includePast: 'true' }).set(bearer(owner.token));
    return res.body[0].seatsAvailable;
  };

  it('marks the booking cancelled and returns its tickets to the event', async () => {
    ctx.clock.advanceHours(2);

    const res = await cancel(owner.token);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: bookingId,
      status: 'cancelled',
      cancelledAt: '2030-01-01T12:00:00.000Z',
      canCancel: false,
      tickets: 4,
      event: { seatsAvailable: 10 },
    });
    expect(await seatsLeft()).toBe(10);
  });

  it('keeps the cancelled booking in the user\'s history', async () => {
    await cancel(owner.token);

    const res = await api(ctx).get('/api/bookings/me').set(bearer(owner.token));

    expect(res.body).toHaveLength(1);
    expect(res.body[0].status).toBe('cancelled');
  });

  it('cannot be cancelled twice, and seats are only returned once', async () => {
    await cancel(owner.token);

    const res = await cancel(owner.token);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');
    expect(await seatsLeft()).toBe(10);
  });

  it('can only be cancelled by the user who made it', async () => {
    const stranger = await registerUser(ctx);

    const res = await cancel(stranger.token);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_BOOKING_OWNER');
    expect(await seatsLeft()).toBe(6);
  });

  it('cannot be cancelled by an admin on the user\'s behalf', async () => {
    const res = await cancel(adminToken);

    expect(res.status).toBe(403);
  });

  it('cannot be cancelled once the event has started', async () => {
    ctx.clock.set('2030-01-05T18:00:00.000Z');

    const res = await cancel(owner.token);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    expect(await seatsLeft()).toBe(6);
  });

  it('returns 404 for an unknown booking', async () => {
    const res = await cancel(owner.token, 9999);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('BOOKING_NOT_FOUND');
  });

  it('requires authentication', async () => {
    const res = await api(ctx).post(`/api/bookings/${bookingId}/cancel`);

    expect(res.status).toBe(401);
  });
});
