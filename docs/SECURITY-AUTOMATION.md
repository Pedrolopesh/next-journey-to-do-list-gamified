# Security and dependency routine

A scheduled routine keeps the dependencies current and the known vulnerabilities closed. It runs an automated agent session that can be followed remotely. The plan and the requirements live in `openspec/changes/security-and-dependency-automation/`.

## What it does each round

1. Scans the dependencies in four sources: `pnpm audit`, OSV, the open Dependabot alerts and the open code scanning (CodeQL) alerts (`node scripts/automation/scan-vulnerabilities.mjs`). The report has one entry per package and advisory. A source that cannot be read (an error answer, missing permission) is reported as not checked: the scan is then incomplete and exits with code 2, never clean.
2. Reviews every open dependency PR. For each one it lists the changed packages and asks the policy (`node scripts/automation/classify-pr.mjs <base> <head>`, which reads the lockfile and the `package.json` files, applies `scripts/automation/policy.mjs` and reports the exact commit it judged as `headSha`) whether they may be merged without a person.
3. Runs `scripts/automation/run-gate.sh` on the PR branch. It executes the gate from the copy on `main`, so a PR cannot replace the checks that judge it. The gate first requires that only dependency data changed (in a `package.json` only the dependency sections and `pnpm.overrides`; in `pnpm-workspace.yaml` only plain version entries), then runs: install with the lockfile, tests, lint, types, build, the app bundled for iOS and Android, hygiene and audit.
4. Never merges. When the policy allows the PR, the gate passes and the PR's own CI is green, it comments that the PR is ready, naming the exact commit (`headSha`) that was checked, so a person or another agent can review it and merge with `--match-head-commit`. Otherwise it comments the reason and keeps the PR open.
5. Opens a pull request for any vulnerability fix, one per fix, following `docs/PR-PROCESS.md`.
6. Reviews the code for security (`/code-review` focused on security) and lists each real finding in the report. Findings that are not fixed yet are never published (no issue, pull request or comment): the repository is public, so the owner records them in a private channel. A fix for a publicly known dependency advisory is a normal pull request.
7. Writes a report of what was checked, merged and left pending, and what was not verified.

## What it flags for a person

New direct dependencies, major versions of direct dependencies, `expo`, `expo-*`, `@expo/*`, `jest-expo`, `react-native`, `react-native-*`, `@react-native/*` and `@react-native-*`. The list is `scripts/automation/block-list.json`. Packages that appear only in the lockfile (indirect dependencies) may be new or take a major step: the gate (install, tests, build and bundles) decides for them, while the name list, downgrades and unreadable versions still stop them. These changes may need a store build, so a person decides.

In dry run the token the routine receives is read-only; in live it can write only contents and pull requests.

## Limits

- The permission lists allow only the commands the routine needs (no general `node`, `pnpm` or `bash`) and deny every push to `main` and every forced push. They are one line of defence; the token's own permissions are another, and every merge is made by a person or another agent after review.
- The policy treats a downgrade, an unreadable version and an empty change list as blocked.
- Code scanning alerts need the read permission for code scanning on the routine's account.
- It never merges: the permission lists deny `gh pr merge` in every mode, so every merge is a person's or another agent's decision.
- Never a direct push to `main`; the branch protection applies to the routine's account.
- The account token is limited to this repository, stays outside the repository and is never written to a log, report or PR.

## Spending the model budget

The agent is the expensive part, so the entry script decides first, with no model:

- `node scripts/automation/precheck.mjs` runs the scan and counts the open dependency PRs. A clean, complete scan and no PR means there is nothing to do and no agent session starts (exit code 10). Findings, an open PR or anything unreadable start the agent.
- Two scopes keep the work apart: `deps` (weekly: steps 1 to 4 and the report) and `review` (the security code review of step 5, run less often). Select one with `NJ_ROUTINE_SCOPE`.
- The model and the account are chosen by the launcher on the automation server, outside this repository, one value per scope: a small model for `deps`, a stronger one for `review`.

## Running it

```
bash scripts/automation/run-routine.sh            # dry run: checks everything and pushes nothing
NJ_ROUTINE_SCOPE=review bash scripts/automation/run-routine.sh   # only the security code review
NJ_ROUTINE_MODE=live bash scripts/automation/run-routine.sh
```

`run-routine.sh` renders the prompt (`routine-prompt.md`) and the permission lists for the mode (`permissions.json`: dry run denies every push, comment and PR creation, and no mode allows a merge) and hands them to a launcher that lives on the automation server, outside this repository. The launcher opens the agent session in a terminal multiplexer with remote follow-up turned on and applies the permission lists; it receives the mode, the prompt file and a file with one `allow <rule>` or `deny <rule>` per line. The server's user, token, launcher and `cron` entry (once a week) belong to the infrastructure documentation, not to this repository.

## Provider switch

The launcher can run the agent through two providers, named only `primary` and `fallback`:

- `primary` is the logged-in account of the routine user on the automation server.
- `fallback` is a profile (address and key) kept in a root-owned file on the server, readable by the routine user only, and never in Git. It stays off until the file exists (`NJ_ROUTINE_PROVIDER_FALLBACK=none`).

Before each round the entry script sends a tiny probe to the primary. If it is at its limit, the round uses the fallback until the retry window ends. The choice is recorded in a small state file of the routine user. No provider name, address or key is written to the repository, to a log or to a report.

## Moving the automation server

The server is rebuilt from the repository and a handful of manual steps. Run them in this order and keep the old server's schedule off until the new one has passed a dry run:

1. Run the setup script on the new server (idempotent, needs no secret). It creates the routine user and the clone, and installs the tools and the launcher. The schedule file is left disabled.
2. As the vault administrator, create the host login of the routine (`nj-openbao-approle routine`, see `apps/infra/runbooks/secrets.md`). If the vault was restored from a snapshot, the role already exists and only the host files are written.
3. Log the agent in as the routine user once and answer the folder-trust question of the new clone. The trust question blocks an unattended round until someone answers it, and a short-lived token requested before that moment may expire while the session waits.
4. Run one dry-run round by hand (`weekly.sh deps`). Check the report, the memory use and that the code host answers with the token.
5. Enable the schedule on the new server and disable it on the old one in the same sitting, so two servers never run the same round.
6. When the Tailscale or other network policy restricts which machines the pipeline may reach, update it before the first release from the new host.

## Rollout

1. Dry run on a developer machine.
2. Dry run by cron on the server for two rounds; read the reports.
3. Live mode for patch and minor updates outside the block list.
