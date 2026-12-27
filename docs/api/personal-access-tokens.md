# Personal access tokens

Code in `apps/api/src/modules/personal-tokens`. A personal access token lets the owner of an account call the API from a script or another tool without the app session. Required behavior: `openspec/changes/personal-api-tokens/`.

## Format and storage

- The value is `nj_pat_<id>.<secret>`: the prefix lets secret scanners recognize a leaked token, `<id>` is the token id (a UUID) and `<secret>` is 32 random bytes in base64url.
- Only the `sha256` of the secret is stored (`personal_tokens.token_hash`), never the value. The full token is returned once, by the creation response, and is not logged (`*.token` is redacted).
- `prefix` is the first 8 characters of the id. It is a hint to tell tokens apart in a list, not part of the secret.

## Management routes

All of them need the app session; none declares a token scope, so a personal token can never create, list or revoke tokens.

| Route                  | What it does                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------- |
| `POST /v1/me/tokens`   | Creates a token from `{ name, scopes, expiresInDays }` (30, 90 or 365 days; default 90). Answers `201`.       |
| `GET /v1/me/tokens`    | Lists the account's tokens that were not revoked, newest first, without secret or hash.                       |
| `DELETE /v1/me/tokens/:id` | Revokes a token of the account. Repeating the request is a success; another account's id is `404`.          |

## Rules

- At most 10 active tokens (not revoked, not expired) per account. The 11th creation answers `409 TOKEN_LIMIT_REACHED`. A per-account advisory lock serializes creations so parallel requests cannot pass the limit.
- Scopes are the values of `PERSONAL_TOKEN_SCOPES` in `packages/contracts`. They are stored as text: the listing drops a stored scope that the code no longer knows, and renaming or removing a scope needs a data migration.
- Creation and revocation are security events (`personal_token_created`, `personal_token_revoked`), with the account id and nothing else.
- Deleting the account removes its tokens in the same transaction; the data export lists them (id, name, prefix, scopes, dates) and never the secret or the hash.
