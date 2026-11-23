import { ACHIEVEMENT_CATALOG, type AchievementSlug, type LocalDate } from '@nextjourney/contracts';

import { addDays, dayOfWeek } from './dates.js';

export type { AchievementSlug };

/** Everything the achievement criteria need. Built by the service; the criteria are pure. */
export type AchievementContext = {
  totalChecks: number;
  level: number;
  itemsCreated: number;
  coins: number;
  /** Chapters already finished, across all stories. */
  chaptersCompleted: number;
  storiesCompleted: number;
  /** Local hour (0-23) of the check being processed; null outside a check. */
  checkHour: number | null;
  /** To-dos completed today. */
  todosToday: number;
  /** Consecutive complete days (see `countFullDaysStreak`). */
  fullDaysStreak: number;
  /** Recent days on which every scheduled daily (3 or more) was done. */
  perfectDays: number;
  /** Items created by type (includes deleted ones). */
  created: { daily: number; todo: number; habit: number };
  /** Active (not undone) checks by item type. */
  checksByType: { daily: number; todo: number; habit: number };
  todosDone: number;
  todosOnTime: number;
  todosLate: number;
  hardTodosDone: number;
  openTodos: number;
  /** Items active now (excludes deleted ones and completed to-dos). */
  activeItems: number;
  itemsWithNotes: number;
  distinctDays: number;
  bestDayRun: number;
  hadComeback: boolean;
  maxChecksInDay: number;
  dailyDays: number;
  habitDays: number;
  bestHabitRun: number;
  maxHabitsInDay: number;
  /** Days with a check in 3+ categories and in 5+ categories. */
  balancedDays: { three: number; five: number };
  /** Days with a daily, a to-do and a habit checked together. */
  podiumDays: number;
  lookChanges: number;
  categoriesCreated: number;
  reminderEnabled: boolean;
  /** Achievements already unlocked (for the collection ones). */
  unlocked: ReadonlySet<string>;
};

/** Where an achievement counts: only the checks made inside this story (and, if given, chapter). */
export type AchievementScope = { story: string; chapter?: number };

/**
 * Achievements that only count what happened inside one story, or one chapter of it. The others
 * count everything. None is scoped yet: add `slug: { story: 'beach' }` here to scope one.
 */
export const ACHIEVEMENT_SCOPES: Partial<Record<AchievementSlug, AchievementScope>> = {};

export const FULL_DAYS_FOR_FLAME = 10;
export const TOTAL_CHECKS_FOR_MARATHON = 250;
export const ITEMS_FOR_ORGANIZED = 15;

type Progress = { current: number; target: number };
type Rule = {
  met: (ctx: AchievementContext) => boolean;
  progress?: (ctx: AchievementContext) => Progress;
};

/** Numeric criterion: met on reaching the target; shows progress (capped at the target). */
const atLeast = (get: (ctx: AchievementContext) => number, target: number): Rule => ({
  met: (ctx) => get(ctx) >= target,
  progress: (ctx) => ({ current: Math.min(get(ctx), target), target }),
});

/** Event criterion: no numeric progress. */
const when = (met: (ctx: AchievementContext) => boolean): Rule => ({ met });

const trailSlugs = (trail: string): string[] =>
  ACHIEVEMENT_CATALOG.filter((a) => a.trail === trail).map((a) => a.slug);
const trails = [...new Set(ACHIEVEMENT_CATALOG.map((a) => a.trail))];
/** The surprise collection does not count itself. */
const surprises = ACHIEVEMENT_CATALOG.filter((a) => 'secret' in a && a.slug !== 'cofre-aberto').map(
  (a) => a.slug,
);
const unlockedCount = (ctx: AchievementContext): number => ctx.unlocked.size;

/** Criterion of each achievement, by catalog slug (`@nextjourney/contracts`). */
const RULES: Record<AchievementSlug, Rule> = {
  // First steps
  'primeiro-passo': when((c) => c.totalChecks >= 1),
  'diario-inaugural': when((c) => c.created.daily >= 1),
  'primeira-tarefa': when((c) => c.created.todo >= 1),
  'primeiro-habito': when((c) => c.created.habit >= 1),
  'rotina-marcada': atLeast((c) => c.dailyDays, 4),
  'tarefa-cumprida': atLeast((c) => c.todosDone, 6),
  'habito-em-acao': atLeast((c) => c.checksByType.habit, 8),
  'cara-nova': when((c) => c.lookChanges >= 1),
  voltou: atLeast((c) => c.distinctDays, 3),
  'hora-marcada': when((c) => c.reminderEnabled),
  'pena-leve': atLeast((c) => c.itemsWithNotes, 10),
  'guarda-roupa': atLeast((c) => c.lookChanges, 10),
  // Dailies
  'rotina-em-marcha': atLeast((c) => c.checksByType.daily, 30),
  'rotina-firme': atLeast((c) => c.checksByType.daily, 60),
  'rotina-de-ferro': atLeast((c) => c.checksByType.daily, 250),
  'mestre-da-rotina': atLeast((c) => c.checksByType.daily, 600),
  'dia-perfeito': atLeast((c) => c.perfectDays, 8),
  'chama-3-dias': atLeast((c) => c.fullDaysStreak, 5),
  'chama-7-dias': atLeast((c) => c.fullDaysStreak, FULL_DAYS_FOR_FLAME),
  'chama-14-dias': atLeast((c) => c.fullDaysStreak, 21),
  'chama-30-dias': atLeast((c) => c.fullDaysStreak, 45),
  // To-dos
  'pe-na-lista': atLeast((c) => c.todosDone, 12),
  executor: atLeast((c) => c.todosDone, 50),
  imparavel: atLeast((c) => c.todosDone, 200),
  'maquina-de-entregas': atLeast((c) => c.todosDone, 500),
  'lista-zerada': when((c) => c.openTodos === 0 && c.todosDone >= 5 && c.todosToday >= 1),
  'no-prazo': atLeast((c) => c.todosOnTime, 15),
  resgate: when((c) => c.todosLate >= 1),
  'peso-pesado': atLeast((c) => c.hardTodosDone, 15),
  // Habits
  semente: atLeast((c) => c.habitDays, 14),
  raiz: atLeast((c) => c.habitDays, 60),
  arvore: atLeast((c) => c.habitDays, 180),
  floresta: atLeast((c) => c.habitDays, 365),
  'habito-em-chama': atLeast((c) => c.bestHabitRun, 6),
  'habito-de-7': atLeast((c) => c.bestHabitRun, 21),
  'habito-de-30': atLeast((c) => c.bestHabitRun, 45),
  'habito-de-100': atLeast((c) => c.bestHabitRun, 100),
  'dia-de-foco': atLeast((c) => c.maxHabitsInDay, 6),
  // Organization and consistency
  organizado: atLeast((c) => c.itemsCreated, ITEMS_FOR_ORGANIZED),
  planejador: atLeast((c) => c.itemsCreated, 40),
  'arquiteto-da-rotina': atLeast((c) => c.itemsCreated, 100),
  maratonista: atLeast((c) => c.totalChecks, TOTAL_CHECKS_FOR_MARATHON),
  'semana-inteira': atLeast((c) => c.bestDayRun, 7),
  'mes-de-constancia': atLeast((c) => c.bestDayRun, 30),
  madrugador: when((c) => c.checkHour !== null && c.checkHour < 7),
  coruja: when((c) => c.checkHour !== null && c.checkHour >= 22),
  equilibrio: atLeast((c) => c.balancedDays.three, 10),
  'vida-em-equilibrio': atLeast((c) => c.balancedDays.five, 18),
  'do-meu-jeito': when((c) => c.categoriesCreated >= 1),
  'no-podio': atLeast((c) => c.podiumDays, 16),
  'coracao-valente': when((c) => c.hadComeback),
  'bolsa-cheia': atLeast((c) => c.activeItems, 20),
  'dia-brilhante': atLeast((c) => c.maxChecksInDay, 15),
  'diamante-bruto': atLeast((c) => c.distinctDays, 200),
  // Journey
  aprendiz: atLeast((c) => c.level, 5),
  veterano: atLeast((c) => c.level, 8),
  mestre: atLeast((c) => c.level, 12),
  'lenda-do-nivel': atLeast((c) => c.level, 20),
  'novo-capitulo': when((c) => c.chaptersCompleted >= 1),
  'livro-aberto': atLeast((c) => c.chaptersCompleted, 3),
  'lenda-viva': when((c) => c.storiesCompleted >= 1),
  colecionador: atLeast((c) => c.storiesCompleted, 3),
  cofrinho: atLeast((c) => c.coins, 200),
  tesouro: atLeast((c) => c.coins, 800),
  fortuna: atLeast((c) => c.coins, 3000),
  // Milestones and collections (they depend on the others; the service repeats the evaluation until
  // it settles)
  'colecionador-de-medalhas': atLeast(unlockedCount, 14),
  'cacador-de-trofeus': atLeast(unlockedCount, 35),
  'primeiro-lugar': atLeast(unlockedCount, 50),
  louros: when((c) => trails.some((t) => trailSlugs(t).every((slug) => c.unlocked.has(slug)))),
  'cofre-aberto': when((c) => surprises.every((slug) => c.unlocked.has(slug))),
};

/** Every achievement whose criterion is met now. The caller decides what is new. */
export function metAchievements(
  ctx: AchievementContext,
  /** Only these slugs (the scoped ones, with a context of their own); default: the unscoped ones. */
  only?: readonly AchievementSlug[],
): AchievementSlug[] {
  return ACHIEVEMENT_CATALOG.filter(
    (a) =>
      (only ? only.includes(a.slug) : ACHIEVEMENT_SCOPES[a.slug] === undefined) &&
      RULES[a.slug].met(ctx),
  ).map((a) => a.slug);
}

/** Numeric progress for the gallery (null when the criterion is an event). */
export function achievementProgress(
  slug: AchievementSlug,
  ctx: AchievementContext,
): { current: number; target: number } | null {
  return RULES[slug].progress?.(ctx) ?? null;
}

export type DailyHistoryDays = {
  scheduleDays: readonly number[];
  createdOn: LocalDate;
  checkedDays: readonly LocalDate[];
};

const MAX_LOOKBACK_DAYS = 90;

/**
 * Consecutive days on which every scheduled daily was done. A day with no scheduled daily is
 * neutral; an incomplete today does not break it yet, an incomplete earlier day does. Rules:
 * docs/api/progression-and-game.md.
 */
export function countFullDaysStreak(
  dailyHistories: readonly DailyHistoryDays[],
  today: LocalDate,
): number {
  const checkedSets = dailyHistories.map((d) => new Set(d.checkedDays));
  let streak = 0;
  for (let i = 0; i < MAX_LOOKBACK_DAYS; i += 1) {
    const day = addDays(today, -i);
    const scheduled = dailyHistories
      .map((d, index) => ({ d, index }))
      .filter(({ d }) => d.createdOn <= day && d.scheduleDays.includes(dayOfWeek(day)));
    if (scheduled.length === 0) continue;
    const completo = scheduled.every(({ index }) => checkedSets[index]?.has(day) ?? false);
    if (completo) streak += 1;
    else if (i > 0) break;
  }
  return streak;
}

/**
 * Days, within the last `window` days, with 3 or more scheduled dailies all done. Only that window
 * is evaluated because the retroactive lookback is capped: do not widen `window` beyond it. Rules:
 * docs/api/progression-and-game.md.
 */
export function countPerfectDays(
  dailyHistories: readonly DailyHistoryDays[],
  today: LocalDate,
  window = MAX_LOOKBACK_DAYS,
): number {
  const checkedSets = dailyHistories.map((d) => new Set(d.checkedDays));
  let total = 0;
  for (let i = 0; i < window; i += 1) {
    const day = addDays(today, -i);
    const scheduled = dailyHistories
      .map((d, index) => ({ d, index }))
      .filter(({ d }) => d.createdOn <= day && d.scheduleDays.includes(dayOfWeek(day)));
    if (scheduled.length < 3) continue;
    if (scheduled.every(({ index }) => checkedSets[index]?.has(day) ?? false)) total += 1;
  }
  return total;
}
