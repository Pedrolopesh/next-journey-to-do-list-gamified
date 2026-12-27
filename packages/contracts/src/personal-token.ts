import { z } from 'zod';

import { isoDateTimeSchema } from './common';

/** Every personal token starts with this prefix, so secret scanners can recognize a leaked one. */
export const PERSONAL_TOKEN_PREFIX = 'nj_pat_';

/** Most active (not revoked, not expired) personal tokens one account can hold. */
export const MAX_ACTIVE_PERSONAL_TOKENS = 10;

/** Requests per minute allowed for each personal token. */
export const PERSONAL_TOKEN_RATE_LIMIT_PER_MINUTE = 60;

/** What a personal token may do. Write does not imply read: a client that needs both asks for both. */
export const PERSONAL_TOKEN_SCOPES = [
  'items:read',
  'items:write',
  'categories:read',
  'categories:write',
  'progress:read',
] as const;
export const personalTokenScopeSchema = z.enum(PERSONAL_TOKEN_SCOPES);
export type PersonalTokenScope = z.infer<typeof personalTokenScopeSchema>;

/** Allowed validity periods, in days. A token that never expires does not exist. */
export const PERSONAL_TOKEN_EXPIRY_DAYS = [30, 90, 365] as const;
export const DEFAULT_PERSONAL_TOKEN_EXPIRY_DAYS = 90;

/** POST /me/tokens */
export const createPersonalTokenRequestSchema = z.object({
  name: z.string().trim().min(1).max(60),
  scopes: z
    .array(personalTokenScopeSchema)
    .min(1)
    .refine((scopes) => new Set(scopes).size === scopes.length, 'Duplicate scopes'),
  expiresInDays: z
    .union([z.literal(30), z.literal(90), z.literal(365)])
    .default(DEFAULT_PERSONAL_TOKEN_EXPIRY_DAYS),
});
export type CreatePersonalTokenRequest = z.infer<typeof createPersonalTokenRequestSchema>;

/** A token as listed: never the secret nor its hash. `prefix` is a short, non-secret hint to tell tokens apart. */
export const personalTokenSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  prefix: z.string().min(1).max(16),
  scopes: z.array(personalTokenScopeSchema),
  createdAt: isoDateTimeSchema,
  expiresAt: isoDateTimeSchema,
  lastUsedAt: isoDateTimeSchema.nullable(),
});
export type PersonalToken = z.infer<typeof personalTokenSchema>;

/** The creation response: the only time the full token value is shown. */
export const createPersonalTokenResponseSchema = z.object({
  token: z.string().regex(/^nj_pat_[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{32,}$/, 'Invalid token format'),
  personalToken: personalTokenSchema,
});
export type CreatePersonalTokenResponse = z.infer<typeof createPersonalTokenResponseSchema>;

/** GET /me/tokens */
export const personalTokensResponseSchema = z.object({ tokens: z.array(personalTokenSchema) });
export type PersonalTokensResponse = z.infer<typeof personalTokensResponseSchema>;
