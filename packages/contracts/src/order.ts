import { z } from 'zod';

import { idSchema } from './common';

/** Most ids one reorder request carries (the category limit is 10; lists hold a few hundred items at most). */
export const MAX_REORDER_IDS = 500;

/** New order of a list: the ids from first to last, with no repeats. */
export const reorderRequestSchema = z.object({
  ids: z
    .array(idSchema)
    .min(1)
    .max(MAX_REORDER_IDS)
    .refine((ids) => new Set(ids).size === ids.length, 'Ids repetidos'),
});
export type ReorderRequest = z.infer<typeof reorderRequestSchema>;
