## ADDED Requirements

### Requirement: Public OpenAPI specification

The system SHALL serve in production, on a public read-only route, the OpenAPI specification containing only the routes reachable by token, and SHALL keep the interactive interface off in production.

#### Scenario: Specification in production

- **WHEN** someone requests the specification without authenticating
- **THEN** they receive the document with the routes released by scope and without account, session or authentication routes

#### Scenario: Interactive interface

- **WHEN** someone opens `/docs` in production
- **THEN** the interactive interface does not exist

### Requirement: Endpoint reference

The documentation SHALL include a reference with one entry per released route, generated from the public specification, showing method, path, required scope, parameters, request body, response example and the possible errors, and SHALL be readable without signing in.

#### Scenario: Every released route is listed

- **WHEN** the reference is opened
- **THEN** each route that declares a scope appears with its method, path and required scope

#### Scenario: Reference follows the code

- **WHEN** a route changes its parameters or response
- **THEN** the reference shows the change after the specification is regenerated, with no manual edit

#### Scenario: Read-only reference

- **WHEN** a reader looks at a route in the reference
- **THEN** the page does not send requests to the API on the reader's behalf

### Requirement: Getting started guide

The documentation SHALL explain, step by step, how to sign in to the app, create a token with scopes and expiry, copy it once, send it in the `Authorization` header and make a first read call and a first write call with `curl`, and SHALL state that the token is shown only once and how to revoke it.

#### Scenario: First call

- **WHEN** a reader follows the guide from the start
- **THEN** they can create a token and list their own items using only the steps on the page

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
