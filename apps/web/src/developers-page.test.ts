import { PERSONAL_TOKEN_SCOPES } from '@nextjourney/contracts';
import { describe, expect, it } from 'vitest';

import spec from '../../api/openapi/public.json';
import { API_URL_PLACEHOLDER, developersPage, type OpenApiSpec } from '../developers-page';

const page = developersPage(spec as OpenApiSpec);

describe('developer page', () => {
  it('lists every operation of the public specification with its scope', () => {
    let count = 0;
    for (const [path, methods] of Object.entries(spec.paths)) {
      for (const [method, operation] of Object.entries(
        methods as Record<string, { 'x-required-scopes': string[] }>,
      )) {
        count += 1;
        expect(page.body, `${method} ${path}`).toContain(
          `<code>${method.toUpperCase()} ${path}</code>`,
        );
        for (const scope of operation['x-required-scopes']) expect(page.body).toContain(scope);
      }
    }
    expect(count).toBeGreaterThan(15);
  });

  it('explains every scope, the limits, the error format and a read and a write example', () => {
    for (const scope of PERSONAL_TOKEN_SCOPES) expect(page.body, scope).toContain(scope);
    expect(page.body).toContain('60 chamadas por minuto');
    expect(page.body).toContain('INSUFFICIENT_SCOPE');
    expect(page.body).toContain('requestId');
    expect(page.body).toContain('curl -H');
    expect(page.body).toContain('curl -X POST');
    expect(page.body).toContain('aparece uma única vez');
  });

  it('never lists account, session, token or sign-in routes', () => {
    expect(page.body).not.toMatch(/<code>[A-Z]+ \/v1\/(auth|me\/sessions|me\/tokens)/);
    expect(page.body).not.toContain('<code>DELETE /v1/me</code>');
  });

  it('has no real token, no script and no request to the API', () => {
    expect(page.body).not.toMatch(/nj_pat_[0-9a-f-]{36}/);
    expect(page.body).not.toMatch(/<script|fetch\(|XMLHttpRequest/i);
    expect(page.body).toContain('SEU_TOKEN');
  });

  it('uses the configured API address, or a placeholder that is not an address', () => {
    expect(page.body).toContain(API_URL_PLACEHOLDER);
    const configured = developersPage(spec as OpenApiSpec, 'https://api.example.test/').body;
    expect(configured).toContain('https://api.example.test/v1/items');
    expect(configured).toContain('https://api.example.test/v1/openapi.json');
    expect(configured).not.toContain(API_URL_PLACEHOLDER);
  });

  it('escapes what comes from the specification', () => {
    const hostile = {
      paths: {
        '/v1/x': {
          get: { summary: '<img src=x onerror=alert(1)>', 'x-required-scopes': ['items:read'] },
        },
      },
    } as unknown as OpenApiSpec;
    expect(developersPage(hostile).body).not.toContain('<img');
  });
});
