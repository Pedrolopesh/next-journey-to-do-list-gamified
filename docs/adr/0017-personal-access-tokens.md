# ADR-0017: Personal access tokens: opaque format, deny by default, session-only management

- Data: 2026-12-27
- Status: aceita

## Context

People who want to connect their own scripts or tools to their account had no way in: the API only accepted the short-lived access token of the app session, which is tied to a device and refreshed with a rotating refresh token. Giving that session to a script would hand it the whole account, including deletion and sign-in management.

## Decision

- A personal access token is opaque, `nj_pat_<id>.<secret>`: a recognizable prefix for secret scanners, the token id in clear to find the row, and 32 random bytes as the secret. Only the `sha256` of the secret is stored and it is compared in constant time. The value is shown once, at creation.
- A token carries explicit scopes (`items:read`, `items:write`, `categories:read`, `categories:write`, `progress:read`), an expiry of 30, 90 (default) or 365 days, and is revocable at once. An account holds at most 10 active tokens.
- Deny by default: a route is open to tokens only if it declares `@Scopes(...)`. A route without it answers 403 to a token, so a new route is closed until someone releases it on purpose. A test walks every route and fails if the released list changes or an unreleased route answers anything but 403.
- Management of tokens (create, list, revoke), the account, sessions and authentication never accept a token, only the app session.
- Each token is limited to 60 requests per minute, and `lastUsedAt` is written at most once per minute.
- The public OpenAPI specification is generated from the same controllers and contract schemas, lists only the released routes, and is served read-only in production. The interactive `/docs` interface stays off in production. A committed snapshot of the specification is compared in a test so the website reference cannot drift from the code.

## Consequences

- A leaked token exposes only the areas of its scopes until it expires or is revoked, and cannot extend itself or change how the account signs in.
- Releasing a route to tokens is an explicit, reviewed change (the decorator plus the snapshot and the released-routes test).
- Scopes are stored as text, so renaming one needs a data migration; the listing drops unknown scopes meanwhile.
- `items:write` includes check and uncheck, which award progression. A separate scope is possible later.

## Alternatives considered

- Reusing the session tokens: rejected; they carry full account power and are bound to a device.
- JWT personal tokens: rejected; revocation would need a lookup anyway, and an opaque value lets us store only a hash.
- OAuth with consent screens: rejected for now; it is far more than the first integrators need.
- Allow by default and block sensitive routes: rejected; a forgotten new route would be open to tokens.
