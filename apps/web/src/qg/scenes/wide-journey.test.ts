import { afterEach, describe, expect, it } from 'vitest';

import { SCENES } from './index';
import { PHONE_SCENE_W, type SceneEnv, setSceneWidth, TIMES } from './types';

/** A canvas context that accepts every call and draws nothing. */
function blankContext(): CanvasRenderingContext2D {
  const calls: Record<string | symbol, unknown> = {};
  const proxy: unknown = new Proxy(calls, {
    get: (target, key) => {
      if (key in target) return target[key];
      if (key === 'createLinearGradient' || key === 'createRadialGradient') {
        return () => ({ addColorStop: () => undefined });
      }
      if (key === 'measureText') return () => ({ width: 0 });
      return () => undefined;
    },
    set: (target, key, value: unknown) => {
      target[key] = value;
      return true;
    },
  });
  return proxy as CanvasRenderingContext2D;
}

const blankTiles = new Proxy({}, { get: () => ({ width: 16, height: 16 }) }) as Record<
  string,
  HTMLImageElement
>;

afterEach(() => setSceneWidth(PHONE_SCENE_W));

describe('journey scenery on a wide strip', () => {
  it('draws every scene, level and hour at the width of the browser app without failing', () => {
    setSceneWidth(1400);
    for (const scene of SCENES) {
      for (let level = 1; level <= (scene.levels ?? 1); level++) {
        for (const { value: time } of TIMES) {
          const env: SceneEnv = {
            ctx: blankContext(),
            time,
            t: 3.2,
            scroll: 777,
            tiles: blankTiles,
            journey: true,
            arrivedFor: null,
            level,
          };
          expect(() => {
            scene.journey?.(env);
            scene.levelItems?.(env).forEach((item) => item.draw());
            scene.levelLights?.(env);
            scene.lights?.(env);
          }, `${scene.id} level ${level} ${time}`).not.toThrow();
        }
      }
    }
  });
});
