## ADDED Requirements

### Requirement: Public OpenAPI specification

The system SHALL serve in production, on a public read-only route, the OpenAPI specification containing only the routes reachable by token, and SHALL keep the interactive interface off in production.

#### Scenario: Specification in production

- **WHEN** someone requests the specification without authenticating
- **THEN** they receive the document with the routes released by scope and without account, session or authentication routes

#### Scenario: Interactive interface

- **WHEN** someone opens `/docs` in production
- **THEN** the interactive interface does not exist

### Requirement: Developer documentation page

The website SHALL have a public page for integrators with how to create a token, authentication, scopes, limits, the error format, call examples and a link to the specification.

#### Scenario: Minimum content

- **WHEN** the page is opened
- **THEN** it lists the available scopes, the per-token limit, the expiry and at least one read example and one write example

#### Scenario: No sensitive data

- **WHEN** the page and its examples are read
- **THEN** no real token, internal address or personal data appears

### Requirement: Consistency with the code

The system SHALL have a test that compares the documented scopes and routes with the ones declared in the code and fails when they diverge.

#### Scenario: New route without documentation

- **WHEN** a route gains a scope and does not appear in the specification
- **THEN** the test fails
