## 1. Scripts and prompt

- [ ] 1.1 QA precheck: list the open pull requests in scope and keep those whose head has no `qa/validation` check and is below the attempt limit; exit 10 when none; runs under a lock (tests)
- [ ] 1.2 Protected paths list `scripts/automation/qa-protected-paths.txt` and its check, including the `package.json` fields; dependency version bumps pass (tests)
- [ ] 1.3 `scripts/automation/qa-status.mjs`: approved only for a `success` check created by the QA App on the head commit of a pull request that is not behind `main` (tests, including a forged check and a stale base)
- [ ] 1.4 QA prompt and permission lists: dry run never publishes; no mode can push, comment as Dev, merge, or run `pnpm`, `node`, `npx`, `turbo`, `docker` or test tools directly (tests)
- [ ] 1.5 Entry script with the `qa` scope, reusing the launcher of the routine

## 2. Host

- [ ] 2.1 `nj-qa-run`: baseline and extra steps in a disposable container (non-root, read-only, no capabilities, limits, no Docker socket), install on the restricted network and every other step with no network, root-owned record per commit (bats tests)
- [ ] 2.2 Docker network for the install step and its `DOCKER-USER` rules blocking the host, private ranges and the API and database networks; delivered by Ansible (test from a container that the vault, the API and the databases are unreachable)
- [ ] 2.3 `nj-qa-publish`: open, in scope, head and record checks; conclusion computed from the record; AppRole login, JWT in memory, check run, token revoked, nothing printed (bats tests, including success requested over a failed step)
- [ ] 2.4 Sudo rule that lets the routine user run only the runner and the publisher; delivered by Ansible
- [ ] 2.5 Load limit, `nice`/`ionice`, attempt counter and the QA App ID in the host configuration
- [ ] 2.6 Cron entry every 15 minutes under `flock`, disabled until the dry run passes

## 3. Regression on main

- [ ] 3.1 `ui-tests.yml` also on pushes to `main`, one run at a time without cancel-in-progress
- [ ] 3.2 The agent reads the latest regression run and reports a failure

## 4. Documentation and rollout

- [ ] 4.1 `docs/SECURITY-AUTOMATION.md`: the QA agent, its limits, the protected paths and how to run it
- [ ] 4.2 Secrets runbook: the publisher and the check of the App permissions
- [ ] 4.3 Dry run on a test pull request with memory and time measured, limits set from it, then one live round, and read the check and the App that created it
- [ ] 4.4 Lint, typecheck, tests, `check-hygiene.sh`, `security-scan.sh` and `/code-review` before each pull request
