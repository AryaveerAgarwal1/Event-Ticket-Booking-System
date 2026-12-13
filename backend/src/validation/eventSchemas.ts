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
