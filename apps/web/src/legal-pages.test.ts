import { describe, expect, it } from 'vitest';

import { publicPages } from '../legal-pages';

describe('public pages of the site', () => {
  const pages = publicPages();

  it('has the pages the stores ask for, with the contact and no script', () => {
    expect(Object.keys(pages).sort()).toEqual([
      'delete-account',
      'developers',
      'legal/privacy',
      'legal/terms',
      'support',
    ]);
    for (const [path, html] of Object.entries(pages)) {
      expect(html, path).toContain('contact@wetechhub.com.br');
      expect(html, path).not.toMatch(/<script/i);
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
    for (const [path, html] of Object.entries(pages)) {
      // The developers page links to the specification on the API host; every other page may
      // only point at the site itself, links included.
      const pattern =
        path === 'developers'
          ? /(?:src=|<link[^>]*href=|url\()["']?([^"' )>]+)/g
          : /(?:src|href)=["']?(?:url\()?([^"' )>]+)/g;
      const sources = [...html.matchAll(pattern)]
        .map((match) => match[1] ?? '')
        .filter((url) => !url.startsWith('#') && !url.startsWith('mailto:'));
      for (const url of sources) expect(url.startsWith('/'), `${path}: ${url}`).toBe(true);
    }
  });
});
