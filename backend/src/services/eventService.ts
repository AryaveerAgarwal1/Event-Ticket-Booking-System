import type { Clock } from '../domain/clock';
import { ConflictError, NotFoundError, ValidationError } from '../domain/errors';
import type { Event, EventCategory } from '../domain/event';
import type { EventSearchCriteria } from '../domain/eventSearch';
import { toCents } from '../domain/money';
import type { EventRepository } from '../repositories/eventRepository';

export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

export const eventNotFound = (id: number) => new NotFoundError(`Event ${id} not found`, 'EVENT_NOT_FOUND');

/** Business rules for managing events. */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  create(input: EventInput): Event {
    const code = input.code.toUpperCase();
    this.assertCodeAvailable(code);
    this.assertInFuture(input.startsAt);

    const now = this.clock.now().toISOString();
    return this.events.create({
      code,
      name: input.name,
      venue: input.venue,
      category: input.category,
      startsAt: new Date(input.startsAt).toISOString(),
      priceCents: toCents(input.price),
      seatsAvailable: input.seatsAvailable,
      createdAt: now,
      updatedAt: now,
    });
  }

  /** Applies a partial update, re-checking code uniqueness and the start time. */
  update(id: number, input: Partial<EventInput>): Event {
    this.getById(id);
    const code = input.code?.toUpperCase();
    if (code) this.assertCodeAvailable(code, id);
    if (input.startsAt) this.assertInFuture(input.startsAt);

    return this.events.update(id, {
      code,
      name: input.name,
      venue: input.venue,
      category: input.category,
      startsAt: input.startsAt ? new Date(input.startsAt).toISOString() : undefined,
      priceCents: input.price === undefined ? undefined : toCents(input.price),
      seatsAvailable: input.seatsAvailable,
      updatedAt: this.clock.now().toISOString(),
    })!;
  }

  /** Adds capacity to an event. */
  addSeats(id: number, seats: number): Event {
    if (!this.events.releaseSeats(id, seats)) throw eventNotFound(id);
    return this.getById(id);
  }

  delete(id: number): void {
    if (!this.events.delete(id)) throw eventNotFound(id);
  }

  getById(id: number): Event {
    const event = this.events.findById(id);
    if (!event) throw eventNotFound(id);
    return event;
  }

  /** Events that have not started yet, soonest first. */
  listUpcoming(): Event[] {
    return this.events.search({ startsAfter: this.clock.now().toISOString() });
  }

  /** Searches events; started events are excluded unless `includePast` is set. */
  search(criteria: Omit<EventSearchCriteria, 'startsAfter'>, includePast = false): Event[] {
    return this.events.search({
      ...criteria,
      ...(includePast ? {} : { startsAfter: this.clock.now().toISOString() }),
    });
  }

  private assertCodeAvailable(code: string, ignoreEventId?: number): void {
    const existing = this.events.findByCode(code);
    if (existing && existing.id !== ignoreEventId) {
      throw new ConflictError(`An event with code "${code}" already exists`, 'DUPLICATE_EVENT_CODE');
    }
  }

  private assertInFuture(startsAt: string): void {
    if (new Date(startsAt).getTime() <= this.clock.now().getTime()) {
      throw new ValidationError('Event start time must be in the future', [
        { field: 'startsAt', message: 'must be in the future' },
      ]);
    }
  }
}
