import { z } from 'zod';

/** Route `:id` parameters must be positive integers. */
export const idParamSchema = z.object({
  id: z.string().regex(/^[1-9]\d*$/, 'id must be a positive integer').transform(Number),
});
