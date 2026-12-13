import type { EventItem } from '../api/types';

export type UnavailableReason = 'started' | 'sold-out';

export interface Availability {
  canBook: boolean;
  reason: UnavailableReason | null;
}

export const hasStarted = (event: Pick<EventItem, 'startsAt'>, now: Date) =>
  new Date(event.startsAt).getTime() <= now.getTime();

/** Mirrors the API's booking rules so the UI can disable "Book" up front. */
export function bookingAvailability(event: EventItem, now: Date): Availability {
  if (hasStarted(event, now)) return { canBook: false, reason: 'started' };
  if (event.seatsAvailable <= 0) return { canBook: false, reason: 'sold-out' };
  return { canBook: true, reason: null };
}
