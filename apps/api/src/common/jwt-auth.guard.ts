import { timingSafeEqual } from 'node:crypto';

import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  ERROR_CODES,
  PERSONAL_TOKEN_PREFIX,
  PERSONAL_TOKEN_RATE_LIMIT_PER_MINUTE,
  type PersonalTokenScope,
} from '@nextjourney/contracts';
import type { Request } from 'express';

import { RateLimitService } from '../modules/auth/rate-limit.service.js';
import { TokensService } from '../modules/auth/tokens.service.js';
import { knownScopes, sha256 } from '../modules/personal-tokens/personal-tokens.service.js';
import { SecurityEvents } from '../modules/security/security-events.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AppError } from './app-error.js';
import { Clock } from './clock.js';
import { IS_PUBLIC_KEY } from './public.decorator.js';
import { SCOPES_KEY } from './scopes.decorator.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const TOKEN_FORMAT = /^nj_pat_([0-9a-f-]{36})\.([A-Za-z0-9_-]{16,128})$/;
const MINUTE_MS = 60_000;

/** `tokenId` and `scopes` are set only when the request was authenticated by a personal token. */
export type AuthenticatedRequest = Request & {
  user: { id: string; sessionId?: string; tokenId?: string; scopes?: PersonalTokenScope[] };
};

/**
 * Global guard: validates the access JWT and that the account and session still exist. Rules:
 * docs/api/operations-and-security.md.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(TokensService) private readonly tokens: TokensService,
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(RateLimitService) private readonly rateLimit: RateLimitService,
    @Inject(SecurityEvents) private readonly events: SecurityEvents,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined;
    if (!token) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Não autenticado');
    if (token.startsWith(PERSONAL_TOKEN_PREFIX)) {
      await this.authenticatePersonalToken(token, context, request);
      return true;
    }

    let userId: string;
    let sessionId: string | undefined;
    try {
      const verified = await this.tokens.verifyAccessToken(token);
      // The id is a UUID: anything else never reaches the database (which would reject it with a
      // 500).
      if (!UUID.test(verified.userId)) throw new Error('sub inválido');
      userId = verified.userId;
      // The session id is also a UUID (and goes into the query below).
      if (verified.sessionId !== undefined && !UUID.test(verified.sessionId)) {
        throw new Error('sid inválido');
      }
      sessionId = verified.sessionId;
    } catch {
      throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Não autenticado');
    }

    // A database error here must not become a 401: a temporary failure would sign the app out.
    const user = await this.prisma.user.findFirst({
      // With `sid`, the session must still be active, so ending a device drops the token at once.
      // Rules: docs/api/operations-and-security.md.
      where: {
        id: userId,
        deletedAt: null,
        ...(sessionId ? { refreshTokens: { some: { familyId: sessionId, revokedAt: null } } } : {}),
      },
      select: { id: true },
    });
    if (!user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Não autenticado');
    request.user = { id: user.id, ...(sessionId ? { sessionId } : {}) };
    return true;
  }

  /**
   * Personal API token: found by id, secret compared by hash in constant time. Every failure is
   * the same 401. A token only reaches routes that declare its scopes (deny by default).
   */
  private async authenticatePersonalToken(
    token: string,
    context: ExecutionContext,
    request: AuthenticatedRequest,
  ): Promise<void> {
    const unauthenticated = () => new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Não autenticado');
    const match = TOKEN_FORMAT.exec(token);
    if (!match || !UUID.test(match[1] ?? '')) throw unauthenticated();
    const [, id = '', secret = ''] = match;

    const now = this.clock.now();
    const row = await this.prisma.personalToken.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        tokenHash: true,
        scopes: true,
        expiresAt: true,
        revokedAt: true,
      },
    });
    // The hash is always compared (against a dummy when the id is unknown) before any other check.
    const expected = Buffer.from(row?.tokenHash ?? sha256(''), 'hex');
    const received = Buffer.from(sha256(secret), 'hex');
    const sameSecret = expected.length === received.length && timingSafeEqual(expected, received);
    if (!row || !sameSecret || row.revokedAt !== null || row.expiresAt <= now) {
      throw unauthenticated();
    }
    const owner = await this.prisma.user.findFirst({
      where: { id: row.userId, deletedAt: null },
      select: { id: true },
    });
    if (!owner) throw unauthenticated();

    await this.rateLimit.hit('personal-token', row.id, {
      limit: PERSONAL_TOKEN_RATE_LIMIT_PER_MINUTE,
      windowMs: MINUTE_MS,
    });

    // At most one write per token per minute: the condition keeps the common case a no-op.
    await this.prisma.personalToken.updateMany({
      where: {
        id: row.id,
        OR: [{ lastUsedAt: null }, { lastUsedAt: { lt: new Date(now.getTime() - MINUTE_MS) } }],
      },
      data: { lastUsedAt: now },
    });
    const required = this.reflector.getAllAndOverride<PersonalTokenScope[] | undefined>(
      SCOPES_KEY,
      [context.getHandler(), context.getClass()],
    );
    const granted = knownScopes(row.scopes);
    if (!required || required.length === 0 || !required.every((scope) => granted.includes(scope))) {
      this.events.record('personal_token_scope_refused', { userId: row.userId });
      throw new AppError(403, ERROR_CODES.INSUFFICIENT_SCOPE, 'Token sem permissão para esta rota');
    }

    request.user = { id: row.userId, tokenId: row.id, scopes: granted };
  }
}
