import type { Event, EventCategory } from '../domain/event';

/** Column values of an event row, optionally prefixed when selected through a JOIN. */
type Row = Record<string, unknown>;

/**
 * Maps an `events` row to the domain Event. `prefix` lets JOIN queries alias event
 * columns (e.g. `e_name`) without duplicating the mapping. `id` may come from elsewhere.
 */
export const mapEventRow = (row: Row, prefix = '', id = row[`${prefix}id`] as number): Event => ({
  id,
  code: row[`${prefix}code`] as string,
  name: row[`${prefix}name`] as string,
  venue: row[`${prefix}venue`] as string,
  category: row[`${prefix}category`] as EventCategory,
  startsAt: row[`${prefix}starts_at`] as string,
  priceCents: row[`${prefix}price_cents`] as number,
  seatsAvailable: row[`${prefix}seats_available`] as number,
  createdAt: row[`${prefix}created_at`] as string,
  updatedAt: row[`${prefix}updated_at`] as string,
});

/** SELECT list that aliases every event column with `e_`, for use with mapEventRow(row, 'e_'). */
export const EVENT_JOIN_COLUMNS = [
  'code', 'name', 'venue', 'category', 'starts_at', 'price_cents', 'seats_available', 'created_at', 'updated_at',
]
  .map((column) => `e.${column} AS e_${column}`)
  .join(', ');
