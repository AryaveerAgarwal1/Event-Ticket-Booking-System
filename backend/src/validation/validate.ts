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
  const summary = details.map((d) => (d.field ? `${d.field}: ${d.message}` : d.message)).join('; ');
  throw new ValidationError(summary || 'Invalid request', details);
}

export { z };
