## ADDED Requirements

### Requirement: Validation bound to the exact commit

The QA agent SHALL validate a pull request on its current head commit and SHALL publish the result as a check run named `qa/validation` on that commit only.

#### Scenario: Validated commit

- **WHEN** the agent validates a pull request whose head is commit C
- **THEN** a `qa/validation` check run exists on C with conclusion `success` or `failure` and a summary of what ran

#### Scenario: New push after validation

- **WHEN** a commit is pushed to a pull request that already has a `qa/validation` result
- **THEN** the new head commit has no `qa/validation` result until it is validated again

### Requirement: Only a passing run approves

The QA agent SHALL conclude `success` only when every baseline step and every step added for the change exited successfully, and SHALL conclude `failure` with the reason otherwise, including when a step could not run.

#### Scenario: Step that cannot run

- **WHEN** a baseline step cannot be executed
- **THEN** the conclusion is `failure` and the summary names the step and the reason

#### Scenario: Baseline comes from main

- **WHEN** a pull request changes the validation scripts
- **THEN** the validation still runs the baseline from the copy on `main`

### Requirement: Separation of duties

The QA agent SHALL NOT edit code, push commits, comment as the Dev identity or merge, and SHALL act on the code host only through the QA App.

#### Scenario: Merge attempt

- **WHEN** the agent session tries to merge a pull request
- **THEN** the permission lists refuse the command and the QA App has no permission to merge

### Requirement: Isolation of the code under test and of the credential

The system SHALL run the code of the pull request in a disposable container with no credential, and SHALL keep the QA App key outside the agent session, using it only inside a root-owned publisher that checks the commit is the current head of the open pull request before posting.

#### Scenario: Credential not reachable

- **WHEN** code from a pull request runs during validation
- **THEN** its environment and file system contain no vault token, App key or installation token

#### Scenario: Stale commit

- **WHEN** the publisher is asked to post a result for a commit that is no longer the head of the pull request
- **THEN** it posts nothing and exits with an error

### Requirement: No model when there is nothing to validate

The system SHALL start a QA agent session only when an open pull request in scope has a head commit without a `qa/validation` result.

#### Scenario: Nothing waiting

- **WHEN** every pull request in scope already has a result on its head commit
- **THEN** the precheck exits without starting a session

### Requirement: Regression after merge

The system SHALL run the app UI tests on the GitHub emulator after merges to `main`, one run at a time, keeping only the latest pending commit, and the QA agent SHALL report a failed run.

#### Scenario: Merges in sequence

- **WHEN** several commits reach `main` while a regression run is in progress
- **THEN** only the latest of them runs next

#### Scenario: Failed regression

- **WHEN** the regression run on `main` fails
- **THEN** the QA agent's report names the run and the failed flows
