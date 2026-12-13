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
  for (const name of ['expo', 'expo-router', '@expo/cli', 'jest-expo', 'react-native', 'react-native-svg', '@react-native/jest-preset', '@react-native-google-signin/google-signin']) {
    assert.equal(classifyChange({ name, from: '1.0.0', to: '1.0.1' }).allowed, false, name);
  }
});

test('a name that only looks similar is not blocked', () => {
  assert.equal(classifyChange({ name: 'exponential-backoff', from: '3.1.0', to: '3.1.1' }).allowed, true);
});

test('one blocked change blocks the whole pull request', () => {
  const result = classifyPullRequest([
    { name: 'zod', from: '4.1.0', to: '4.1.5' },
    { name: 'expo-router', from: '58.0.23', to: '58.0.26' },
  ]);
  assert.equal(result.allowed, false);
  assert.deepEqual(result.blocked.map((item) => item.name), ['expo-router']);
});

test('a pull request with only allowed changes is allowed', () => {
  assert.equal(classifyPullRequest([{ name: 'zod', from: '4.1.0', to: '4.1.5' }]).allowed, true);
});
