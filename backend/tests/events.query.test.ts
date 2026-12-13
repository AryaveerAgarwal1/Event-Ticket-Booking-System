import { api, createTestContext, type TestContext } from './helpers/testContext';
import { bearer, createAdmin, createEvent, registerUser } from './helpers/fixtures';

describe('Listing and searching events', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestContext(); // now = 2030-01-01T10:00Z
    adminToken = (await createAdmin(ctx)).token;
    userToken = (await registerUser(ctx)).token;

    await createEvent(ctx, adminToken, {
      code: 'ROCK', name: 'Rock Night', venue: 'Jio Garden, Mumbai', category: 'concert',
      startsAt: '2030-01-10T19:00:00.000Z', price: 1500,
    });
    await createEvent(ctx, adminToken, {
      code: 'DEVCON', name: 'DevCon India', venue: 'KTPO, Bengaluru', category: 'conference',
      startsAt: '2030-01-05T09:00:00.000Z', price: 4999,
    });
    await createEvent(ctx, adminToken, {
      code: 'IPL-1', name: 'Mumbai vs Chennai', venue: 'Wankhede Stadium, Mumbai', category: 'sports',
      startsAt: '2030-02-01T14:00:00.000Z', price: 800,
    });
    await createEvent(ctx, adminToken, {
      code: 'HAMLET', name: 'Hamlet', venue: 'Prithvi Theatre, Mumbai', category: 'theatre',
      startsAt: '2030-01-01T12:00:00.000Z', price: 600,
    });
  });

  afterEach(() => ctx.close());

  const codes = (body: Array<{ code: string }>) => body.map((e) => e.code);

  describe('GET /api/events', () => {
    it('lists upcoming events in chronological order for any logged-in user', async () => {
      const res = await api(ctx).get('/api/events').set(bearer(userToken));

      expect(res.status).toBe(200);
      expect(codes(res.body)).toEqual(['HAMLET', 'DEVCON', 'ROCK', 'IPL-1']);
    });

    it('excludes events that have already started', async () => {
      ctx.clock.set('2030-01-06T00:00:00.000Z');

      const res = await api(ctx).get('/api/events').set(bearer(userToken));

      expect(codes(res.body)).toEqual(['ROCK', 'IPL-1']);
    });

    it('requires authentication', async () => {
      const res = await api(ctx).get('/api/events');

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/events/search', () => {
    const search = (query: Record<string, string>) =>
      api(ctx).get('/api/events/search').query(query).set(bearer(userToken));

    it('returns all upcoming events when no filters are given', async () => {
      const res = await search({});

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(4);
    });

    it('matches name by case-insensitive substring', async () => {
      expect(codes((await search({ name: 'dEvCoN' })).body)).toEqual(['DEVCON']);
    });

    it('matches venue by case-insensitive substring', async () => {
      expect(codes((await search({ venue: 'mumbai' })).body)).toEqual(['HAMLET', 'ROCK', 'IPL-1']);
    });

    it('filters by exact category', async () => {
      expect(codes((await search({ category: 'sports' })).body)).toEqual(['IPL-1']);
    });

    it('filters by an inclusive date range', async () => {
      const res = await search({ dateFrom: '2030-01-05T09:00:00.000Z', dateTo: '2030-01-10T19:00:00.000Z' });

      expect(codes(res.body)).toEqual(['DEVCON', 'ROCK']);
    });

    it('treats a plain date as covering that whole day', async () => {
      expect(codes((await search({ dateFrom: '2030-01-10', dateTo: '2030-01-10' })).body)).toEqual(['ROCK']);
    });

    it('filters by an inclusive price range', async () => {
      expect(codes((await search({ minPrice: '800', maxPrice: '1500' })).body)).toEqual(['ROCK', 'IPL-1']);
    });

    it('combines filters with AND', async () => {
      const res = await search({ venue: 'mumbai', maxPrice: '1000' });

      expect(codes(res.body)).toEqual(['HAMLET', 'IPL-1']);
    });

    it('treats LIKE wildcards in text filters literally', async () => {
      expect((await search({ name: '%' })).body).toEqual([]);
    });

    it('excludes started events unless includePast=true', async () => {
      ctx.clock.set('2030-01-06T00:00:00.000Z');

      expect(codes((await search({ venue: 'mumbai' })).body)).toEqual(['ROCK', 'IPL-1']);
      expect(codes((await search({ venue: 'mumbai', includePast: 'true' })).body)).toEqual(['HAMLET', 'ROCK', 'IPL-1']);
    });

    it.each([
      ['unknown category', { category: 'karaoke' }],
      ['non-numeric price', { minPrice: 'cheap' }],
      ['invalid date', { dateFrom: 'tomorrow' }],
      ['min price above max price', { minPrice: '100', maxPrice: '50' }],
      ['dateFrom after dateTo', { dateFrom: '2030-02-01', dateTo: '2030-01-01' }],
    ])('rejects %s with 400', async (_label, query) => {
      const res = await search(query);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });
});
