import { z } from 'zod';

import { achievementTierSchema } from './achievement-catalog';
import { idSchema } from './common';

/** Body of POST /v1/items/:id/checks. The checkId (UUID v4 from the app) makes the check idempotent. */
export const checkRequestSchema = z.object({ checkId: idSchema });
export type CheckRequest = z.infer<typeof checkRequestSchema>;

export const achievementUnlockedSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  tier: achievementTierSchema,
  glyph: z.string().min(1),
});
export type AchievementUnlocked = z.infer<typeof achievementUnlockedSchema>;

/** Content of the completed-chapter modal (RF-28). */
export const completedChapterSchema = z.object({
  number: z.number().int().positive(),
  title: z.string(),
  text: z.string(),
  storyCompleted: z.boolean(),
});

/** Response of the check and of the uncheck (CheckResult). */
export const checkResultSchema = z.object({
  expGained: z.number().int(),
  coinsGained: z.number().int(),
  level: z.number().int().positive(),
  leveledUp: z.boolean(),
  /** Current chapter and its progress: the EXP within the level (each level gained completes a chapter). */
  chapterProgress: z.object({
    chapter: z.number().int().positive(),
    expInLevel: z.number().int().nonnegative(),
    expForNextLevel: z.number().int().positive(),
  }),
  chapterCompleted: z.boolean(),
  /** Present when this check closed a chapter. */
  completedChapter: completedChapterSchema.nullable(),
  achievementsUnlocked: z.array(achievementUnlockedSchema),
});
export type CheckResult = z.infer<typeof checkResultSchema>;
export type CheckResponse = CheckResult;
