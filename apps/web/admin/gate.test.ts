// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { gate, isPublic, SESSION_COOKIE, SESSION_SECONDS, signSession } from './gate';

const ORIGIN = 'https://site.example';
const OWNER = 'owner@example.com';
const env = {
  ADMIN_EMAIL: OWNER,
  ADMIN_SESSION_SECRET: 's'.repeat(32),
  ADMIN_API_URL: 'https://api.example',
};
const NOW = Date.parse('2026-01-01T00:00:00Z');

const api = vi.fn<typeof fetch>();
const get = (path: string, cookie?: string) =>
  new Request(`${ORIGIN}${path}`, { headers: cookie ? { cookie } : {} });
const form = (path: string, fields: Record<string, string>, origin = ORIGIN) =>
  new Request(`${ORIGIN}${path}`, {
    method: 'POST',
    headers: { origin, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields).toString(),
  });
const ask = (request: Request, settings: Parameters<typeof gate>[1] = env, now = NOW) =>
  gate(request, settings, api, now);
const address = (input: Parameters<typeof fetch>[0]): string =>
  input instanceof Request ? input.url : input.toString();
const calls = () => api.mock.calls.map(([input]) => address(input));
const signedIn = async () => `${SESSION_COOKIE}=${await signSession(OWNER, 's'.repeat(32), NOW)}`;

describe('lab sign-in', () => {
  beforeEach(() => {
    api.mockReset();
    api.mockImplementation((input) =>
      Promise.resolve(
        address(input).endsWith('/confirm')
          ? Response.json({ user: { email: OWNER }, tokens: { refreshToken: 'r' } })
          : new Response(null, { status: 202 }),
      ),
    );
  });

  it('serves the public pages and the art of the presentation page to anyone', async () => {
    for (const path of [
      '/',
      '/delete-account',
      '/legal/privacy',
      '/support/',
      '/site/index.js',
      '/lab/catalog.json',
      '/lab/assets/lpc/body/walk.png',
    ]) {
      expect(await ask(get(path)), path).toBeNull();
    }
  });

  it('closes the lab and everything not listed, however the address is written', async () => {
    for (const path of [
      '/lab.html',
      '/lab',
      '/LAB.html',
      '/lab%2Ehtml',
      '/lab/lpc-inventory.json',
      '/lab/inventory/a.png',
      '/lab/assets/%2e%2e%2flpc-inventory.json',
      '//lab.html',
      '/anything-new',
    ]) {
      const answer = await ask(get(path));
      expect(answer?.status, path).toBe(303);
      expect(answer?.headers.get('location'), path).toBe('/admin');
    }
  });

  it('keeps the private part closed while a setting is missing or unsafe', async () => {
    for (const settings of [
      {},
      { ...env, ADMIN_EMAIL: '' },
      { ...env, ADMIN_SESSION_SECRET: 'short' },
      { ...env, ADMIN_API_URL: 'http://api.example' },
    ]) {
      expect((await ask(get('/lab.html', await signedIn()), settings))?.status).toBe(503);
      expect(await ask(get('/'), settings)).toBeNull();
    }
  });

  it('only asks the API for a code for the allowed email, answering the same to others', async () => {
    const other = await ask(form('/admin/code', { email: 'other@example.com' }));
    expect(calls()).toEqual([]);
    const owner = await ask(form('/admin/code', { email: ' Owner@Example.com ' }));
    expect(calls()).toEqual(['https://api.example/v1/auth/email/start']);
    expect(other?.status).toBe(owner?.status);
  });

  it('opens the lab with the right code and closes the app session it created', async () => {
    const answer = await ask(form('/admin/confirm', { email: OWNER, code: '123456' }));
    expect(answer?.status).toBe(303);
    expect(answer?.headers.get('location')).toBe('/lab.html');
    const cookie = answer?.headers.get('set-cookie') ?? '';
    expect(cookie).toMatch(/HttpOnly; SameSite=Lax; Max-Age=\d+; Secure$/);
    expect(calls()).toEqual([
      'https://api.example/v1/auth/email/confirm',
      'https://api.example/v1/auth/logout',
    ]);
    expect(await ask(get('/lab.html', cookie.split(';')[0]))).toBeNull();
  });

  it('refuses a wrong code, another email and a form from another site', async () => {
    api.mockResolvedValueOnce(new Response(null, { status: 400 }));
    expect((await ask(form('/admin/confirm', { email: OWNER, code: '000000' })))?.status).toBe(401);
    api.mockClear();
    const other = await ask(form('/admin/confirm', { email: 'x@example.com', code: '123456' }));
    expect(other?.status).toBe(401);
    const foreign = await ask(
      form('/admin/confirm', { email: OWNER, code: '123456' }, 'https://evil.example'),
    );
    expect(foreign?.status).toBe(403);
    expect(calls()).toEqual([]);
  });

  it('refuses a session of another email, tampered with or expired', async () => {
    const good = await signedIn();
    const stranger = `${SESSION_COOKIE}=${await signSession('x@example.com', 's'.repeat(32), NOW)}`;
    const forged = `${SESSION_COOKIE}=${await signSession(OWNER, 'z'.repeat(32), NOW)}`;
    for (const cookie of [stranger, forged, `${good}x`, `${SESSION_COOKIE}=a.b.c`]) {
      expect((await ask(get('/lab.html', cookie)))?.status).toBe(303);
    }
    const later = NOW + SESSION_SECONDS * 1000 + 1;
    expect((await ask(get('/lab.html', good), env, later))?.status).toBe(303);
  });

  it('signs out', async () => {
    const answer = await ask(form('/admin/logout', {}));
    expect(answer?.headers.get('set-cookie')).toContain('Max-Age=0');
  });
});

describe('music of the presentation page', () => {
  it('lets anyone read the track list, and nothing else next to it', () => {
    expect(isPublic('/audio/manifest.json')).toBe(true);
    expect(isPublic('/audio/other.json')).toBe(false);
  });
});

describe('browser version of the app', () => {
  it('is open to anyone, without opening what only looks like it', () => {
    for (const path of ['/app', '/app/', '/app/todos', '/app/_expo/static/js/web/entry.js']) {
      expect(isPublic(path)).toBe(true);
    }
    for (const path of ['/apps', '/app/../lab.html', '/app//lab.html']) {
      expect(isPublic(path)).toBe(false);
    }
  });
});

describe('public api documentation', () => {
  it('opens every docs page and its script to anyone', () => {
    for (const path of [
      '/developers',
      '/developers/authentication/',
      '/developers/routes/post-items-id-checks/',
      '/developers/docs.js',
    ]) {
      expect(isPublic(path)).toBe(true);
    }
    for (const path of ['/developersx', '/developers/../lab.html', '/developers//lab.html']) {
      expect(isPublic(path)).toBe(false);
    }
  });
});
