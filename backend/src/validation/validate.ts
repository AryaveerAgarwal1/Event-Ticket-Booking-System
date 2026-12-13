import { z, type ZodType } from 'zod';
import { ValidationError } from '../domain/errors';

/** Parses `input` with `schema`, converting zod issues into a 400 ValidationError. */
export function validate<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const details = result.error.issues.map((issue) => ({
    field: issue.path.join('.') || undefined,
    message: issue.message,
  }));
  // Messages are written to be user-facing on their own; field names stay in `details`.
  const summary = [...new Set(details.map((d) => d.message))].join('; ');
  throw new ValidationError(summary || 'Invalid request', details);
}

export { z };
