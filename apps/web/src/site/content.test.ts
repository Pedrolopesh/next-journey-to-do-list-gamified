import { describe, expect, it } from 'vitest';

import { SCENES } from '../qg/scenes';
import { art, BADGES, ITEM_TYPES, LOOT, REWARDS, STORIES, taglineOf } from './content';
import page from './index.html?raw';

describe('presentation page', () => {
  it('shows one story per journey scenery, each with the text of the app', () => {
    expect(STORIES.map((story) => story.slug).sort()).toEqual(
      SCENES.filter((scene) => scene.journey)
        .map((scene) => scene.id)
        .sort(),
    );
    for (const story of STORIES) expect(taglineOf(story), story.slug).toBeTruthy();
  });

  it('has every card filled in and some badges', () => {
    for (const card of [...ITEM_TYPES, ...REWARDS]) {
      expect(card.title).toBeTruthy();
      expect(card.text).toBeTruthy();
    }
    expect(BADGES).toHaveLength(8);
  });

  it('offers the web app and both stores, the stores without a link until the apps are published', () => {
    expect(page).toContain('href="/app"');
    for (const store of ['app-store', 'google-play']) {
      const tag = page.match(new RegExp(`<a[^>]*data-store="${store}"[^>]*>`))?.[0] ?? '';
      expect(tag, store).toContain('aria-disabled="true"');
      expect(tag, store).not.toContain('href');
    }
  });

  it('has the pixel art of every button and of the footer', () => {
    const buttons = [...page.matchAll(/data-art="([^"]+)"/g)].map((match) => match[1]);
    expect(buttons.length).toBeGreaterThan(0);
    for (const name of [...buttons, ...LOOT]) {
      expect(art(name as (typeof LOOT)[number]), name).toBeTruthy();
    }
  });
});
