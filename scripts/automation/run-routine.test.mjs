import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

// A launcher that copies what it receives, so the test can read the prompt and the permissions
function runRoutine(env) {
  const dir = mkdtempSync(join(tmpdir(), 'routine-'));
  const launcher = join(dir, 'launcher.sh');
  writeFileSync(
    launcher,
    `#!/usr/bin/env bash\necho "$1" > "${dir}/mode"\ncp "$2" "${dir}/prompt"\ncp "$3" "${dir}/permissions"\n`,
  );
  chmodSync(launcher, 0o755);
  const result = spawnSync('bash', ['scripts/automation/run-routine.sh'], {
    env: { ...process.env, NJ_AGENT_LAUNCHER: launcher, ...env },
    encoding: 'utf8',
  });
  const read = (name) => {
    try {
      return readFileSync(join(dir, name), 'utf8');
    } catch {
      return null;
    }
  };
  return {
    status: result.status,
    mode: read('mode'),
    prompt: read('prompt'),
    permissions: read('permissions'),
  };
}

test('dry run is the default and denies push and comments', () => {
  const run = runRoutine({ NJ_ROUTINE_MODE: '' });
  assert.equal(run.status, 0);
  assert.equal(run.mode.trim(), 'dry-run');
  assert.match(run.prompt, /Mode: dry-run\./);
  assert.match(run.permissions, /^deny Bash\(gh pr merge \*\)$/m);
  assert.match(run.permissions, /^deny Bash\(git push \*\)$/m);
  assert.doesNotMatch(run.permissions, /^allow Bash\(gh pr merge/m);
});

test('live mode opens pull requests but never merges, and still denies force push', () => {
  const run = runRoutine({ NJ_ROUTINE_MODE: 'live' });
  assert.equal(run.status, 0);
  assert.match(run.permissions, /^allow Bash\(gh pr create \*\)$/m);
  assert.match(run.permissions, /^deny Bash\(git push --force \*\)$/m);
  assert.match(run.permissions, /^deny Bash\(gh pr merge \*\)$/m);
  assert.doesNotMatch(run.permissions, /^allow Bash\(gh pr merge/m);
});

test('an unknown mode is refused before the launcher runs', () => {
  const run = runRoutine({ NJ_ROUTINE_MODE: 'yolo' });
  assert.equal(run.status, 2);
  assert.equal(run.mode, null);
});

test('without a launcher the routine does not start', () => {
  const result = spawnSync('bash', ['scripts/automation/run-routine.sh'], {
    env: { ...process.env, NJ_AGENT_LAUNCHER: '' },
    encoding: 'utf8',
  });
  assert.notEqual(result.status, 0);
});

test('the rules use the glob form the agent matches and block the main branch in live mode', () => {
  const run = runRoutine({ NJ_ROUTINE_MODE: 'live' });
  assert.doesNotMatch(run.permissions, /^allow Bash\((node|pnpm|bash) \*\)$/m);
  assert.doesNotMatch(run.permissions, /^allow Bash\(git push \*\)$/m);
  assert.doesNotMatch(run.permissions, /^allow Bash\((node|bash) scripts\/automation\/\*\)$/m);
  assert.match(run.permissions, /^allow Bash\(node scripts\/automation\/classify-pr\.mjs \*\)$/m);
  assert.match(run.permissions, /^allow Bash\(bash scripts\/automation\/run-gate\.sh\)$/m);
  assert.doesNotMatch(run.permissions, /\w:\*\)/);
  for (const rule of ['git push * main', 'git push *:*', 'git push *--force*', 'git push * +*']) {
    assert.ok(run.permissions.includes(`deny Bash(${rule})`), rule);
  }
});

test('the routine never opens issues, so unfixed findings stay private', () => {
  for (const mode of ['dry-run', 'live']) {
    const run = runRoutine({ NJ_ROUTINE_MODE: mode });
    assert.match(run.permissions, /^deny Bash\(gh issue create \*\)$/m);
    assert.doesNotMatch(run.permissions, /^allow Bash\(gh issue create/m);
    assert.match(run.prompt, /Never publish a finding that is not fixed yet/);
  }
});

test('the prompt tells the agent to use simple commands and to go on when one is refused', () => {
  const run = runRoutine({ NJ_ROUTINE_MODE: 'dry-run' });
  assert.match(run.prompt, /Run one simple command per tool call/);
  assert.match(run.prompt, /go on to the next step/);
});

test('the routine may update main with fast-forward only commands', () => {
  const run = runRoutine({ NJ_ROUTINE_MODE: 'dry-run' });
  for (const rule of [
    'git fetch *',
    'git checkout *',
    'git merge --ff-only *',
    'git pull --ff-only *',
  ]) {
    assert.ok(run.permissions.includes(`allow Bash(${rule})`), rule);
  }
  assert.match(run.prompt, /git merge --ff-only origin\/main/);
});

test('the prompt classifies each PR with the script instead of ad hoc code', () => {
  const run = runRoutine({ NJ_ROUTINE_MODE: 'dry-run' });
  assert.match(
    run.prompt,
    /node scripts\/automation\/classify-pr\.mjs origin\/main origin\/<branch>/,
  );
});

test('the scope is rendered into the prompt and an unknown scope is refused', () => {
  assert.match(runRoutine({ NJ_ROUTINE_MODE: 'dry-run' }).prompt, /Scope: deps\./);
  assert.match(
    runRoutine({ NJ_ROUTINE_MODE: 'dry-run', NJ_ROUTINE_SCOPE: 'review' }).prompt,
    /Scope: review\./,
  );
  const bad = runRoutine({ NJ_ROUTINE_MODE: 'dry-run', NJ_ROUTINE_SCOPE: 'everything' });
  assert.equal(bad.status, 2);
  assert.equal(bad.mode, null);
});
