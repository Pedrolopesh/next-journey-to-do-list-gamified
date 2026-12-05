import './site.css';

import medium from '@expo-google-fonts/pixelify-sans/500Medium/PixelifySans_500Medium.ttf?url';
import bold from '@expo-google-fonts/pixelify-sans/700Bold/PixelifySans_700Bold.ttf?url';
import { INSIGNIA_PALETTE, INSIGNIAS } from '@nextjourney/insignias';

import { PIXEL_PALETTE, type PixelArtName } from '../../../mobile/src/components/pixel-art-data';
import type { Catalog, Selection } from '../qg/compose';
import { createQgEngine, loadImage, type QgEngine, type QgState } from '../qg/engine';
import { art, BADGES, ITEM_TYPES, LOOT, REWARDS, STORIES, type Story, taglineOf } from './content';
import { burst, replay, startHud, startReveals, startSky } from './effects';
import { createMusic } from './music';

// Bold for the big titles; in small sizes it closes the "c", so buttons and labels use the medium
for (const [weight, file] of [
  ['500', medium],
  ['700', bold],
] as const) {
  void new FontFace('Pixelify Sans', `url(${file})`, { weight }).load().then((face) => {
    document.fonts.add(face);
  });
}

const byId = <T extends HTMLElement = HTMLElement>(id: string): T =>
  document.getElementById(id) as T;

function element(tag: string, className: string, ...children: (Node | string)[]): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

/** Pixel art as crisp SVG, one square per pixel. */
function pixels(
  rows: readonly string[],
  palette: Record<string, string>,
  size: number,
): SVGSVGElement {
  const space = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(space, 'svg');
  svg.setAttribute('viewBox', `0 0 ${rows[0]?.length ?? 0} ${rows.length}`);
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  rows.forEach((row, y) => {
    [...row].forEach((key, x) => {
      const fill = palette[key];
      if (!fill) return;
      const rect = document.createElementNS(space, 'rect');
      rect.setAttribute('x', String(x));
      rect.setAttribute('y', String(y));
      rect.setAttribute('width', '1');
      rect.setAttribute('height', '1');
      rect.setAttribute('fill', fill);
      svg.append(rect);
    });
  });
  return svg;
}

for (const [id, list] of [
  ['types', ITEM_TYPES],
  ['rewards', REWARDS],
] as const) {
  byId(id).append(
    ...list.map((card) =>
      element(
        'article',
        'card',
        pixels(art(card.art), PIXEL_PALETTE, 48),
        element('h3', '', card.title),
        element('p', '', card.text),
      ),
    ),
  );
}
byId('badges').append(...BADGES.map((name) => pixels(INSIGNIAS[name], INSIGNIA_PALETTE, 48)));
byId('loot').append(...LOOT.map((name) => pixels(art(name), PIXEL_PALETTE, 32)));
for (const button of document.querySelectorAll<HTMLElement>('[data-art]')) {
  button.prepend(pixels(art(button.dataset.art as PixelArtName), PIXEL_PALETTE, 18));
}

// ---- Story picker: the chips, the cards and the hero scene follow the same choice ----

let chosen = STORIES[0] as Story;
let hero: QgEngine | null = null;

const music = createMusic(byId<HTMLButtonElement>('music'), byId('music-label'), chosen.slug);
// Without the list the page works the same, only without the button
void music.load().catch(() => undefined);

function choose(story: Story): void {
  chosen = story;
  music.choose(story.slug);
  if (hero) hero.state.sceneId = story.slug;
  byId('tagline').textContent = taglineOf(story);
  for (const button of document.querySelectorAll<HTMLButtonElement>('button[data-story]')) {
    const picked = button.dataset.story === story.slug;
    button.setAttribute('aria-pressed', String(picked));
    const see = button.querySelector('.see');
    if (see) see.textContent = picked ? 'Cenário escolhido' : 'Ver o cenário';
  }
}

/** A choice made by the visitor: the scene changes with a flash and the button sparks. */
function travel(story: Story, from: HTMLElement): void {
  if (story === chosen) return;
  choose(story);
  burst(from, story.color);
  replay(byId('hero-stage'), 'swap');
  replay(byId('tagline'), 'swap');
}

function storyButton(story: Story, className: string, ...children: Node[]): HTMLButtonElement {
  const button = element('button', className, ...children) as HTMLButtonElement;
  button.type = 'button';
  button.dataset.story = story.slug;
  button.style.setProperty('--story', story.color);
  return button;
}

byId('chips').append(
  ...STORIES.map((story) => {
    const chip = storyButton(
      story,
      'button outline small chip',
      document.createTextNode(story.name),
    );
    chip.onclick = () => {
      travel(story, chip);
    };
    return chip;
  }),
);
byId('stories').append(
  ...STORIES.map((story) => {
    const card = storyButton(
      story,
      'card story',
      element('h3', '', story.name),
      element('p', '', taglineOf(story)),
      element('span', 'see', 'Ver o cenário'),
    );
    card.onclick = () => {
      travel(story, card);
      byId('inicio').scrollIntoView({ behavior: 'smooth' });
    };
    return card;
  }),
);
choose(chosen);
startSky(byId('sky'));
startHud(byId('xp'));
startReveals();

// ---- The scenes: the same engine the app uses ----

const LOOK: Selection = {
  bodyType: 'female',
  skin: 'bronze',
  hair: 'hair-curly-short',
  hairColor: 'redhead',
  torso: 'torso-longsleeve-2',
  torsoColor: 'purple',
  legs: 'legs-pants',
  legsColor: 'navy',
  feet: 'feet-revised-boots',
  feetColor: 'brown',
};

const pick = <T>(values: readonly T[]): T => values[Math.floor(Math.random() * values.length)] as T;

/** A new appearance among the pieces and colors of the catalog. */
function shuffled(): Selection {
  return {
    ...LOOK,
    bodyType: pick(['male', 'female'] as const),
    skin: pick(['light', 'amber', 'olive', 'taupe', 'bronze', 'brown', 'black']),
    hair: pick(['hair-bob', 'hair-buzzcut', 'hair-curly-short', 'hair-half-up', 'hair-natural']),
    hairColor: pick(['black', 'chestnut', 'blonde', 'redhead', 'pink', 'blue']),
    torso: pick(['torso-tshirt', 'torso-longsleeve-2', 'torso-cardigan', 'torso-sleeveless-2']),
    torsoColor: pick(['red', 'blue', 'green', 'purple', 'yellow', 'white']),
    legsColor: pick(['navy', 'black', 'gray', 'tan', 'brown']),
  };
}

async function startScenes(): Promise<void> {
  const catalog = (await (await fetch('/lab/catalog.json')).json()) as Catalog;
  const tiles = Object.fromEntries(
    await Promise.all(
      catalog.scenery.map(
        async ({ file }) =>
          [
            file.split('/').pop()?.replace('.png', '') ?? file,
            await loadImage(`/lab/${file}`),
          ] as const,
      ),
    ),
  ) as Record<string, HTMLImageElement>;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const create = (canvas: HTMLCanvasElement, initial: QgState): QgEngine => {
    const engine = createQgEngine({
      canvas,
      catalog,
      tiles,
      sheetSrc: (path, anim) => `/lab/assets/lpc/${path}${anim}.png`,
      initial,
      maxFps: 30,
    });
    window.addEventListener('resize', engine.resize);
    // Draws only while on screen; with "reduce motion", just the first picture
    new IntersectionObserver((entries) => {
      if (!entries.at(-1)?.isIntersecting) {
        engine.pause();
        return;
      }
      void engine.ready().then(() => {
        engine.start();
        if (still) setTimeout(engine.pause, 200);
      });
    }).observe(canvas);
    return engine;
  };

  const base = { selection: LOOK, direction: 'down', level: 1, time: 'afternoon' } as const;
  hero = create(byId<HTMLCanvasElement>('stage'), {
    ...base,
    anim: 'walk',
    sceneId: chosen.slug,
    journey: true,
    stop: 2,
  });
  const hq = create(byId<HTMLCanvasElement>('hq'), {
    ...base,
    anim: 'idle',
    sceneId: 'cabin',
    journey: false,
    stop: 0,
  });
  byId('shuffle').onclick = () => {
    hq.state.selection = shuffled();
    burst(byId('shuffle'), '#f59e0b');
    replay(byId('hq-stage'), 'swap');
  };
}

// Without the art the page still reads: the scenes just stay empty
void startScenes().catch(() => undefined);
