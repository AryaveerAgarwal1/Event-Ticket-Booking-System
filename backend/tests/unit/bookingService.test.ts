import { BookingService } from '../../src/services/bookingService';
import type { BookingRepository } from '../../src/repositories/bookingRepository';
import type { EventRepository } from '../../src/repositories/eventRepository';
import type { Event } from '../../src/domain/event';
import type { Booking } from '../../src/domain/booking';
import { FakeClock } from '../helpers/fakeClock';

/**
 * Unit tests with hand-rolled fakes: BookingService depends only on repository
 * abstractions, a clock and a transaction runner, so races can be simulated directly.
 */
describe('BookingService (unit)', () => {
  const event: Event = {
    id: 1, code: 'E1', name: 'Event', venue: 'Venue', category: 'concert',
    startsAt: '2030-01-10T00:00:00.000Z', priceCents: 1000, seatsAvailable: 5,
    createdAt: '2030-01-01T00:00:00.000Z', updatedAt: '2030-01-01T00:00:00.000Z',
  };
  const booking: Booking = {
    id: 7, userId: 42, eventId: 1, tickets: 2, totalPriceCents: 2000, status: 'confirmed',
    bookedAt: '2030-01-01T00:00:00.000Z', cancelledAt: null,
  };
  const clock = new FakeClock(new Date('2030-01-01T10:00:00.000Z'));
  const runInline = <T>(work: () => T) => work();

  const makeEvents = (overrides: Partial<EventRepository> = {}) =>
    ({ findById: jest.fn(() => event), takeSeats: jest.fn(() => true), releaseSeats: jest.fn(() => true), ...overrides }) as unknown as EventRepository;

  const makeBookings = (overrides: Partial<BookingRepository> = {}) =>
    ({ create: jest.fn(), findById: jest.fn(() => booking), markCancelled: jest.fn(() => true), ...overrides }) as unknown as BookingRepository;

  it('reports insufficient seats when another booking takes them first (race)', () => {
    const events = makeEvents({ takeSeats: jest.fn(() => false) });
    const bookings = makeBookings();
    const service = new BookingService(bookings, events, clock, runInline);

    expect(() => service.book(42, 1, 2)).toThrow(expect.objectContaining({ code: 'INSUFFICIENT_SEATS' }));
    expect(bookings.create).not.toHaveBeenCalled();
  });

  it('does not release seats when a concurrent cancel already flipped the booking', () => {
    const events = makeEvents();
    const bookings = makeBookings({ markCancelled: jest.fn(() => false) });
    const service = new BookingService(bookings, events, clock, runInline);

    expect(() => service.cancel(42, 7)).toThrow(expect.objectContaining({ code: 'BOOKING_ALREADY_CANCELLED' }));
    expect(events.releaseSeats).not.toHaveBeenCalled();
  });

  it('runs booking inside the injected transaction', () => {
    const transaction = jest.fn(runInline);
    const bookings = makeBookings({ create: jest.fn(() => booking) });
    const service = new BookingService(bookings, makeEvents(), clock, transaction as never);

    service.book(42, 1, 2);

    expect(transaction).toHaveBeenCalledTimes(1);
    expect(bookings.create).toHaveBeenCalledWith(expect.objectContaining({ totalPriceCents: 2000, tickets: 2 }));
  });
});
