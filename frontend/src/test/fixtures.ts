import type { EventItem } from '../api/types';

const inDays = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

export const makeEvent = (id: number, overrides: Partial<EventItem> = {}): EventItem => ({
  id,
  code: `EV-${id}`,
  name: `Event ${id}`,
  venue: 'Venue',
  category: 'concert',
  startsAt: inDays(id),
  price: 100 * id,
  seatsAvailable: 10,
  ...overrides,
});
