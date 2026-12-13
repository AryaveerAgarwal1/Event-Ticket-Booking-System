import type { DB } from '../db/database';
import type { Booking, BookingStatus } from '../domain/booking';
import type { Event, EventCategory } from '../domain/event';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price_cents: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
}

const toBooking = (row: BookingRow): Booking => ({
  id: row.id,
  userId: row.user_id,
  eventId: row.event_id,
  tickets: row.tickets,
  totalPriceCents: row.total_price_cents,
  status: row.status,
  bookedAt: row.booked_at,
  cancelledAt: row.cancelled_at,
});

interface BookingWithEventRow extends BookingRow {
  e_code: string;
  e_name: string;
  e_venue: string;
  e_category: EventCategory;
  e_starts_at: string;
  e_price_cents: number;
  e_seats_available: number;
  e_created_at: string;
  e_updated_at: string;
}

const toEventFromJoin = (row: BookingWithEventRow): Event => ({
  id: row.event_id,
  code: row.e_code,
  name: row.e_name,
  venue: row.e_venue,
  category: row.e_category,
  startsAt: row.e_starts_at,
  priceCents: row.e_price_cents,
  seatsAvailable: row.e_seats_available,
  createdAt: row.e_created_at,
  updatedAt: row.e_updated_at,
});

export type NewBooking = Omit<Booking, 'id' | 'cancelledAt' | 'status'>;

/** Persistence for bookings. */
export class BookingRepository {
  constructor(private readonly db: DB) {}

  create(booking: NewBooking): Booking {
    const result = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price_cents, status, booked_at)
         VALUES (@userId, @eventId, @tickets, @totalPriceCents, 'confirmed', @bookedAt)`,
      )
      .run(booking);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  findById(id: number): Booking | undefined {
    const row = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as BookingRow | undefined;
    return row ? toBooking(row) : undefined;
  }

  /** Flips a confirmed booking to cancelled. Returns false if it was not confirmed. */
  markCancelled(id: number, cancelledAt: string): boolean {
    return (
      this.db
        .prepare(`UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ? AND status = 'confirmed'`)
        .run(cancelledAt, id).changes > 0
    );
  }

  /** A user's bookings with their events, newest booking first. */
  findByUserWithEvents(userId: number): Array<{ booking: Booking; event: Event }> {
    const rows = this.db
      .prepare(
        `SELECT b.*,
                e.code AS e_code, e.name AS e_name, e.venue AS e_venue, e.category AS e_category,
                e.starts_at AS e_starts_at, e.price_cents AS e_price_cents,
                e.seats_available AS e_seats_available, e.created_at AS e_created_at, e.updated_at AS e_updated_at
           FROM bookings b
           JOIN events e ON e.id = b.event_id
          WHERE b.user_id = ?
          ORDER BY b.booked_at DESC, b.id DESC`,
      )
      .all(userId) as BookingWithEventRow[];
    return rows.map((row) => ({ booking: toBooking(row), event: toEventFromJoin(row) }));
  }
}
