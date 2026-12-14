import assert from 'node:assert/strict';
import { test } from 'node:test';

import { decide } from './precheck.mjs';

test('a clean complete scan and no dependency PR needs no agent', () => {
  assert.deepEqual(decide({ complete: true, findings: [] }, 0), { needsAgent: false, reasons: [] });
});

test('findings, open PRs and unchecked sources each need the agent', () => {
  assert.equal(decide({ complete: true, findings: [{}] }, 0).needsAgent, true);
  assert.equal(decide({ complete: true, findings: [] }, 2).needsAgent, true);
  assert.equal(decide({ complete: false, findings: [] }, 0).needsAgent, true);
});

test('anything unreadable is never a clean result', () => {
  assert.equal(decide(null, 0).needsAgent, true);
  assert.equal(decide({ complete: true, findings: [] }, null).needsAgent, true);
});
