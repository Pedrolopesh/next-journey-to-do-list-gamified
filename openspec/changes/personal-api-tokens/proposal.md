## Why

Today the only way to reach the API is the sign-in of the person using the app (email code, Apple or Google), which returns a device session. Technical users who want to automate their own account (import tasks, integrate another tool, build a dashboard) have no supported way to do it, and the API documentation is only available outside production. A personal token with scopes, plus public documentation, allows that integration without exposing the app session or anyone's credentials.

## What Changes

- Personal API token (PAT): the person creates, lists and revokes tokens on a screen of the app. Each token has a name, scopes and an expiry, and is shown only once.
- The API accepts the token in the `Authorization: Bearer` header, but only on routes that declare a scope. A route with no declared scope refuses tokens (deny by default).
- A per-token rate limit, last-use tracking, and security events on creation and revocation.
- A public OpenAPI specification in production, with only the routes reachable by token, and a public developer documentation site on the website. It has a complete endpoint reference generated from the specification (every route with method, path, scope, parameters, request and response examples and errors), a step-by-step guide to sign in to the app, create a token and make the first call, and the scopes, limits and error format.
- A technical document in `docs/api/` about the mechanism.

## Capabilities

### New Capabilities

- `personal-api-tokens`: creation, scopes, expiry, revocation, authentication and limits of personal tokens.
- `developer-docs`: public OpenAPI specification and a documentation page for integrators.

### Modified Capabilities

<!-- None: device sessions and sign-in keep their current requirements. -->

## Impact

- API (`apps/api`): new tokens module, change to the authentication guard, scope decorator on the released routes, database migration, specification export.
- Contracts (`packages/contracts`): creation, listing and scope schemas.
- App (`apps/mobile`): a Settings screen to manage tokens and pt-BR strings.
- Website (`apps/web`): developer documentation page.
- Documentation (`docs/api`, ADR) and tests (unit and API e2e).

## Security

- **Credential:** the token has a recognizable prefix (`nj_pat_`) so secret scanners can detect it; only the `sha256` hash of the secret is stored; the full value appears once, at creation, and never in logs.
- **Authorization:** minimal scopes (read and write per area). Account, sessions, authentication, account deletion, legal data and token management routes never accept a token. Token management requires the app session, so a leaked token cannot create another one.
- **Data exposed:** the listing response never includes the secret, only a short prefix, name, scopes, dates and last use. The public specification lists only the released routes.
- **Abuse:** mandatory expiry (default 90 days, maximum 365), a limit of active tokens per account, a per-token request limit and immediate revocation (effective on the next request).
- **Privacy:** tokens are deleted together with the account; the account data export includes the token list (without secrets).

## Out of scope

- An MCP server and any AI client (a future change that depends on this mechanism).
- OAuth for third parties and third-party apps with a consent screen.
- Administration, account and session scopes.
- A web management panel (management stays in the app in this change).
- Webhooks and events sent by the API.
