import { z } from 'zod';

import {
  difficultySchema,
  idSchema,
  isoDateTimeSchema,
  itemTypeSchema,
  scheduleDaysSchema,
} from './common';

/** Longest note an item accepts. */
export const NOTES_MAX_LENGTH = 2000;

const base = {
  title: z.string().trim().min(1).max(120),
  categoryId: idSchema,
  difficulty: difficultySchema,
  notes: z.string().max(NOTES_MAX_LENGTH).optional(),
};

/** Create an item. Fields by type: a daily has a frequency, a to-do has an optional due date, a habit has no due date. */
export const createItemRequestSchema = z.discriminatedUnion('type', [
  z.object({ ...base, type: z.literal('daily'), scheduleDays: scheduleDaysSchema }),
  z.object({ ...base, type: z.literal('todo'), dueAt: isoDateTimeSchema.optional() }),
  z.object({ ...base, type: z.literal('habit') }),
]);
export type CreateItemRequest = z.infer<typeof createItemRequestSchema>;

/** Edit an item: the type does not change. */
export const updateItemRequestSchema = z
  .object({
    title: base.title,
    categoryId: idSchema,
    difficulty: difficultySchema,
    notes: z.string().max(NOTES_MAX_LENGTH).nullable(),
    scheduleDays: scheduleDaysSchema,
    dueAt: isoDateTimeSchema.nullable(),
  })
  .partial();
export type UpdateItemRequest = z.infer<typeof updateItemRequestSchema>;

/** Item as the API returns it, with the state of the day already computed. */
export const itemSchema = z.object({
  id: idSchema,
  type: itemTypeSchema,
  title: z.string(),
  notes: z.string().nullable(),
  categoryId: idSchema,
  difficulty: difficultySchema,
  scheduleDays: scheduleDaysSchema.nullable(),
  dueAt: isoDateTimeSchema.nullable(),
  doneToday: z.boolean(),
  overdue: z.boolean(),
  streak: z.number().int().nonnegative(),
  checksToday: z.number().int().nonnegative(),
  checksThisWeek: z.number().int().nonnegative(),
  /** Today's check that still counts (the latest): it is the one the app unchecks. Null with no check today. */
  lastCheckId: idSchema.nullable().default(null),
});
export type Item = z.infer<typeof itemSchema>;

/** Completed to-do that left the to-do list and lives in the profile history. */
export const historyItemSchema = z.object({
  id: idSchema,
  title: z.string(),
  categoryId: idSchema,
  difficulty: difficultySchema,
  completedAt: isoDateTimeSchema,
  /** Check that completed the to-do: unchecking returns the to-do to the list (coins go down). */
  checkId: idSchema.nullable(),
  /** What the person filled in when creating the task (optional: older API versions omit them). */
  notes: z.string().nullable().optional(),
  dueAt: isoDateTimeSchema.nullable().optional(),
  createdAt: isoDateTimeSchema.optional(),
});
export type HistoryItem = z.infer<typeof historyItemSchema>;

export const historyQuerySchema = z.object({
  /** Cursor: only to-dos completed before this instant (ISO). */
  before: isoDateTimeSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
export type HistoryQuery = z.infer<typeof historyQuerySchema>;

export const historyResponseSchema = z.object({
  items: z.array(historyItemSchema),
  /** Pass it in `before` for the next page; null at the end. */
  nextCursor: isoDateTimeSchema.nullable(),
});
export type HistoryResponse = z.infer<typeof historyResponseSchema>;
