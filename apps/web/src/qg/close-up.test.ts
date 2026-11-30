import { describe, expect, it } from 'vitest';

import { CLOSE_UP_ZOOM, closeUpView } from './engine';
import { SCENES } from './scenes';
import { SCENE_H, SCENE_W } from './scenes/types';

describe('close-up of the character', () => {
  it('keeps the whole character in the picture, in every HQ, without leaving the scenery', () => {
    const width = SCENE_W / CLOSE_UP_ZOOM;
    const height = SCENE_H / CLOSE_UP_ZOOM;
    for (const scene of SCENES) {
      const view = closeUpView(SCENE_W / 2, scene.groundY);
      expect(view.x + width / 2, scene.id).toBe(SCENE_W / 2);
      expect(view.y, scene.id).toBeGreaterThanOrEqual(0);
      expect(view.y + height, scene.id).toBeLessThanOrEqual(SCENE_H);
      // an LPC frame draws the character from 60 px above the feet down to them
      expect(view.y, scene.id).toBeLessThanOrEqual(scene.groundY - 60);
      expect(view.y + height, scene.id).toBeGreaterThanOrEqual(scene.groundY);
    }
  });
});
