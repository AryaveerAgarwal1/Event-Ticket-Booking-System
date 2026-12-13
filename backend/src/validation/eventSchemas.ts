import { z } from 'zod';
import { EVENT_CATEGORIES } from '../domain/event';
import { hasAtMostTwoDecimals } from '../domain/money';

const nonBlank = (label: string, max = 200) => z.string().trim().min(1, `${label} is required`).max(max);

export const eventInputSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9][A-Za-z0-9_-]{1,31}$/, 'Code must be 2-32 letters, digits, "-" or "_"'),
  name: nonBlank('Name'),
  venue: nonBlank('Venue'),
  category: z.enum(EVENT_CATEGORIES, { message: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}` }),
  startsAt: z.iso.datetime({ offset: true, message: 'startsAt must be an ISO-8601 date-time' }),
  price: z
    .number({ message: 'Price must be a number' })
    .min(0, 'Price cannot be negative')
    .refine(hasAtMostTwoDecimals, 'Price can have at most 2 decimal places'),
  seatsAvailable: z
    .number({ message: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(0, 'Seats cannot be negative'),
});

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Accepts an ISO date-time, or a plain YYYY-MM-DD date expanded to the start/end of that UTC day. */
const dateBound = (edge: 'start' | 'end') =>
  z
    .string()
    .trim()
    .refine((v) => (DATE_ONLY.test(v) || z.iso.datetime({ offset: true }).safeParse(v).success) && !Number.isNaN(Date.parse(v)), {
      message: 'must be an ISO date (YYYY-MM-DD) or date-time',
    })
    .transform((v) =>
      DATE_ONLY.test(v)
        ? `${v}T${edge === 'start' ? '00:00:00.000' : '23:59:59.999'}Z`
        : new Date(v).toISOString(),
    );

const priceBound = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, 'must be a non-negative amount')
  .transform(Number);

const optionalText = z
  .string()
  .trim()
  .max(200)
  .optional()
  .transform((v) => (v ? v : undefined));

/** Query-string schema for GET /api/events/search. */
export const eventSearchSchema = z
  .object({
    name: optionalText,
    venue: optionalText,
    category: z.enum(EVENT_CATEGORIES).optional(),
    dateFrom: dateBound('start').optional(),
    dateTo: dateBound('end').optional(),
    minPrice: priceBound.optional(),
    maxPrice: priceBound.optional(),
    includePast: z.enum(['true', 'false']).optional().transform((v) => v === 'true'),
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: 'minPrice cannot be greater than maxPrice',
    path: ['minPrice'],
  })
  .refine((q) => !q.dateFrom || !q.dateTo || q.dateFrom <= q.dateTo, {
    message: 'dateFrom cannot be after dateTo',
    path: ['dateFrom'],
  });

/** PUT /api/events/:id accepts any subset of the event fields, but at least one. */
export const eventUpdateSchema = eventInputSchema
  .partial()
  .refine((v) => Object.values(v).some((field) => field !== undefined), {
    message: 'Provide at least one field to update',
  });

const SEATS_MESSAGE = 'Seats must be a whole number of at least 1';

export const addSeatsSchema = z.object({
  seats: z.number({ message: SEATS_MESSAGE }).int(SEATS_MESSAGE).min(1, SEATS_MESSAGE).max(1_000_000),
});
