## 1. Scripts and prompt

- [ ] 1.1 QA precheck: list the open pull requests in scope and keep those whose head has no `qa/validation` check; exit 10 when none (tests)
- [ ] 1.2 Baseline runner from the copy on `main`, in a disposable container with no credential, with lint, types, tests and build of the touched workspaces and their dependents, and hygiene (tests)
- [ ] 1.3 QA prompt and permission lists: dry run never publishes; no mode can push, comment as Dev or merge (tests)
- [ ] 1.4 Entry script with the `qa` scope, reusing the launcher of the routine

## 2. Host

- [ ] 2.1 `nj-qa-publish`: head check, AppRole login, JWT in memory, check run, token revoked, nothing printed (bats tests)
- [ ] 2.2 Sudo rule that lets the routine user run only the publisher; delivered by Ansible
- [ ] 2.3 Cron entry every 15 minutes, disabled until the dry run passes

## 3. Regression on main

- [ ] 3.1 `ui-tests.yml` also on pushes to `main`, one run at a time without cancel-in-progress
- [ ] 3.2 The agent reads the latest regression run and reports a failure

## 4. Documentation and rollout

- [ ] 4.1 `docs/SECURITY-AUTOMATION.md`: the QA agent, its limits and how to run it
- [ ] 4.2 Secrets runbook: the publisher and the check of the App permissions
- [ ] 4.3 Dry run on a test pull request, then one live round, and read the check
- [ ] 4.4 Lint, typecheck, tests, `check-hygiene.sh`, `security-scan.sh` and `/code-review` before each pull request
