import { CHARACTER_CLASSES } from '@nextjourney/contracts';
import { describe, expect, it } from 'vitest';

import { classParagraphs, textForClass } from './class-scene.js';

const scene = { mage: 'chama', knight: 'armadura', necromancer: 'ossos', slime: 'gota' };
const text = ['antes', ...classParagraphs(scene), '* * *', 'depois'].join('\n\n');

describe('textForClass', () => {
  it('keeps only the passage of the reader, in its place', () => {
    for (const [name, passage] of Object.entries(scene)) {
      expect(textForClass(text, name)).toBe(`antes\n\n${passage}\n\n* * *\n\ndepois`);
    }
  });

  it('gives the knight passage to the other classes and to who has none', () => {
    const others = CHARACTER_CLASSES.filter((name) => !(name in scene));
    for (const name of [...others, null]) {
      expect(textForClass(text, name)).toBe('antes\n\narmadura\n\n* * *\n\ndepois');
    }
  });

  it('resolves two scenes in a row and leaves plain texts as they are', () => {
    const two = [...classParagraphs(scene), ...classParagraphs(scene)].join('\n\n');
    expect(textForClass(two, 'slime')).toBe('gota\n\ngota');
    expect(textForClass('um\n\ndois', 'mage')).toBe('um\n\ndois');
  });
});
