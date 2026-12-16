import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const permissions = JSON.parse(
  readFileSync(new URL('./permissions.json', import.meta.url), 'utf8'),
);

test('no mode may run an arbitrary script from the automation folder', () => {
  const allowed = [...permissions.allowedAlways, ...permissions.allowedLiveOnly];
  assert.ok(!allowed.some((rule) => /^Bash\((node|bash) scripts\/automation\/\*\)$/.test(rule)));
  assert.ok(!allowed.includes('Bash(git push origin *)'));
});

test('file writes are never allowed in every mode and never reach scripts or workflows', () => {
  assert.ok(!permissions.allowedAlways.some((rule) => /^(Edit|Write)/.test(rule)));
  for (const target of ['scripts/**', '.github/**', '.husky/**', '.*/**', '.*']) {
    assert.ok(permissions.deniedAlways.includes(`Edit(${target})`), `Edit ${target}`);
    assert.ok(permissions.deniedAlways.includes(`Write(${target})`), `Write ${target}`);
  }
});

test('dry run denies every write', () => {
  assert.ok(permissions.deniedDryRunOnly.includes('Edit'));
  assert.ok(permissions.deniedDryRunOnly.includes('Write'));
});

test('live pushes only reach fix and chore branches and never HEAD or a full ref', () => {
  const pushes = permissions.allowedLiveOnly.filter((rule) => rule.startsWith('Bash(git push'));
  assert.ok(pushes.length > 0);
  for (const rule of pushes) assert.match(rule, /origin (fix|chore)\/\*\)$/);
  assert.ok(permissions.deniedAlways.includes('Bash(git push * HEAD*)'));
  assert.ok(permissions.deniedAlways.includes('Bash(git push * refs/*)'));
});

test('a merge is squash only and pinned to the commit that was checked', () => {
  const merges = permissions.allowedLiveOnly.filter((rule) => rule.startsWith('Bash(gh pr merge'));
  assert.deepEqual(merges, ['Bash(gh pr merge * --squash --match-head-commit *)']);
  assert.ok(permissions.deniedAlways.includes('Bash(gh pr merge *--admin*)'));
  assert.ok(permissions.deniedAlways.includes('Bash(gh pr merge *--auto*)'));
});
