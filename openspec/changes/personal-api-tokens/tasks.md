## 1. Contracts and database

- [x] 1.1 Create the Zod schemas for creation, listing and scopes in `packages/contracts`, with a test
- [x] 1.2 Create the personal tokens table (additive migration) and update the database client

## 2. API: tokens

- [x] 2.1 Create the module with creation, listing and revocation (app session only), a limit of 10 active tokens, and a test
- [x] 2.2 Generate the `nj_pat_<id>.<secret>` token, store only the `sha256` and compare in constant time, with a test
- [x] 2.3 Record security events for creation, revocation and refusal by scope, with a test
- [x] 2.4 Delete the tokens on account deletion and include the list in the data export, with a test

## 3. API: token authentication

- [x] 3.1 Extend the `JwtAuthGuard` to recognize the prefix, check expiry and revocation and require scopes, with a test
- [x] 3.2 Create the `@Scopes` decorator and deny by default every route without it, with a test
- [x] 3.3 Limit to 60 requests per minute per token and update last use at most once per minute, with a test
- [x] 3.4 Release `items`, `categories` and `progress` by scope, one area at a time, with an e2e test per route
- [x] 3.5 Add a test that walks every route and fails if account, sessions or authentication accept a token

## 4. Documentation

- [ ] 4.1 Serve the filtered OpenAPI specification in production and keep `/docs` off, with a test
- [ ] 4.2 Create the public developer area on the website with the getting started guide, scopes, limits, errors and `curl` examples, and no sensitive data
- [ ] 4.2a Render the endpoint reference from the filtered OpenAPI document at build time (read-only, no browser requests to the API), with a test that every released route appears
- [ ] 4.3 Add a consistency test between documented and declared scopes
- [ ] 4.4 Write `docs/api/personal-access-tokens.md` and the ADR for the token format, deny by default and session-only management

## 5. App

- [ ] 5.1 Add a Settings screen to create, list and revoke tokens, with loading, success and error feedback and pt-BR strings
- [ ] 5.2 Show the value only once, with a copy button and a clear warning

## 6. Verification

- [ ] 6.1 `pnpm run lint`, `typecheck`, `test`, `build` and `security` are green
- [ ] 6.2 Review the security checklist in CONTRIBUTING.md and record the result in the PR
