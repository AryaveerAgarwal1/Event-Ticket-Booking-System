import { bookingAvailability } from './eventStatus';
import type { EventItem } from '../api/types';

const event = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  code: 'E1',
  name: 'Event',
  venue: 'Venue',
  category: 'concert',
  startsAt: '2030-01-10T10:00:00.000Z',
  price: 100,
  seatsAvailable: 10,
  ...overrides,
});

const now = new Date('2030-01-01T00:00:00.000Z');

describe('bookingAvailability', () => {
  it('is bookable when seats remain and the event is in the future', () => {
    expect(bookingAvailability(event(), now)).toEqual({ canBook: true, reason: null });
  });

  it('is sold out when no seats remain', () => {
    expect(bookingAvailability(event({ seatsAvailable: 0 }), now)).toEqual({ canBook: false, reason: 'sold-out' });
  });

  it('is closed once the event has started, even with seats left', () => {
    const atStart = new Date('2030-01-10T10:00:00.000Z');
    expect(bookingAvailability(event(), atStart)).toEqual({ canBook: false, reason: 'started' });
  });

  it('reports "started" before "sold-out" for past events', () => {
    const later = new Date('2030-02-01T00:00:00.000Z');
    expect(bookingAvailability(event({ seatsAvailable: 0 }), later).reason).toBe('started');
  });
});
