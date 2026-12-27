## ADDED Requirements

### Requirement: Validation bound to the exact commit

The QA agent SHALL validate a pull request on its current head commit and SHALL publish the result as a check run named `qa/validation` on that commit only, naming the `main` commit the validation used.

#### Scenario: Validated commit

- **WHEN** the agent validates a pull request whose head is commit C
- **THEN** a `qa/validation` check run exists on C with conclusion `success` or `failure`, the result of each step, and the `main` commit used

#### Scenario: New push after validation

- **WHEN** a commit is pushed to a pull request that already has a `qa/validation` result
- **THEN** the new head commit has no `qa/validation` result until it is validated again

### Requirement: The conclusion comes from what ran

The system SHALL compute the conclusion from a root-owned record of each step's exit code, and SHALL conclude `success` only when the baseline record exists, every baseline and extra step passed, and the agent also concluded `success`. The agent SHALL be able to lower a conclusion to `failure` but never raise it.

#### Scenario: Step that cannot run

- **WHEN** a baseline step cannot be executed
- **THEN** the conclusion is `failure` and the summary names the step and the reason

#### Scenario: Agent asks for success over a failed step

- **WHEN** the agent asks to publish `success` and the record shows a failed or missing step
- **THEN** the published conclusion is `failure`

#### Scenario: Record not writable by the agent

- **WHEN** the agent session tries to write to the record of a commit
- **THEN** the write is refused because the record is owned by root

#### Scenario: Baseline comes from main

- **WHEN** a pull request changes the validation scripts
- **THEN** the validation still runs the baseline from the copy on `main`

### Requirement: Changes to the validation setup fail closed

The system SHALL conclude `failure`, without running the steps, for a pull request that changes any path or `package.json` field in the protected list read from `main`, and the summary SHALL say that a person must review it.

#### Scenario: Test script replaced

- **WHEN** a pull request changes the `test` script in a `package.json`
- **THEN** the conclusion is `failure` with the reason that the validation setup changed

#### Scenario: Dependency version bump

- **WHEN** a pull request changes only dependency versions in `package.json` and the lockfile
- **THEN** the validation runs normally

### Requirement: The merge trusts only the QA App's check

The merge helper SHALL report a pull request as approved only when the latest `qa/validation` check run on its head commit was created by the QA App, concluded `success`, and the pull request is not behind `main`.

#### Scenario: Check created by another App

- **WHEN** a `qa/validation` check with conclusion `success` on the head commit was created by a workflow or another App
- **THEN** the helper reports the pull request as not approved

#### Scenario: Behind main

- **WHEN** the pull request is behind `main` after its validation
- **THEN** the helper reports it as not approved until the branch is updated and the new head is validated

### Requirement: Separation of duties

The QA agent SHALL NOT edit code, push commits, comment as the Dev identity or merge, SHALL NOT run code of a pull request outside the root-owned runner, and SHALL act on the code host only through the QA App.

#### Scenario: Merge attempt

- **WHEN** the agent session tries to merge a pull request
- **THEN** the permission lists refuse the command and the QA App has no permission to merge

#### Scenario: Running tests directly

- **WHEN** the agent session tries to run `pnpm`, `node`, `turbo`, `docker` or a test tool directly
- **THEN** the permission lists refuse the command

### Requirement: Isolation of the code under test and of the credential

The system SHALL run the code of the pull request in a disposable, non-root, read-only container with no credential, no Docker socket and no network except during install, where traffic to the host and to private ranges is blocked. It SHALL keep the QA App key outside the agent session, using it only inside a root-owned publisher that checks the pull request is open, in scope, and that the commit is its current head before posting.

#### Scenario: Credential not reachable

- **WHEN** code from a pull request runs during validation
- **THEN** its environment and file system contain no vault token, App key or installation token

#### Scenario: Host services not reachable

- **WHEN** code from a pull request tries to connect to the vault, the API or a database of the host
- **THEN** the connection fails

#### Scenario: Stale commit

- **WHEN** the publisher is asked to post a result for a commit that is no longer the head of the pull request
- **THEN** it posts nothing and exits with an error

#### Scenario: Out of scope

- **WHEN** the publisher is asked to post a result for a pull request that was not opened by the Dev App and has no `qa` label
- **THEN** it posts nothing and exits with an error

### Requirement: Bounded model use and load

The system SHALL start a QA agent session only when an open pull request in scope has a head commit without a `qa/validation` result and below the attempt limit, SHALL run one validation at a time, and SHALL skip a round without consuming an attempt when the host is above its load limit.

#### Scenario: Nothing waiting

- **WHEN** every pull request in scope already has a result on its head commit
- **THEN** the precheck exits without starting a session

#### Scenario: Attempt limit reached

- **WHEN** a commit has already had two validation attempts without a published result
- **THEN** the precheck skips it and the report lists it for a person

#### Scenario: Overlapping rounds

- **WHEN** a round starts while another is still running
- **THEN** the new round exits without doing anything

### Requirement: Regression after merge

The system SHALL run the app UI tests on the GitHub emulator after merges to `main`, one run at a time, keeping only the latest pending commit, and the QA agent SHALL report a failed run.

#### Scenario: Merges in sequence

- **WHEN** several commits reach `main` while a regression run is in progress
- **THEN** only the latest of them runs next

#### Scenario: Failed regression

- **WHEN** the regression run on `main` fails
- **THEN** the QA agent's report names the run and the failed flows
