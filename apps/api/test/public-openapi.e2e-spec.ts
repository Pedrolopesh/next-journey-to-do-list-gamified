import { readFileSync, writeFileSync } from 'node:fs';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createTestApp, type TestContext } from './helpers.js';
import { RELEASED } from './released-routes.js';

const SNAPSHOT = new URL('../openapi/public.json', import.meta.url);

describe('public OpenAPI specification', () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.app.close();
  });

  const fetchSpec = async () => (await ctx.http().get('/v1/openapi.json').expect(200)).body;

  it('is public, read-only and lists only the routes released to tokens', async () => {
    const spec = await fetchSpec();
    const documented: Record<string, string[]> = {};
    for (const [path, methods] of Object.entries(
      spec.paths as Record<string, Record<string, Record<string, string[]>>>,
    )) {
      for (const [method, operation] of Object.entries(methods)) {
        const route = `${method.toUpperCase()} ${path.replace(/\{(\w+)\}/g, ':$1')}`;
        documented[route] = operation['x-required-scopes'] ?? [];
      }
    }
    // The documented routes and scopes are exactly the ones the code releases to tokens
    expect(documented).toEqual(RELEASED);
    // The interactive interface does not exist in this setup (production)
    await ctx.http().get('/docs').expect(404);
    // POST is not an accepted way to change the document
    await ctx.http().post('/v1/openapi.json').send({}).expect(404);
  });

  it('documents the scope, the body, the answer and the errors of each operation', async () => {
    const spec = await fetchSpec();
    const create = spec.paths['/v1/items'].post;
    expect(create['x-required-scopes']).toEqual(['items:write']);
    expect(create.security).toEqual([{ 'personal-token': ['items:write'] }]);
    expect(create.requestBody.content['application/json'].schema).toBeTruthy();
    expect(create.responses['201'].content['application/json'].schema).toBeTruthy();
    for (const code of ['401', '403', '429']) expect(create.responses[code]).toBeTruthy();
    expect(spec.paths['/v1/items/{id}'].delete.responses['204']).toBeTruthy();
    const query = spec.paths['/v1/items'].get.parameters as { name: string; schema: object }[];
    expect(query.find((p) => p.name === 'type')?.schema).toMatchObject({ enum: expect.any(Array) });
    expect(spec.components.securitySchemes['personal-token']).toMatchObject({ scheme: 'bearer' });
  });

  it('matches the committed snapshot the website reads, so the reference follows the code', async () => {
    const spec = await fetchSpec();
    const current = `${JSON.stringify(spec, null, 2)}\n`;
    if (process.env.UPDATE_OPENAPI === '1') writeFileSync(SNAPSHOT, current);
    expect(
      current,
      'apps/api/openapi/public.json is stale: run UPDATE_OPENAPI=1 pnpm --filter @nextjourney/api test:e2e -- public-openapi',
    ).toBe(readFileSync(SNAPSHOT, 'utf8'));
  });
});
