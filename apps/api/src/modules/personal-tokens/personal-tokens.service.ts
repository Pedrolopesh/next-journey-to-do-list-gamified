import { createHash, randomBytes, randomUUID } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';
import {
  type CreatePersonalTokenRequest,
  type CreatePersonalTokenResponse,
  ERROR_CODES,
  MAX_ACTIVE_PERSONAL_TOKENS,
  PERSONAL_TOKEN_PREFIX,
  PERSONAL_TOKEN_SCOPES,
  type PersonalToken,
  type PersonalTokenScope,
} from '@nextjourney/contracts';

import { AppError } from '../../common/app-error.js';
import { Clock } from '../../common/clock.js';
import type { PersonalToken as PersonalTokenRow } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { SecurityEvents } from '../security/security-events.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const KNOWN_SCOPES: ReadonlySet<string> = new Set(PERSONAL_TOKEN_SCOPES);

export const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex');

/** The scopes stored with a token that the code still knows; a renamed or removed scope is dropped. */
export const knownScopes = (stored: readonly string[]): PersonalTokenScope[] =>
  stored.filter((scope): scope is PersonalTokenScope => KNOWN_SCOPES.has(scope));

function toPersonalToken(row: PersonalTokenRow): PersonalToken {
  return {
    id: row.id,
    name: row.name,
    prefix: row.prefix,
    scopes: knownScopes(row.scopes),
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
    lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
  };
}

/**
 * Personal API tokens of an account: creation (the only time the value is shown), listing and
 * revocation. Rules: docs/api/personal-access-tokens.md.
 */
@Injectable()
export class PersonalTokensService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(Clock) private readonly clock: Clock,
    @Inject(SecurityEvents) private readonly events: SecurityEvents,
  ) {}

  async create(
    userId: string,
    request: CreatePersonalTokenRequest,
  ): Promise<CreatePersonalTokenResponse> {
    const now = this.clock.now();
    const id = randomUUID();
    const secret = randomBytes(32).toString('base64url');
    const row = await this.prisma.$transaction(async (tx) => {
      // One creation at a time per account, so two parallel requests cannot pass the limit together.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`personal-tokens:${userId}`}))`;
      const active = await tx.personalToken.count({
        where: { userId, revokedAt: null, expiresAt: { gt: now } },
      });
      if (active >= MAX_ACTIVE_PERSONAL_TOKENS) {
        throw new AppError(
          409,
          ERROR_CODES.TOKEN_LIMIT_REACHED,
          `Limite de ${MAX_ACTIVE_PERSONAL_TOKENS} tokens ativos atingido`,
        );
      }
      return tx.personalToken.create({
        data: {
          id,
          userId,
          name: request.name,
          // First characters of the id: a hint to tell tokens apart, not part of the secret.
          prefix: id.slice(0, 8),
          tokenHash: sha256(secret),
          scopes: request.scopes,
          expiresAt: new Date(now.getTime() + request.expiresInDays * DAY_MS),
        },
      });
    });
    this.events.record('personal_token_created', { userId });
    return {
      token: `${PERSONAL_TOKEN_PREFIX}${id}.${secret}`,
      personalToken: toPersonalToken(row),
    };
  }

  /** Tokens that were not revoked, newest first. An expired token stays listed until revoked. */
  async list(userId: string): Promise<PersonalToken[]> {
    const rows = await this.prisma.personalToken.findMany({
      where: { userId, revokedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toPersonalToken);
  }

  /** Revokes a token of the account itself, effective on the next request. Safe to repeat. */
  async revoke(userId: string, id: string): Promise<void> {
    const result = await this.prisma.personalToken.updateMany({
      where: { id, userId, revokedAt: null },
      data: { revokedAt: this.clock.now() },
    });
    if (result.count > 0) {
      this.events.record('personal_token_revoked', { userId });
      return;
    }
    // Already revoked (repeated tap, lost response) is still a success; it is a 404 only when the
    // token is not from this account.
    const own = await this.prisma.personalToken.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!own) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Token não encontrado');
  }
}
