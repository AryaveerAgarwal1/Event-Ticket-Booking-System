import type { Transaction } from '../db/database';
import type { Booking } from '../domain/booking';
import type { Clock } from '../domain/clock';
import { ConflictError } from '../domain/errors';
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
}
