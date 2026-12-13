import type { Clock } from '../domain/clock';
import { ConflictError, ValidationError } from '../domain/errors';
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
