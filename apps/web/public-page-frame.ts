import { escapeHtml, type PublicPage } from '../api/src/modules/legal/legal-page.js';

/** Fixed paths of the files the themed pages use; the site build writes them (legal-pages.ts). */
export const FRAME_ASSETS = {
  pixelMedium: 'site/pages/pixelify-sans-500.ttf',
  pixelBold: 'site/pages/pixelify-sans-700.ttf',
  logo: 'site/pages/logo-livro.png',
} as const;

/** Footer links, the same as the presentation page; `danger` is the account deletion. */
const FOOTER_LINKS = [
  { path: 'legal/privacy', label: 'Política de Privacidade' },
  { path: 'legal/terms', label: 'Termos de Uso' },
  { path: 'developers', label: 'API' },
  { path: 'support', label: 'Suporte' },
  { path: 'delete-account', label: 'Excluir conta', danger: true },
] as const;

/*
 * Same tokens and button as the presentation page (src/site/site.css), trimmed to what these pages
 * use. Long texts stay in the system font for reading; the pixel font is only for titles and buttons.
 */
export const SITE_STYLE = `
@font-face{font-family:'Pixelify Sans';font-weight:500;font-display:swap;src:url(/${FRAME_ASSETS.pixelMedium}) format('truetype')}
@font-face{font-family:'Pixelify Sans';font-weight:700;font-display:swap;src:url(/${FRAME_ASSETS.pixelBold}) format('truetype')}
:root{--base:#1a1a2e;--surface:#16213e;--sunken:#12122a;--primary:#7c3aed;--primary-light:#a78bfa;--primary-dark:#5b21b6;--gold:#f59e0b;--danger:#ef4444;--text:#f1f5f9;--muted:#94a3b8;--line:#334155;--pixel:'Pixelify Sans',system-ui,sans-serif}
*{box-sizing:border-box;font-variant-ligatures:none}
body{margin:0;background:radial-gradient(900px 500px at 15% -10%,rgb(124 58 237/.22),transparent 60%),var(--base);color:var(--text);font:16px/1.65 system-ui,-apple-system,'Segoe UI',sans-serif}
a{color:var(--primary-light)}
.wrap{width:min(1100px,100% - 32px);margin:0 auto}
.top{border-bottom:1px solid rgb(124 58 237/.35);background:rgb(26 26 46/.86)}
.top .wrap{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:14px 0}
.brand{display:flex;align-items:center;gap:10px;color:var(--text);font:700 20px var(--pixel);text-decoration:none}
.brand img{image-rendering:pixelated}
nav{display:flex;flex-wrap:wrap;gap:10px}
.button{--face:var(--primary);--ledge:#44189a;display:inline-flex;align-items:center;justify-content:center;border:2px solid var(--face);border-radius:8px;background:var(--face);box-shadow:0 4px 0 var(--ledge);padding:7px 14px;color:#fff;font:500 15px/1.35 var(--pixel);text-decoration:none;transition:transform .12s ease,box-shadow .12s ease,filter .15s ease}
.button:hover{box-shadow:0 6px 0 var(--ledge),0 0 22px color-mix(in srgb,var(--face) 55%,transparent);filter:brightness(1.12);transform:translateY(-2px)}
.button:active{box-shadow:0 1px 0 var(--ledge);transform:translateY(3px)}
.button.outline{background:var(--base)}
.button.outline:hover,.button.outline[aria-current]{background:color-mix(in srgb,var(--face) 55%,var(--sunken))}
.top nav .button:nth-child(1){--face:#0ea5e9;--ledge:#075985}
.top nav .button:nth-child(2){--face:#16a34a;--ledge:#14532d}
.top nav .button:nth-child(3){--face:#f59e0b;--ledge:#92400e}
.button.danger{--face:var(--danger);--ledge:#7f1d1d}
main.wrap{margin-top:32px;margin-bottom:48px}
.doc{max-width:46rem;margin:0 auto;border:2px solid rgb(124 58 237/.45);border-radius:12px;background:var(--surface);box-shadow:0 6px 0 var(--sunken);padding:28px clamp(18px,4vw,40px)}
.doc h1{margin:0 0 12px;color:var(--gold);font:700 clamp(26px,4vw,34px)/1.2 var(--pixel)}
.doc h2{margin:28px 0 8px;font:700 20px/1.3 var(--pixel)}
.doc .meta{color:var(--muted);font-size:14px}
.doc li{margin:6px 0}
.doc pre{overflow-x:auto;border:1px solid var(--line);border-radius:8px;background:var(--sunken);padding:12px 14px;font-size:14px;line-height:1.5}
.doc code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.92em;overflow-wrap:anywhere}
.doc .route{margin:18px 0;border-top:1px solid var(--line);padding-top:6px}
.doc h3{margin:14px 0 4px;font-size:16px;line-height:1.4}
footer{border-top:1px solid rgb(124 58 237/.35);background:var(--sunken);padding:28px 0 36px;text-align:center;color:var(--muted);font-size:14px}
footer nav{justify-content:center;margin-bottom:16px}
footer nav .button{--face:var(--primary-light);--ledge:#5b21b6}
footer nav .button.danger{--face:var(--danger);--ledge:#7f1d1d}
@media (prefers-reduced-motion:reduce){.button{transition:none}.button:hover,.button:active{transform:none}}
`;

/**
 * The themed frame of the public pages on the site: the header and footer of the presentation
 * page around the same content the API serves. Still no script: the stores and screen readers get
 * plain HTML.
 */
export function renderSitePage(page: PublicPage, path: string, contactEmail: string): string {
  return [
    siteHead(page.title),
    '<body>',
    '<body>',
    '<header class="top"><div class="wrap">',
    `<a class="brand" href="/"><img src="/${FRAME_ASSETS.logo}" alt="" width="36" height="36"><span>Next Journey</span></a>`,
    '<nav aria-label="Site">',
    '<a class="button outline" href="/">Início</a>',
    '<a class="button outline" href="/#como-funciona">Como funciona</a>',
    '<a class="button outline" href="/#historias">Histórias</a>',
    '<a class="button" href="/app">Jogar na web</a>',
    '</nav>',
    '</div></header>',
    `<main class="wrap"><article class="doc">${page.body}</article></main>`,
    siteFooter(path, contactEmail),
    '</body>',
    '</html>',
  ].join('');
}

/** `<!doctype>` and `<head>` of a themed page; `extraStyle` goes after the shared tokens. */
export function siteHead(title: string, extraStyle = ''): string {
  return [
    '<!doctype html>',
    '<html lang="pt-BR">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="theme-color" content="#1a1a2e">',
    `<title>${escapeHtml(title)} · Next Journey</title>`,
    `<link rel="icon" type="image/png" href="/${FRAME_ASSETS.logo}">`,
    `<style>${SITE_STYLE.trim()}${extraStyle.trim()}</style>`,
    '</head>',
  ].join('');
}

/** The footer of the public pages; `path` marks the current link. */
export function siteFooter(path: string, contactEmail: string): string {
  const email = escapeHtml(contactEmail);
  const links = FOOTER_LINKS.map((link) => {
    const current =
      path === link.path || path.startsWith(`${link.path}/`) ? ' aria-current="page"' : '';
    const danger = 'danger' in link ? ' danger' : '';
    return `<a class="button outline${danger}" href="/${link.path}"${current}>${link.label}</a>`;
  }).join('');
  return [
    '<footer><div class="wrap">',
    `<nav aria-label="Informações">${links}</nav>`,
    '<p>Arte do Liberated Pixel Cup sob licenças abertas: <a href="/lab/CREDITS-LPC.md">créditos dos personagens</a> e <a href="/lab/CREDITS-SCENERY.md">créditos dos cenários</a>.</p>',
    `<p><a href="mailto:${email}">${email}</a><br>© 2026 WE TECH HUB TECHNOLOGIES LTDA</p>`,
    '</div></footer>',
  ].join('');
}
