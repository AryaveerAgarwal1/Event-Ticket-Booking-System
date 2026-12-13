import { api, createTestContext, type TestContext } from './helpers/testContext';
import { bearer, createAdmin, createEvent, registerUser } from './helpers/fixtures';

describe('Updating and deleting events (admin only)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;
  let event: { id: number; code: string };

  beforeEach(async () => {
    ctx = createTestContext();
    adminToken = (await createAdmin(ctx)).token;
    userToken = (await registerUser(ctx)).token;
    event = await createEvent(ctx, adminToken, { code: 'JAZZ', name: 'Jazz Evening', price: 999 });
  });

  afterEach(() => ctx.close());

  describe('PUT /api/events/:id', () => {
    it('updates the given fields and leaves the rest untouched', async () => {
      const res = await api(ctx)
        .put(`/api/events/${event.id}`)
        .set(bearer(adminToken))
        .send({ name: 'Late Night Jazz', price: 1299.99 });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: event.id, code: 'JAZZ', name: 'Late Night Jazz', price: 1299.99 });

      const list = await api(ctx).get('/api/events').set(bearer(userToken));
      expect(list.body[0].name).toBe('Late Night Jazz');
    });

    it('allows keeping the event\'s own code', async () => {
      const res = await api(ctx).put(`/api/events/${event.id}`).set(bearer(adminToken)).send({ code: 'jazz' });

      expect(res.status).toBe(200);
      expect(res.body.code).toBe('JAZZ');
    });

    it('rejects changing the code to one used by another event', async () => {
      await createEvent(ctx, adminToken, { code: 'BLUES' });

      const res = await api(ctx).put(`/api/events/${event.id}`).set(bearer(adminToken)).send({ code: 'blues' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    });

    it('validates the fields that are provided', async () => {
      const res = await api(ctx).put(`/api/events/${event.id}`).set(bearer(adminToken)).send({ seatsAvailable: -1 });

      expect(res.status).toBe(400);
    });

    it('rejects an empty update', async () => {
      const res = await api(ctx).put(`/api/events/${event.id}`).set(bearer(adminToken)).send({});

      expect(res.status).toBe(400);
    });

    it('rejects moving the event into the past', async () => {
      const res = await api(ctx)
        .put(`/api/events/${event.id}`)
        .set(bearer(adminToken))
        .send({ startsAt: '2020-01-01T00:00:00.000Z' });

      expect(res.status).toBe(400);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await api(ctx).put('/api/events/9999').set(bearer(adminToken)).send({ name: 'x' });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
    });

    it('returns 400 for a non-numeric id', async () => {
      const res = await api(ctx).put('/api/events/abc').set(bearer(adminToken)).send({ name: 'x' });

      expect(res.status).toBe(400);
    });

    it('forbids regular users', async () => {
      const res = await api(ctx).put(`/api/events/${event.id}`).set(bearer(userToken)).send({ name: 'x' });

      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes the event', async () => {
      const res = await api(ctx).delete(`/api/events/${event.id}`).set(bearer(adminToken));

      expect(res.status).toBe(204);
      const list = await api(ctx).get('/api/events').set(bearer(userToken));
      expect(list.body).toEqual([]);
    });

    it('frees the event code for reuse', async () => {
      await api(ctx).delete(`/api/events/${event.id}`).set(bearer(adminToken));

      await expect(createEvent(ctx, adminToken, { code: 'JAZZ' })).resolves.toMatchObject({ code: 'JAZZ' });
    });

    it('returns 404 for an unknown event', async () => {
      const res = await api(ctx).delete('/api/events/9999').set(bearer(adminToken));

      expect(res.status).toBe(404);
    });

    it('forbids regular users', async () => {
      const res = await api(ctx).delete(`/api/events/${event.id}`).set(bearer(userToken));

      expect(res.status).toBe(403);
    });
  });
});
