import { describe, expect, it } from 'vitest';

import { viewFor } from './engine';
import { PHONE_SCENE_W, SCENE_H } from './scenes/types';

describe('wide strip', () => {
  it('keeps the phone frame on phones and tablets', () => {
    expect(viewFor(390, 220)).toEqual({ width: PHONE_SCENE_W, height: SCENE_H });
    expect(viewFor(834, 470)).toEqual({ width: PHONE_SCENE_W, height: SCENE_H });
    expect(viewFor(0, 0)).toEqual({ width: PHONE_SCENE_W, height: SCENE_H });
  });

  it('shows more scenery to the sides instead of stretching on a low wide strip', () => {
    const view = viewFor(1408, 200);
    expect(view.height).toBeLessThan(SCENE_H);
    expect(view.width / view.height).toBeCloseTo(1408 / 200, 1);
  });
});
