import { describe, expect, it } from 'vitest';

import { BUS_LENGTH, busLefts } from './city-street';
import { PHONE_SCENE_W, SCENE_W, type SceneEnv, setSceneWidth } from './types';

const at = (scroll: number): number[] => busLefts({ scroll } as SceneEnv);

describe('the bus of the city street', () => {
  for (const width of [PHONE_SCENE_W, 915, 1400]) {
    it(`never appears or vanishes inside the picture at ${width} px wide`, () => {
      setSceneWidth(width);
      for (let scroll = 0; scroll < 4000; scroll += 1) {
        const before = at(scroll);
        for (const x of at(scroll + 1)) {
          const moved = before.some((previous) => Math.abs(previous - x - 1) <= 1);
          // a copy that did not just slide is one that wrapped: it must be out of sight on both sides
          if (!moved) expect(x).toBeGreaterThanOrEqual(SCENE_W);
        }
        for (const x of before) {
          const stays = at(scroll + 1).some((next) => Math.abs(next - x + 1) <= 1);
          if (!stays) expect(x + BUS_LENGTH).toBeLessThanOrEqual(0);
        }
      }
    });
  }
});
