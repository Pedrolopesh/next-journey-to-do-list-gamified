import { SetMetadata } from '@nestjs/common';
import type { PersonalTokenScope } from '@nextjourney/contracts';

export const SCOPES_KEY = 'personalTokenScopes';

/**
 * Releases a route to personal API tokens that hold ALL the listed scopes. A route without this
 * decorator refuses every personal token (403), so a new route is closed to tokens by default.
 * Rules: docs/api/personal-access-tokens.md.
 */
export const Scopes = (...scopes: PersonalTokenScope[]): MethodDecorator & ClassDecorator =>
  SetMetadata(SCOPES_KEY, scopes);
