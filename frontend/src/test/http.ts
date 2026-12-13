import { vi } from 'vitest';

export const jsonResponse = (status: number, body: unknown) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

type Handler = (url: string, init: RequestInit) => Response | Promise<Response>;

/** Routes mocked fetch calls by "METHOD /path" prefix; unmatched calls fail the test loudly. */
export function mockApi(routes: Record<string, Handler | unknown>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init = {}) => {
    const url = String(input);
    const key = `${init.method ?? 'GET'} ${url}`;
    const match = Object.keys(routes)
      .sort((a, b) => b.length - a.length)
      .find((route) => key.startsWith(route));
    if (!match) throw new Error(`Unexpected request: ${key}`);
    const handler = routes[match];
    return typeof handler === 'function' ? (handler as Handler)(url, init) : jsonResponse(200, handler);
  });
}

export const signIn = (role: 'user' | 'admin' = 'user') =>
  localStorage.setItem(
    'frontrow.auth',
    JSON.stringify({ token: 'tok', user: { id: 1, name: role === 'admin' ? 'Ada Admin' : 'Priya Sharma', email: 'p@example.com', role } }),
  );
