## Context

The routine already runs agent sessions on the automation server (`scripts/automation/run-routine.sh`), with a precheck that skips the model when there is nothing to do, permission lists per mode, and a gate that always runs from the copy on `main`. Two GitHub Apps exist for the agents: Dev (writes and merges) and QA (validates). The QA App has `checks: write` and read access to contents, pull requests and actions, and nothing else. Its key and identifiers are in the vault under `kv/nextjourney/agents/qa/`, readable only by the `nj-agent-qa` AppRole, whose host login lives in a root-only directory.

The same server also runs the API and its databases, so the code of a pull request must not reach those services, and validation must not starve them of CPU or memory.

## Goals / Non-Goals

**Goals:**

- Independent validation of each fix pull request, bound to the exact commit that will be merged and to the `main` it was validated against.
- A result that the Dev agent, a person or the branch protection can read and trust: a check run with a fixed name, published by a known App.
- The code under test can never reach a credential or a service of the host.
- The agent session can make a result worse, never better, than what actually ran.
- Regression of the app after merges to `main` without spending the Firebase Test Lab quota.

**Non-Goals:**

- Validating every pull request of people. Only fix pull requests of the agents are in scope at first.
- Changing the protection of `main`.
- Opening Plane cards directly (that stays with the agent that owns Plane).

## Decisions

1. **Agent session started by a precheck, as the routine.** A cron entry runs every 15 minutes under a lock (`flock`), so two rounds never overlap. The precheck lists open pull requests opened by the Dev App (or labelled `qa`) and keeps those whose head commit has no `qa/validation` check yet and has not reached the attempt limit (decision 9). None left: exit without a model. Alternative rejected: a GitHub Actions workflow, because the job would need the App key as a repository secret, and the design keeps agent credentials in the vault.

2. **Root-owned runner and publisher; the agent never runs pull request code itself.** Two root-owned scripts, installed by Ansible from the copy on `main`, are the only way to execute the code of a pull request and to publish a result. The routine user may run them through one sudo rule that names exactly these two scripts:
   - `nj-qa-run <pr> <sha> baseline` runs the fixed baseline (decision 4).
   - `nj-qa-run <pr> <sha> extra <script-file>` runs the extra steps the agent chose (new tests, related suites, an app flow) as one more step in the same kind of container.
   - `nj-qa-publish <pr> <sha> <success|failure> <summary-file>` publishes the result.

   Each step's exit code, start and end time and a short log tail are written to a record in `/var/lib/nj-qa/<sha>/`, owned by root and not writable by the routine user. The permission lists of the agent session deny running `pnpm`, `node`, `npx`, `turbo`, `docker` and the test tools directly, so all code of the pull request goes through the runner.

3. **The conclusion comes from the record, not from the agent.** The publisher computes the conclusion itself: `success` only when the baseline record exists, every baseline step passed, every extra step passed, and the agent also asked for `success`. In every other case it posts `failure`. The agent can turn a passing run into `failure` (for example, the change does not fix the finding), but it cannot turn a failed or missing step into `success`. The summary from the agent is plain text of bounded size and is shown under the step results, which the publisher writes from the record.

4. **What the baseline runs.** The list of steps comes from the copy on `main`: install with the lockfile as is, then lint, types, tests and build of the workspaces touched by the change and their dependents (`turbo --filter=...[<main sha>]`), and `check-hygiene.sh` from `main`.

5. **Changes to how the code is tested fail closed.** The steps call scripts and configuration that live in the pull request. A pull request that changes any path in `scripts/automation/qa-protected-paths.txt` (read from `main`) gets `failure` with the reason "changes the validation setup, needs a person's review", before anything runs. The list covers at least: `package.json` fields `scripts`, `jest`, `eslintConfig`, `pnpm` and `packageManager` (version changes of dependencies stay allowed); the test, lint, type and build configuration files (`jest.config.*`, `vitest.config.*`, `eslint.config.*`, `.eslintrc*`, `tsconfig*.json`, `turbo.json`, `babel.config.*`, `metro.config.*`); `pnpm-workspace.yaml` and `.npmrc`; `scripts/`; `.github/`. Alternative rejected: running with the configuration of `main` laid over the pull request, because it breaks changes that adjust configuration on purpose and still trusts the rest of the tree.

6. **Container without credentials and without the host's network.** Every step runs in a fresh container that is removed at the end, as a non-root user, with `--read-only` root, a `tmpfs` for temporary files, `--cap-drop ALL`, `--security-opt no-new-privileges`, CPU, memory and process limits, and only the checkout directory mounted. Never the Docker socket, never a host path with credentials. Networking:
   - The install step runs on a dedicated Docker network whose egress is limited by `DOCKER-USER` rules: no traffic to the host's addresses, to private ranges or to the networks of the API and databases. Install scripts stay limited by `allowBuilds` as read from `main`.
   - Every other step runs with `--network none`.

7. **The publisher checks scope and freshness.** Before posting, `nj-qa-publish` checks through the QA App that the pull request is open, that `<sha>` is its current head, that it is in scope (opened by the Dev App or carrying the `qa` label), and that the record was produced for the same `<sha>` and the same `main` commit. Any mismatch: post nothing and exit with an error. The check summary names the `main` commit the validation used.

8. **Check semantics and how the merge reads it.** Name `qa/validation`, always on the head commit. A push leaves the new commit without a check. Any App or workflow with `checks: write` can create a check with this name, so a reader must not trust the name alone. A helper, `scripts/automation/qa-status.mjs <pr> <sha>`, answers "approved" only when the latest `qa/validation` check run on that commit was created by the QA App (its App ID, given by the host's configuration, not by the repository) and concluded `success`, and when the pull request is not behind `main`. The Dev agent's merge step must use this helper together with `--match-head-commit`. When `main` moves, the Dev agent updates the branch, which creates a new head and a new validation.

9. **Bounded cost and retries.** Each commit gets at most two validation attempts, counted in the root-owned record. After that, the precheck skips it and the round's report lists it for a person. One validation runs at a time, under the cron lock.

10. **Capacity of the host.** The runner uses `nice` and `ionice` and the container limits from decision 6, and skips the round, without consuming an attempt, when the host's free memory or load is outside the limit set in the host configuration. The dry run (migration step 1) measures the peak memory and time of a full baseline, including the app build, and the limits are set from that measurement before the cron entry is turned on.

11. **Regression after merge.** `ui-tests.yml` also runs on pushes to `main`, in a concurrency group without cancel-in-progress, so GitHub keeps one run going and only the latest pending one. The QA agent reads the result through `actions: read` and reports a failure in its round. Alternative rejected: dispatching the workflow from the QA App, which would need `actions: write`.

12. **Text from pull requests is data.** Titles, bodies, comments and file contents never change what runs; the baseline, the protected paths list and the runner come from `main` and the host.

## Risks / Trade-offs

- [A pull request escapes the container] → no credential in the container, in the routine user's environment or in reach of the network; the App key is reachable only through the publisher; the vault login files are root-only.
- [The agent is misled into approving] → the conclusion is computed from the root-owned record; the agent can only lower it.
- [A pull request disables its own tests] → changes to the validation setup fail closed and need a person.
- [A forged check with the same name] → the merge helper checks the App that created the check.
- [Validated on an old `main`] → the helper refuses a pull request that is behind `main`.
- [False failures on legitimate configuration changes] → accepted: a person reviews those, which is the point.
- [Model cost] → the precheck skips the model when no pull request waits, a validated commit is never validated again, and each commit has at most two attempts.
- [Load on the host that also serves the API] → limits from a measured dry run, lower priority, and rounds skipped when the host is busy.
- [Emulator flakiness on `main`] → a failure is reported with the run link; a rerun decides before anything goes back to the Dev agent.

## Migration Plan

1. Ship the scripts, the prompt and the tests in dry run: the runner records results, the agent prints its summary, and the publisher computes the conclusion but does not post. Measure memory and time on the host.
2. Install the runner, the publisher, the network rules and the sudo rule on the host through Ansible, then run live on a test pull request and read the check and its App.
3. Turn on the cron entry. Add the push trigger to `ui-tests.yml`.
4. Rollback: remove the cron entry and the sudo rule; existing checks stay as history.

## Open Questions

- Should `main` require `qa/validation`? Requiring it for every pull request would block the ones that the agent does not validate. A ruleset limited to the Dev App's pull requests, or validating every pull request, are the two options for a later decision.
- The time and time zone of the daily SecOps trigger, which starts the Dev agent that this agent validates.
