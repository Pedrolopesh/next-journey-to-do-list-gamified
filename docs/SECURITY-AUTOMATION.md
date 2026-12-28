# Security and dependency automation

The dependencies are kept current and the known vulnerabilities closed by a scheduled scan that runs outside this repository, on a separate automation host. This repository keeps the pieces that decide what is safe: the scan logic, the policy and block list for dependency changes, and the gate that judges a dependency PR. The plan and the requirements live in `openspec/changes/security-and-dependency-automation/`.

## What a round does

1. Scans the dependencies: OSV for every package version in `pnpm-lock.yaml`, the open Dependabot alerts and the open code scanning (CodeQL) alerts. The normalisation and deduplication rules are `scripts/automation/findings.mjs`; `node scripts/automation/scan-vulnerabilities.mjs` runs the same scan locally (plus `pnpm audit`). A source that cannot be read is reported as not checked: the scan is then incomplete, never clean.
2. Checks the production server for pending security updates, a pending restart, failed services, disk use and new listening ports.
3. Sorts the findings by severity. Critical and high findings are analysed at once; the rest are analysed once a day in a batch. A round with nothing new starts no model session.
4. Never runs code from this repository with access to its credentials, and never merges.

## Dependency PRs

- `@react-native-community/netinfo` gets its own Dependabot group, listed before `minor-and-patch`, so a native module that needs a store build opens its own pull request instead of holding the grouped update back. A dependency goes to the first group that matches it.

- `node scripts/automation/classify-pr.mjs <base> <head>` lists the changed packages, marks the indirect ones and applies `scripts/automation/policy.mjs`; it reports the exact commit it judged as `headSha`.
- `scripts/automation/run-gate.sh` runs the gate from the copy on `main`, so a PR cannot replace the checks that judge it. It first requires that only dependency data changed, then runs: install with the lockfile, tests, lint, types, build, the app bundled for iOS and Android, hygiene and audit.
- A PR is ready for a person or another agent to merge only when the policy allows it, the gate passed and the PR's own CI is green for that same `headSha` (merge with `--match-head-commit`).

## What it flags for a person

New direct dependencies, major versions of direct dependencies, `expo`, `expo-*`, `@expo/*`, `jest-expo`, `react-native`, `react-native-*`, `@react-native/*` and `@react-native-*`. The list is `scripts/automation/block-list.json`. Packages that appear only in the lockfile (indirect dependencies) may be new or take a major step: the gate decides for them, while the name list, downgrades and unreadable versions still stop them. These changes may need a store build, so a person decides.

## Security code review

The review covers the essential flows: authentication, authorization (ownership of every `/v1` resource), input handling, headers and error handling, and account flows. The final report marks each area as reviewed with no findings, finding recorded, or not reviewed, so a round cannot skip the flows where a flaw costs the most without saying so.

## Limits

- The policy treats a downgrade, an unreadable version and an empty change list as blocked.
- Findings that are not fixed yet are never published (no issue, pull request or comment): the repository is public. A fix for a publicly known dependency advisory is a normal pull request.
- Never a direct push to `main`; every merge is made by a person or another agent after review.
- Credentials, hosts and the schedule of the automation belong to the infrastructure documentation, not to this repository.
