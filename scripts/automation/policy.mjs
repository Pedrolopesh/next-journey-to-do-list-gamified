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

/** True when the new version is lower than the old one (a downgrade is never an update to merge unseen). */
function isLower(from, to) {
  for (let index = 0; index < 3; index += 1) {
    if (to[index] !== from[index]) return to[index] < from[index];
  }
  return false;
}

/**
 * @param {{ name: string, from?: string | null, to: string, indirect?: boolean }} change `from` is empty for a new
 * package. `indirect` marks a package that appears only in the lockfile, not in a package.json of the repository:
 * a new package or a major step there is left to the gate (install, tests, build, bundles), while the name
 * block list, unreadable versions and downgrades still stop it.
 * @returns {{ allowed: boolean, reason?: string }}
 */
export function classifyChange(change, blockList = defaultBlockList) {
  const { blockedNamePatterns, blockedReasons } = blockList;
  if (blockedNamePatterns.some((pattern) => new RegExp(pattern).test(change.name))) {
    return { allowed: false, reason: blockedReasons.name };
  }
  const to = parse(change.to);
  if (!change.from) {
    if (!change.indirect) return { allowed: false, reason: blockedReasons.new };
    return to ? { allowed: true } : { allowed: false, reason: blockedReasons.version };
  }
  const from = parse(change.from);
  if (!from || !to) return { allowed: false, reason: blockedReasons.version };
  if (isLower(from, to)) return { allowed: false, reason: blockedReasons.downgrade };
  if (!change.indirect && isBreaking(from, to))
    return { allowed: false, reason: blockedReasons.major };
  return { allowed: true };
}

/** A PR is mergeable by the automation only when every change in it is allowed. */
export function classifyPullRequest(changes, blockList = defaultBlockList) {
  // An empty list means the changes were not read: that is never a pass
  if (changes.length === 0) {
    return {
      allowed: false,
      blocked: [{ name: '(none)', reason: blockList.blockedReasons.empty }],
    };
  }
  const blocked = changes
    .map((change) => ({ change, ...classifyChange(change, blockList) }))
    .filter((result) => !result.allowed)
    .map(({ change, reason }) => ({ name: change.name, reason }));
  return { allowed: blocked.length === 0, blocked };
}
