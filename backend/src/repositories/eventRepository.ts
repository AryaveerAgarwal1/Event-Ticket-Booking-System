import type { DB } from '../db/database';
import type { Event, EventCategory } from '../domain/event';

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
}
