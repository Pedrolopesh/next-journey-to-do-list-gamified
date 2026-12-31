import assert from 'node:assert/strict';
import { test } from 'node:test';

import { classifyChange, classifyPullRequest } from './policy.mjs';

test('a patch or minor update of a plain package is allowed', () => {
  assert.equal(classifyChange({ name: 'zod', from: '4.1.0', to: '4.1.5' }).allowed, true);
  assert.equal(classifyChange({ name: 'vitest', from: '5.1.0', to: '5.2.0' }).allowed, true);
});

test('a major update is blocked', () => {
  const result = classifyChange({ name: 'zod', from: '3.25.0', to: '4.0.0' });
  assert.equal(result.allowed, false);
  assert.match(result.reason, /major/);
});

test('a new dependency is blocked', () => {
  const result = classifyChange({ name: 'left-pad', from: null, to: '1.3.0' });
  assert.equal(result.allowed, false);
  assert.match(result.reason, /new dependency/);
});

test('Expo and React Native packages are blocked even for a patch', () => {
  for (const name of [
    'expo',
    'expo-router',
    '@expo/cli',
    'jest-expo',
    'react-native',
    'react-native-svg',
    '@react-native/jest-preset',
    '@react-native-google-signin/google-signin',
  ]) {
    assert.equal(classifyChange({ name, from: '1.0.0', to: '1.0.1' }).allowed, false, name);
  }
});

test('a name that only looks similar is not blocked', () => {
  assert.equal(
    classifyChange({ name: 'exponential-backoff', from: '3.1.0', to: '3.1.1' }).allowed,
    true,
  );
});

test('one blocked change blocks the whole pull request', () => {
  const result = classifyPullRequest([
    { name: 'zod', from: '4.1.0', to: '4.1.5' },
    { name: 'expo-router', from: '58.0.23', to: '58.0.26' },
  ]);
  assert.equal(result.allowed, false);
  assert.deepEqual(
    result.blocked.map((item) => item.name),
    ['expo-router'],
  );
});

test('a pull request with only allowed changes is allowed', () => {
  assert.equal(classifyPullRequest([{ name: 'zod', from: '4.1.0', to: '4.1.5' }]).allowed, true);
});

test('a minor step of a 0.y package is breaking and is blocked', () => {
  const result = classifyChange({ name: 'foo', from: '0.3.0', to: '0.4.0' });
  assert.equal(result.allowed, false);
  assert.match(result.reason, /0\.y/);
  assert.equal(classifyChange({ name: 'foo', from: '0.3.0', to: '0.3.4' }).allowed, true);
});

test('a version that is not plain semver is blocked, never allowed by accident', () => {
  for (const to of ['latest', 'workspace:*', 'git+https://example.com/x.git']) {
    const result = classifyChange({ name: 'foo', from: '1.0.0', to });
    assert.equal(result.allowed, false, to);
    assert.match(result.reason, /semver/);
  }
});

test('a downgrade is blocked', () => {
  const result = classifyChange({ name: 'zod', from: '4.1.5', to: '4.1.0' });
  assert.equal(result.allowed, false);
  assert.match(result.reason, /goes down/);
  assert.equal(classifyChange({ name: 'zod', from: '4.2.0', to: '4.1.9' }).allowed, false);
});

test('an empty change list is never a pass', () => {
  const result = classifyPullRequest([]);
  assert.equal(result.allowed, false);
  assert.match(result.blocked[0].reason, /no change was read/);
});

test('an indirect package may be new or take a major step, the gate decides', () => {
  assert.equal(
    classifyChange({ name: 'left-pad', from: null, to: '1.3.0', indirect: true }).allowed,
    true,
  );
  assert.equal(
    classifyChange({ name: 'rimraf', from: '4.0.0', to: '5.0.0', indirect: true }).allowed,
    true,
  );
  assert.equal(
    classifyChange({ name: 'rimraf', from: '0.3.0', to: '0.4.0', indirect: true }).allowed,
    true,
  );
});

test('an indirect package is still stopped by name, downgrade and unreadable version', () => {
  assert.equal(
    classifyChange({ name: 'expo-modules-core', from: '1.0.0', to: '1.0.1', indirect: true })
      .allowed,
    false,
  );
  assert.equal(
    classifyChange({ name: 'react-native-svg', from: null, to: '1.0.0', indirect: true }).allowed,
    false,
  );
  assert.equal(
    classifyChange({ name: 'rimraf', from: '5.0.0', to: '4.0.0', indirect: true }).allowed,
    false,
  );
  assert.equal(
    classifyChange({ name: 'rimraf', from: '4.0.0', to: 'latest', indirect: true }).allowed,
    false,
  );
});

test('a direct dependency keeps the strict rules', () => {
  assert.equal(
    classifyChange({ name: 'rimraf', from: '4.0.0', to: '5.0.0', indirect: false }).allowed,
    false,
  );
  assert.equal(classifyChange({ name: 'left-pad', from: null, to: '1.3.0' }).allowed, false);
});
