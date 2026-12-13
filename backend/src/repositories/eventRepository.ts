import type { DB } from '../db/database';
import type { Event, EventCategory } from '../domain/event';
import type { EventSearchCriteria } from '../domain/eventSearch';

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  starts_at: string;
  price_cents: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

const toEvent = (row: EventRow): Event => ({
  id: row.id,
  code: row.code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  startsAt: row.starts_at,
  priceCents: row.price_cents,
  seatsAvailable: row.seats_available,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export type NewEvent = Omit<Event, 'id'>;

/** Escapes LIKE wildcards so user input is matched literally. */
const likeContains = (value: string) => `%${value.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/** Persistence for events. */
export class EventRepository {
  constructor(private readonly db: DB) {}

  create(event: NewEvent): Event {
    const result = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, starts_at, price_cents, seats_available, created_at, updated_at)
         VALUES (@code, @name, @venue, @category, @startsAt, @priceCents, @seatsAvailable, @createdAt, @updatedAt)`,
      )
      .run(event);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  findById(id: number): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    return row ? toEvent(row) : undefined;
  }

  findByCode(code: string): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE code = ?').get(code) as EventRow | undefined;
    return row ? toEvent(row) : undefined;
  }

  /** Returns events matching every given criterion, soonest first. */
  search(criteria: EventSearchCriteria): Event[] {
    const clauses: string[] = [];
    const params: Record<string, string | number> = {};

    if (criteria.name) {
      clauses.push("name LIKE @name ESCAPE '\\'");
      params.name = likeContains(criteria.name);
    }
    if (criteria.venue) {
      clauses.push("venue LIKE @venue ESCAPE '\\'");
      params.venue = likeContains(criteria.venue);
    }
    if (criteria.category) {
      clauses.push('category = @category');
      params.category = criteria.category;
    }
    if (criteria.from) {
      clauses.push('starts_at >= @from');
      params.from = criteria.from;
    }
    if (criteria.to) {
      clauses.push('starts_at <= @to');
      params.to = criteria.to;
    }
    if (criteria.startsAfter) {
      clauses.push('starts_at > @startsAfter');
      params.startsAfter = criteria.startsAfter;
    }
    if (criteria.minPriceCents !== undefined) {
      clauses.push('price_cents >= @minPrice');
      params.minPrice = criteria.minPriceCents;
    }
    if (criteria.maxPriceCents !== undefined) {
      clauses.push('price_cents <= @maxPrice');
      params.maxPrice = criteria.maxPriceCents;
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${where} ORDER BY starts_at ASC, id ASC`)
      .all(params) as EventRow[];
    return rows.map(toEvent);
  }
}
