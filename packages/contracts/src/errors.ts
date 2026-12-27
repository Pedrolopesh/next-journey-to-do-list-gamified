import { z } from 'zod';

/** Business-rule error codes returned by the API. */
export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  RATE_LIMITED: 'RATE_LIMITED',
  /** Unchecking from another day is not allowed. */
  UNDO_NOT_ALLOWED: 'UNDO_NOT_ALLOWED',
  /** The check closed the chapter (or the chapter is already closed): it is final. */
  CHECK_LOCKED: 'CHECK_LOCKED',
  /** Sign-in with the right password, but the sign-up email has not been confirmed yet. */
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  /** Email confirmation code that is wrong, expired or already used. */
  INVALID_VERIFICATION_CODE: 'INVALID_VERIFICATION_CODE',
  /** Wrong password or confirmation ID token when deleting the account. 403 (never 401: the session stays valid). */
  REAUTH_FAILED: 'REAUTH_FAILED',
  /** The provider (Google/Apple) did not verify the email of the social sign-in. */
  EMAIL_NOT_VERIFIED_BY_PROVIDER: 'EMAIL_NOT_VERIFIED_BY_PROVIDER',
  /** The personal token does not hold the scope the route needs. */
  INSUFFICIENT_SCOPE: 'INSUFFICIENT_SCOPE',
  /** The account already holds the maximum of active personal tokens. */
  TOKEN_LIMIT_REACHED: 'TOKEN_LIMIT_REACHED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export const errorCodeSchema = z.enum(Object.values(ERROR_CODES) as [string, ...string[]]);
export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

/** Standard API error shape: { code, message, requestId }. It never includes sensitive data. */
export const apiErrorSchema = z.object({
  code: z.string().min(1),
  message: z.string(),
  requestId: z.string().optional(),
  details: z.record(z.string(), z.unknown()).optional(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
