import { localDay } from '../../src/modules/progression/domain/index.js';
import { fail, openLocalAccount, toolArgs } from './local-account.js';

/**
 * On demand only, never part of a test run: gives back the activities already done on an account of
 * the LOCAL database, so they can be checked (and earn EXP and coins) once more.
 *
 * Usage: pnpm --filter @nextjourney/api db:reopen-test-items "<email or character name>"
 *
 * Done means a completed to-do, or a daily or habit checked today. Each one is replaced by an equal,
 * untouched copy, and the original is soft deleted: its checks stay in the history. Level, EXP,
 * coins, stories and achievements are not changed. The streak of the copy starts from zero.
 */
const who = toolArgs()[0]?.trim();
if (!who) fail('Usage: db:reopen-test-items "<email or character name>"');

const { prisma, user } = await openLocalAccount(who);
try {
  const now = new Date();
  const today = localDay(now, user.timezone);
  const reopened = await prisma.$transaction(async (tx) => {
    const done = await tx.item.findMany({
      where: {
        userId: user.id,
        deletedAt: null,
        OR: [
          { type: 'todo', completedAt: { not: null } },
          { type: { not: 'todo' }, checks: { some: { checkedOn: today, revertedAt: null } } },
        ],
      },
    });
    await tx.item.createMany({
      data: done.map((item) => ({
        userId: item.userId,
        categoryId: item.categoryId,
        type: item.type,
        title: item.title,
        notes: item.notes,
        difficulty: item.difficulty,
        scheduleDays: item.scheduleDays,
        dueAt: item.dueAt,
        position: item.position,
        isExample: item.isExample,
        createdOn: today,
        // Same creation instant: the copy keeps the place of the original in the list
        createdAt: item.createdAt,
      })),
    });
    await tx.item.updateMany({
      where: { id: { in: done.map((item) => item.id) } },
      data: { deletedAt: now },
    });
    return done;
  });
  const of = (type: string): number => reopened.filter((item) => item.type === type).length;
  process.stdout.write(
    `reopened ${reopened.length} activities: ${of('todo')} to-dos, ${of('daily')} dailies, ${of('habit')} habits\n`,
  );
} finally {
  await prisma.$disconnect();
}
