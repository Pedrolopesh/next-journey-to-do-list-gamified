import { describe, expect, it } from 'vitest';

import { scrolled, scrolledAll } from './draw';
import { PHONE_SCENE_W, setSceneWidth } from './types';

describe('scrolledAll', () => {
  it('is the single position when one cycle already covers the screen', () => {
    setSceneWidth(PHONE_SCENE_W);
    expect(scrolledAll(300, 40, 820)).toEqual([scrolled(300, 40, 820)]);
  });

  it('repeats the object across a screen wider than one cycle', () => {
    setSceneWidth(1100);
    const xs = scrolledAll(300, 0, 820);
    expect(xs).toHaveLength(2);
    expect(Math.abs((xs[0] ?? 0) - (xs[1] ?? 0))).toBe(820);
  });

  it('never leaves a gap wider than a cycle on screen, wherever the scroll is', () => {
    setSceneWidth(1100);
    for (let scroll = 0; scroll < 2000; scroll += 7) {
      const visible = scrolledAll(300, scroll, 820).filter((x) => x >= 0 && x <= 1100);
      // one copy is always on screen, so the object comes in from an edge instead of popping in
      expect(visible.length).toBeGreaterThan(0);
    }
  });
});
