# Security and dependency routine

A scheduled routine keeps the dependencies current and the known vulnerabilities closed. It runs an automated agent session that the person responsible for the infrastructure can follow remotely. The plan and the requirements live in `openspec/changes/security-and-dependency-automation/`.

## What it does each round

1. Scans the dependencies in three sources: `pnpm audit`, OSV and the open Dependabot alerts (`node scripts/automation/scan-vulnerabilities.mjs`). The report has one entry per package and advisory.
2. Reviews every open dependency PR. For each one it lists the changed packages and asks `scripts/automation/policy.mjs` whether they may be merged without a person.
3. Runs `scripts/automation/verify-before-merge.sh` on the PR branch: install with the lockfile, tests, lint, types, build, the app bundled for iOS and Android, hygiene and audit.
4. Merges the PR only when the policy allows it, the gate passes and the PR's own CI is green. Otherwise it leaves a comment with the reason and keeps the PR open.
5. Opens a pull request for any vulnerability fix, one per fix, following `docs/PR-PROCESS.md`.
6. Reviews the code for security (`/code-review` focused on security) and records each real finding as a pull request or an issue.
7. Writes a report of what was checked, merged and left pending, and what was not verified.

## What it never merges by itself

New dependencies, major versions, `expo`, `expo-*`, `@expo/*`, `jest-expo`, `react-native`, `react-native-*`, `@react-native/*` and `@react-native-*`. The list is `scripts/automation/block-list.json`. These changes may need a store build, so a person decides.

## Limits

- At most 3 merges per round, and a new full gate between merges that touch the same workspace.
- Never a direct push to `main`; the branch protection applies to the routine's account.
- The account token is limited to this repository, stays outside the repository and is never written to a log, report or PR.

## Running it

```
bash scripts/automation/run-routine.sh            # dry run: checks everything, merges and pushes nothing
NJ_ROUTINE_MODE=live bash scripts/automation/run-routine.sh
```

`run-routine.sh` renders the prompt (`routine-prompt.md`) and the permission lists for the mode (`permissions.json`: dry run denies every push, merge, comment and PR creation) and hands them to a launcher that lives on the automation server, outside this repository. The launcher opens the agent session in a terminal multiplexer with remote follow-up turned on and applies the permission lists; it receives the mode, the prompt file and a file with one `allow <rule>` or `deny <rule>` per line. The server's user, token, launcher and `cron` entry (once a week) belong to the infrastructure documentation, not to this repository.

## Rollout

1. Dry run on a developer machine.
2. Dry run by cron on the server for two rounds; read the reports.
3. Live mode for patch and minor updates outside the block list.
