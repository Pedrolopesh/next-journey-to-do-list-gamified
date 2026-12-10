import { z } from 'zod';

import { emailInputSchema, timezoneSchema } from './common';

export const VERIFICATION_CODE_LENGTH = 6;

/** Passwordless entry: asks for a code (always 202) and trades it for a session. */
export const emailStartRequestSchema = z.object({
  email: emailInputSchema,
  /** Used only when the email has no account yet (the code confirms it). */
  timezone: timezoneSchema.optional(),
  /** Version of the Terms shown on the welcome screen; stored on the new account. */
  termsVersion: z.string().min(1).max(32).optional(),
});
export type EmailStartRequest = z.infer<typeof emailStartRequestSchema>;

export const emailConfirmRequestSchema = z.object({
  email: emailInputSchema,
  code: z.string().regex(/^\d{6}$/),
});
export type EmailConfirmRequest = z.infer<typeof emailConfirmRequestSchema>;

export const refreshRequestSchema = z.object({ refreshToken: z.string().min(1) });
export type RefreshRequest = z.infer<typeof refreshRequestSchema>;

/** Social sign-in: the app gets the ID token from Google or Apple and only that reaches the API. */
export const socialLoginRequestSchema = z.object({
  idToken: z.string().min(1),
  timezone: timezoneSchema.optional(),
  /** Required only on the first sign-in (creates the account): acceptance of the Terms and the Policy. */
  termsVersion: z.string().min(1).optional(),
});
export type SocialLoginRequest = z.infer<typeof socialLoginRequestSchema>;

/** DELETE /me: proof that the requester owns the account (email code or a fresh ID token from the provider). */
export const deleteAccountRequestSchema = z.union([
  z.object({ emailCode: z.string().regex(/^\d{6}$/) }),
  z.object({ provider: z.enum(['google', 'apple']), idToken: z.string().min(1) }),
]);
export type DeleteAccountRequest = z.infer<typeof deleteAccountRequestSchema>;

export const authTokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  /** Validade do access token, em segundos. */
  expiresIn: z.number().int().positive(),
});
export type AuthTokens = z.infer<typeof authTokensSchema>;

export const userSummarySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: emailInputSchema,
  timezone: timezoneSchema,
});
export type UserSummary = z.infer<typeof userSummarySchema>;

/** Response of the code confirmation, the refresh and the social sign-in. */
export const authResponseSchema = z.object({
  tokens: authTokensSchema,
  user: userSummarySchema,
});
export type AuthResponse = z.infer<typeof authResponseSchema>;
