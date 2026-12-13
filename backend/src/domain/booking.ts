import { toEventResponse, type Event } from './event';
import { fromCents } from './money';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  /** Ticket price at the time of booking multiplied by the number of tickets. */
  totalPriceCents: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

export const toBookingResponse = (booking: Booking, event: Event) => ({
  id: booking.id,
  userId: booking.userId,
  eventId: booking.eventId,
  tickets: booking.tickets,
  totalPrice: fromCents(booking.totalPriceCents),
  status: booking.status,
  bookedAt: booking.bookedAt,
  cancelledAt: booking.cancelledAt,
  event: toEventResponse(event),
});
