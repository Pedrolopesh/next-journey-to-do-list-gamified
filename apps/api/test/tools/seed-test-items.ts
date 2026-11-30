import { localDay } from '../../src/modules/progression/domain/index.js';
import { fail, openLocalAccount, toolArgs } from './local-account.js';

/**
 * On demand only, never part of a test run: adds activities to an existing account of the LOCAL
 * database, to exercise the lists, the EXP bar and the stories by hand.
 *
 * Usage: pnpm --filter @nextjourney/api db:seed-test-items "<email or character name>" [count]
 *
 * The activities are marked as examples (like the starter ones): checking them earns EXP and coins,
 * but they do not count as created by the person, so no "created items" achievement is unlocked.
 * Each run adds a new batch, numbered after the previous one. Refuses a database that is not local.
 */
const args = toolArgs();
const who = args[0]?.trim();
const count = Number(args[1] ?? 100);

if (!who || !Number.isInteger(count) || count < 1 || count > 500) {
  fail('Usage: db:seed-test-items "<email or character name>" [count from 1 to 500, default 100]');
}

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
/** Out of every 20 activities: 8 to-dos, 7 dailies and 5 habits. */
const TYPES = [
  ...Array<'todo'>(8).fill('todo'),
  ...Array<'daily'>(7).fill('daily'),
  ...Array<'habit'>(5).fill('habit'),
];
/** Out of every 10: 2 easy, 3 medium and 5 hard, so that the EXP bar moves fast. */
const DIFFICULTIES = [
  'hard',
  'medium',
  'hard',
  'easy',
  'hard',
  'medium',
  'hard',
  'easy',
  'hard',
  'medium',
] as const;
const TITLES = {
  todo: ['Responder e-mails', 'Pagar um boleto', 'Revisar um documento', 'Agendar uma consulta'],
  daily: ['Alongar o corpo', 'Estudar um tema', 'Revisar a agenda', 'Arrumar a mesa'],
  habit: ['Beber água', 'Fazer uma pausa', 'Ler algumas páginas', 'Caminhar um pouco'],
};

const { prisma, user } = await openLocalAccount(who);
try {
  const categories = await prisma.category.findMany({
    where: { userId: user.id, deletedAt: null },
    orderBy: { position: 'asc' },
    select: { id: true },
  });
  if (categories.length === 0) {
    process.stderr.write('The account has no category; finish its onboarding first.\n');
    process.exitCode = 1;
  } else {
    // Numbering continues from the highest one used, so a new batch never repeats a title
    const earlier = await prisma.item.findMany({
      where: { userId: user.id, title: { startsWith: 'Teste ' } },
      select: { title: true },
    });
    const previous = Math.max(
      0,
      ...earlier.map((item) => Number(/\d+/.exec(item.title)?.[0] ?? 0)),
    );
    const now = new Date();
    const createdOn = localDay(now, user.timezone);
    const data = Array.from({ length: count }, (_, index) => {
      const type = TYPES[index % TYPES.length]!;
      const titles = TITLES[type];
      return {
        userId: user.id,
        categoryId: categories[index % categories.length]!.id,
        type,
        title: `Teste ${String(previous + index + 1).padStart(3, '0')}: ${titles[index % titles.length]!}`,
        difficulty: DIFFICULTIES[index % DIFFICULTIES.length]!,
        scheduleDays: type === 'daily' ? EVERY_DAY : [],
        createdOn,
        isExample: true,
        // One insert means one database `now()`; the extra millisecond keeps the numbering order
        createdAt: new Date(now.getTime() + index),
      };
    });
    const created = await prisma.item.createMany({ data });
    const total = await prisma.item.count({ where: { userId: user.id, deletedAt: null } });
    process.stdout.write(`created ${created.count} activities; the account now has ${total}\n`);
  }
} finally {
  await prisma.$disconnect();
}
