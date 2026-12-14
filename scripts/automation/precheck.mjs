// Decides, without any model, whether a routine round has work for the agent.
// It runs the vulnerability scan and counts the open dependency PRs; a clean scan and no PR means nothing to do.
// Usage: node scripts/automation/precheck.mjs
// Prints one JSON line. Exit code: 0 the agent is needed, 10 nothing to do, 2 could not decide (the agent is needed).
import { execFileSync, spawnSync } from 'node:child_process';

/**
 * @param {{ complete?: boolean, findings?: unknown[] } | null} scan report of scan-vulnerabilities.mjs, null when unreadable
 * @param {number | null} openDependencyPrs null when the list could not be read
 */
export function decide(scan, openDependencyPrs) {
  const reasons = [];
  if (!scan) reasons.push('the scan report could not be read');
  else {
    if (scan.complete !== true) reasons.push('a scan source was not checked');
    if ((scan.findings ?? []).length > 0) reasons.push('the scan has findings');
  }
  if (openDependencyPrs === null) reasons.push('the dependency PR list could not be read');
  else if (openDependencyPrs > 0) reasons.push(`${openDependencyPrs} open dependency PR(s)`);
  return { needsAgent: reasons.length > 0, reasons };
}

function readScan() {
  const result = spawnSync('node', ['scripts/automation/scan-vulnerabilities.mjs'], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  try {
    return JSON.parse(result.stdout);
  } catch {
    return null;
  }
}

function countDependencyPrs() {
  try {
    const out = execFileSync(
      'gh',
      ['pr', 'list', '--label', 'dependencies', '--state', 'open', '--json', 'number'],
      {
        encoding: 'utf8',
      },
    );
    return JSON.parse(out).length;
  } catch {
    return null;
  }
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const scan = readScan();
  const prs = countDependencyPrs();
  const decision = decide(scan, prs);
  console.log(JSON.stringify(decision));
  const unreadable = scan === null || prs === null;
  process.exit(decision.needsAgent ? (unreadable ? 2 : 0) : 10);
}
