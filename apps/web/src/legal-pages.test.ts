import { describe, expect, it } from 'vitest';

import { isPublic } from '../admin/gate';
import { publicPages } from '../legal-pages';

describe('public pages of the site', () => {
  const all = publicPages();
  const isDocs = (path: string): boolean => path === 'developers' || path.startsWith('developers/');
  const pages = Object.fromEntries(Object.entries(all).filter(([path]) => !isDocs(path)));

  it('has the pages the stores ask for, with the contact and no script', () => {
    expect(Object.keys(pages).sort()).toEqual([
      'delete-account',
      'legal/privacy',
      'legal/terms',
      'support',
    ]);
    expect(Object.keys(all)).toContain('developers');
    for (const [path, html] of Object.entries(all)) {
      expect(html, path).toContain('contact@wetechhub.com.br');
      // The documentation pages may load their own script, and nothing else.
      const scripts = [...html.matchAll(/<script[^>]*>/gi)].map((match) => match[0]);
      const allowed = isDocs(path) ? ['<script src="/developers/docs.js" defer>'] : [];
      for (const tag of scripts) expect(allowed, `${path}: ${tag}`).toContain(tag);
    }
    expect(pages['delete-account']).toContain('<h1>Excluir a conta do Next Journey</h1>');
  });

  it('wraps every page in the site header and footer, marking the current page', () => {
    for (const [path, html] of Object.entries(pages)) {
      expect(html, path).toContain('<header class="top">');
      expect(html, path).toContain('href="/app"');
      expect(html, path).toContain('<footer>');
      expect(html, path).toContain(`href="/${path}" aria-current="page"`);
      expect(html.match(/aria-current="page"/g), path).toHaveLength(1);
    }
  });

  it('only loads files from the site itself', () => {
    for (const [path, html] of Object.entries(all)) {
      // The documentation links to the specification on the API host; every other page may
      // only point at the site itself, links included.
      const pattern = isDocs(path)
        ? /(?:src=|<link[^>]*href=|url\()["']?([^"' )>]+)/g
        : /(?:src|href)=["']?(?:url\()?([^"' )>]+)/g;
      const sources = [...html.matchAll(pattern)]
        .map((match) => match[1] ?? '')
        .filter((url) => !url.startsWith('#') && !url.startsWith('mailto:'));
      for (const url of sources) expect(url.startsWith('/'), `${path}: ${url}`).toBe(true);
    }
  });
});

describe('hosted site', () => {
  it('lets anyone open every public page the build emits', () => {
    for (const file of Object.keys(publicPages())) {
      expect(isPublic(`/${file}`), file).toBe(true);
    }
  });
});
