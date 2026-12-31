import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiExtension } from '@nestjs/swagger';
import type { PersonalTokenScope } from '@nextjourney/contracts';

export const SCOPES_KEY = 'personalTokenScopes';
/** Marks the operations of the public specification with the scopes they need. */
export const SCOPES_EXTENSION = 'x-required-scopes';

/**
 * Releases a route to personal API tokens that hold ALL the listed scopes. A route without this
 * decorator refuses every personal token (403), so a new route is closed to tokens by default.
 * It also marks the route for the public OpenAPI specification. Rules:
 * docs/api/personal-access-tokens.md.
 */
export const Scopes = (...scopes: PersonalTokenScope[]): MethodDecorator & ClassDecorator =>
  applyDecorators(SetMetadata(SCOPES_KEY, scopes), ApiExtension(SCOPES_EXTENSION, scopes));
