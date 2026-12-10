import { z } from 'zod';

import { isoDateTimeSchema } from './common';

/** An open session of the account (one device). The id is that of the refresh token family, never a token. */
export const sessionSchema = z.object({
  id: z.uuid(),
  deviceName: z.string(),
  createdAt: isoDateTimeSchema,
  lastUsedAt: isoDateTimeSchema,
  /** True for the session of the token used in the request. */
  current: z.boolean(),
});
export type Session = z.infer<typeof sessionSchema>;

/** GET /me/sessions */
export const sessionsResponseSchema = z.object({ sessions: z.array(sessionSchema) });
export type SessionsResponse = z.infer<typeof sessionsResponseSchema>;
