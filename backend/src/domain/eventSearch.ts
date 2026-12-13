import type { EventCategory } from './event';

/** Normalised search criteria (already validated). All bounds are inclusive. */
export interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: EventCategory;
  /** ISO timestamp lower bound on startsAt. */
  from?: string;
  /** ISO timestamp upper bound on startsAt. */
  to?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  /** Only events starting strictly after this ISO timestamp. */
  startsAfter?: string;
}
