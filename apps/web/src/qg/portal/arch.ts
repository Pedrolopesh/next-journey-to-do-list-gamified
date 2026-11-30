import { glow } from '../scenes/draw';
import type { SceneEnv } from '../scenes/types';
import type { PortalFrame } from './timeline';

type Ornament = 'shells' | 'neon' | 'moss' | 'trim' | 'flowers' | 'cracks';

export type ArchTheme = {
  outline: string;
  shadow: string;
  stone: string;
  light: string;
  /** From the deep part of the light to its core. */
  energy: [string, string, string, string];
  glow: [number, number, number];
  ornament: Ornament;
  /** Color of the ornament. */
  accent: string;
};

/** One arch per story: the same shape, with the material and the light of the place. */
export const ARCH_THEMES: Record<string, ArchTheme> = {
  beach: {
    outline: '#3d2a17',
    shadow: '#9a7648',
    stone: '#c9a46a',
    light: '#edd39c',
    energy: ['#0b4f7a', '#1190b8', '#55dbe3', '#eaffff'],
    glow: [90, 225, 235],
    ornament: 'shells',
    accent: '#fff2e0',
  },
  rooftop: {
    outline: '#14161f',
    shadow: '#3a4052',
    stone: '#586077',
    light: '#7f89a3',
    energy: ['#2a0f5c', '#7a22b8', '#f04fd0', '#ffe6fb'],
    glow: [240, 90, 215],
    ornament: 'neon',
    accent: '#45e8ff',
  },
  zombie: {
    outline: '#161b14',
    shadow: '#454d40',
    stone: '#656e5c',
    light: '#89917c',
    energy: ['#0f3a14', '#2f7d22', '#8ee03c', '#f2ffd0'],
    glow: [140, 225, 70],
    ornament: 'moss',
    accent: '#3f7a2a',
  },
  castle: {
    outline: '#191722',
    shadow: '#55556a',
    stone: '#7b7b92',
    light: '#a8a8bc',
    energy: ['#2c1a6b', '#4d3fc4', '#8fa2ff', '#f0f3ff'],
    glow: [130, 150, 255],
    ornament: 'trim',
    accent: '#f2c14e',
  },
  paradise: {
    outline: '#4a3f52',
    shadow: '#b7aec2',
    stone: '#dcd5e2',
    light: '#fbf8ff',
    energy: ['#3a6fc0', '#7cc0f0', '#ffd7ee', '#fffdf2'],
    glow: [255, 220, 245],
    ornament: 'flowers',
    accent: '#f287b7',
  },
  hell: {
    outline: '#100807',
    shadow: '#2c1d1c',
    stone: '#46302d',
    light: '#664641',
    energy: ['#5a0b06', '#c0260c', '#ff8a1f', '#fff2bd'],
    glow: [255, 110, 40],
    ornament: 'cracks',
    accent: '#ff7a1a',
  },
};

export const archTheme = (sceneId: string): ArchTheme =>
  ARCH_THEMES[sceneId] ?? (ARCH_THEMES.castle as ArchTheme);

/** Horizontal center of the arch on the 390 px scene. */
export const ARCH_X = 346;
/** Radius of the opening, height of its straight part and width of the stone. */
const INNER = 18;
const STRAIGHT = 40;
const STONE = 10;
const OUTER = INNER + STONE;
const HEIGHT = STRAIGHT + OUTER;
const PLINTH = 4;

/** Inside an arch shape of radius `radius` (x from the middle, y up from the foot). */
function inArch(dx: number, up: number, radius: number): boolean {
  if (up < 0) return false;
  if (up <= STRAIGHT) return Math.abs(dx) <= radius;
  return dx * dx + (up - STRAIGHT) ** 2 <= radius * radius;
}

const isStone = (dx: number, up: number): boolean =>
  inArch(dx, up, OUTER) && !inArch(dx, up, INNER);

/** Which block of the arch a stone pixel belongs to: where the neighbor differs there is a joint. */
function blockOf(dx: number, up: number): string {
  if (up <= STRAIGHT) return `p${dx < 0 ? 'l' : 'r'}${Math.floor((up + 6) / 12)}`;
  const angle = Math.atan2(up - STRAIGHT, dx);
  return `a${Math.floor((angle / Math.PI) * 7)}`;
}

function dot(env: SceneEnv, x: number, y: number, color: string, size = 1): void {
  env.ctx.fillStyle = color;
  env.ctx.fillRect(x, y, size, size);
}

/** Light inside the arch: a spiral drawn in 2 px cells and a few frames per second, like a sprite. */
function energy(env: SceneEnv, theme: ArchTheme, cx: number, base: number, open: number): void {
  const frame = Math.floor(env.t * 12) / 12;
  const middle = STRAIGHT * 0.72;
  const reach = open * 52;
  const [deep, mid, bright, core] = theme.energy;
  for (let x = -INNER; x < INNER; x += 2) {
    for (let up = 0; up < STRAIGHT + INNER; up += 2) {
      const dx = x + 1;
      if (!inArch(dx, up + 1, INNER)) continue;
      const dy = (up + 1 - middle) * 0.75;
      const distance = Math.hypot(dx, dy);
      if (distance > reach) continue;
      const wave = Math.sin(3 * Math.atan2(dy, dx) + distance * 0.42 - frame * 6);
      let color = wave > 0.6 ? bright : wave > -0.15 ? mid : deep;
      if (distance < 4 + Math.sin(frame * 5)) color = core;
      // The edge of the opening light is the brightest part
      else if (open < 1 && distance > reach - 3) color = core;
      dot(env, cx + x, base - up - 2, color, 2);
    }
  }
}

function stones(env: SceneEnv, theme: ArchTheme, cx: number, base: number): void {
  for (let x = -OUTER - 1; x <= OUTER; x++) {
    for (let up = 0; up <= HEIGHT; up++) {
      const dx = x + 0.5;
      const dy = up + 0.5;
      if (!isStone(dx, dy)) continue;
      const edge =
        !isStone(dx - 1, dy) ||
        !isStone(dx + 1, dy) ||
        !isStone(dx, dy + 1) ||
        (dy > 1 && !isStone(dx, dy - 1));
      const joint =
        blockOf(dx, dy) !== blockOf(dx + 1, dy) || blockOf(dx, dy) !== blockOf(dx, dy + 1);
      // Light comes from the upper left
      const lit = !isStone(dx - 2, dy) || !isStone(dx, dy + 2);
      const dark = !isStone(dx + 2, dy) || !isStone(dx, dy - 2);
      const color = edge || joint ? theme.outline : lit ? theme.light : dark ? theme.shadow : null;
      dot(env, cx + x, base - up - 1, color ?? theme.stone);
    }
  }
  // Base of the arch
  for (const side of [-1, 1]) {
    const left = side < 0 ? cx - OUTER - 3 : cx + INNER - 2;
    env.ctx.fillStyle = theme.outline;
    env.ctx.fillRect(left, base - 1, STONE + 5, PLINTH + 2);
    env.ctx.fillStyle = theme.shadow;
    env.ctx.fillRect(left + 1, base, STONE + 3, PLINTH);
    env.ctx.fillStyle = theme.light;
    env.ctx.fillRect(left + 1, base, STONE + 3, 1);
  }
}

/** Gems on the arch: they light up one after the other while the portal opens. */
function runes(env: SceneEnv, theme: ArchTheme, cx: number, base: number, open: number): void {
  const middle = INNER + STONE / 2;
  const spots: [number, number][] = [
    [-middle, 12],
    [middle, 12],
    [-middle, 30],
    [middle, 30],
    [0, STRAIGHT + middle],
  ];
  spots.forEach(([x, up], index) => {
    const on = open > index / spots.length;
    const px = Math.round(cx + x);
    const py = base - up;
    env.ctx.fillStyle = theme.outline;
    env.ctx.fillRect(px - 2, py - 3, 4, 6);
    env.ctx.fillStyle = on ? theme.energy[2] : theme.shadow;
    env.ctx.fillRect(px - 1, py - 2, 2, 4);
    if (on && Math.sin(env.t * 6 + index) > 0.2) dot(env, px - 1, py - 2, theme.energy[3]);
  });
}

function ornament(env: SceneEnv, theme: ArchTheme, cx: number, base: number, open: number): void {
  const { ctx } = env;
  const color = theme.accent;
  const along = (radius: number, step: number, draw: (x: number, y: number) => void): void => {
    for (let up = 2; up < STRAIGHT; up += step) {
      draw(cx - radius, base - up);
      draw(cx + radius - 1, base - up);
    }
    for (let angle = 0; angle <= Math.PI; angle += step / radius) {
      draw(
        Math.round(cx + Math.cos(angle) * radius),
        Math.round(base - STRAIGHT - Math.sin(angle) * radius),
      );
    }
  };
  switch (theme.ornament) {
    case 'neon':
      // A tube around the opening, off until the portal starts
      along(INNER + 2, 1, (x, y) => dot(env, x, y, open > 0 ? color : theme.shadow));
      break;
    case 'trim':
      along(OUTER - 3, 2, (x, y) => dot(env, x, y, color));
      ctx.fillStyle = color;
      ctx.fillRect(cx - 4, base - HEIGHT - 3, 8, 3);
      ctx.fillRect(cx - 1, base - HEIGHT - 6, 2, 3);
      break;
    case 'moss':
    case 'flowers': {
      const spots = [
        [-27, 4],
        [-24, 22],
        [-26, 42],
        [-17, 58],
        [-4, 66],
        [13, 62],
        [23, 50],
        [26, 8],
      ] as const;
      spots.forEach(([x, up], index) => {
        ctx.fillStyle = theme.ornament === 'moss' ? color : '#6fae6a';
        ctx.fillRect(cx + x - 3, base - up, 7, 3);
        ctx.fillRect(cx + x - 1, base - up - 2, 4, 7);
        if (theme.ornament === 'flowers') {
          dot(env, cx + x - 1, base - up - 1, index % 2 ? color : '#ffffff', 3);
        } else if (index % 3 === 0) {
          ctx.fillRect(cx + x, base - up + 5, 1, 6);
        }
      });
      break;
    }
    case 'shells':
      for (const [x, up] of [
        [-23, 3],
        [24, 3],
        [0, HEIGHT - 1],
      ] as const) {
        ctx.fillStyle = theme.outline;
        ctx.fillRect(cx + x - 4, base - up - 4, 9, 6);
        ctx.fillStyle = color;
        ctx.fillRect(cx + x - 3, base - up - 2, 7, 3);
        ctx.fillRect(cx + x - 2, base - up - 3, 5, 1);
        ctx.fillStyle = '#e8a27c';
        ctx.fillRect(cx + x, base - up - 2, 1, 3);
        ctx.fillRect(cx + x - 2, base - up - 1, 1, 2);
        ctx.fillRect(cx + x + 2, base - up - 1, 1, 2);
      }
      break;
    case 'cracks': {
      const pulse = Math.sin(env.t * 4) > 0 ? color : theme.energy[1];
      for (const [x, up, step] of [
        [-25, 18, 1],
        [22, 26, -1],
        [-18, 52, 1],
        [14, 58, -1],
      ] as const) {
        for (let i = 0; i < 6; i++) {
          dot(env, cx + x + (i % 3) * step, base - up + i, pulse);
        }
      }
      // Horns
      ctx.fillStyle = theme.outline;
      for (const side of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          const width = 5 - Math.floor(i / 2);
          ctx.fillRect(cx + side * (19 + i) - width / 2, base - 58 - i * 2, width, 3);
        }
      }
      break;
    }
  }
}

/** Specks of light being pulled into the portal. */
function motes(env: SceneEnv, theme: ArchTheme, cx: number, base: number, open: number): void {
  const middle = base - STRAIGHT * 0.72;
  for (let i = 0; i < 14; i++) {
    const life = (env.t * 0.7 + i * 0.171) % 1;
    const angle = i * 2.39 + life * 1.4;
    const radius = (1 - life) * 46 + 6;
    env.ctx.globalAlpha = open * Math.min(1, life * 2);
    dot(
      env,
      Math.round(cx + Math.cos(angle) * radius),
      Math.round(Math.min(base - 1, middle + Math.sin(angle) * radius * 0.8)),
      theme.energy[i % 2 ? 2 : 3],
      i % 3 === 0 ? 2 : 1,
    );
  }
  env.ctx.globalAlpha = 1;
}

/** The arch standing on the walking lane (`foot`), at the moment described by `frame`. */
export function drawArch(
  env: SceneEnv,
  theme: ArchTheme,
  frame: PortalFrame,
  foot: number,
  cx = ARCH_X,
): void {
  const { ctx } = env;
  const base = foot - 2;
  const { rise, open } = frame;
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${0.28 * rise})`;
  ctx.beginPath();
  ctx.ellipse(cx, base + PLINTH, OUTER + 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (open > 0) glow(env, cx, base - STRAIGHT * 0.72, 62, theme.glow, 0.45 * open);

  // The arch comes out of the ground: what is below the foot line stays hidden
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - OUTER - 20, base - HEIGHT - 24, (OUTER + 20) * 2, HEIGHT + 24 + PLINTH + 1);
  ctx.clip();
  ctx.translate(0, Math.round((1 - rise) * (HEIGHT + 8)));
  if (open > 0) energy(env, theme, cx, base, open);
  stones(env, theme, cx, base);
  runes(env, theme, cx, base, open);
  ornament(env, theme, cx, base, open);
  ctx.restore();

  // Dust while the stone comes out
  if (rise > 0 && rise < 1) {
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1;
      const spread = 18 + ((i * 7) % 20) + rise * 12;
      dot(env, cx + side * spread, base + 2 - ((i * 5) % 9), theme.light, 2);
    }
  }
  if (open > 0) motes(env, theme, cx, base, open);
  ctx.restore();
}
