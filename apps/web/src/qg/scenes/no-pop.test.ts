import { afterEach, describe, expect, it } from 'vitest';

import { SCENES } from './index';
import { PHONE_SCENE_W, SCENE_W, type SceneEnv, setSceneWidth, TIMES } from './types';

type Shape = { x0: number; x1: number; y0: number; y1: number; style: string };

/** A canvas context that records the bounding box and the paint of every shape that is filled. */
function recorder(shapes: Shape[]): CanvasRenderingContext2D {
  type Transform = { tx: number; ty: number; sx: number; sy: number };
  let m: Transform = { tx: 0, ty: 0, sx: 1, sy: 1 };
  const stack: Transform[] = [];
  let points: [number, number][] = [];
  const state: Record<string, unknown> = { fillStyle: '#000', strokeStyle: '#000', globalAlpha: 1 };
  const px = (x: number): number => m.tx + x * m.sx;
  const py = (y: number): number => m.ty + y * m.sy;
  const paint = (kind: string): string => {
    const value = state[kind === 'stroke' ? 'strokeStyle' : 'fillStyle'];
    return `${kind}:${typeof value === 'string' ? value : 'gradient'}:${String(state.globalAlpha)}`;
  };
  const add = (x0: number, y0: number, x1: number, y1: number, style: string): void => {
    const a = px(x0);
    const b = px(x1);
    const c = py(y0);
    const d = py(y1);
    shapes.push({
      x0: Math.min(a, b),
      x1: Math.max(a, b),
      y0: Math.min(c, d),
      y1: Math.max(c, d),
      style,
    });
  };
  const flush = (kind: string): void => {
    if (points.length === 0) return;
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    shapes.push({
      x0: Math.min(...xs),
      x1: Math.max(...xs),
      y0: Math.min(...ys),
      y1: Math.max(...ys),
      style: paint(kind),
    });
  };
  const methods: Record<string, (...args: number[]) => unknown> = {
    save: () => stack.push({ ...m }),
    restore: () => {
      m = stack.pop() ?? m;
    },
    translate: (x = 0, y = 0) => {
      m = { ...m, tx: m.tx + x * m.sx, ty: m.ty + y * m.sy };
    },
    scale: (x = 1, y = 1) => {
      m = { ...m, sx: m.sx * x, sy: m.sy * y };
    },
    beginPath: () => {
      points = [];
    },
    moveTo: (x = 0, y = 0) => points.push([px(x), py(y)]),
    lineTo: (x = 0, y = 0) => points.push([px(x), py(y)]),
    quadraticCurveTo: (cx = 0, cy = 0, x = 0, y = 0) => {
      points.push([px(cx), py(cy)], [px(x), py(y)]);
    },
    arc: (x = 0, y = 0, r = 0) => {
      points.push([px(x - r), py(y - r)], [px(x + r), py(y + r)]);
    },
    ellipse: (x = 0, y = 0, rx = 0, ry = 0) => {
      points.push([px(x - rx), py(y - ry)], [px(x + rx), py(y + ry)]);
    },
    rect: (x = 0, y = 0, w = 0, h = 0) => {
      points.push([px(x), py(y)], [px(x + w), py(y + h)]);
    },
    fill: () => flush('fill'),
    stroke: () => flush('stroke'),
    fillRect: (x = 0, y = 0, w = 0, h = 0) => {
      add(x, y, x + w, y + h, paint('fill'));
    },
    strokeRect: (x = 0, y = 0, w = 0, h = 0) => {
      add(x, y, x + w, y + h, paint('stroke'));
    },
    drawImage: (...a: number[]) => {
      // (image, x, y), (image, x, y, w, h) or the nine-argument form: the image itself is not a number
      const n = a.length;
      const [x = 0, y = 0, w = 16, h = 16] =
        n >= 9 ? [a[5], a[6], a[7], a[8]] : [a[1], a[2], a[3], a[4]];
      add(x, y, x + w, y + h, 'image');
    },
  };
  const proxy: unknown = new Proxy(state, {
    get: (target, key) => {
      if (typeof key === 'string' && key in methods) return methods[key];
      if (key in target) return Reflect.get(target, key) as unknown;
      if (key === 'createLinearGradient' || key === 'createRadialGradient') {
        return () => ({ addColorStop: () => undefined });
      }
      if (key === 'measureText') return () => ({ width: 0 });
      return () => undefined;
    },
    set: (target, key, value: unknown) => {
      target[key as string] = value;
      return true;
    },
  });
  return proxy as CanvasRenderingContext2D;
}

const tiles = new Proxy({}, { get: () => ({ width: 16, height: 16 }) }) as Record<
  string,
  HTMLImageElement
>;

const STEP = 2;
/** Set `POP_DENSE=1` to compare every pair of neighbouring scroll positions (slow), to catch a wrap that happens once per cycle. */
const DENSE = process.env.POP_DENSE !== undefined;

function frame(
  scene: (typeof SCENES)[number],
  level: number,
  time: SceneEnv['time'],
  scroll: number,
): Shape[] {
  const shapes: Shape[] = [];
  const env: SceneEnv = {
    ctx: recorder(shapes),
    time,
    t: 3.2,
    scroll,
    tiles,
    journey: true,
    arrivedFor: null,
    level,
  };
  scene.journey?.(env);
  scene.levelItems?.(env).forEach((item) => item.draw());
  return shapes;
}

/** Shapes that show up inside the picture at `scroll + STEP` without having slid in from a neighbour. */
function pops(
  scene: (typeof SCENES)[number],
  level: number,
  time: SceneEnv['time'],
  scroll: number,
): Shape[] {
  const before = frame(scene, level, time, scroll);
  const after = frame(scene, level, time, scroll + STEP);
  // Animated parts (flames, glows, neon) change size, height and alpha with the scroll but stay where
  // they are: they match a shape of the same color that is close, whatever its size.
  const color = (s: Shape): string =>
    s.style.replace(/:[0-9.]+$/, '').replace(/rgba\(([^,]+,[^,]+,[^,]+),[^)]*\)/, 'rgba($1)');
  const buckets = new Map<string, Shape[]>();
  for (const s of before) buckets.set(color(s), [...(buckets.get(color(s)) ?? []), s]);
  const near = (a: Shape, b: Shape): boolean =>
    Math.abs((a.x0 + a.x1) / 2 - (b.x0 + b.x1) / 2) <= STEP + 3 &&
    Math.abs((a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2) <= 8 &&
    Math.abs(a.x1 - a.x0 - (b.x1 - b.x0)) <= 10;
  const width = SCENE_W;
  return after.filter((s) => {
    const w = s.x1 - s.x0;
    // only what sits wholly inside the picture and is small enough to be an object, not a backdrop
    // sparks and embers are one or two pixels and live and die on their own
    if (s.x0 < 6 || s.x1 > width - 6 || w > width / 3 || w < 3) return false;
    return !(buckets.get(color(s)) ?? []).some((c) => near(s, c));
  });
}

afterEach(() => setSceneWidth(PHONE_SCENE_W));

describe('journey scenery never pops into the picture', () => {
  for (const width of [PHONE_SCENE_W, 915, 1400]) {
    it(`at ${width} px wide, no object appears inside the picture while the scenery scrolls`, () => {
      setSceneWidth(width);
      const found = new Map<string, number>();
      for (const scene of SCENES) {
        for (let level = 1; level <= (scene.levels ?? 1); level++) {
          for (const { value: time } of DENSE
            ? TIMES.filter((t) => t.value === 'afternoon')
            : TIMES) {
            for (let scroll = 11; scroll < 2400; scroll += DENSE ? STEP : 307) {
              const popped = pops(scene, level, time, scroll);
              if (popped.length === 0) continue;
              const name = `${scene.id} level ${level} ${time}`;
              found.set(name, (found.get(name) ?? 0) + popped.length);
            }
          }
        }
      }
      expect([...found.entries()]).toEqual([]);
    }, 60_000);
  }
});
