import { storySchema } from '@nextjourney/contracts';
import { describe, expect, it } from 'vitest';

import { ACHIEVEMENTS, STORIES, TO_BE_CONTINUED } from '../../../prisma/seed-data.js';
import { textForClass } from './class-scene.js';

describe('versioned content (seed)', () => {
  it('has 6 stories, one per banner scene, with 5 chapters each', () => {
    expect(STORIES.map((story) => story.slug)).toEqual([
      'beach',
      'rooftop',
      'zombie',
      'castle',
      'paradise',
      'hell',
    ]);
    for (const story of STORIES) expect(story.chapters).toHaveLength(5);
  });

  it('each story respects the Story contract', () => {
    for (const story of STORIES) {
      const parsed = storySchema.safeParse({
        slug: story.slug,
        name: story.name,
        themeColor: story.themeColor,
        description: story.description,
        chapters: story.chapters.map(([title, text], index) => ({
          number: index + 1,
          title,
          text,
          sceneKey: story.slug,
        })),
      });
      expect(parsed.success, story.slug).toBe(true);
    }
  });

  it('unique slugs, short titles and texts within the reading size', () => {
    expect(new Set(STORIES.map((story) => story.slug)).size).toBe(STORIES.length);
    for (const story of STORIES) {
      for (const chapter of story.chapters) {
        const [title, text] = chapter;
        expect(title.length).toBeLessThanOrEqual(40);
        expect(textForClass(text, null).length).toBeLessThanOrEqual(8000);
      }
    }
  });

  it('releases 5 parts of each story and says it goes on', () => {
    for (const story of STORIES) {
      story.chapters.forEach(([, text], index) => {
        const last = index === story.chapters.length - 1;
        expect(text.endsWith(TO_BE_CONTINUED), `${story.slug} ${index + 1}`).toBe(last);
        // what the app shows is plain text: no markdown left over from the author's document
        expect(text.replaceAll('* * *', ''), `${story.slug} ${index + 1}`).not.toMatch(/[*>#]/);
      });
    }
  });

  it('has a passage for the class in every chapter of the castle, and resolves it', () => {
    const castle = STORIES.find((story) => story.slug === 'castle');
    for (const [, text] of castle?.chapters ?? []) {
      expect(text.match(/\{class:/g)).toHaveLength(4);
      expect(textForClass(text, 'mage')).not.toContain('{class:');
    }
  });

  it('does not repeat an achievement slug', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.slug)).size).toBe(ACHIEVEMENTS.length);
  });
});
