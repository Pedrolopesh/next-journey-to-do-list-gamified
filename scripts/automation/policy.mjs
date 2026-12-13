// Decides whether a dependency update may be merged by the automation or needs a person.
// Pure functions: the routine reads the PR, builds the change list and asks here.
import { readFileSync } from 'node:fs';

const defaultBlockList = JSON.parse(
  readFileSync(new URL('./block-list.json', import.meta.url), 'utf8'),
);

const major = (version) => Number.parseInt(String(version).replace(/^[^\d]*/, ''), 10);

/**
 * @param {{ name: string, from?: string | null, to: string }} change `from` is empty for a new dependency
 * @returns {{ allowed: boolean, reason?: string }}
 */
export function classifyChange(change, blockList = defaultBlockList) {
  const { blockedNamePatterns, blockedReasons } = blockList;
  if (!change.from) return { allowed: false, reason: blockedReasons.new };
  if (blockedNamePatterns.some((pattern) => new RegExp(pattern).test(change.name))) {
    return { allowed: false, reason: blockedReasons.name };
  }
  if (major(change.from) !== major(change.to)) {
    return { allowed: false, reason: blockedReasons.major };
  }
  return { allowed: true };
}

/** A PR is mergeable by the automation only when every change in it is allowed. */
export function classifyPullRequest(changes, blockList = defaultBlockList) {
  const blocked = changes
    .map((change) => ({ change, ...classifyChange(change, blockList) }))
    .filter((result) => !result.allowed)
    .map(({ change, reason }) => ({ name: change.name, reason }));
  return { allowed: blocked.length === 0, blocked };
}
