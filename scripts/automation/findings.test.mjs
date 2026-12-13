import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  dedupeFindings,
  findingsFromAudit,
  findingsFromCodeScanning,
  findingsFromDependabot,
  findingsFromOsv,
  packagesFromLockfile,
} from './findings.mjs';

const lockfile = `lockfileVersion: '9.0'

importers:
  .: {}

packages:

  '@scope/pkg@1.2.3':
    resolution: {integrity: sha512-x}

  glob@14.0.9:
    resolution: {integrity: sha512-y}

  react-native-svg@15.16.0(react@19.0.0):
    resolution: {integrity: sha512-z}

snapshots:

  glob@14.0.9: {}
`;

test('reads package names and versions from the packages section only', () => {
  assert.deepEqual(packagesFromLockfile(lockfile), [
    { name: '@scope/pkg', version: '1.2.3' },
    { name: 'glob', version: '14.0.9' },
    { name: 'react-native-svg', version: '15.16.0' },
  ]);
});

test('entries that are not registry versions are skipped', () => {
  const text =
    'lockfileVersion: 9\n\npackages:\n\n  foo@https://example.com/foo.tgz:\n    resolution: {}\n\n  bar@1.0.0:\n    resolution: {}\n\nsnapshots:\n';
  assert.deepEqual(packagesFromLockfile(text), [{ name: 'bar', version: '1.0.0' }]);
});

test('medium and moderate are the same severity', () => {
  const [finding] = dedupeFindings([
    { source: 'osv', package: 'a', ids: ['GHSA-x'], severity: 'medium', summary: '' },
    { source: 'pnpm-audit', package: 'a', ids: ['GHSA-x'], severity: 'moderate', summary: '' },
  ]);
  assert.equal(finding.severity, 'moderate');
});

test('a lockfile without packages gives an empty list', () => {
  assert.deepEqual(packagesFromLockfile('lockfileVersion: 9\n'), []);
});

test('reads the audit report', () => {
  const report = {
    advisories: {
      1: {
        module_name: 'glob',
        github_advisory_id: 'GHSA-aaaa',
        cves: ['CVE-1'],
        severity: 'moderate',
        title: 'x',
      },
    },
  };
  assert.deepEqual(findingsFromAudit(report)[0].ids, ['GHSA-aaaa', 'CVE-1']);
  assert.deepEqual(findingsFromAudit({ advisories: {}, metadata: {} }), []);
});

test('reads OSV results by position and ignores packages without findings', () => {
  const packages = [
    { name: 'a', version: '1.0.0' },
    { name: 'b', version: '2.0.0' },
  ];
  const results = [{}, { vulns: [{ id: 'GHSA-bbbb', aliases: ['CVE-2'], summary: 's' }] }];
  const [finding] = findingsFromOsv(packages, results);
  assert.equal(finding.package, 'b');
  assert.deepEqual(finding.ids, ['GHSA-bbbb', 'CVE-2']);
});

test('reads only open Dependabot alerts', () => {
  const alert = (state) => ({
    state,
    dependency: { package: { name: 'glob' } },
    security_advisory: { ghsa_id: 'GHSA-aaaa', cve_id: null, severity: 'medium', summary: 's' },
  });
  assert.equal(findingsFromDependabot([alert('open'), alert('fixed')]).length, 1);
});

test('the same advisory from two sources, with different identifiers, is one finding', () => {
  const merged = dedupeFindings([
    {
      source: 'pnpm-audit',
      package: 'glob',
      ids: ['GHSA-aaaa'],
      severity: 'moderate',
      summary: '',
    },
    {
      source: 'osv',
      package: 'glob',
      ids: ['GHSA-aaaa', 'CVE-1'],
      severity: 'high',
      summary: 'Bypass',
    },
    { source: 'dependabot', package: 'glob', ids: ['CVE-1'], severity: 'medium', summary: '' },
  ]);
  assert.equal(merged.length, 1);
  assert.deepEqual(merged[0].sources.sort(), ['dependabot', 'osv', 'pnpm-audit']);
  assert.equal(merged[0].severity, 'high');
  assert.equal(merged[0].summary, 'Bypass');
});

test('the same identifier in two different packages stays as two findings, worst first', () => {
  const merged = dedupeFindings([
    { source: 'osv', package: 'a', ids: ['GHSA-x'], severity: 'low', summary: '' },
    { source: 'osv', package: 'b', ids: ['GHSA-x'], severity: 'critical', summary: '' },
  ]);
  assert.deepEqual(
    merged.map((finding) => finding.package),
    ['b', 'a'],
  );
});

test('an audit error is not read as a clean report', () => {
  assert.throws(() => findingsFromAudit({ error: { code: 'ERR_PNPM_AUDIT_BAD_RESPONSE' } }));
  assert.throws(() => findingsFromAudit({}));
  assert.throws(() => findingsFromAudit(null));
});

test('reads open code scanning alerts and refuses an error answer', () => {
  const alerts = [
    {
      state: 'open',
      number: 3,
      tool: { name: 'CodeQL' },
      rule: { id: 'js/xss', security_severity_level: 'high', description: 'd' },
      most_recent_instance: { location: { path: 'a.ts' } },
    },
    { state: 'fixed', number: 4, rule: { id: 'js/x' } },
  ];
  const found = findingsFromCodeScanning(alerts);
  assert.equal(found.length, 1);
  assert.deepEqual(found[0].ids, ['CodeQL:js/xss']);
  assert.throws(() =>
    findingsFromCodeScanning({ message: 'Resource not accessible by integration' }),
  );
});
