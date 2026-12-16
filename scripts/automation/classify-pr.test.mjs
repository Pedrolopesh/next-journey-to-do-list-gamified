import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import {
  changesBetweenLockfiles,
  declaredNames,
  nonRegistryLockfileLines,
} from './classify-pr.mjs';

const lock = (entries) =>
  `lockfileVersion: '9.0'\n\npackages:\n\n${entries.map((entry) => `  ${entry}:\n    resolution: {integrity: x}\n`).join('\n')}\nsnapshots:\n\n`;

test('lists upgraded, new and untouched packages by name', () => {
  const base = lock(['zod@4.1.0', 'rimraf@4.0.0', 'same@1.0.0']);
  const head = lock(['zod@4.1.5', 'rimraf@5.0.0', 'same@1.0.0', 'left-pad@1.3.0']);
  const changes = changesBetweenLockfiles(base, head, new Set(['zod']));
  assert.deepEqual(changes, [
    { name: 'left-pad', from: null, to: '1.3.0', indirect: true },
    { name: 'rimraf', from: '4.0.0', to: '5.0.0', indirect: true },
    { name: 'zod', from: '4.1.0', to: '4.1.5', indirect: false },
  ]);
});

test('a second version of a package already present is a change from the highest one', () => {
  const changes = changesBetweenLockfiles(lock(['a@1.0.0']), lock(['a@1.0.0', 'a@2.0.0']));
  assert.deepEqual(changes, [{ name: 'a', from: '1.0.0', to: '2.0.0', indirect: true }]);
});

test('removed packages are not changes and an identical lockfile has none', () => {
  assert.deepEqual(changesBetweenLockfiles(lock(['a@1.0.0', 'b@1.0.0']), lock(['a@1.0.0'])), []);
});

test('reads the names declared in every dependency section', () => {
  const text = JSON.stringify({
    dependencies: { a: '1' },
    devDependencies: { b: '1' },
    scripts: { c: 'x' },
  });
  assert.deepEqual(declaredNames(text), ['a', 'b']);
});

test('added lockfile lines that point to an alias, git or tarball source are reported', () => {
  const base = 'a:\n  specifier: 1.0.0\n  version: link:../x\n';
  const head = `${base}  specifier: npm:other@1.0.0\n  resolution: {tarball: https://x.test/a.tgz}\n  resolution: {type: git, repo: x}\n  resolution: {integrity: sha512-abc}\n`;
  assert.equal(nonRegistryLockfileLines(base, head).length, 3);
  assert.deepEqual(nonRegistryLockfileLines(base, base), []);
});

test('the report names the exact commit that was judged', () => {
  const dir = mkdtempSync(join(tmpdir(), 'classify-'));
  const run = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
  try {
    run('init', '-q', '-b', 'main');
    run('config', 'user.email', 'test@example.com');
    run('config', 'user.name', 'Test');
    run('config', 'commit.gpgsign', 'false');
    writeFileSync(join(dir, 'pnpm-lock.yaml'), lock(['zod@4.1.0']));
    writeFileSync(join(dir, 'package.json'), '{"dependencies":{"zod":"4.1.0"}}');
    run('add', '.');
    run('commit', '-q', '-m', 'base');
    run('checkout', '-q', '-b', 'bump');
    writeFileSync(join(dir, 'pnpm-lock.yaml'), lock(['zod@4.1.5']));
    run('commit', '-q', '-am', 'bump');
    const head = run('rev-parse', 'HEAD');
    const out = execFileSync(
      'node',
      [new URL('./classify-pr.mjs', import.meta.url).pathname, 'main', 'bump'],
      {
        cwd: dir,
        encoding: 'utf8',
      },
    );
    assert.equal(JSON.parse(out).headSha, head);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
