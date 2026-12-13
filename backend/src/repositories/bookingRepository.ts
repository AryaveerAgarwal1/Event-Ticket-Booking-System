import type { DB } from '../db/database';
import type { Booking, BookingStatus } from '../domain/booking';
import type { Event } from '../domain/event';
import { EVENT_JOIN_COLUMNS, mapEventRow } from './eventRowMapper';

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
        `SELECT b.*, ${EVENT_JOIN_COLUMNS}
           FROM bookings b
           JOIN events e ON e.id = b.event_id
          WHERE b.user_id = ?
          ORDER BY b.booked_at DESC, b.id DESC`,
      )
      .all(userId) as Array<BookingRow & Record<string, unknown>>;
    return rows.map((row) => ({ booking: toBooking(row), event: mapEventRow(row, 'e_', row.event_id) }));
  }
}
