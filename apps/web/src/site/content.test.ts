import { describe, expect, it } from 'vitest';

import { SCENES } from '../qg/scenes';
import { BADGES, ITEM_TYPES, REWARDS, STORIES, taglineOf } from './content';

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
});
