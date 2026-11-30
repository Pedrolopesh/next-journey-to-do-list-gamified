import { describe, expect, it } from 'vitest';

import { publicPages } from '../legal-pages';

describe('public pages of the site', () => {
  it('has the pages the stores ask for, with the contact and no script', () => {
    const pages = publicPages();
    expect(Object.keys(pages).sort()).toEqual([
      'delete-account',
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
});
