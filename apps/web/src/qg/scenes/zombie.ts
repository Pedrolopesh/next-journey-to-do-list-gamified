import { celestial, gradientRect, portal, rect, rng, scrolledAll, stars, tileArea } from './draw';
import { drawLampCones, drawLampPost, type Lamp, lampLights } from './lampposts';
import type { ExtraCharacter, Light, SceneDef, SceneEnv, TimeOfDay } from './types';
import { SCENE_H, SCENE_W } from './types';
import {
  parkedHeli,
  ZOMBIE_GROUND,
  ZOMBIE_LEVEL_COUNT,
  ZOMBIE_LEVELS,
  zombieExtras,
  zombieJourneyExtras,
  zombieLevelLayers,
} from './zombie-levels';
import { barrel, block, crate, heliBody, miniZombie, OUT, sandbags, sign } from './zombie-props';

const HORIZON = 120;
const FENCE_BASE = 160;
const FENCE_H = 28;

const SKY_BY_TIME: Record<TimeOfDay, string[]> = {
  morning: ['#5a6fb0', '#b98ab0', '#f0a888', '#ffd49c'],
  afternoon: ['#3c86d8', '#78b4ec', '#b8d8f4', '#f0e6c8'],
  night: ['#03061a', '#0a1236', '#18255a', '#3a3050'],
};

/** Posts at the front corners of the fence, with the lamp facing the zombies outside. */
const LAMPS: Lamp[] = [
  { x: 72, baseY: 198, h: 84, dir: -1 },
  { x: 318, baseY: 198, h: 84, dir: 1 },
];
const CROWD_X = [40, SCENE_W - 40];
const CROWD_FEET = 188;

type Panel = { ax: number; ay: number; ah: number; bx: number; by: number; bh: number };

/** Fence on three sides (back and sides) and the front open to the player. */
const BACK: Panel = { ax: 90, ay: FENCE_BASE, ah: FENCE_H, bx: 300, by: FENCE_BASE, bh: FENCE_H };
/** The sides follow the floor edge and leave through the bottom of the scene: the enclosure closes on both sides. */
const LEFT: Panel = { ax: 90, ay: FENCE_BASE, ah: FENCE_H, bx: 61, by: 222, bh: 46 };
const RIGHT: Panel = { ax: 300, ay: FENCE_BASE, ah: FENCE_H, bx: 329, by: 222, bh: 46 };

function at(p: Panel, u: number): { x: number; base: number; h: number } {
  return {
    x: p.ax + (p.bx - p.ax) * u,
    base: p.ay + (p.by - p.ay) * u,
    h: p.ah + (p.bh - p.ah) * u,
  };
}

/** Sparks on the electric fence: same calculation for the drawing and for the light. */
function sparks(t: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const slot = Math.floor(t * 8);
  [BACK, LEFT, RIGHT].forEach((panel, i) => {
    const random = rng(slot * 7 + i * 13 + 3);
    if (random() > 0.42) return;
    const point = at(panel, 0.12 + random() * 0.8);
    out.push({ x: point.x, y: point.base - point.h - 3 });
  });
  return out;
}

/** Helicopter position: crosses the scene from left to right and starts over. */
function heliPos(t: number): { x: number; y: number } {
  return { x: ((t * 34) % (SCENE_W + 120)) - 60, y: 46 + Math.sin(t * 1.4) * 3 };
}

function dunes(env: SceneEnv): void {
  const { ctx } = env;
  // Distant mountains
  ctx.fillStyle = '#a58468';
  ctx.beginPath();
  ctx.moveTo(0, HORIZON);
  for (let x = 0; x <= SCENE_W; x += 10)
    ctx.lineTo(x, HORIZON - 7 - Math.abs(Math.sin(x * 0.045 + 1)) * 12);
  ctx.lineTo(SCENE_W, HORIZON);
  ctx.fill();
  // Dunes in two layers
  for (const [base, amp, phase, color] of [
    [HORIZON + 1, 4, 0.5, '#c99a66'],
    [HORIZON + 8, 5, 2.2, '#d6aa70'],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 140);
    for (let x = 0; x <= SCENE_W; x += 6)
      ctx.lineTo(x, base + Math.sin(x * 0.021 + phase) * amp + Math.sin(x * 0.07) * 1.2);
    ctx.lineTo(SCENE_W, 140);
    ctx.fill();
  }
}

export function cactus(env: SceneEnv, x: number, base: number): void {
  const body = '#4f7a3a';
  rect(env, x - 1, base - 20, 6, 21, OUT);
  rect(env, x, base - 19, 4, 19, body);
  rect(env, x, base - 19, 1, 19, '#7fae5c');
  rect(env, x - 5, base - 13, 6, 5, OUT);
  rect(env, x - 4, base - 12, 4, 3, body);
  rect(env, x - 5, base - 17, 3, 6, OUT);
  rect(env, x - 4, base - 16, 1, 5, body);
}

function hangar(env: SceneEnv, cx: number, base: number): void {
  const rx = 38;
  const ry = 24;
  const top = base - 38;
  const arcY = top + ry;
  for (let y = top; y < base; y++) {
    const half =
      y < arcY ? Math.round(rx * Math.sqrt(1 - ((arcY - y) / ry) * ((arcY - y) / ry))) : rx;
    if (half <= 0) continue;
    rect(env, cx - half, y, half * 2, 1, y - top < 3 ? '#8d9a68' : '#6b7a4a');
    rect(env, cx - half - 1, y, 1, 1, OUT);
    rect(env, cx + half, y, 1, 1, OUT);
    rect(env, cx + half - 3, y, 3, 1, '#566339');
    for (let k = -rx; k <= rx; k += 8)
      if (Math.abs(k) < half - 1) rect(env, cx + k, y, 1, 1, '#566339');
  }
  rect(env, cx - rx - 1, base - 1, rx * 2 + 2, 1, OUT);
  // gate
  block(env, cx - 11, base - 20, 22, 20, '#2c3326', '#1b1f17', '#4a5340');
  rect(env, cx, base - 20, 1, 20, OUT);
}

function radar(env: SceneEnv, x: number, base: number): void {
  const { ctx } = env;
  block(env, x - 1, base - 20, 3, 20, '#6e757c', '#4a5056', '#9aa1a8');
  const rx = 2 + 11 * Math.abs(Math.cos(env.t * 0.7));
  ctx.fillStyle = OUT;
  ctx.beginPath();
  ctx.ellipse(x, base - 26, rx + 1, 8, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9ced3';
  ctx.beginPath();
  ctx.ellipse(x, base - 26, rx, 7, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d949b';
  ctx.beginPath();
  ctx.ellipse(x + 1, base - 25, Math.max(1, rx - 3), 4, -0.3, 0, Math.PI * 2);
  ctx.fill();
  rect(env, x, base - 34, 1, 7, OUT);
  rect(env, x - 1, base - 35, 3, 2, '#d34a3a');
}

function tower(env: SceneEnv, x: number, base: number): void {
  const night = env.time === 'night';
  // legs and crosspieces
  for (const dx of [-8, 6]) {
    rect(env, x + dx - 1, base - 40, 4, 40, OUT);
    rect(env, x + dx, base - 40, 2, 40, '#5a6048');
  }
  for (let k = 0; k < 3; k++) rect(env, x - 8, base - 12 - k * 13, 16, 2, '#4a5038');
  // cabin
  block(env, x - 11, base - 54, 24, 14, '#58634a', '#3e4733', '#7c886a');
  rect(env, x - 8, base - 51, 18, 5, night ? '#ffd980' : '#bfe0e8');
  rect(env, x + 1, base - 51, 1, 5, OUT);
  // roof and antenna
  rect(env, x - 13, base - 57, 28, 3, OUT);
  rect(env, x - 12, base - 56, 26, 1, '#7d8a62');
  rect(env, x + 1, base - 66, 1, 9, OUT);
  rect(env, x, base - 67, 3, 2, Math.sin(env.t * 4) > 0 ? '#ff4a3a' : '#7a2a24');
  // searchlight that sweeps the base at night
  if (night) {
    const { ctx } = env;
    const angle = 1.25 + Math.sin(env.t * 0.6) * 0.55;
    const sx = x - 11;
    const sy = base - 48;
    const reach = 110;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const beam = ctx.createLinearGradient(
      sx,
      sy,
      sx + Math.cos(angle) * reach,
      sy + Math.sin(angle) * reach,
    );
    beam.addColorStop(0, 'rgba(255,240,190,0.5)');
    beam.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(angle - 0.12) * reach, sy + Math.sin(angle - 0.12) * reach);
    ctx.lineTo(sx + Math.cos(angle + 0.12) * reach, sy + Math.sin(angle + 0.12) * reach);
    ctx.fill();
    ctx.restore();
  }
}

export function flag(env: SceneEnv, x: number, base: number): void {
  rect(env, x - 1, base - 42, 3, 42, OUT);
  rect(env, x, base - 41, 1, 41, '#a8aeb4');
  for (let i = 0; i < 16; i++) {
    const wave = Math.round(Math.sin(env.t * 4 + i * 0.5) * 1.5);
    rect(env, x + 2 + i, base - 40 + wave, 1, 9, OUT);
    rect(env, x + 2 + i, base - 39 + wave, 1, 7, i % 5 === 4 ? '#8a2420' : '#b5322e');
  }
}

/** Wire mesh panel with posts, electric wires and insulators. */
function fence(env: SceneEnv, p: Panel, postEvery: number): void {
  const { ctx } = env;
  const tl = { x: p.ax, y: p.ay - p.ah };
  const tr = { x: p.bx, y: p.by - p.bh };
  const length = Math.hypot(p.bx - p.ax, p.by - p.ay);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.lineTo(p.bx, p.by);
  ctx.lineTo(p.ax, p.ay);
  ctx.closePath();
  ctx.fillStyle = 'rgba(170,185,195,0.14)';
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = 'rgba(210,220,228,0.55)';
  ctx.lineWidth = 0.6;
  const d = 5 / length;
  for (let u = -d; u <= 1; u += d * 0.9) {
    const top = at(p, u);
    const top2 = at(p, u + d);
    ctx.beginPath();
    ctx.moveTo(top.x, top.base - top.h);
    ctx.lineTo(top2.x, top2.base);
    ctx.moveTo(top2.x, top2.base - top2.h);
    ctx.lineTo(top.x, top.base);
    ctx.stroke();
  }
  ctx.restore();

  // top and bottom rail
  ctx.strokeStyle = '#4b535b';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.moveTo(p.ax, p.ay);
  ctx.lineTo(p.bx, p.by);
  ctx.stroke();

  // posts, insulators and two electric wires above the mesh
  const count = Math.max(1, Math.round(length / postEvery));
  for (let i = 0; i <= count; i++) {
    const u = i / count;
    const post = at(p, u);
    const top = post.base - post.h;
    rect(env, post.x - 1, top - 8, 3, post.h + 8, OUT);
    rect(env, post.x - 1, top - 7, 2, post.h + 7, '#6a727a');
    rect(env, post.x, top - 7, 1, post.h + 7, '#a0a8b0');
    rect(env, post.x - 2, top - 4, 1, 1, '#f2c230');
    rect(env, post.x - 2, top - 7, 1, 1, '#f2c230');
  }
  ctx.lineWidth = 0.7;
  for (const lift of [4, 7]) {
    ctx.strokeStyle = '#c9d0d6';
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y - lift);
    ctx.lineTo(tr.x, tr.y - lift);
    ctx.stroke();
  }
}

function helicopter(env: SceneEnv): void {
  const { ctx } = env;
  const { x, y } = heliPos(env.t);
  // shadow on the ground
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x, 199, 17, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // floodlight at night
  if (env.time === 'night') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const tx = x + 28;
    const beam = ctx.createLinearGradient(x + 7, y + 9, tx, 197);
    beam.addColorStop(0, 'rgba(255,248,210,0.55)');
    beam.addColorStop(1, 'rgba(255,248,210,0.12)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 9);
    ctx.lineTo(x + 8, y + 10);
    ctx.lineTo(tx + 14, 197);
    ctx.lineTo(tx - 14, 197);
    ctx.fill();
    ctx.restore();
  }
  heliBody(env, x, y);
}

type Crowd = { x: number; feet: number; sel: Partial<ExtraCharacter['selection']> };

const CLOTH = [
  ['torso-tshirt', 'gray', 'legs-pants', 'charcoal'],
  ['torso-longsleeve-2', 'maroon', 'legs-pants', 'navy'],
  ['torso-sleeveless-2', 'tan', 'legs-shorts', 'brown'],
  ['torso-tshirt', 'forest', 'legs-pants', 'black'],
  ['torso-cardigan', 'slate', 'legs-pants', 'charcoal'],
] as const;

const HAIRS = [null, 'hair-buzzcut', 'hair-natural', null, 'hair-curly-short', 'hair-bob'] as const;

/** 5 zombies on each side, in an irregular line against the screen. */
const CROWD_FRONT: [number, number][] = [
  [62, 174],
  [10, 178],
  [34, 186],
  [52, 196],
  [20, 204],
];
/** Rows farther back in the crowd (level 5): the same zombies, farther from the screen. */
const CROWD_BACK: [number, number][] = [
  [76, 160],
  [48, 156],
  [20, 162],
  [66, 148],
  [34, 150],
];

function crowd(side: 'left' | 'right', spots = CROWD_FRONT): ExtraCharacter[] {
  const list: Crowd[] = spots.map(([x, feet], i) => {
    const [torso, torsoColor, legs, legsColor] =
      CLOTH[(i + (side === 'left' ? 0 : 2)) % CLOTH.length] ?? CLOTH[0];
    const hair = HAIRS[(i * 2 + (side === 'left' ? 1 : 4)) % HAIRS.length] ?? null;
    return {
      x: side === 'left' ? x : SCENE_W - x,
      feet,
      sel: {
        bodyType: (i + (side === 'left' ? 0 : 1)) % 3 === 0 ? 'female' : 'male',
        skin: i % 2 ? 'zombie' : 'zombie_green',
        hair,
        hairColor: i % 2 ? 'dark_gray' : 'dark_brown',
        torso,
        torsoColor,
        legs,
        legsColor,
        feet: null,
      },
    };
  });
  // whoever is farther back (higher feet) is drawn first
  return list
    .sort((a, b) => a.feet - b.feet)
    .map((z) => ({
      x: z.x,
      feetY: z.feet,
      anim: 'idle',
      direction: side === 'left' ? 'right' : 'left',
      selection: z.sel,
    }));
}

/** Round at which the base repeats (distance traveled by the sand sidewalk). */
const JOURNEY_PERIOD = 820;
const BASE_PERIOD = 1100;
/** The background moves slower than the ground: the base passes in the background. */
const BASE_FACTOR = 0.45;
const MOUNTAIN_FACTOR = 0.04;
const BASE_LINE = 146;
const FENCE_LINE = 154;
const FENCE_TOP_H = 24;
const BASE_START = -20;
const BASE_END = 590;
const BASE_WIDTH = BASE_END - BASE_START + 40;

/** Two pointed mountains side by side, which reappear on every loop (the rest are the usual waves). */
const PEAK_PAIR_PERIOD = 900;
const PEAKS: { x: number; h: number; w: number }[] = [
  { x: 330, h: 30, w: 30 },
  { x: 372, h: 34, w: 32 },
];

/** Distant mountains: the same waves of the still scene, scrolling slowly; no seams since it is a continuous function. */
function mountainHeight(x: number): number {
  let h = 7 + Math.abs(Math.sin(x * 0.045 + 1)) * 12;
  for (const peak of PEAKS) {
    const dx = Math.abs(
      ((((x - peak.x + PEAK_PAIR_PERIOD / 2) % PEAK_PAIR_PERIOD) + PEAK_PAIR_PERIOD) %
        PEAK_PAIR_PERIOD) -
        PEAK_PAIR_PERIOD / 2,
    );
    if (dx < peak.w) h = Math.max(h, peak.h * (1 - dx / peak.w));
  }
  return h;
}

function journeyMountains(env: SceneEnv): void {
  const shift = env.scroll * MOUNTAIN_FACTOR;
  for (let x = 0; x < SCENE_W; x += 2) {
    const h = mountainHeight(x + shift);
    rect(env, x, HORIZON - h, 2, h + 1, '#a58468');
  }
}

function journeyDunes(env: SceneEnv): void {
  const { ctx } = env;
  for (const [base, amp, phase, color, factor] of [
    [HORIZON + 1, 4, 0.5, '#c99a66', 0.12],
    [HORIZON + 8, 5, 2.2, '#d6aa70', 0.2],
  ] as const) {
    const shift = env.scroll * factor;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 140);
    for (let x = 0; x <= SCENE_W; x += 6) {
      const wx = x + shift;
      ctx.lineTo(x, base + Math.sin(wx * 0.021 + phase) * amp + Math.sin(wx * 0.07) * 1.2);
    }
    ctx.lineTo(SCENE_W, 140);
    ctx.fill();
  }
}

type Walker = { x: number; feet: number; variant: number };

/** Zombies standing against the fence, in groups of different sizes. */
const walkersAt = (centers: [number, number][], seed: number): Walker[] => {
  const random = rng(seed);
  const out: Walker[] = [];
  for (const [cx, count] of centers) {
    for (let i = 0; i < count; i++) {
      out.push({
        x: cx + (i - count / 2) * 11 + random() * 6,
        feet: FENCE_LINE + 4 + Math.floor(random() * 10),
        variant: Math.floor(random() * 4),
      });
    }
  }
  return out;
};
const WALKERS = walkersAt(
  [
    [40, 3],
    [150, 2],
    [285, 4],
    [415, 3],
    [535, 2],
  ],
  5,
);
/** More groups among the usual ones, at level 5 (Evacuation): the same drawing, just more people. */
const MORE_WALKERS = walkersAt(
  [
    [95, 3],
    [215, 4],
    [350, 3],
    [475, 4],
    [575, 3],
  ],
  17,
);
function journeyFence(env: SceneEnv, dx: number): void {
  fence(
    env,
    {
      ax: dx + BASE_START,
      ay: FENCE_LINE,
      ah: FENCE_TOP_H,
      bx: dx + BASE_END,
      by: FENCE_LINE,
      bh: FENCE_TOP_H,
    },
    42,
  );
}

/** Sparks on the visible fence: the same calculation feeds the drawing and the light. */
function journeySparks(env: SceneEnv): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const slot = Math.floor(env.t * 8);
  for (const { dx } of baseSegments(env)) {
    const random = rng(slot * 7 + 3);
    if (random() > 0.5) continue;
    const x = dx + BASE_START + 20 + random() * (BASE_END - BASE_START - 40);
    if (x > 0 && x < SCENE_W) out.push({ x, y: FENCE_LINE - FENCE_TOP_H + 4 });
  }
  return out;
}

function baseSegments(env: SceneEnv): { dx: number; k: number }[] {
  const shift = env.scroll * BASE_FACTOR;
  const first = Math.floor((shift - BASE_WIDTH) / BASE_PERIOD);
  const out: { dx: number; k: number }[] = [];
  for (let k = first; k <= first + 3; k++) {
    const dx = k * BASE_PERIOD - shift;
    if (dx + BASE_START < SCENE_W + 40 && dx + BASE_END > -40) out.push({ dx, k });
  }
  return out;
}

/** Position (screen) of the base's light points: hangar lamp and tower searchlight. */
function baseLights(env: SceneEnv): Light[] {
  const out: Light[] = [];
  for (const { dx } of baseSegments(env)) {
    out.push({ x: dx + 90, y: 118, radius: 40, color: [255, 220, 150], intensity: 0.5 });
    out.push({ x: dx + 262, y: 92, radius: 30, color: [255, 220, 140], intensity: 0.6 });
    out.push({ x: dx + 400, y: 118, radius: 40, color: [255, 220, 150], intensity: 0.5 });
  }
  return out;
}

/** Journey: desert with the military base passing in the background and the character alone on the sand road. */
function journey(env: SceneEnv): void {
  gradientRect(env, 0, 0, SCENE_W, HORIZON + 16, SKY_BY_TIME[env.time]);
  stars(env, 0, 0, SCENE_W, 90, 11, 50);
  celestial(env, 0, 0, SCENE_W, HORIZON);
  journeyMountains(env);
  journeyDunes(env);
  gradientRect(env, 0, HORIZON + 8, SCENE_W, SCENE_H - HORIZON - 8, [
    '#d6aa70',
    '#cda068',
    '#c08f5a',
  ]);
  const random = rng(23);
  for (let i = 0; i < 70; i++) {
    const dark = random() > 0.5;
    const world = random() * JOURNEY_PERIOD;
    const y = 132 + random() * 88;
    const width = 2 + random() * 3;
    for (const x of scrolledAll(world, env.scroll, JOURNEY_PERIOD)) {
      rect(env, x, y, width, 1, dark ? 'rgba(120,80,40,0.22)' : 'rgba(255,230,170,0.22)');
    }
  }
  for (const { dx } of baseSegments(env)) {
    rect(
      env,
      dx + BASE_START,
      BASE_LINE,
      BASE_END - BASE_START,
      FENCE_LINE - BASE_LINE + 1,
      '#8f9088',
    );
    rect(env, dx + BASE_START, BASE_LINE, BASE_END - BASE_START, 1, 'rgba(0,0,0,0.25)');
    hangar(env, dx + 90, BASE_LINE);
    radar(env, dx + 190, BASE_LINE);
    flag(env, dx + 214, BASE_LINE);
    tower(env, dx + 262, BASE_LINE + 2);
    hangar(env, dx + 400, BASE_LINE);
    crate(env, dx + 330, BASE_LINE + 6, 11);
    crate(env, dx + 343, BASE_LINE + 6, 9);
    barrel(env, dx + 322, BASE_LINE + 8, '#3f5a2e');
    sandbags(env, dx + 470, BASE_LINE + 8, 3, 2);
    journeyFence(env, dx);
    sign(env, dx + 30, FENCE_LINE - 30);
    sign(env, dx + 300, FENCE_LINE - 30);
    sign(env, dx + 560, FENCE_LINE - 30);
    if (env.level === 5) parkedHeli(env, dx + BASE_END + 70, FENCE_LINE - 6);
    if (env.level !== 3)
      (env.level === 5 ? [...WALKERS, ...MORE_WALKERS] : WALKERS).forEach((walker, i) => {
        miniZombie(env, { ...walker, x: dx + walker.x }, i);
      });
  }
  // Zombies loose in the desert, far from the base
  for (const { dx } of baseSegments(env)) {
    if (env.level === 3) break;
    miniZombie(env, { x: dx + 780, feet: 158, variant: 1 }, 40);
    miniZombie(env, { x: dx + 960, feet: 164, variant: 3 }, 41);
  }
  const each = (world: number, paint: (x: number) => void): void => {
    for (const x of scrolledAll(world, env.scroll, JOURNEY_PERIOD)) paint(x);
  };
  each(70, (x) => cactus(env, x, 172));
  each(430, (x) => cactus(env, x, 168));
  each(250, (x) => sandbags(env, x, 178, 2, 2));
  each(560, (x) => barrel(env, x, 176, '#6b7a4a'));
  each(700, (x) => cactus(env, x, 174));
  // sparks on the fence
  const { ctx } = env;
  ctx.save();
  for (const s of journeySparks(env)) {
    ctx.strokeStyle = 'rgba(150,225,255,0.95)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(s.x - 4, s.y + 2);
    ctx.lineTo(s.x - 1, s.y - 2);
    ctx.lineTo(s.x + 1, s.y + 2);
    ctx.lineTo(s.x + 4, s.y - 2);
    ctx.stroke();
    rect(env, s.x - 1, s.y, 2, 1, '#ffffff');
  }
  ctx.restore();
  helicopter(env);
  if (env.arrivedFor !== null) portal(env, env.arrivedFor, 170);
}

export const zombie: SceneDef = {
  id: 'zombie',
  name: 'Apocalipse zumbi',
  blurb: 'Base militar no deserto, cerca elétrica, zumbis nas bordas e um helicóptero em ronda.',
  groundY: ZOMBIE_GROUND,
  levels: ZOMBIE_LEVEL_COUNT,
  levelInfo: ZOMBIE_LEVELS,
  ...zombieLevelLayers,
  journeyPeriod: 820,
  journey,
  back(env) {
    const { ctx } = env;
    // sky
    gradientRect(env, 0, 0, SCENE_W, HORIZON + 16, SKY_BY_TIME[env.time]);
    stars(env, 0, 0, SCENE_W, 90, 11, 50);
    celestial(env, 0, 0, SCENE_W, HORIZON);
    dunes(env);

    // sand ground
    gradientRect(env, 0, HORIZON + 8, SCENE_W, SCENE_H - HORIZON - 8, [
      '#d6aa70',
      '#cda068',
      '#c08f5a',
    ]);
    const random = rng(23);
    for (let i = 0; i < 90; i++) {
      const dark = random() > 0.5;
      rect(
        env,
        random() * SCENE_W,
        132 + random() * 88,
        2 + random() * 3,
        1,
        dark ? 'rgba(120,80,40,0.22)' : 'rgba(255,230,170,0.22)',
      );
    }
    cactus(env, 22, 154);
    cactus(env, 357, 150);

    // buildings in the background (behind the fence)
    hangar(env, 140, FENCE_BASE - 6);
    radar(env, 224, FENCE_BASE - 6);
    flag(env, 246, FENCE_BASE - 6);
    tower(env, 280, FENCE_BASE - 4);

    // concrete floor of the base (trapezoid inside the fence)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(BACK.ax, FENCE_BASE);
    ctx.lineTo(BACK.bx, FENCE_BASE);
    ctx.lineTo(329, SCENE_H);
    ctx.lineTo(61, SCENE_H);
    ctx.closePath();
    ctx.clip();
    tileArea(env, env.tiles.cement, 0, 160, 60, FENCE_BASE, 272, 62);
    rect(env, 60, FENCE_BASE, 272, 62, 'rgba(190,150,100,0.14)');
    ctx.restore();
    // yellow safety stripe
    ctx.strokeStyle = 'rgba(242,194,48,0.85)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(BACK.ax + 2, FENCE_BASE + 2);
    ctx.lineTo(BACK.bx - 2, FENCE_BASE + 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // back fence
    fence(env, BACK, 42);

    // supplies inside the base
    crate(env, 104, 192, 14);
    crate(env, 118, 192, 12);
    crate(env, 108, 178, 12);
    barrel(env, 130, 194, '#3f5a2e');
    sandbags(env, 262, 198, 3, 3);
    barrel(env, 304 - 4, 190, '#6b7a4a');
  },
  front(env) {
    // side fences over the zombies and danger signs
    fence(env, LEFT, 38);
    fence(env, RIGHT, 38);
    // corner posts: the light falls on the zombies outside
    LAMPS.forEach((lamp, i) => {
      drawLampPost(env, lamp);
      drawLampCones(env, [lamp], CROWD_X[i] ?? 0, CROWD_FEET);
    });
    sign(env, 100, 140);
    sign(env, 290, 140);
    for (const panel of [LEFT, RIGHT]) {
      const point = at(panel, 0.28);
      sign(env, point.x, point.base - point.h - 12);
    }

    // sparks
    const { ctx } = env;
    ctx.save();
    for (const s of sparks(env.t)) {
      ctx.strokeStyle = 'rgba(150,225,255,0.95)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(s.x - 4, s.y + 2);
      ctx.lineTo(s.x - 1, s.y - 2);
      ctx.lineTo(s.x + 1, s.y + 2);
      ctx.lineTo(s.x + 4, s.y - 2);
      ctx.stroke();
      rect(env, s.x - 1, s.y, 2, 1, '#ffffff');
    }
    ctx.restore();

    helicopter(env);
  },
  lights(env): Light[] {
    if (env.journey) {
      const heli = heliPos(env.t);
      return [
        ...journeySparks(env).map((s) => ({
          x: s.x,
          y: s.y,
          radius: 22,
          color: [120, 200, 255] as [number, number, number],
          intensity: 0.7,
          at: ['morning', 'afternoon', 'night'] as TimeOfDay[],
        })),
        ...baseLights(env),
        { x: 304, y: 34, radius: 320, color: [160, 175, 255], intensity: 0.34 },
        { x: 195, y: 150, radius: 240, color: [150, 165, 240], intensity: 0.28 },
        { x: heli.x + 28, y: 196, radius: 38, color: [255, 245, 210], intensity: 0.6 },
      ];
    }
    const lights: Light[] = sparks(env.t).map((s) => ({
      x: s.x,
      y: s.y,
      radius: 22,
      color: [120, 200, 255],
      intensity: 0.7,
      at: ['morning', 'afternoon', 'night'],
    }));
    const heli = heliPos(env.t);
    return [
      ...lights,
      ...LAMPS.flatMap((lamp, i) => lampLights([lamp], CROWD_X[i] ?? 0, CROWD_FEET)),
      // moonlight over the whole base
      { x: 304, y: 34, radius: 320, color: [160, 175, 255], intensity: 0.34 },
      { x: 195, y: 150, radius: 240, color: [150, 165, 240], intensity: 0.28 },
      // floodlights on the corner posts and hangar lamp
      { x: 90, y: 130, radius: 55, color: [255, 235, 170], intensity: 0.5 },
      { x: 300, y: 130, radius: 55, color: [255, 235, 170], intensity: 0.5 },
      { x: 140, y: 140, radius: 28, color: [255, 220, 150], intensity: 0.5 },
      { x: 268, y: 106, radius: 24, color: [255, 220, 140], intensity: 0.6 },
      // helicopter light on the ground
      { x: heli.x + 28, y: 196, radius: 38, color: [255, 245, 210], intensity: 0.6 },
    ];
  },
  extras: [...crowd('left'), ...crowd('right')],
  // at level 3 (Siege) there are no zombies: only the army
  extrasFor: (level) => [
    ...(level === 3 ? [] : [...crowd('left'), ...crowd('right')]),
    // the right side stays free for the helicopter landed beside the base
    ...(level === 5 ? crowd('left', CROWD_BACK) : []),
    ...zombieExtras(level),
  ],
  journeyExtrasFor: zombieJourneyExtras,
  tint: {
    morning: { color: '#ffc89a', alpha: 0.2 },
    afternoon: { color: '#fff0c0', alpha: 0.1 },
    night: { color: '#3a4f95', alpha: 0.4 },
  },
};
