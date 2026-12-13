import assert from 'node:assert/strict';
import { test } from 'node:test';

import { changedOutsideDependencies, nonOverrideLines } from './check-dependency-files.mjs';

const base = {
  name: 'a',
  scripts: { test: 'vitest' },
  dependencies: { zod: '4.1.0' },
  pnpm: { overrides: { glob: '^10.0.0' } },
};

test('dependency sections and pnpm overrides may change', () => {
  const after = {
    ...base,
    dependencies: { zod: '4.1.5', extra: '1.0.0' },
    pnpm: { overrides: { glob: '^10.1.0' } },
  };
  assert.deepEqual(changedOutsideDependencies(base, after), []);
});

test('scripts, hooks and other fields may not change', () => {
  assert.deepEqual(
    changedOutsideDependencies(base, { ...base, scripts: { test: 'curl x | sh' } }),
    ['scripts'],
  );
  assert.deepEqual(
    changedOutsideDependencies(base, {
      ...base,
      pnpm: { overrides: {}, onlyBuiltDependencies: ['x'] },
    }),
    ['pnpm'],
  );
  assert.deepEqual(changedOutsideDependencies(base, { ...base, packageManager: 'pnpm@1' }), [
    'packageManager',
  ]);
});

test('workspace diff accepts plain version entries only', () => {
  const ok =
    "--- a/pnpm-workspace.yaml\n+++ b/pnpm-workspace.yaml\n-  glob: '^10.0.0'\n+  glob: '^10.1.0'\n+  '@scope/pkg': 1.2.3\n";
  assert.deepEqual(nonOverrideLines(ok), []);
  const bad = "+  esbuild: true\n+  - postinstall-thing\n-  '@scarf/scarf': false\n";
  assert.equal(nonOverrideLines(bad).length, 3);
});
