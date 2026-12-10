import { z } from 'zod';

const perDifficulty = z.object({
  easy: z.number().int().nonnegative(),
  medium: z.number().int().nonnegative(),
  hard: z.number().int().nonnegative(),
});

/**
 * Values of the `game_config` table. They live in the back end so they can be tuned without publishing the app.
 * EXP to complete level n (and chapter n) = levelExpTable[n - 1]; past the end of the table
 * the last value applies. Each level gained completes a chapter of the active story (up to chaptersPerStory).
 * On uncheck, the user loses undoCoinPenalty[chapter - 1] coins (last value after the end).
 */
export const gameConfigSchema = z.object({
  expByDifficulty: perDifficulty,
  coinsByDifficulty: perDifficulty,
  levelUpBonusCoins: z.number().int().nonnegative(),
  chaptersPerStory: z.number().int().positive(),
  levelExpTable: z.array(z.number().int().positive()).min(1),
  undoCoinPenalty: z.array(z.number().int().nonnegative()).min(1),
});
export type GameConfig = z.infer<typeof gameConfigSchema>;

/** Initial values of the specification (game_config seed). */
export const DEFAULT_GAME_CONFIG: GameConfig = {
  expByDifficulty: { easy: 5, medium: 10, hard: 20 },
  coinsByDifficulty: { easy: 1, medium: 2, hard: 4 },
  levelUpBonusCoins: 10,
  chaptersPerStory: 5,
  levelExpTable: [200, 400, 600, 800, 1000],
  undoCoinPenalty: [3, 5, 10, 15, 20],
};
