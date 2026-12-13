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

  /** Persists the given changes and returns the updated event. */
  update(id: number, changes: Partial<Omit<Event, 'id' | 'createdAt'>>): Event | undefined {
    const columns: Record<string, string> = {
      code: 'code',
      name: 'name',
      venue: 'venue',
      category: 'category',
      startsAt: 'starts_at',
      priceCents: 'price_cents',
      seatsAvailable: 'seats_available',
      updatedAt: 'updated_at',
    };
    const entries = Object.entries(changes).filter(([key, value]) => key in columns && value !== undefined);
    if (entries.length > 0) {
      const assignments = entries.map(([key]) => `${columns[key]} = @${key}`).join(', ');
      this.db.prepare(`UPDATE events SET ${assignments} WHERE id = @id`).run({ ...Object.fromEntries(entries), id });
    }
    return this.findById(id);
  }

  /**
   * Atomically removes `count` seats, but only if that many are still available.
   * Returns false (and changes nothing) otherwise, which guards against overselling.
   */
  takeSeats(id: number, count: number): boolean {
    return (
      this.db
        .prepare('UPDATE events SET seats_available = seats_available - @count WHERE id = @id AND seats_available >= @count')
        .run({ id, count }).changes > 0
    );
  }

  /** Returns seats to an event (cancellations, admin top-ups). Returns false if the event does not exist. */
  releaseSeats(id: number, count: number): boolean {
    return (
      this.db.prepare('UPDATE events SET seats_available = seats_available + @count WHERE id = @id').run({ id, count })
        .changes > 0
    );
  }

  /** Returns true when a row was deleted. */
  delete(id: number): boolean {
    return this.db.prepare('DELETE FROM events WHERE id = ?').run(id).changes > 0;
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
