import { z } from 'zod';

import { itemSchema } from './item';

/** GET /home: one aggregated endpoint so the Home does not make 5 calls (RF-35). */
export const homeResponseSchema = z.object({
  counters: z.object({
    pendingDailies: z.number().int().nonnegative(),
    pendingTasks: z.number().int().nonnegative(),
    bestStreak: z.number().int().nonnegative(),
  }),
  story: z
    .object({
      slug: z.string(),
      name: z.string(),
      chapter: z.number().int().positive(),
      chapterTitle: z.string(),
      expInLevel: z.number().int().nonnegative(),
      expForNextLevel: z.number().int().positive(),
      completed: z.boolean(),
    })
    .nullable(),
  /** "Today" items: pending dailies and to-dos due by today. */
  today: z.array(itemSchema),
});
export type HomeResponse = z.infer<typeof homeResponseSchema>;
