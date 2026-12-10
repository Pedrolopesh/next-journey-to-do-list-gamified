import { z } from 'zod';

export const chapterSchema = z.object({
  number: z.number().int().positive(),
  title: z.string().min(1),
  text: z.string().min(1),
  /** Closing line that pulls the next chapter; optional while the story script is not ready. */
  hook: z.string().min(1).nullish(),
  sceneKey: z.string().min(1),
});
export type Chapter = z.infer<typeof chapterSchema>;

export const storySchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  themeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  description: z.string(),
  chapters: z.array(chapterSchema),
});
export type Story = z.infer<typeof storySchema>;

/** Catalog item (GET /stories). */
export const storySummarySchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  themeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  description: z.string(),
  chapterCount: z.number().int().positive(),
  /** Chapter the user is on in this story (1 if never played; the last one if finished). */
  currentChapter: z.number().int().positive(),
  /** How many chapters the user has completed in this story. */
  chaptersCompleted: z.number().int().nonnegative(),
  isActive: z.boolean(),
});
export type StorySummary = z.infer<typeof storySummarySchema>;

export const putStoryRequestSchema = z.object({ slug: z.string().min(1) });
export type PutStoryRequest = z.infer<typeof putStoryRequestSchema>;

/** My story (RF-29): completed (green check), current (purple border + progress) and future (padlock). */
export const timelineChapterSchema = z.object({
  number: z.number().int().positive(),
  title: z.string(),
  state: z.enum(['completed', 'current', 'locked']),
  /** Only on the current chapter of the active story: the EXP within the level and what is missing for the next one. */
  expInLevel: z.number().int().nonnegative().nullable(),
  expForNextLevel: z.number().int().positive().nullable(),
  /** The text is only revealed on chapters already completed. */
  text: z.string().nullable(),
  /** The hook to the next chapter, revealed along with the text (null if the story has none). */
  hook: z.string().nullable(),
});

export const timelineSchema = z.object({
  story: storySummarySchema,
  chapters: z.array(timelineChapterSchema),
});
export type Timeline = z.infer<typeof timelineSchema>;
