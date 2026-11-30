import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../../src/generated/prisma/client.js';

/** Shared by the on-demand tools of this folder: they only touch accounts of the LOCAL database. */

// A declaration, not an arrow function: TypeScript only narrows after a call to this form
export function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

/** Command line arguments, without the separator that pnpm passes along. */
export const toolArgs = (): string[] => process.argv.slice(2).filter((arg) => arg !== '--');

const isLocal = (url: string): boolean => {
  try {
    return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(new URL(url).hostname);
  } catch {
    return false;
  }
};

/** Opens the local database and finds exactly one account by e-mail or character name. */
export async function openLocalAccount(who: string) {
  try {
    process.loadEnvFile('.env');
  } catch {
    // without .env
  }
  const url = process.env.DATABASE_URL ?? '';
  if (process.env.NODE_ENV === 'production' || !isLocal(url)) {
    fail('Refused: runs only against a local database and outside production.');
  }
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  const users = await prisma.user.findMany({
    where: {
      deletedAt: null,
      OR: [
        { email: { equals: who, mode: 'insensitive' } },
        { character: { is: { name: { equals: who, mode: 'insensitive' } } } },
      ],
    },
    select: { id: true, timezone: true },
  });
  const [user] = users;
  if (!user || users.length > 1) {
    await prisma.$disconnect();
    fail(`${users.length} accounts match; use the e-mail of exactly one account.`);
  }
  return { prisma, user };
}
