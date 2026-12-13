import { api, type TestContext } from './testContext';

/** Registers a regular user through the public API and returns its bearer token. */
export async function registerUser(ctx: TestContext, overrides: Partial<{ name: string; email: string }> = {}) {
  const email = overrides.email ?? `user-${Math.random().toString(36).slice(2)}@example.com`;
  const res = await api(ctx)
    .post('/api/auth/register')
    .send({ name: overrides.name ?? 'Test User', email, password: 'password123' });
  return { token: res.body.token as string, user: res.body.user as { id: number; email: string } };
}

/** Admins cannot self-register, so tests create them via the service, like the seed script does. */
export async function createAdmin(ctx: TestContext) {
  const user = await ctx.container.authService.createUser(
    { name: 'Admin', email: `admin-${Math.random().toString(36).slice(2)}@example.com`, password: 'password123' },
    'admin',
  );
  return { token: ctx.container.tokenService.issue(user), user };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

let codeCounter = 0;

/** A valid event payload, one week after the test clock's default "now". */
export function eventPayload(overrides: Record<string, unknown> = {}) {
  codeCounter += 1;
  return {
    code: `EVT-${codeCounter}`,
    name: 'Rock Night',
    venue: 'Jio Garden, Mumbai',
    category: 'concert',
    startsAt: '2030-01-08T19:30:00.000Z',
    price: 1499.5,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Creates an event as admin and returns the response body. */
export async function createEvent(ctx: TestContext, adminToken: string, overrides: Record<string, unknown> = {}) {
  const res = await api(ctx).post('/api/events').set(bearer(adminToken)).send(eventPayload(overrides));
  if (res.status !== 201) throw new Error(`createEvent failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}
