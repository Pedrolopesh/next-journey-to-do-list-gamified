import type { Prisma } from '../../generated/prisma/client.js';
import { unlocksFor, type UnlockTrigger } from './domain/index.js';

/**
 * Gives the user the items a trigger unlocks (inside the action's transaction). Idempotent: an item
 * the user already has is kept as it was. Returns the keys that were new.
 */
export async function grantUnlocks(
  tx: Prisma.TransactionClient,
  userId: string,
  trigger: UnlockTrigger,
  now: Date,
): Promise<string[]> {
  const granted: string[] = [];
  for (const item of unlocksFor(trigger)) {
    const result = await tx.userCosmetic.createMany({
      data: {
        userId,
        cosmeticKey: item.key,
        kind: item.kind,
        sourceType: trigger.type,
        source: trigger.type === 'achievement' ? trigger.slug : trigger.story,
        unlockedAt: now,
      },
      skipDuplicates: true,
    });
    if (result.count > 0) granted.push(item.key);
  }
  return granted;
}
