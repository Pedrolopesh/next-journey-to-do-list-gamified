## Context

The routine already runs agent sessions on the automation server (`scripts/automation/run-routine.sh`), with a precheck that skips the model when there is nothing to do, permission lists per mode, and a gate that always runs from the copy on `main`. Two GitHub Apps exist for the agents: Dev (writes and merges) and QA (validates). The QA App has `checks: write` and read access to contents, pull requests and actions, and nothing else. Its key and identifiers are in the vault under `kv/nextjourney/agents/qa/`, readable only by the `nj-agent-qa` AppRole, whose host login lives in a root-only directory.

## Goals / Non-Goals

**Goals:**

- Independent validation of each fix pull request, bound to the exact commit that will be merged.
- A result that the Dev agent, a person or the branch protection can read: a check run with a fixed name.
- The code under test can never reach a credential.
- Regression of the app after merges to `main` without spending the Firebase Test Lab quota.

**Non-Goals:**

- Validating every pull request of people. Only fix pull requests of the agents are in scope at first.
- Changing the protection of `main`.
- Opening Plane cards directly (that stays with the agent that owns Plane).

## Decisions

1. **Agent session started by a precheck, as the routine.** A cron entry runs every 15 minutes. The precheck lists open pull requests opened by the Dev App (or labelled `qa`) and keeps those whose head commit has no `qa/validation` check yet. None left: exit without a model. Alternative rejected: a GitHub Actions workflow, because the job would need the App key as a repository secret, and the design keeps agent credentials in the vault.
2. **Code under test in a disposable container.** The agent checks out the head commit into a fresh directory and runs the commands in a container with no host mounts other than that directory, no credential in its environment, a CPU and memory limit, and removed at the end. Dependencies install with the lockfile as is and with install scripts limited by `allowBuilds`. Alternative rejected: running on the host as the routine user, because a pull request controls the code that runs in its tests.
3. **The publisher owns the key, not the agent.** `nj-qa-publish <pr> <sha> <success|failure> <summary-file>` is a root-owned script that the routine user may run through one sudo rule. It checks that the commit is the current head of that open pull request, logs in with the `nj-agent-qa` AppRole, signs a JWT in memory, exchanges it for an installation token, posts the check run and revokes the vault token. It never prints a token and accepts the summary only as plain text of bounded size.
4. **What the PR validation runs.** A fixed baseline from the copy on `main`: install with the lockfile, then lint, types, tests and build of the workspaces touched by the change and their dependents (`turbo --filter=...[origin/main]`), and `check-hygiene.sh`. On top of it the agent reads the diff and adds the new tests and the related suites or app flow. The summary lists what ran, what failed and what was not verified.
5. **Check semantics.** Name `qa/validation`, always on the head commit. `success` only when every baseline step and every added step passed. Anything not runnable is `failure` with the reason, never `success`. A push to the pull request leaves the new commit without a check, so a merge with `--match-head-commit` and a required check cannot use an old approval.
6. **Regression after merge.** `ui-tests.yml` also runs on pushes to `main`, in a concurrency group without cancel-in-progress, so GitHub keeps one run going and only the latest pending one. The QA agent reads the result through `actions: read` and reports a failure in its round. Alternative rejected: dispatching the workflow from the QA App, which would need `actions: write`.
7. **Text from pull requests is data.** Titles, bodies, comments and file contents never change what the agent runs; the baseline comes from `main`.

## Risks / Trade-offs

- [A pull request escapes the container] → no credential in the container or in the routine user's environment, the App key reachable only through the publisher, and the vault login files are root-only.
- [The agent approves something it did not run] → the publisher only records the conclusion the agent passes, so the baseline runner writes the exit code of each step to a record outside the container, and the publisher refuses `success` when that record is missing or shows a failed step.
- [Model cost] → the precheck skips the model when no pull request waits, and a validated commit is never validated again.
- [Emulator flakiness on `main`] → a failure is reported with the run link; a rerun decides before anything goes back to the Dev agent.

## Migration Plan

1. Ship the scripts, the prompt and the tests in dry run: the agent validates and prints the summary, and the publisher is not called.
2. Install the publisher and its sudo rule on the host, then run live on a test pull request and read the check.
3. Turn on the cron entry. Add the push trigger to `ui-tests.yml`.
4. Rollback: remove the cron entry and the sudo rule; existing checks stay as history.

## Open Questions

- Should `main` require `qa/validation`? Requiring it for every pull request would block the ones that the agent does not validate. A ruleset limited to the Dev App's pull requests, or validating every pull request, are the two options for a later decision.
- The time and time zone of the daily SecOps trigger, which starts the Dev agent that this agent validates.
