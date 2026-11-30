import { describe, expect, it } from 'vitest';

import { SCENES } from '../../qg/scenes';
import { STORY_SCRIPTS } from './content';

describe('stories in the lab', () => {
  it('covers every journey scenery, with at least one part for each of its levels', () => {
    const journeys = SCENES.filter((scene) => scene.journey);
    expect(STORY_SCRIPTS.map((story) => story.slug).sort()).toEqual(
      journeys.map((scene) => scene.id).sort(),
    );
    for (const story of STORY_SCRIPTS) {
      const scene = journeys.find((candidate) => candidate.id === story.slug);
      expect(story.parts.length, story.slug).toBeGreaterThanOrEqual(scene?.levels ?? 0);
    }
  });

  it('does not repeat a part title', () => {
    const titles = STORY_SCRIPTS.flatMap((story) => story.parts.map((part) => part.title));
    expect(new Set(titles).size).toBe(titles.length);
  });
});
