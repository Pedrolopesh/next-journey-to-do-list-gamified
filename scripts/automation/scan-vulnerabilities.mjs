// Scans the dependencies in three sources (pnpm audit, OSV and the GitHub Dependabot alerts)
// and prints one deduplicated JSON report.
// Exit code: 0 clean, 1 something found, 2 a source could not be checked (not a clean result).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

import {
  dedupeFindings,
  findingsFromAudit,
  findingsFromCodeScanning,
  findingsFromDependabot,
  findingsFromOsv,
  packagesFromLockfile,
} from './findings.mjs';

const OSV_BATCH = 'https://api.osv.dev/v1/querybatch';
const BATCH_SIZE = 1000;

function run(command, args) {
  try {
    return execFileSync(command, args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  } catch (error) {
    // pnpm audit and gh exit non-zero when they find something or cannot reach the service
    return error.stdout?.toString() ?? '';
  }
}

async function scanOsv(packages) {
  const results = [];
  for (let start = 0; start < packages.length; start += BATCH_SIZE) {
    const chunk = packages.slice(start, start + BATCH_SIZE);
    const response = await fetch(OSV_BATCH, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        queries: chunk.map(({ name, version }) => ({
          package: { name, ecosystem: 'npm' },
          version,
        })),
      }),
    });
    if (!response.ok) throw new Error(`OSV answered ${response.status}`);
    results.push(...(await response.json()).results);
  }
  return findingsFromOsv(packages, results);
}

const notes = [];
const findings = [];

const audit = run('pnpm', ['audit', '--json']);
try {
  findings.push(...findingsFromAudit(JSON.parse(audit)));
} catch {
  notes.push('pnpm audit returned no readable report');
}

try {
  findings.push(...(await scanOsv(packagesFromLockfile(readFileSync('pnpm-lock.yaml', 'utf8')))));
} catch (error) {
  notes.push(`OSV not checked: ${error.message}`);
}

const repo =
  process.env.GITHUB_REPOSITORY ??
  run('gh', ['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner']).trim();
try {
  const alerts = JSON.parse(
    run('gh', ['api', `repos/${repo}/dependabot/alerts?state=open&per_page=100`]),
  );
  findings.push(...findingsFromDependabot(alerts));
} catch {
  notes.push('GitHub Dependabot alerts not checked');
}

try {
  const alerts = JSON.parse(
    run('gh', ['api', `repos/${repo}/code-scanning/alerts?state=open&per_page=100`]),
  );
  findings.push(...findingsFromCodeScanning(alerts));
} catch {
  notes.push('GitHub code scanning alerts not checked');
}

// A source that could not be read means the result is unknown, never "clean"
const report = { complete: notes.length === 0, findings: dedupeFindings(findings), notes };
console.log(JSON.stringify(report, null, 2));
if (report.findings.length > 0) process.exit(1);
process.exit(report.complete ? 0 : 2);
