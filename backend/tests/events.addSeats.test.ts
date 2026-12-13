import { api, createTestContext, type TestContext } from './helpers/testContext';
import { bearer, createAdmin, createEvent, registerUser } from './helpers/fixtures';

describe('POST /api/events/:id/add-seats (admin only)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;
  let event: { id: number };

  beforeEach(async () => {
    ctx = createTestContext();
    adminToken = (await createAdmin(ctx)).token;
    userToken = (await registerUser(ctx)).token;
    event = await createEvent(ctx, adminToken, { seatsAvailable: 2 });
  });

  afterEach(() => ctx.close());

  const addSeats = (body: unknown, token = adminToken, id = event.id) =>
    api(ctx).post(`/api/events/${id}/add-seats`).set(bearer(token)).send(body as object);

  it('increases seats available by the given amount', async () => {
    const res = await addSeats({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: event.id, seatsAvailable: 52 });
  });

  it('re-opens a sold-out event for booking', async () => {
    await api(ctx).post(`/api/events/${event.id}/book`).set(bearer(userToken)).send({ tickets: 2 });
    await addSeats({ seats: 5 });

    const res = await api(ctx).post(`/api/events/${event.id}/book`).set(bearer(userToken)).send({ tickets: 5 });

    expect(res.status).toBe(201);
  });

  it.each([
    ['zero', { seats: 0 }],
    ['negative', { seats: -10 }],
    ['fractional', { seats: 2.5 }],
    ['a string', { seats: '10' }],
    ['missing', {}],
  ])('rejects %s seats with 400', async (_label, body) => {
    const res = await addSeats(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 for an unknown event', async () => {
    const res = await addSeats({ seats: 5 }, adminToken, 999);

    expect(res.status).toBe(404);
  });

  it('forbids regular users', async () => {
    const res = await addSeats({ seats: 5 }, userToken);

    expect(res.status).toBe(403);
  });
});
