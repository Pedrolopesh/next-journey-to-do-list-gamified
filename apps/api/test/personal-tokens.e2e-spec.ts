import { createHash } from 'node:crypto';

import type {
  AuthResponse,
  CreatePersonalTokenResponse,
  PersonalToken,
} from '@nextjourney/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { bearer, createTestApp, registerUser, requestCode, type TestContext } from './helpers.js';

describe('personal API tokens: management', () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.app.close();
  });

  const create = (
    auth: AuthResponse,
    body: object = { name: 'Dashboard', scopes: ['items:read'] },
  ) => ctx.http().post('/v1/me/tokens').set('authorization', bearer(auth)).send(body);
  const list = async (auth: AuthResponse): Promise<PersonalToken[]> =>
    (await ctx.http().get('/v1/me/tokens').set('authorization', bearer(auth)).expect(200)).body
      .tokens as PersonalToken[];

  it('creates a token: the full value comes once, with the prefix, and the database keeps only the hash', async () => {
    const auth = await registerUser(ctx);
    const response = await create(auth).expect(201);
    const body = response.body as CreatePersonalTokenResponse;

    expect(body.token).toMatch(/^nj_pat_[0-9a-f-]{36}\.[A-Za-z0-9_-]{43}$/);
    expect(body.personalToken).toMatchObject({
      name: 'Dashboard',
      scopes: ['items:read'],
      lastUsedAt: null,
    });
    expect(body.personalToken.prefix).toBe(body.personalToken.id.slice(0, 8));

    const secret = body.token.split('.')[1] ?? '';
    const row = await ctx.prisma.personalToken.findUniqueOrThrow({
      where: { id: body.personalToken.id },
    });
    expect(row.tokenHash).toBe(createHash('sha256').update(secret).digest('hex'));
    expect(JSON.stringify(row)).not.toContain(secret);
    expect(row.userId).toBe(auth.user.id);
  });

  it('expiry defaults to 90 days and follows the chosen period', async () => {
    const auth = await registerUser(ctx);
    const day = 24 * 60 * 60 * 1000;
    const now = ctx.clock.now().getTime();
    const byDefault = (await create(auth).expect(201)).body as CreatePersonalTokenResponse;
    expect(Date.parse(byDefault.personalToken.expiresAt) - now).toBe(90 * day);
    const year = (
      await create(auth, { name: 'Year', scopes: ['items:read'], expiresInDays: 365 }).expect(201)
    ).body as CreatePersonalTokenResponse;
    expect(Date.parse(year.personalToken.expiresAt) - now).toBe(365 * day);
  });

  it('refuses an empty name, no scope, an unknown scope, repeated scopes and a token that never expires', async () => {
    const auth = await registerUser(ctx);
    for (const body of [
      { name: '', scopes: ['items:read'] },
      { name: 'a', scopes: [] },
      { name: 'a', scopes: ['admin:all'] },
      { name: 'a', scopes: ['items:read', 'items:read'] },
      { name: 'a', scopes: ['items:read'], expiresInDays: 0 },
      { name: 'a', scopes: ['items:read'], expiresInDays: 3650 },
    ]) {
      await create(auth, body).expect(400);
    }
    expect(await list(auth)).toEqual([]);
  });

  it('lists only the own tokens, newest first, with no secret and no hash', async () => {
    const owner = await registerUser(ctx);
    const other = await registerUser(ctx);
    await create(owner, { name: 'First', scopes: ['items:read'] }).expect(201);
    ctx.clock.set(new Date(ctx.clock.now().getTime() + 60_000).toISOString());
    await create(owner, { name: 'Second', scopes: ['progress:read'] }).expect(201);
    await create(other, { name: 'Not yours', scopes: ['items:read'] }).expect(201);

    const tokens = await list(owner);
    expect(tokens.map((token) => token.name)).toEqual(['Second', 'First']);
    expect(JSON.stringify(tokens)).not.toMatch(/tokenHash|nj_pat_|secret/i);
    expect(Object.keys(tokens[0] ?? {}).sort()).toEqual(
      ['createdAt', 'expiresAt', 'id', 'lastUsedAt', 'name', 'prefix', 'scopes'].sort(),
    );
  });

  it('holds at most 10 active tokens; a revoked one frees a place; parallel requests cannot pass the limit', async () => {
    const auth = await registerUser(ctx);
    const results = await Promise.all(
      Array.from({ length: 14 }, (_, index) =>
        create(auth, { name: `t${index}`, scopes: ['items:read'] }),
      ),
    );
    const statuses = results.map((result) => result.status);
    expect(statuses.filter((status) => status === 201)).toHaveLength(10);
    const refused = results.find((result) => result.status === 409);
    expect(refused?.body.code).toBe('TOKEN_LIMIT_REACHED');

    const [first] = await list(auth);
    await ctx
      .http()
      .delete(`/v1/me/tokens/${first?.id}`)
      .set('authorization', bearer(auth))
      .expect(204);
    await create(auth).expect(201);
  });

  it('revokes a token of the account, safe to repeat; another account gets 404', async () => {
    const owner = await registerUser(ctx);
    const stranger = await registerUser(ctx);
    const made = (await create(owner).expect(201)).body as CreatePersonalTokenResponse;
    const id = made.personalToken.id;
    const del = (auth: AuthResponse) =>
      ctx.http().delete(`/v1/me/tokens/${id}`).set('authorization', bearer(auth));

    const denied = await del(stranger).expect(404);
    expect(denied.body.code).toBe('NOT_FOUND');
    expect(await list(owner)).toHaveLength(1);

    await del(owner).expect(204);
    await del(owner).expect(204);
    expect(await list(owner)).toEqual([]);
    await ctx
      .http()
      .delete('/v1/me/tokens/not-an-id')
      .set('authorization', bearer(owner))
      .expect(400);
  });

  it('the management routes need a signed-in session', async () => {
    await ctx.http().get('/v1/me/tokens').expect(401);
    await ctx
      .http()
      .post('/v1/me/tokens')
      .send({ name: 'a', scopes: ['items:read'] })
      .expect(401);
  });

  it('deleting the account removes the tokens, and the export lists them without secrets', async () => {
    const auth = await registerUser(ctx);
    const made = (await create(auth).expect(201)).body as CreatePersonalTokenResponse;
    const exported = (
      await ctx.http().get('/v1/me/export').set('authorization', bearer(auth)).expect(200)
    ).body as { personalTokens: Record<string, unknown>[] };
    expect(exported.personalTokens).toHaveLength(1);
    expect(exported.personalTokens[0]).toMatchObject({
      id: made.personalToken.id,
      revokedAt: null,
    });
    expect(JSON.stringify(exported)).not.toMatch(/nj_pat_|tokenHash/);

    const emailCode = await requestCode(ctx, auth.user.email);
    await ctx
      .http()
      .delete('/v1/me')
      .set('authorization', bearer(auth))
      .send({ emailCode })
      .expect(204);
    expect(await ctx.prisma.personalToken.count({ where: { userId: auth.user.id } })).toBe(0);
  });
});
