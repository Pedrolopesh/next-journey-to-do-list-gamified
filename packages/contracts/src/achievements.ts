import { z } from 'zod';

import { achievementTierSchema } from './achievement-catalog';

/** Achievement catalog with progress and state for the user (GET /achievements). */
export const achievementSchema = z.object({
  slug: z.string(),
  name: z.string(),
  /** Null while a surprise achievement is locked. */
  description: z.string().nullable(),
  trail: z.string(),
  tier: achievementTierSchema,
  glyph: z.string(),
  secret: z.boolean(),
  unlocked: z.boolean(),
  unlockedAt: z.string().nullable(),
  /** Unlocked, but the app has not confirmed the notice (modal) yet. */
  pending: z.boolean(),
  /** Numeric progress when it makes sense (e.g. 37 of 100 checks). */
  progress: z
    .object({ current: z.number().int().nonnegative(), target: z.number().int().positive() })
    .nullable(),
});
export type Achievement = z.infer<typeof achievementSchema>;

/** Body of POST /v1/achievements/ack: the app notified the player of these achievements. */
export const ackAchievementsSchema = z.object({
  slugs: z.array(z.string().min(1)).min(1).max(100),
});
export type AckAchievements = z.infer<typeof ackAchievementsSchema>;

/** Body of POST /v1/me/events: facts from the device that the server cannot observe by itself. */
export const appEventSchema = z.object({ type: z.enum(['reminder_enabled']) });
export type AppEvent = z.infer<typeof appEventSchema>;
