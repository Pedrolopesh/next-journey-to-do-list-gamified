import { SCENE_W, type SceneEnv, type TimeOfDay } from './types';

/** Fixed pseudo-random generator: the same seed always draws the same scene. */
export function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rect(
  env: SceneEnv,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  env.ctx.fillStyle = color;
  env.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Pixel art block: 1 px outline, color, highlight on top and shadow below. */
export function shadedBlock(
  env: SceneEnv,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  dark: string,
  light: string,
  outline: string,
): void {
  rect(env, x - 1, y - 1, w + 2, h + 2, outline);
  rect(env, x, y, w, h, fill);
  rect(env, x, y, w, 1, light);
  rect(env, x, y + h - 1, w, 1, dark);
}

/** How far past either edge of the screen an object can be and still be drawn. */
const SCROLL_MARGIN = 100;

/**
 * Screen position of a scrolling scenery object: the scenery passes from right to left and
 * restarts every `period` px. A `factor` below 1 makes distant layers move slower.
 */
export function scrolled(world: number, scroll: number, period: number, factor = 1): number {
  return ((((world - scroll * factor + SCROLL_MARGIN) % period) + period) % period) - SCROLL_MARGIN;
}

/**
 * Every screen position of a scrolling object, one per repetition of the world. The wide strip
 * shows more than one `period`, and an object that is drawn once per cycle would pop into view
 * inside the picture instead of entering from its edge.
 */
export function scrolledAll(world: number, scroll: number, period: number, factor = 1): number[] {
  const copies = Math.max(1, Math.ceil((SCENE_W + 2 * SCROLL_MARGIN) / period));
  const span = period * copies;
  return Array.from({ length: copies }, (_, copy) =>
    scrolled(world + copy * period, scroll, span, factor),
  );
}

/** Picks a value according to the time of day. */
export function byTime<T>(time: TimeOfDay, morning: T, afternoon: T, night: T): T {
  return time === 'morning' ? morning : time === 'afternoon' ? afternoon : night;
}

/** Horizontal color bands (gradient in "steps", as in pixel art). */
export function bands(
  env: SceneEnv,
  x: number,
  y: number,
  w: number,
  h: number,
  colors: string[],
): void {
  const step = h / colors.length;
  colors.forEach((color, i) => {
    rect(env, x, y + i * step, w, Math.ceil(step) + 1, color);
  });
}

/** Soft cloud: several "puffs" with a shadow underneath (vector, no jaggies). */
function cloud(env: SceneEnv, x: number, y: number, size: number, color: string): void {
  const { ctx } = env;
  const puffs: [number, number, number][] = [
    [0, 2, 5],
    [8, -2, 8],
    [17, 0, 7],
    [24, 3, 5],
    [12, 3, 7],
  ];
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = '#5b6b9a';
  for (const [dx, dy, r] of puffs) {
    ctx.beginPath();
    ctx.arc(x + dx * size, y + (dy + 2) * size, r * size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  for (const [dx, dy, r] of puffs) {
    ctx.beginPath();
    ctx.arc(x + dx * size, y + dy * size, r * size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Soft (radial) glow around a point, adding light. */
export function glow(
  env: SceneEnv,
  x: number,
  y: number,
  radius: number,
  rgb: [number, number, number],
  alpha: number,
): void {
  const { ctx } = env;
  const [r, g, b] = rgb;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, `rgba(${r},${g},${b},${alpha})`);
  gradient.addColorStop(0.35, `rgba(${r},${g},${b},${alpha * 0.4})`);
  gradient.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

/** Repeats a 32x32 tile over an area, with an optional horizontal offset. */
export function tileArea(
  env: SceneEnv,
  image: HTMLImageElement | undefined,
  sx: number,
  sy: number,
  x: number,
  y: number,
  w: number,
  h: number,
  shift = 0,
): void {
  if (!image) return;
  const { ctx } = env;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const start = -(((shift % 32) + 32) % 32);
  for (let ty = y; ty < y + h; ty += 32) {
    for (let tx = x + start; tx < x + w; tx += 32)
      ctx.drawImage(image, sx, sy, 32, 32, tx, ty, 32, 32);
  }
  ctx.restore();
}

export function sprite(
  env: SceneEnv,
  image: HTMLImageElement | undefined,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
): void {
  if (image) env.ctx.drawImage(image, sx, sy, sw, sh, Math.round(dx), Math.round(dy), sw, sh);
}

/** Continuous vertical gradient (sky, haze) from the list of colors. */
export function gradientRect(
  env: SceneEnv,
  x: number,
  y: number,
  w: number,
  h: number,
  colors: string[],
): void {
  const gradient = env.ctx.createLinearGradient(0, y, 0, y + h);
  colors.forEach((color, i) => gradient.addColorStop(i / Math.max(1, colors.length - 1), color));
  env.ctx.fillStyle = gradient;
  env.ctx.fillRect(x, y, w, h);
}

/** Twinkling stars, only at night. */
export function stars(
  env: SceneEnv,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  count = 40,
): void {
  if (env.time !== 'night') return;
  const { ctx } = env;
  const random = rng(seed);
  for (let i = 0; i < count; i++) {
    const sx = x + random() * w;
    const sy = y + random() * h;
    const phase = random() * 6;
    const size = random() > 0.85 ? 1.1 : 0.6;
    const alpha = 0.55 + 0.45 * Math.sin(env.t * 2 + phase);
    ctx.fillStyle = `rgba(255,246,216,${Math.max(0.15, alpha)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Sun (morning low, afternoon high) or full moon (night) with a glow around it. */
export function celestial(env: SceneEnv, x: number, y: number, w: number, h: number): void {
  const { ctx } = env;
  if (env.time === 'night') {
    const mx = x + w * 0.78;
    const my = y + h * 0.28;
    glow(env, mx, my, 34, [170, 190, 255], 0.35);
    ctx.fillStyle = '#eef2ff';
    ctx.beginPath();
    ctx.arc(mx, my, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(150,160,200,0.45)';
    for (const [dx, dy, r] of [
      [-3, -2, 2.2],
      [3, 2, 1.8],
      [1, -4, 1.2],
    ] as const) {
      ctx.beginPath();
      ctx.arc(mx + dx, my + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const morning = env.time === 'morning';
  const sx = x + w * (morning ? 0.22 : 0.76);
  const sy = y + h * (morning ? 0.78 : 0.24);
  glow(env, sx, sy, morning ? 70 : 60, morning ? [255, 190, 120] : [255, 240, 190], 0.55);
  const core = ctx.createRadialGradient(sx, sy, 0, sx, sy, 11);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.7, morning ? '#ffe2a0' : '#fff6c4');
  core.addColorStop(1, morning ? '#ffc680' : '#ffe48a');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(sx, sy, 11, 0, Math.PI * 2);
  ctx.fill();
}

const SKY_STOPS: Record<TimeOfDay, string[]> = {
  morning: ['#4f63b0', '#8a7cc0', '#d79bb4', '#f6b39a', '#ffd9a0'],
  afternoon: ['#2b7bd6', '#5aa5e8', '#8cc6f2', '#c4e2f8', '#e4f2fb'],
  night: ['#03061a', '#0a1236', '#14214f', '#22356b'],
};

/** Complete sky of an area: gradient, stars, celestial body and slowly drifting clouds. */
export function sky(
  env: SceneEnv,
  x: number,
  y: number,
  w: number,
  h: number,
  withClouds = true,
): void {
  const { ctx } = env;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  gradientRect(env, x, y, w, h, SKY_STOPS[env.time]);
  stars(env, x, y, w, h * 0.75, 7, Math.round(w / 6));
  celestial(env, x, y, w, h);
  if (withClouds) {
    const color = env.time === 'night' ? '#3a4a80' : env.time === 'morning' ? '#ffe6da' : '#ffffff';
    const span = w + 90;
    const drift = (env.t * 3) % span;
    cloud(env, x + ((drift + 30) % span) - 45, y + h * 0.3, 1, color);
    cloud(env, x + ((drift + 190) % span) - 45, y + h * 0.55, 1.2, color);
    if (w > 200) cloud(env, x + ((drift + 330) % span) - 45, y + h * 0.18, 0.8, color);
  }
  ctx.restore();
}

/** Small flame (torches, fireplace, bonfire) that dances. */
export function flame(env: SceneEnv, x: number, y: number, size = 1): void {
  const wobble = Math.sin(env.t * 11 + x) > 0 ? 1 : 0;
  rect(env, x - 2 * size, y - 3 * size, 4 * size, 4 * size, '#d9480f');
  rect(env, x - 1 * size, y - (5 + wobble) * size, 3 * size, 5 * size, '#ff922b');
  rect(env, x - 1 * size + wobble, y - (7 + wobble) * size, 1 * size + 1, 4 * size, '#ffd43b');
}

/** Portal at the end of the journey: opens gradually, with a blue and purple ring and a spinning core. */
export function portal(env: SceneEnv, since: number, baseY: number): void {
  if (env.hidePortal) return;
  const { ctx } = env;
  const open = Math.min(1, since / 0.9);
  const cx = 350;
  const cy = baseY - 22;
  const rx = 15 * open;
  const ry = 30 * open;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 6, rx + 4, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const glowing = ctx.createRadialGradient(cx, cy, 2, cx, cy, ry + 14);
  glowing.addColorStop(0, 'rgba(160,120,255,0.55)');
  glowing.addColorStop(1, 'rgba(160,120,255,0)');
  ctx.fillStyle = glowing;
  ctx.fillRect(cx - ry - 14, cy - ry - 14, (ry + 14) * 2, (ry + 14) * 2);
  ctx.fillStyle = '#2a1458';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx + 3, ry + 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b3fe0';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const turn = env.t * 1.6 + i * 1.57;
    ctx.fillStyle = i % 2 ? '#a98bff' : '#45c8ff';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * (0.85 - i * 0.18), ry * (0.85 - i * 0.18), turn, 0, Math.PI * 1.1);
    ctx.fill();
  }
  ctx.fillStyle = '#e9e0ff';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.2, ry * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
