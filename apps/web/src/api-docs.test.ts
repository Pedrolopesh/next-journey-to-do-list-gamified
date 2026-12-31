// @vitest-environment jsdom
import { PERSONAL_TOKEN_SCOPES } from '@nextjourney/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';

import spec from '../../api/openapi/public.json';
import script from '../api-docs/docs-client.js?raw';
import { apiDocsPages } from '../api-docs/pages';
import {
  allRoutes,
  API_URL_PLACEHOLDER,
  curlExample,
  exampleOf,
  type OpenApiSpec,
  routeErrors,
  routeSlug,
} from '../api-docs/spec';

const publicSpec = spec as OpenApiSpec;
const pages = apiDocsPages(publicSpec, 'contact@example.test');
const routes = allRoutes(publicSpec);

describe('API documentation pages', () => {
  it('has the start, authentication, index, errors and specification pages and one page per route', () => {
    for (const path of [
      'developers',
      'developers/authentication',
      'developers/routes',
      'developers/errors',
      'developers/specification',
    ]) {
      expect(pages[path], path).toBeDefined();
    }
    expect(routes.length).toBeGreaterThan(15);
    for (const route of routes)
      expect(pages[`developers/routes/${route.slug}`], route.slug).toBeDefined();
    expect(new Set(routes.map((route) => route.slug)).size).toBe(routes.length);
  });

  it('lists every operation of the specification in the index with its scopes and page link', () => {
    const index = pages['developers/routes'] ?? '';
    for (const [path, methods] of Object.entries(publicSpec.paths)) {
      for (const [method, operation] of Object.entries(methods)) {
        expect(index, `${method} ${path}`).toContain(
          `href="/developers/routes/${routeSlug(method, path)}"`,
        );
        for (const scope of operation['x-required-scopes'] ?? []) expect(index).toContain(scope);
      }
    }
    expect(index).toContain(`Todas as rotas (${routes.length})`);
  });

  it('shows parameters, body, errors and examples on the route page', () => {
    const page = pages['developers/routes/post-items-id-checks'] ?? '';
    expect(page).toContain('/v1/items/{id}/checks');
    expect(page).toContain('items:write');
    expect(page).toContain('<code>checkId</code>');
    expect(page).toContain('curl -X POST https://ENDERECO-DA-API/v1/items/ID_DO_ITEM/checks');
    expect(page).toContain('&quot;expGained&quot;: 0');
    for (const status of ['400', '401', '403', '404', '429'])
      expect(page).toContain(`<code>${status}</code>`);
    const list = pages['developers/routes/get-items'] ?? '';
    expect(list).toContain('consulta');
    expect(list).not.toContain('<code>404</code>');
  });

  it('explains every scope, the limits and the real error format', () => {
    const auth = pages['developers/authentication'] ?? '';
    for (const scope of PERSONAL_TOKEN_SCOPES) expect(auth, scope).toContain(scope);
    expect(auth).toContain('60 chamadas por minuto');
    expect(auth).toContain('aparece uma única vez');
    const errors = pages['developers/errors'] ?? '';
    for (const code of [
      'VALIDATION_ERROR',
      'UNAUTHORIZED',
      'INSUFFICIENT_SCOPE',
      'NOT_FOUND',
      'RATE_LIMITED',
      'INTERNAL_ERROR',
    ]) {
      expect(errors, code).toContain(code);
    }
    expect(errors).toContain('requestId');
  });

  it('never lists account, session, token or sign-in routes', () => {
    for (const html of Object.values(pages)) {
      expect(html).not.toMatch(/\/v1\/(auth|me\/sessions|me\/tokens)/);
    }
  });

  it('marks the current tab, keeps the site footer and has no real token', () => {
    for (const [path, html] of Object.entries(pages)) {
      const tab = path.startsWith('developers/routes') ? 'developers/routes' : path;
      expect(html, path).toContain(`href="/${tab}" aria-current="page"`);
      expect(html, path).toContain('href="/developers" aria-current="page"');
      expect(html, path).not.toMatch(/nj_pat_[0-9a-f-]{36}/);
      expect(html, path).not.toMatch(/fetch\(|XMLHttpRequest/);
    }
  });

  it('uses the configured API address, or a placeholder that is not an address', () => {
    expect(pages.developers).toContain(API_URL_PLACEHOLDER);
    const configured = apiDocsPages(publicSpec, 'c@example.test', 'https://api.example.test/v1/');
    expect(configured['developers/routes/get-items']).toContain(
      'curl https://api.example.test/v1/items',
    );
    expect(configured['developers/specification']).toContain(
      'https://api.example.test/v1/openapi.json',
    );
    expect(Object.values(configured).join('')).not.toContain(API_URL_PLACEHOLDER);
  });

  it('escapes what comes from the specification', () => {
    const hostile = {
      paths: {
        '/v1/items/<x>': {
          get: {
            summary: '<img src=x onerror=alert(1)>',
            'x-required-scopes': ['<b>items:read</b>'],
          },
        },
      },
    } as unknown as OpenApiSpec;
    const html = Object.values(apiDocsPages(hostile, 'c@example.test')).join('');
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('<b>items:read');
  });
});

describe('examples from the schemas', () => {
  it('builds sample values and errors from the specification', () => {
    expect(
      exampleOf({
        type: 'object',
        properties: { n: { type: 'integer', exclusiveMinimum: 0 }, t: { enum: ['todo', 'habit'] } },
      }),
    ).toEqual({ n: 1, t: 'todo' });
    expect(exampleOf({ anyOf: [{ type: 'null' }, { type: 'string', format: 'uuid' }] })).toMatch(
      /^[0-9a-f-]{36}$/,
    );
    const route = routes.find((candidate) => candidate.slug === 'get-home');
    expect(route).toBeDefined();
    if (!route) return;
    expect(curlExample(route, 'https://x.test')).toBe(
      'curl https://x.test/v1/home \\\n  -H "Authorization: Bearer SEU_TOKEN"',
    );
    expect(routeErrors(route).map((error) => error.status)).toEqual(['401', '403', '429']);
  });
});

describe('documentation script', () => {
  const load = (path: string): void => {
    const html = pages[path] ?? '';
    document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>'));
    // The script is a file of this repository, run as the browser would run it.
    // eslint-disable-next-line @typescript-eslint/no-implied-eval, @typescript-eslint/no-unsafe-call
    new Function(script)();
  };
  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState(null, '', '/');
  });

  it('filters the index, shows the empty state and clears the search', () => {
    load('developers/routes');
    const form = document.querySelector<HTMLFormElement>('form.search');
    const input = document.getElementById('route-search') as HTMLInputElement;
    expect(form?.hidden).toBe(false);
    const visible = (): number =>
      [...document.querySelectorAll<HTMLElement>('section.group li[data-route]')].filter(
        (row) => !row.hidden && !row.closest('section')?.hidden,
      ).length;
    expect(visible()).toBe(routes.length);

    input.value = 'categories:write';
    input.dispatchEvent(new Event('input'));
    expect(visible()).toBe(
      routes.filter((route) => route.scopes.includes('categories:write')).length,
    );
    expect(document.getElementById('routes-count')?.textContent).toMatch(/^Resultado da busca/);
    expect(window.location.search).toBe('?q=categories%3Awrite');

    input.value = 'xyz';
    input.dispatchEvent(new Event('input'));
    expect(visible()).toBe(0);
    expect(document.querySelector<HTMLElement>('.empty')?.hidden).toBe(false);
    expect(document.querySelector('.empty .term')?.textContent).toBe('“xyz”');

    document.querySelector<HTMLButtonElement>('[data-clear]')?.click();
    expect(visible()).toBe(routes.length);
    expect(document.querySelector<HTMLElement>('.empty')?.hidden).toBe(true);
    expect(document.activeElement).toBe(input);
  });

  it('copies an example and says so, or says it could not', async () => {
    const writeText = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    load('developers/routes/get-home');
    const button = document.querySelector<HTMLButtonElement>('button[data-copy="request-example"]');
    expect(button?.closest<HTMLElement>('p.copy')?.hidden).toBe(false);
    button?.click();
    await vi.waitFor(() =>
      expect(button?.parentElement?.querySelector('.copied')?.textContent).toBe('Copiado'),
    );
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('curl'));
    button?.click();
    await vi.waitFor(() =>
      expect(button?.parentElement?.querySelector('.copied')?.textContent).toMatch(
        /Não deu para copiar/,
      ),
    );
  });
});
