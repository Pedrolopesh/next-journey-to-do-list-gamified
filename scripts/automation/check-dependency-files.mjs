// Confirms that a dependency PR changes only dependency data: in a package.json only the dependency sections
// (and pnpm overrides), in pnpm-workspace.yaml only "name: version" override lines. Scripts, hooks, build
// settings and everything else need a person. Run by the gate from the trusted copy on main.
import { execFileSync } from 'node:child_process';

const DEPENDENCY_SECTIONS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
];

/** Top-level keys of a package.json whose value differs, ignoring the dependency sections and pnpm.overrides. */
export function changedOutsideDependencies(before, after) {
  const strip = (manifest) => {
    const copy = { ...manifest };
    for (const section of DEPENDENCY_SECTIONS) delete copy[section];
    if (copy.pnpm) {
      const { overrides: _overrides, ...rest } = copy.pnpm;
      copy.pnpm = rest;
    }
    return copy;
  };
  const a = strip(before);
  const b = strip(after);
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(
    (key) => JSON.stringify(a[key]) !== JSON.stringify(b[key]),
  );
}

const OVERRIDE_LINE =
  /^[-+]\s+['"]?[@\w/.>*-]+(?:@[\w.^~<>=| -]+)?['"]?:\s*['"]?[\d^~<>=][\w.^~<>=*| -]*['"]?\s*$/;

/** True for a plain registry version or range: no alias, git, tarball, file, tag or wildcard value. */
export function isRegistryRange(value) {
  return typeof value === 'string' && /^(?:[\^~]|[<>]=?|=)?\s*\d[\w.^~<>=|\s-]*$/.test(value);
}

/**
 * Entries of the dependency sections and pnpm.overrides that are new or changed in `after` and are not a plain
 * registry range (an `npm:` alias, a git or tarball spec, a tag such as `latest`). Unchanged entries are ignored.
 */
export function nonRegistrySpecifiers(before, after) {
  const entries = (manifest) => [
    ...DEPENDENCY_SECTIONS.flatMap((section) =>
      Object.entries(manifest[section] ?? {}).map(([name, value]) => [`${section}.${name}`, value]),
    ),
    ...Object.entries(manifest.pnpm?.overrides ?? {}).map(([name, value]) => [
      `pnpm.overrides.${name}`,
      value,
    ]),
  ];
  const old = new Map(entries(before));
  return entries(after)
    .filter(([key, value]) => old.get(key) !== value && !isRegistryRange(value))
    .map(([key]) => key);
}

/** Changed lines of pnpm-workspace.yaml that are not a plain "name: version" entry. */
export function nonOverrideLines(diff) {
  return diff
    .split('\n')
    .filter((line) => /^[-+]/.test(line) && !/^(---|\+\+\+)/.test(line))
    .filter((line) => !OVERRIDE_LINE.test(line));
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

function main() {
  const base = process.env.BASE_REF ?? 'origin/main';
  const files = git('diff', '--name-only', `${base}...HEAD`).split('\n').filter(Boolean);
  const problems = [];
  for (const file of files) {
    if (/(^|\/)package\.json$/.test(file)) {
      const before = JSON.parse(git('show', `${base}:${file}`));
      const after = JSON.parse(git('show', `HEAD:${file}`));
      const keys = changedOutsideDependencies(before, after);
      if (keys.length > 0)
        problems.push(`${file}: changes outside the dependencies (${keys.join(', ')})`);
      const specifiers = nonRegistrySpecifiers(before, after);
      if (specifiers.length > 0)
        problems.push(`${file}: values that are not registry versions (${specifiers.join(', ')})`);
    } else if (file === 'pnpm-workspace.yaml') {
      const lines = nonOverrideLines(git('diff', `${base}...HEAD`, '--', file));
      if (lines.length > 0) problems.push(`${file}: lines that are not plain version entries`);
    }
  }
  if (problems.length > 0) {
    console.log(problems.join('\n'));
    process.exit(1);
  }
  console.log('Only dependency data changed.');
}

if (process.env.NJ_CHECK_DEPENDENCY_FILES === '1') main();
