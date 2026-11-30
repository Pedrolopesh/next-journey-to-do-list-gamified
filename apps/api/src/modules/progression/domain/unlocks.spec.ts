import { afterEach, describe, expect, it } from 'vitest';

import { UNLOCK_RULES, unlocksFor } from './unlocks.js';

describe('unlocksFor', () => {
  afterEach(() => {
    UNLOCK_RULES.length = 0;
  });

  it('gives nothing while there are no rules', () => {
    expect(unlocksFor({ type: 'achievement', slug: 'primeiro-passo' })).toEqual([]);
    expect(unlocksFor({ type: 'story_completed', story: 'beach' })).toEqual([]);
  });

  it('matches by trigger type and by achievement or story', () => {
    UNLOCK_RULES.push(
      {
        trigger: { type: 'achievement', slug: 'primeiro-passo' },
        item: { key: 'patch-estrela', kind: 'patch' },
      },
      {
        trigger: { type: 'story_completed', story: 'beach' },
        item: { key: 'modificador-onda', kind: 'modifier' },
      },
    );
    expect(unlocksFor({ type: 'achievement', slug: 'primeiro-passo' })).toEqual([
      { key: 'patch-estrela', kind: 'patch' },
    ]);
    expect(unlocksFor({ type: 'achievement', slug: 'voltou' })).toEqual([]);
    expect(unlocksFor({ type: 'story_completed', story: 'beach' })).toEqual([
      { key: 'modificador-onda', kind: 'modifier' },
    ]);
    // a story and an achievement with the same name are not the same trigger
    expect(unlocksFor({ type: 'story_completed', story: 'primeiro-passo' })).toEqual([]);
  });
});
