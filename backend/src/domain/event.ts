import { fromCents } from './money';

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'comedy', 'festival', 'workshop', 'other'] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface Event {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** ISO-8601 UTC timestamp. */
  startsAt: string;
  priceCents: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

/** An event has "started" once its start time is at or before `now`. */
export const hasStarted = (event: Pick<Event, 'startsAt'>, now: Date): boolean =>
  new Date(event.startsAt).getTime() <= now.getTime();

/** Shape returned by the API. */
export const toEventResponse = (event: Event) => ({
  id: event.id,
  code: event.code,
  name: event.name,
  venue: event.venue,
  category: event.category,
  startsAt: event.startsAt,
  price: fromCents(event.priceCents),
  seatsAvailable: event.seatsAvailable,
});

export type EventResponse = ReturnType<typeof toEventResponse>;
