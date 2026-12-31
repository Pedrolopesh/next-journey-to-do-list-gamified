## ADDED Requirements

### Requirement: Create a personal token

The system SHALL let a person authenticated by the app session create a personal token with a name, scopes and an expiry (30, 90 or 365 days), show the full value only in the creation response and store only the hash of the secret.

#### Scenario: Successful creation

- **WHEN** the person creates a token with a name, valid scopes and a 90-day expiry
- **THEN** the response contains the full value once, with the `nj_pat_` prefix, and the database stores only the hash

#### Scenario: Active token limit

- **WHEN** the account already has 10 active tokens and tries to create another
- **THEN** the creation is refused with a validation error and no token is created

#### Scenario: Unknown scope

- **WHEN** the request includes a scope that does not exist
- **THEN** the creation is refused

#### Scenario: Create with a token

- **WHEN** the creation request is authenticated by a personal token
- **THEN** the response is `403` and nothing is created

### Requirement: List and revoke tokens

The system SHALL list only the tokens of the caller's own account, without the secret, with name, short prefix, scopes, dates and last use, and SHALL revoke a token immediately, treating a repeated request as success and answering `404` for an unknown id or one that belongs to another account.

#### Scenario: Listing without secrets

- **WHEN** the person lists their tokens
- **THEN** no item contains the secret or the hash

#### Scenario: Token of another account

- **WHEN** the person tries to revoke a token of another account
- **THEN** the response is `404`

#### Scenario: Immediate revocation

- **WHEN** a token is revoked and used right after
- **THEN** the request is refused with `401`

### Requirement: Authenticate with a token and scopes

The system SHALL accept the token in the `Authorization: Bearer` header only on routes that declare a scope, SHALL require the token to hold every scope of the route and SHALL refuse tokens on any route without a declared scope.

#### Scenario: Sufficient scope

- **WHEN** a token with `items:read` fetches the item list
- **THEN** the response contains only the items of the account that owns the token

#### Scenario: Insufficient scope

- **WHEN** a token with only `items:read` tries to create an item
- **THEN** the response is `403`

#### Scenario: Route without a declared scope

- **WHEN** a token tries to reach sessions, account deletion, authentication or legal data
- **THEN** the response is `403`

#### Scenario: Expired token

- **WHEN** a token is past its expiry
- **THEN** the response is `401`, the same as for a revoked token

### Requirement: Per-token rate limit

The system SHALL limit requests per token to 60 per minute, answer `429` when exceeded and SHALL record last use at most once per minute.

#### Scenario: Excess

- **WHEN** a token makes more than 60 requests in a minute
- **THEN** the excess requests receive `429`

### Requirement: Lifecycle and privacy

The system SHALL delete the account's tokens when the account is deleted, SHALL include the token list (without secrets) in the data export and SHALL record security events for creation, revocation and refusal by scope, without the secret.

#### Scenario: Account deletion

- **WHEN** the account is deleted
- **THEN** all its tokens stop working and are removed
