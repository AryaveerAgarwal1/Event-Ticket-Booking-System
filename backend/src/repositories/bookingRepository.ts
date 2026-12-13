import type { DB } from '../db/database';
import type { Booking, BookingStatus } from '../domain/booking';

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
}
