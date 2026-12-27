## Why

The security routine can find and fix problems, but nothing independent validates a fix before it is merged. The agent that writes a change must not be the one that approves it. A separate QA agent, with its own GitHub App identity, should validate each fix pull request on its exact commit and publish the result as a check, and should run a full regression after each merge to `main`.

## What Changes

- A QA agent session on the automation server, started without a model by a precheck that finds fix pull requests whose current head commit has no QA result yet.
- For a pull request, the agent validates only that change: the new tests, the affected suites, lint, types and build of the touched workspaces, and the related app flow when one exists. It approves or returns the change with the reason. It never edits code and never merges.
- The result is a check run named `qa/validation` on the exact head commit, published by the QA GitHub App. A new push leaves the new commit without a result until it is validated again.
- The code under test runs only through a root-owned runner, in a disposable container that holds no credential and cannot reach the host's services. The QA App key never reaches the agent session: a root-owned publisher on the host mints a short-lived token only to post the check.
- The conclusion is computed from a root-owned record of what ran: the agent can lower it to `failure`, never raise it. A pull request that changes how the code is tested (test scripts, tool configuration, workspace settings) fails closed and needs a person.
- A merge helper trusts a `qa/validation` result only when the QA App created it, on the head commit, for a pull request that is not behind `main`.
- Rounds never overlap, each commit has at most two attempts, and validation backs off when the host is busy.
- After each merge to `main`, the app UI tests run on the GitHub emulator in a single queue, so merges in sequence become one round on the latest commit. The QA agent reads the result and reports a failure.
- Documentation of the agent, its limits and how to run it in dry run.

## Capabilities

### New Capabilities

- `qa-agent`: validation of fix pull requests on the exact commit, the `qa/validation` check, isolation of the code under test and of the App credential, and regression after merges to `main`.

### Modified Capabilities

<!-- None: the dependency routine keeps its own requirements. -->

## Impact

- `scripts/automation/`: QA precheck, protected paths list, merge helper, prompt, permission lists and tests.
- Host (infra as code): the runner, the publisher, the restricted Docker network and the sudo rule for the routine user, delivered by Ansible.
- `.github/workflows/ui-tests.yml`: also runs on pushes to `main`, one at a time.
- `docs/SECURITY-AUTOMATION.md` and the secrets runbook.
- No change to the API, the app or the website. Requiring `qa/validation` in the protection of `main` is a separate decision of the repository owner and is not part of this change.
