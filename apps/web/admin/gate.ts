/**
 * Sign-in of the hosted lab. It runs in the site's middleware, before any file is served: everything
 * is closed unless listed as public, and only one email gets in. The proof is the same code by email
 * as the app: the product API sends it and checks it; the site only keeps a signed cookie.
 */
import { codePage, emailPage, unavailablePage } from './pages.js';

export type GateEnv = {
  /** The only email that may open the lab. Set in the hosting settings, never in the repository. */
  ADMIN_EMAIL?: string | undefined;
  /** Signs the session cookie (32 characters or more). */
  ADMIN_SESSION_SECRET?: string | undefined;
  /** Address of the product API, without `/v1`. */
  ADMIN_API_URL?: string | undefined;
};

type Config = { email: string; secret: string; api: string };

export const SESSION_COOKIE = 'nj_admin';
export const SESSION_SECONDS = 7 * 24 * 60 * 60;

/** Pages anyone may open: the presentation page, the store pages and the art the first one draws. */
const PUBLIC_PATHS = new Set([
  '/',
  '/index.html',
  '/favicon.ico',
  '/robots.txt',
  '/lab/catalog.json',
  '/lab/CREDITS-LPC.md',
  '/lab/CREDITS-SCENERY.md',
  // list of the music tracks of the presentation page, forwarded to the public audio host
  '/audio/manifest.json',
  // the browser version of the app: it has its own sign-in, with the product API
  '/app',
  ...['/delete-account', '/support', '/developers', '/legal/privacy', '/legal/terms'].flatMap(
    (page) => [page, `${page}/`, `${page}/index.html`],
  ),
]);
// `/developers/`: the pages of the public API documentation and their script
const PUBLIC_FOLDERS = ['/site/', '/lab/assets/', '/app/', '/developers/'];

export function isPublic(pathname: string): boolean {
  // anything encoded or climbing folders is treated as private: the files may read it differently
  if (pathname.includes('%') || pathname.includes('..') || pathname.includes('//')) return false;
  return PUBLIC_PATHS.has(pathname) || PUBLIC_FOLDERS.some((folder) => pathname.startsWith(folder));
}

function readConfig(env: GateEnv): Config | null {
  const email = env.ADMIN_EMAIL?.trim().toLowerCase();
  const secret = env.ADMIN_SESSION_SECRET ?? '';
  const api = env.ADMIN_API_URL?.trim().replace(/\/+$/, '') ?? '';
  // the code and the session never travel in the clear
  const safe =
    /^https:\/\/\S+$/.test(api) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(api);
  return email && secret.length >= 32 && safe ? { email, secret, api } : null;
}

// ---- Session cookie: "<payload>.<signature>", both base64url ----

const encoder = new TextEncoder();
const toBase64Url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
const fromBase64Url = (text: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));

const keyFor = (secret: string) =>
  crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);

export async function signSession(email: string, secret: string, now: number): Promise<string> {
  const payload = toBase64Url(
    encoder.encode(JSON.stringify({ email, until: now + SESSION_SECONDS * 1000 })),
  );
  const signature = await crypto.subtle.sign('HMAC', await keyFor(secret), encoder.encode(payload));
  return `${payload}.${toBase64Url(new Uint8Array(signature))}`;
}

async function hasSession(request: Request, config: Config, now: number): Promise<boolean> {
  const cookie = (request.headers.get('cookie') ?? '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  const [payload, signature, extra] = cookie?.slice(SESSION_COOKIE.length + 1).split('.') ?? [];
  if (!payload || !signature || extra !== undefined) return false;
  try {
    const valid = await crypto.subtle.verify(
      'HMAC',
      await keyFor(config.secret),
      fromBase64Url(signature),
      encoder.encode(payload),
    );
    if (!valid) return false;
    const data = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as {
      email?: unknown;
      until?: unknown;
    };
    // a change of the allowed email ends the sessions of the previous one
    return data.email === config.email && typeof data.until === 'number' && data.until > now;
  } catch {
    return false;
  }
}

// ---- Answers ----

function page(html: string, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(html, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'content-security-policy':
        "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'",
      'referrer-policy': 'same-origin',
      'x-robots-tag': 'noindex',
      ...headers,
    },
  });
}

const redirect = (to: string, cookie?: string): Response =>
  new Response(null, {
    status: 303,
    headers: {
      location: to,
      'cache-control': 'no-store',
      ...(cookie ? { 'set-cookie': cookie } : {}),
    },
  });

function sessionCookie(request: Request, value: string, seconds: number): string {
  // without https only in local previews
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${secure}`;
}

const post = (send: typeof fetch, url: string, body: unknown): Promise<Response> =>
  send(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-device-name': 'Lab' },
    body: JSON.stringify(body),
  });

/** Checks the code with the API. The app session it opens is closed right away. */
async function confirmCode(config: Config, code: string, send: typeof fetch): Promise<boolean> {
  const answer = await post(send, `${config.api}/v1/auth/email/confirm`, {
    email: config.email,
    code,
  });
  if (!answer.ok) return false;
  const body = (await answer.json()) as {
    user?: { email?: string };
    tokens?: { refreshToken?: string };
  };
  const refreshToken = body.tokens?.refreshToken;
  if (refreshToken) {
    await post(send, `${config.api}/v1/auth/logout`, { refreshToken }).catch(() => undefined);
  }
  return body.user?.email?.toLowerCase() === config.email;
}

async function signIn(
  request: Request,
  step: 'code' | 'confirm',
  config: Config,
  send: typeof fetch,
  now: number,
): Promise<Response> {
  // only the forms of this site may post here
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return page(emailPage(), 403);
  }
  const form = new URLSearchParams(await request.text());
  const email = (form.get('email') ?? '').trim().toLowerCase().slice(0, 200);
  const allowed = email === config.email;

  if (step === 'code') {
    // the same answer for every email: the page does not tell which one has access
    if (allowed) {
      await post(send, `${config.api}/v1/auth/email/start`, { email }).catch(() => undefined);
    }
    return page(codePage(email));
  }

  const code = (form.get('code') ?? '').trim();
  const confirmed =
    allowed && /^\d{6}$/.test(code) && (await confirmCode(config, code, send).catch(() => false));
  if (!confirmed) return page(codePage(email, true), 401);
  const session = await signSession(config.email, config.secret, now);
  return redirect('/lab.html', sessionCookie(request, session, SESSION_SECONDS));
}

/** What to answer to a request, or `null` to let the site serve it. */
export async function gate(
  request: Request,
  env: GateEnv,
  send: typeof fetch,
  now: number = Date.now(),
): Promise<Response | null> {
  const { pathname } = new URL(request.url);
  if (isPublic(pathname)) return null;
  const config = readConfig(env);
  // without the settings nothing private opens
  if (!config) return page(unavailablePage(), 503);

  if (request.method === 'POST') {
    if (pathname === '/admin/code') return signIn(request, 'code', config, send, now);
    if (pathname === '/admin/confirm') return signIn(request, 'confirm', config, send, now);
    if (pathname === '/admin/logout') return redirect('/admin', sessionCookie(request, '', 0));
  }
  const signedIn = await hasSession(request, config, now);
  if (pathname === '/admin' || pathname === '/admin/') {
    return signedIn ? redirect('/lab.html') : page(emailPage());
  }
  if (signedIn) return null;
  return request.method === 'GET' || request.method === 'HEAD'
    ? redirect('/admin')
    : page(emailPage(), 401);
}
