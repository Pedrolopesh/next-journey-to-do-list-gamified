import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  changedOutsideDependencies,
  nonOverrideLines,
  nonRegistrySpecifiers,
} from './check-dependency-files.mjs';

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

test('a changed value must be a plain registry range', () => {
  const after = (dependencies, overrides = base.pnpm.overrides) => ({
    ...base,
    dependencies,
    pnpm: { overrides },
  });
  assert.deepEqual(nonRegistrySpecifiers(base, after({ zod: '^4.2.0 || ~4.3.0' })), []);
  assert.deepEqual(nonRegistrySpecifiers(base, after({ zod: 'npm:evil@1.0.0' })), [
    'dependencies.zod',
  ]);
  assert.deepEqual(nonRegistrySpecifiers(base, after({ zod: 'github:someone/zod' })), [
    'dependencies.zod',
  ]);
  assert.deepEqual(nonRegistrySpecifiers(base, after({ zod: 'https://x.test/zod.tgz' })), [
    'dependencies.zod',
  ]);
  assert.deepEqual(nonRegistrySpecifiers(base, after({ zod: 'latest' })), ['dependencies.zod']);
  assert.deepEqual(nonRegistrySpecifiers(base, after({ zod: '4.1.0' }, { glob: '*' })), [
    'pnpm.overrides.glob',
  ]);
  assert.deepEqual(
    nonRegistrySpecifiers(
      { dependencies: { a: 'workspace:*' } },
      {
        dependencies: { a: 'workspace:*' },
      },
    ),
    [],
  );
});

test('a workspace override line may not be a wildcard', () => {
  assert.equal(nonOverrideLines("+  glob: '*'").length, 1);
  assert.equal(nonOverrideLines("+  glob: '>=14.0.6 <15'").length, 0);
});
