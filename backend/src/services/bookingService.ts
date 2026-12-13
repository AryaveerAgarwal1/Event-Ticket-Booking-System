import type { Transaction } from '../db/database';
import type { Booking } from '../domain/booking';
import type { Clock } from '../domain/clock';
import { ConflictError, ForbiddenError, NotFoundError } from '../domain/errors';
import { hasStarted, type Event } from '../domain/event';
import type { BookingRepository } from '../repositories/bookingRepository';
import type { EventRepository } from '../repositories/eventRepository';
import { eventNotFound } from './eventService';

export interface BookingWithEvent {
  booking: Booking;
  event: Event;
}

const seatsLabel = (n: number) => `${n} seat${n === 1 ? '' : 's'}`;

/** Business rules for booking and cancelling tickets. */
export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly clock: Clock,
    private readonly transaction: Transaction,
  ) {}

  listForUser(userId: number): BookingWithEvent[] {
    return this.bookings.findByUserWithEvents(userId);
  }

  /**
   * Books `tickets` seats for `userId`. Runs in a single transaction so seat
   * counts and booking records can never get out of sync.
   */
  book(userId: number, eventId: number, tickets: number): BookingWithEvent {
    return this.transaction(() => {
      const now = this.clock.now();
      const event = this.events.findById(eventId);
      if (!event) throw eventNotFound(eventId);

      if (hasStarted(event, now)) {
        throw new ConflictError('This event has already started and can no longer be booked', 'EVENT_ALREADY_STARTED');
      }
      if (tickets > event.seatsAvailable || !this.events.takeSeats(eventId, tickets)) {
        const message =
          event.seatsAvailable === 0
            ? 'This event is sold out'
            : `Only ${seatsLabel(event.seatsAvailable)} available; you requested ${tickets}`;
        throw new ConflictError(message, 'INSUFFICIENT_SEATS');
      }

      const booking = this.bookings.create({
        userId,
        eventId,
        tickets,
        totalPriceCents: event.priceCents * tickets,
        bookedAt: now.toISOString(),
      });
      return { booking, event: this.events.findById(eventId)! };
    });
  }

  /**
   * Cancels a booking on behalf of its owner and returns the tickets to the event.
   * Only the user who made the booking may cancel it, once, before the event starts.
   */
  cancel(userId: number, bookingId: number): BookingWithEvent {
    return this.transaction(() => {
      const now = this.clock.now();
      const booking = this.bookings.findById(bookingId);
      if (!booking) throw new NotFoundError(`Booking ${bookingId} not found`, 'BOOKING_NOT_FOUND');
      if (booking.userId !== userId) {
        throw new ForbiddenError('Only the user who made this booking can cancel it', 'NOT_BOOKING_OWNER');
      }
      if (booking.status === 'cancelled') {
        throw new ConflictError('This booking has already been cancelled', 'BOOKING_ALREADY_CANCELLED');
      }

      const event = this.events.findById(booking.eventId)!;
      if (hasStarted(event, now)) {
        throw new ConflictError('Bookings cannot be cancelled after the event has started', 'EVENT_ALREADY_STARTED');
      }

      if (!this.bookings.markCancelled(bookingId, now.toISOString())) {
        throw new ConflictError('This booking has already been cancelled', 'BOOKING_ALREADY_CANCELLED');
      }
      this.events.releaseSeats(event.id, booking.tickets);

      return { booking: this.bookings.findById(bookingId)!, event: this.events.findById(event.id)! };
    });
  }
}
