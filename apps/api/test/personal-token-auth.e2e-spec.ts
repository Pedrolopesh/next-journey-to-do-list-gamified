import { randomUUID } from 'node:crypto';

import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants.js';
import { DiscoveryService, ModulesContainer, Reflector } from '@nestjs/core';
import {
  type AuthResponse,
  type CreatePersonalTokenResponse,
  PERSONAL_TOKEN_SCOPES,
  type PersonalTokenScope,
} from '@nextjourney/contracts';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { IS_PUBLIC_KEY } from '../src/common/public.decorator.js';
import { SCOPES_KEY } from '../src/common/scopes.decorator.js';
import { SecurityEvents } from '../src/modules/security/security-events.service.js';
import {
  bearer,
  createItem,
  createTestApp,
  NOON_09,
  registerUser,
  requestCode,
  type TestContext,
} from './helpers.js';

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';
const METHOD_BY_CODE: Record<number, Method> = {
  0: 'get',
  1: 'post',
  2: 'put',
  3: 'delete',
  4: 'patch',
};

/** The routes a personal token may reach, with the scopes they need. Nothing else is released. */
const RELEASED: Record<string, PersonalTokenScope[]> = {
  'GET /v1/items': ['items:read'],
  'GET /v1/items/history': ['progress:read'],
  'POST /v1/items': ['items:write'],
  'PUT /v1/items/order': ['items:write'],
  'PATCH /v1/items/:id': ['items:write'],
  'DELETE /v1/items/:id': ['items:write'],
  'POST /v1/items/:id/checks': ['items:write'],
  'DELETE /v1/items/:id/checks/:checkId': ['items:write'],
  'GET /v1/categories': ['categories:read'],
  'POST /v1/categories': ['categories:write'],
  'PUT /v1/categories/order': ['categories:write'],
  'PATCH /v1/categories/:id': ['categories:write'],
  'DELETE /v1/categories/:id': ['categories:write'],
  'GET /v1/home': ['progress:read'],
  'GET /v1/achievements': ['progress:read'],
  'GET /v1/stories': ['progress:read'],
  'GET /v1/me/story/timeline': ['progress:read'],
  'GET /v1/stories/:slug/timeline': ['progress:read'],
};

describe('personal API tokens: authentication', () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.app.close();
  });

  const mint = async (
    auth: AuthResponse,
    scopes: PersonalTokenScope[],
    expiresInDays = 90,
  ): Promise<CreatePersonalTokenResponse> =>
    (
      await ctx
        .http()
        .post('/v1/me/tokens')
        .set('authorization', bearer(auth))
        .send({ name: 'Test', scopes, expiresInDays })
        .expect(201)
    ).body as CreatePersonalTokenResponse;
  const asToken = (token: string) => `Bearer ${token}`;
  const advance = (ms: number) =>
    ctx.clock.set(new Date(ctx.clock.now().getTime() + ms).toISOString());

  it('a token with the right scope reads and writes the released areas, as its owner', async () => {
    const auth = await registerUser(ctx);
    const { token } = await mint(auth, ['items:read', 'items:write', 'categories:read']);

    const created = await ctx
      .http()
      .post('/v1/items')
      .set('authorization', asToken(token))
      .send({
        categoryId: (
          await ctx.http().get('/v1/categories').set('authorization', asToken(token)).expect(200)
        ).body[0].id,
        title: 'From a script',
        type: 'todo',
        difficulty: 'easy',
      })
      .expect(201);
    const list = await ctx.http().get('/v1/items').set('authorization', asToken(token)).expect(200);
    expect(list.body.map((item: { id: string }) => item.id)).toContain(created.body.id);
    // It is the owner's data, not anybody else's
    const stranger = await registerUser(ctx);
    const theirs = await ctx.http().get('/v1/items').set('authorization', bearer(stranger));
    expect(theirs.body).toEqual([]);
  });

  it('a missing scope is 403 INSUFFICIENT_SCOPE, and the same token passes where it has the scope', async () => {
    const auth = await registerUser(ctx);
    const { token } = await mint(auth, ['items:read']);
    const write = await ctx
      .http()
      .post('/v1/items')
      .set('authorization', asToken(token))
      .send({ title: 'x' })
      .expect(403);
    expect(write.body.code).toBe('INSUFFICIENT_SCOPE');
    await ctx.http().get('/v1/categories').set('authorization', asToken(token)).expect(403);
    await ctx.http().get('/v1/items').set('authorization', asToken(token)).expect(200);
  });

  it('each released route answers the scope it declares: allowed with it, 403 without it', async () => {
    const auth = await registerUser(ctx);
    const item = await createItem(ctx, auth, { type: 'todo' });
    const category = (
      await ctx.http().get('/v1/categories').set('authorization', bearer(auth)).expect(200)
    ).body[0];
    const fill = (path: string) =>
      path
        .replace('/items/:id/checks/:checkId', `/items/${item.id}/checks/${randomUUID()}`)
        .replace('/items/:id/checks', `/items/${item.id}/checks`)
        .replace('/items/:id', `/items/${item.id}`)
        .replace('/categories/:id', `/categories/${category.id}`)
        .replace(':slug', 'rpg');
    const tokens = new Map<PersonalTokenScope, string>();
    for (const scope of PERSONAL_TOKEN_SCOPES) tokens.set(scope, (await mint(auth, [scope])).token);

    for (const [route, scopes] of Object.entries(RELEASED)) {
      const [verb = '', path = ''] = route.split(' ');
      const method = verb.toLowerCase() as Method;
      const other = PERSONAL_TOKEN_SCOPES.find((scope) => !scopes.includes(scope)) ?? scopes[0];
      const denied = await ctx
        .http()
        [method](fill(path))
        .set('authorization', asToken(tokens.get(other as PersonalTokenScope) ?? ''))
        .send({});
      expect(denied.status, `${route} with ${other}`).toBe(403);

      const allowed = await ctx
        .http()
        [method](fill(path))
        .set('authorization', asToken(tokens.get(scopes[0] as PersonalTokenScope) ?? ''))
        .send({});
      // Past the guard: the route runs (validation or a real answer), never 401 or 403
      expect([401, 403], `${route} with ${scopes[0]}`).not.toContain(allowed.status);
    }
  });

  it('walks every route: only the released ones accept a token, even a token holding every scope', async () => {
    const auth = await registerUser(ctx);
    const { token } = await mint(auth, [...PERSONAL_TOKEN_SCOPES]);
    const discovery = new DiscoveryService(ctx.app.get(ModulesContainer));
    const reflector = ctx.app.get(Reflector);
    const found: { key: string; path: string; method: Method; declared: unknown }[] = [];
    for (const wrapper of discovery.getControllers()) {
      const instance = wrapper.instance as object | undefined;
      if (!instance) continue;
      const prototype = Object.getPrototypeOf(instance) as Record<string, unknown>;
      const base = Reflect.getMetadata(PATH_METADATA, wrapper.metatype as object) as string;
      for (const name of Object.getOwnPropertyNames(prototype)) {
        const handler = prototype[name];
        if (typeof handler !== 'function' || name === 'constructor') continue;
        const code = Reflect.getMetadata(METHOD_METADATA, handler) as number | undefined;
        if (code === undefined) continue;
        const sub = (Reflect.getMetadata(PATH_METADATA, handler) as string) ?? '';
        const publicRoute = reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, [
          handler as () => void,
          wrapper.metatype as () => void,
        ]);
        if (publicRoute) continue;
        const path = `/v1/${[base === '/' ? '' : base, sub === '/' ? '' : sub]
          .filter(Boolean)
          .join('/')}`.replace(/\/+/g, '/');
        const method = METHOD_BY_CODE[code] as Method;
        found.push({
          key: `${method.toUpperCase()} ${path}`,
          path,
          method,
          declared: reflector.get(SCOPES_KEY, handler as () => void),
        });
      }
    }
    expect(found.length).toBeGreaterThan(20);

    // The scopes declared in code are exactly the released list, no more
    const declared = Object.fromEntries(
      found.filter((route) => route.declared !== undefined).map((r) => [r.key, r.declared]),
    );
    expect(declared).toEqual(RELEASED);

    // Every other route refuses the token
    for (const route of found.filter((r) => r.declared === undefined)) {
      const response = await ctx
        .http()
        [route.method](route.path.replace(/:[a-zA-Z]+/g, randomUUID()))
        .set('authorization', asToken(token))
        .send({});
      expect(response.status, route.key).toBe(403);
    }
    // Account, sessions, tokens and authentication are among them
    const refused = found.filter((r) => r.declared === undefined).map((r) => r.key);
    expect(refused).toEqual(
      expect.arrayContaining([
        'GET /v1/me',
        'DELETE /v1/me',
        'GET /v1/me/export',
        'GET /v1/me/sessions',
        'POST /v1/me/tokens',
        'GET /v1/me/tokens',
        'DELETE /v1/me/tokens/:id',
      ]),
    );
  });

  it('a token cannot create, list or revoke tokens', async () => {
    const auth = await registerUser(ctx);
    const { token, personalToken } = await mint(auth, [...PERSONAL_TOKEN_SCOPES]);
    const body = { name: 'Escalate', scopes: ['items:read'] };
    await ctx
      .http()
      .post('/v1/me/tokens')
      .set('authorization', asToken(token))
      .send(body)
      .expect(403);
    await ctx.http().get('/v1/me/tokens').set('authorization', asToken(token)).expect(403);
    await ctx
      .http()
      .delete(`/v1/me/tokens/${personalToken.id}`)
      .set('authorization', asToken(token))
      .expect(403);
  });

  it('wrong, malformed, expired, revoked and deleted-account tokens are all 401', async () => {
    const auth = await registerUser(ctx);
    const { token, personalToken } = await mint(auth, ['items:read'], 30);
    const [head = '', secret = ''] = token.split('.');
    const get = (value: string) => ctx.http().get('/v1/items').set('authorization', asToken(value));

    for (const bad of [
      `${head}.${'A'.repeat(secret.length)}`,
      `nj_pat_${randomUUID()}.${secret}`,
      'nj_pat_',
      'nj_pat_x.y',
      `${head}`,
      `${token}extra.part`,
    ]) {
      const response = await get(bad).expect(401);
      expect(response.body.code).toBe('UNAUTHORIZED');
    }

    // Expired: 31 days later
    await get(token).expect(200);
    advance(31 * 24 * 60 * 60 * 1000);
    await get(token).expect(401);
    ctx.clock.set(NOON_09);

    // Revoked
    const second = await mint(auth, ['items:read']);
    await get(second.token).expect(200);
    await ctx
      .http()
      .delete(`/v1/me/tokens/${second.personalToken.id}`)
      .set('authorization', bearer(auth))
      .expect(204);
    await get(second.token).expect(401);
    expect(personalToken.id).not.toBe(second.personalToken.id);

    // The account is deleted
    const owner = await registerUser(ctx);
    const doomed = await mint(owner, ['items:read']);
    await get(doomed.token).expect(200);
    const emailCode = await requestCode(ctx, owner.user.email);
    await ctx
      .http()
      .delete('/v1/me')
      .set('authorization', bearer(owner))
      .send({ emailCode })
      .expect(204);
    await get(doomed.token).expect(401);
  });

  it('the app session keeps working and a token is not accepted as a session or the other way round', async () => {
    const auth = await registerUser(ctx);
    await ctx.http().get('/v1/me').set('authorization', bearer(auth)).expect(200);
    await ctx.http().get('/v1/items').set('authorization', bearer(auth)).expect(200);
    await ctx
      .http()
      .get('/v1/items')
      .set('authorization', 'Bearer nj_pat_' + 'a'.repeat(40))
      .expect(401);
  });

  it('allows 60 requests per minute per token and then 429; another token is not affected', async () => {
    ctx.clock.set(NOON_09);
    const auth = await registerUser(ctx);
    const first = await mint(auth, ['items:read']);
    const second = await mint(auth, ['items:read']);
    const get = (token: string) => ctx.http().get('/v1/items').set('authorization', asToken(token));

    for (let i = 0; i < 60; i += 1) await get(first.token).expect(200);
    const limited = await get(first.token).expect(429);
    expect(limited.body.code).toBe('RATE_LIMITED');
    await get(second.token).expect(200);
    await ctx.http().get('/v1/items').set('authorization', bearer(auth)).expect(200);

    advance(61_000);
    await get(first.token).expect(200);
  });

  it('records the last use at most once per minute', async () => {
    ctx.clock.set(NOON_09);
    const auth = await registerUser(ctx);
    const { token, personalToken } = await mint(auth, ['items:read']);
    const lastUsed = async () =>
      (await ctx.prisma.personalToken.findUniqueOrThrow({ where: { id: personalToken.id } }))
        .lastUsedAt;
    const get = () => ctx.http().get('/v1/items').set('authorization', asToken(token)).expect(200);

    expect(await lastUsed()).toBeNull();
    await get();
    const firstUse = await lastUsed();
    expect(firstUse?.toISOString()).toBe(NOON_09.replace('Z', '.000Z'));
    advance(30_000);
    await get();
    expect(await lastUsed()).toEqual(firstUse);
    advance(31_000);
    await get();
    expect((await lastUsed())?.getTime()).toBe(firstUse!.getTime() + 61_000);
  });

  it('a refused scope is recorded as a security event and never echoes the secret', async () => {
    const events = ctx.app.get(SecurityEvents);
    const record = vi.spyOn(events, 'record');
    const auth = await registerUser(ctx);
    const { token } = await mint(auth, ['items:read']);
    const response = await ctx
      .http()
      .get('/v1/categories')
      .set('authorization', asToken(token))
      .expect(403);
    expect(record).toHaveBeenCalledWith('personal_token_scope_refused', { userId: auth.user.id });
    expect(JSON.stringify([response.body, record.mock.calls])).not.toContain(
      token.split('.')[1] ?? 'x',
    );
    record.mockRestore();
  });
});
