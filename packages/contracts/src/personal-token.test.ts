import { describe, expect, it } from 'vitest';

import {
  createPersonalTokenRequestSchema,
  createPersonalTokenResponseSchema,
  ERROR_CODES,
  PERSONAL_TOKEN_PREFIX,
  personalTokenSchema,
} from './index';

const id = '3f1f4c2e-5a7b-4f3e-9c1d-2b8a6d4e7f10';

describe('personal tokens', () => {
  it('creation needs a name and at least one known scope; expiry defaults to 90 days', () => {
    const parsed = createPersonalTokenRequestSchema.parse({
      name: ' Dashboard ',
      scopes: ['items:read'],
    });
    expect(parsed).toEqual({ name: 'Dashboard', scopes: ['items:read'], expiresInDays: 90 });
    expect(
      createPersonalTokenRequestSchema.safeParse({ name: '', scopes: ['items:read'] }).success,
    ).toBe(false);
    expect(createPersonalTokenRequestSchema.safeParse({ name: 'a', scopes: [] }).success).toBe(
      false,
    );
    expect(
      createPersonalTokenRequestSchema.safeParse({ name: 'a', scopes: ['admin:all'] }).success,
    ).toBe(false);
  });

  it('repeated scopes are refused', () => {
    expect(
      createPersonalTokenRequestSchema.safeParse({
        name: 'a',
        scopes: ['items:read', 'items:read'],
      }).success,
    ).toBe(false);
  });

  it('only 30, 90 and 365 days are valid: a token that never expires does not exist', () => {
    for (const days of [30, 90, 365]) {
      expect(
        createPersonalTokenRequestSchema.safeParse({
          name: 'a',
          scopes: ['items:read'],
          expiresInDays: days,
        }).success,
      ).toBe(true);
    }
    for (const days of [0, 1, 366, 3650, null]) {
      expect(
        createPersonalTokenRequestSchema.safeParse({
          name: 'a',
          scopes: ['items:read'],
          expiresInDays: days,
        }).success,
      ).toBe(false);
    }
  });

  it('a listed token carries no secret and no hash', () => {
    const listed = personalTokenSchema.parse({
      id,
      name: 'Dashboard',
      prefix: 'ab12cd34',
      scopes: ['items:read'],
      createdAt: '2026-12-27T12:00:00.000Z',
      expiresAt: '2027-03-27T12:00:00.000Z',
      lastUsedAt: null,
      tokenHash: 'must-not-pass', // scan-allow: fake test data
      token: 'must-not-pass', // scan-allow: fake test data
    });
    expect(Object.keys(listed).sort()).toEqual(
      ['createdAt', 'expiresAt', 'id', 'lastUsedAt', 'name', 'prefix', 'scopes'].sort(),
    );
  });

  it('the creation response carries the full value, which starts with the recognizable prefix', () => {
    const personalToken = {
      id,
      name: 'Dashboard',
      prefix: 'ab12cd34',
      scopes: ['items:read'],
      createdAt: '2026-12-27T12:00:00.000Z',
      expiresAt: '2027-03-27T12:00:00.000Z',
      lastUsedAt: null,
    };
    expect(
      createPersonalTokenResponseSchema.safeParse({
        token: `${PERSONAL_TOKEN_PREFIX}ab12cd34.${'a'.repeat(43)}`,
        personalToken,
      }).success,
    ).toBe(true);
    expect(
      createPersonalTokenResponseSchema.safeParse({ token: 'x.y', personalToken }).success,
    ).toBe(false);
    expect(
      createPersonalTokenResponseSchema.safeParse({ token: PERSONAL_TOKEN_PREFIX, personalToken })
        .success,
    ).toBe(false);
  });

  it('has error codes for a missing scope and for the token limit', () => {
    expect(ERROR_CODES.INSUFFICIENT_SCOPE).toBe('INSUFFICIENT_SCOPE');
    expect(ERROR_CODES.TOKEN_LIMIT_REACHED).toBe('TOKEN_LIMIT_REACHED');
  });
});
