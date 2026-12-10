import { z } from 'zod';

import { characterSchema } from './character';
import { timezoneSchema } from './common';
import { ageRangeSchema, genderSchema, goalsSchema } from './profile';

/** Chapter of the active story. Each story keeps its own progress (chapter and EXP of the stage). */
export const storyProgressSchema = z.object({
  /** Current chapter, starting at 1. */
  chapter: z.number().int().positive(),
  /** True when the last chapter of the story has been completed. */
  completed: z.boolean(),
  /** EXP already earned within the current chapter of this story. */
  expInChapter: z.number().int().nonnegative(),
});
export type StoryProgress = z.infer<typeof storyProgressSchema>;

/** Game state of the user. Coins, total EXP and overall level are global; the map advances per story. */
export const playerStateSchema = z.object({
  level: z.number().int().positive(),
  /** EXP within the overall level (0 up to what is needed to level up). */
  expInLevel: z.number().int().nonnegative(),
  expTotal: z.number().int().nonnegative(),
  coins: z.number().int().nonnegative(),
  totalChecks: z.number().int().nonnegative(),
  story: storyProgressSchema,
});
export type PlayerState = z.infer<typeof playerStateSchema>;

/** GET /me: profile, game state, character, active story and onboarding steps. */
export const meResponseSchema = z.object({
  user: z.object({
    id: z.uuid(),
    name: z.string(),
    email: z.email(),
    timezone: z.string(),
    notifyAt: z.string().nullable(),
    /** Onboarding answers; empty until the person answers; age and gender may stay null. */
    goals: goalsSchema,
    ageRange: ageRangeSchema.nullable(),
    gender: genderSchema.nullable(),
    remindersOptIn: z.boolean().nullable(),
  }),
  player: playerStateSchema.extend({
    expForNextLevel: z.number().int().positive(),
  }),
  character: characterSchema.nullable(),
  story: z
    .object({
      slug: z.string(),
      name: z.string(),
      themeColor: z.string(),
      chapterTitle: z.string(),
    })
    .nullable(),
  /** The app only unlocks the tabs once the character and the story are set (RF-13). */
  onboarding: z.object({
    tutorialSeen: z.boolean(),
    hasCharacter: z.boolean(),
    hasStory: z.boolean(),
  }),
});
export type MeResponse = z.infer<typeof meResponseSchema>;

/** PATCH /me: time zone, tutorial seen, reminder time (HH:MM) and onboarding answers. */
export const patchMeRequestSchema = z
  .object({
    timezone: timezoneSchema,
    tutorialSeen: z.literal(true),
    notifyAt: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .nullable(),
    goals: goalsSchema.min(1),
    ageRange: ageRangeSchema.nullable(),
    gender: genderSchema.nullable(),
    remindersOptIn: z.boolean(),
  })
  .partial();
export type PatchMeRequest = z.infer<typeof patchMeRequestSchema>;
