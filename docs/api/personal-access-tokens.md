# Personal access tokens

Code in `apps/api/src/modules/personal-tokens`. A personal access token lets the owner of an account call the API from a script or another tool without the app session. Required behavior: `openspec/changes/personal-api-tokens/`.

## Format and storage

- The value is `nj_pat_<id>.<secret>`: the prefix lets secret scanners recognize a leaked token, `<id>` is the token id (a UUID) and `<secret>` is 32 random bytes in base64url.
- Only the `sha256` of the secret is stored (`personal_tokens.token_hash`), never the value. The full token is returned once, by the creation response, and is not logged (`*.token` is redacted).
- `prefix` is the first 8 characters of the id. It is a hint to tell tokens apart in a list, not part of the secret.

## Management routes

The app creates, lists and revokes tokens on the Settings screen `apps/mobile/src/app/settings/tokens.tsx` (`/settings/tokens`, reached from Settings on a phone and from the side menu on desktop): the value of a new token lives only in the screen state until the person confirms it was saved, and is never stored or logged. All of them need the app session; none declares a token scope, so a personal token can never create, list or revoke tokens.

The creation form asks for a name, one or more permissions (scopes) and a validity of 30, 90 (default) or 365 days; the create button stays disabled until there is a name and at least one permission. The new value is shown once in a card with a warning and a copy button (`expo-clipboard`); confirming that it was saved removes it from the screen, and while it is shown the form is hidden so a second token cannot replace it unseen. The list shows name, short prefix, permissions, expiry and last use, never a secret; revoking asks twice (a second tap confirms) and refreshes the list, and the list is also refreshed after a creation even when the response could not be read. The new native module reaches users only with the next store build: until then the developers page keeps its notice that the screen is not available yet, and that notice must be edited when the build is out.

| Route                  | What it does                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------- |
| `POST /v1/me/tokens`   | Creates a token from `{ name, scopes, expiresInDays }` (30, 90 or 365 days; default 90). Answers `201`.       |
| `GET /v1/me/tokens`    | Lists the account's tokens that were not revoked, newest first, without secret or hash. An expired token stays listed until it is revoked.                       |
| `DELETE /v1/me/tokens/:id` | Revokes a token of the account. Repeating the request is a success; another account's id is `404`.          |

## Rules

- At most 10 active tokens (not revoked, not expired) per account. The 11th creation answers `409 TOKEN_LIMIT_REACHED`. A per-account advisory lock serializes creations so parallel requests cannot pass the limit.
- Scopes are the values of `PERSONAL_TOKEN_SCOPES` in `packages/contracts`. They are stored as text: the listing drops a stored scope that the code no longer knows, and renaming or removing a scope needs a data migration.
- Creation and revocation are security events (`personal_token_created`, `personal_token_revoked`), with the account id and nothing else.
- Deleting the account removes its tokens in the same transaction; the data export lists them (id, name, prefix, scopes, dates) and never the secret or the hash.

## Authentication by token

- `JwtAuthGuard` recognizes `Authorization: Bearer nj_pat_...`. It finds the token by id, compares the `sha256` of the secret in constant time, and refuses (`401`, always the same answer) a token that is malformed, unknown, revoked, expired or whose account was deleted.
- Deny by default: a route is open to tokens only if it declares `@Scopes(...)` (`apps/api/src/common/scopes.decorator.ts`), and the token must hold all the listed scopes. Without the decorator or with a missing scope the answer is `403 INSUFFICIENT_SCOPE` and a `personal_token_scope_refused` event is recorded. A new route is therefore closed to tokens until someone releases it on purpose.
- Account, sessions, token management, authentication and the other `/me` routes declare no scope, so they never accept a token. `test/personal-token-auth.e2e-spec.ts` walks every route of the application and fails if the released list changes or any other route answers a token with something other than `403`.
- Limit of 60 requests per minute per token (`429 RATE_LIMITED`), counted in the same table as the other attempt limits. The app session and other tokens are not affected.
- Rejected tokens (`401`) are not recorded as security events and have no per-IP limit; only scope refusals are recorded.
- `lastUsedAt` is written at most once per minute per token, by a conditional update, so reads do not turn into writes.

## Released routes

| Scope              | Routes                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------- |
| `items:read`       | `GET /items`                                                                                |
| `items:write`      | `POST /items`, `PUT /items/order`, `PATCH` and `DELETE /items/:id`, check and uncheck       |
| `categories:read`  | `GET /categories`                                                                           |
| `categories:write` | `POST /categories`, `PUT /categories/order`, `PATCH` and `DELETE /categories/:id`           |
| `progress:read`    | `GET /items/history`, `/home`, `/achievements`, `/stories`, the story timelines             |

## Public specification

- `GET /v1/openapi.json` serves, without authentication and in production too, the OpenAPI document of the released routes only, with the scopes of each operation (`x-required-scopes`), the request body and success answer taken from the contract schemas, and the 401, 403 and 429 errors. The interactive `/docs` page stays off in production.
- Routes are documented with `@ApiDoc(...)` next to `@Scopes(...)`. Nothing else is written by hand.
- `apps/api/openapi/public.json` is a committed snapshot of that document, which the website reads at build time. `test/public-openapi.e2e-spec.ts` fails when the snapshot differs from the code. Regenerate it with `UPDATE_OPENAPI=1 pnpm --filter @nextjourney/api test:e2e -- public-openapi` and commit the result.
- The same test compares the documented routes and scopes with `test/released-routes.ts`, which the authentication test also uses, so a route that gains a scope without being documented fails the build.
- The specification lists the 401, 403 and 429 errors per operation, but not 400 or 404; the shared error format covers those. The route is registered on the HTTP adapter, so it skips the global throttler; the document is built once and cached.

## Public developers pages

- The public documentation under `/developers/` (generated by `apps/web/api-docs/pages.ts` from `apps/web/api-docs/spec.ts`) has its own pages: start, authentication, a route index grouped by resource, one page per route, errors and specification. The route pages show parameters, body fields, errors per route and request and response examples, all generated at build time from the committed `apps/api/openapi/public.json` snapshot; nothing about a route is written by hand.
- A small script (`apps/web/api-docs/docs-client.js`, served as `developers/docs.js`) only adds the route search and the copy buttons. Without it every page still shows all content. The pages send no request to the API. The API address in the examples comes from the site build setting; without it the examples show a placeholder, never a real host. Only placeholder values are used, and text taken from the specification is HTML-escaped.
- The pages are linked from the footer of the public pages, listed as public in the site gate (`/developers/` folder) and routed in the hosting rewrites, including subpaths.
