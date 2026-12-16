// Lists the package changes of a dependency PR and asks the policy whether the automation may merge it.
// Usage: node scripts/automation/classify-pr.mjs <base-ref> <head-ref>
// Prints one JSON report. Exit code: 0 allowed, 1 needs a person, 2 could not be read.
import { execFileSync } from 'node:child_process';

import { nonRegistrySpecifiers } from './check-dependency-files.mjs';
import { packagesFromLockfile } from './findings.mjs';
import { classifyPullRequest } from './policy.mjs';

const DEPENDENCY_SECTIONS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
];

function versionKey(version) {
  return version.split('.').map(Number);
}

function compareVersions(a, b) {
  const [x, y] = [versionKey(a), versionKey(b)];
  for (let index = 0; index < 3; index += 1) if (x[index] !== y[index]) return x[index] - y[index];
  return 0;
}

/**
 * Changes between two lockfiles, one entry per package name. `from` is the highest removed version,
 * `to` the highest added one; a name that was not in the base lockfile has no `from`.
 * @param {string} baseText
 * @param {string} headText
 * @param {Set<string>} directNames package names declared in a package.json of the repository
 */
export function changesBetweenLockfiles(baseText, headText, directNames = new Set()) {
  const group = (text) => {
    const map = new Map();
    for (const { name, version } of packagesFromLockfile(text)) {
      map.set(name, [...(map.get(name) ?? []), version]);
    }
    return map;
  };
  const base = group(baseText);
  const head = group(headText);
  const changes = [];
  for (const [name, headVersions] of head) {
    const baseVersions = base.get(name) ?? [];
    const added = headVersions.filter((version) => !baseVersions.includes(version));
    if (added.length === 0) continue;
    const removed = baseVersions.filter((version) => !headVersions.includes(version));
    const highest = (list) => [...list].sort(compareVersions).at(-1);
    changes.push({
      name,
      from:
        removed.length > 0
          ? highest(removed)
          : baseVersions.length > 0
            ? highest(baseVersions)
            : null,
      to: highest(added),
      indirect: !directNames.has(name),
    });
  }
  return changes.sort((a, b) => a.name.localeCompare(b.name));
}

const NON_REGISTRY =
  /(?:\bnpm:|\bgit\+|github:|gitlab:|bitbucket:|\bfile:|tarball:|type: git|https?:\/\/)/;

/** Lines added to the lockfile that point to an alias, a git or tarball source or a file: none is a registry version. */
export function nonRegistryLockfileLines(baseText, headText) {
  const before = new Set(baseText.split('\n'));
  return headText.split('\n').filter((line) => !before.has(line) && NON_REGISTRY.test(line));
}

/** Names declared in the dependency sections of a package.json text. */
export function declaredNames(manifestText) {
  const manifest = JSON.parse(manifestText);
  return DEPENDENCY_SECTIONS.flatMap((section) => Object.keys(manifest[section] ?? {}));
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
}

function main() {
  const [baseRef, headRef] = process.argv.slice(2);
  if (!baseRef || !headRef) {
    console.error('usage: classify-pr.mjs <base-ref> <head-ref>');
    process.exit(2);
  }
  const mergeBase = git('merge-base', baseRef, headRef).trim();
  // The commit that was judged: the later steps check it out and the merge is pinned to it
  const headSha = git('rev-parse', '--verify', `${headRef}^{commit}`).trim();
  const files = git('ls-tree', '-r', '--name-only', headRef).split('\n').filter(Boolean);
  const directNames = new Set(
    files
      .filter((file) => /(^|\/)package\.json$/.test(file) && !file.includes('node_modules'))
      .flatMap((file) => declaredNames(git('show', `${headRef}:${file}`))),
  );
  const changes = changesBetweenLockfiles(
    git('show', `${mergeBase}:pnpm-lock.yaml`),
    git('show', `${headRef}:pnpm-lock.yaml`),
    directNames,
  );
  const outside = git('diff', '--name-only', `${mergeBase}...${headRef}`)
    .split('\n')
    .filter(
      (file) => file && !/(^|\/)package\.json$|^pnpm-lock\.yaml$|^pnpm-workspace\.yaml$/.test(file),
    );
  const manifests = git('diff', '--name-only', `${mergeBase}...${headRef}`)
    .split('\n')
    .filter((file) => /(^|\/)package\.json$/.test(file));
  const nonRegistry = [
    ...nonRegistryLockfileLines(
      git('show', `${mergeBase}:pnpm-lock.yaml`),
      git('show', `${headRef}:pnpm-lock.yaml`),
    ).map((line) => `pnpm-lock.yaml: ${line.trim()}`),
    ...manifests.flatMap((file) =>
      nonRegistrySpecifiers(
        JSON.parse(git('show', `${mergeBase}:${file}`)),
        JSON.parse(git('show', `${headRef}:${file}`)),
      ).map((entry) => `${file}: ${entry}`),
    ),
  ];
  const decision = classifyPullRequest(changes);
  const needsPerson = outside.length > 0 || nonRegistry.length > 0 || !decision.allowed;
  console.log(
    JSON.stringify(
      {
        allowed: !needsPerson,
        headSha,
        outsideDependencyFiles: outside,
        nonRegistry,
        ...decision,
        changes,
      },
      null,
      2,
    ),
  );
  process.exit(needsPerson ? 1 : 0);
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  try {
    main();
  } catch (error) {
    console.error(`could not read the pull request: ${error.message}`);
    process.exit(2);
  }
}
