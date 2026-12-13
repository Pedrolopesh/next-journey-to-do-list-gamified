// Decides whether a dependency update may be merged by the automation or needs a person.
// Pure functions: the routine reads the PR, builds the change list and asks here.
import { readFileSync } from 'node:fs';

const defaultBlockList = JSON.parse(
  readFileSync(new URL('./block-list.json', import.meta.url), 'utf8'),
);

const SEMVER = /^v?(\d+)\.(\d+)\.(\d+)/;

function parse(version) {
  const match = SEMVER.exec(String(version ?? ''));
  return match ? match.slice(1).map(Number) : null;
}

/** True when moving between the two versions may break callers (major, or a minor step while 0.y). */
function isBreaking(from, to) {
  const [fromMajor, fromMinor] = from;
  const [toMajor, toMinor] = to;
  if (fromMajor !== toMajor) return true;
  return fromMajor === 0 && fromMinor !== toMinor;
}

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
  const from = parse(change.from);
  const to = parse(change.to);
  if (!from || !to) return { allowed: false, reason: blockedReasons.version };
  if (isBreaking(from, to)) return { allowed: false, reason: blockedReasons.major };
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
