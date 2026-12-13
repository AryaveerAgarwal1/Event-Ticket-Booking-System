import fs from 'fs';
import { api, createTestContext, type TestContext } from './helpers/testContext';

describe('application bootstrap', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => ctx.close());

  it('responds to the health check', async () => {
    const res = await api(ctx).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('persists data in a SQLite file on disk (not an in-memory database)', () => {
    expect(fs.existsSync(ctx.dbPath)).toBe(true);
    expect(fs.statSync(ctx.dbPath).size).toBeGreaterThan(0);
  });

  it('returns a JSON 404 for unknown API routes', async () => {
    const res = await api(ctx).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
