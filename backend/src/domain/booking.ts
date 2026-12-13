import { hasStarted, toEventResponse, type Event } from './event';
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

/** A booking can be cancelled while it is confirmed and its event has not started. */
export const canBeCancelled = (booking: Booking, event: Event, now: Date): boolean =>
  booking.status === 'confirmed' && !hasStarted(event, now);

export const toBookingResponse = (booking: Booking, event: Event, now: Date) => ({
  id: booking.id,
  userId: booking.userId,
  eventId: booking.eventId,
  tickets: booking.tickets,
  totalPrice: fromCents(booking.totalPriceCents),
  status: booking.status,
  bookedAt: booking.bookedAt,
  cancelledAt: booking.cancelledAt,
  canCancel: canBeCancelled(booking, event, now),
  event: toEventResponse(event),
});
