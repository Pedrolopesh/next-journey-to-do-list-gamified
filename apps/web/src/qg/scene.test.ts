import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createQgScene, stopFor } from './scene';

const placeHero = vi.fn();
const redraw = vi.fn();
const resize = vi.fn();
const state = { stop: 0, sceneId: '', journey: false, anim: 'idle', rush: false, time: '' };
/** The callbacks the scene gives the portal, to play the crossing by hand. */
const portal = vi.hoisted(() => ({
  crossing: (): boolean => false,
  onCrossed: (): void => undefined,
  onLanded: (): void => undefined,
}));

vi.mock('./assets', () => ({
  catalog: {},
  loadTiles: () => Promise.resolve({}),
  sheetSrc: () => '',
}));
vi.mock('./character-map', () => ({ selectionFromLayers: () => ({}) }));
vi.mock('./portal/stage', () => ({
  createArchStage: (options: typeof portal) => Object.assign(portal, options),
}));
vi.mock('./engine', () => ({
  JOURNEY_STOPS: 6,
  createQgEngine: () => ({
    state,
    placeHero: (stop: number) => {
      state.stop = stop;
      placeHero(stop);
    },
    ready: () => Promise.resolve(),
    start: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    redraw,
    resize,
  }),
}));

/** Scene on the journey, with the engine ready and the character placed at the middle of the path. */
async function journey() {
  const scene = createQgScene(document.createElement('div'));
  scene.setJourney(true);
  scene.setScene('beach');
  scene.syncProgress(0.5);
  scene.show();
  await new Promise((resolve) => setTimeout(resolve, 0));
  placeHero.mockClear();
  return scene;
}

describe('scenery change', () => {
  it('plays the transition only when the scenery changes', async () => {
    const root = document.createElement('div');
    const scene = createQgScene(root);
    scene.setScene('beach');
    scene.show();
    await new Promise((resolve) => setTimeout(resolve, 0));
    const host = root.querySelector('.qg');
    scene.setScene('beach');
    expect(host?.classList.contains('swap')).toBe(false);
    scene.setScene('castle');
    expect(host?.classList.contains('swap')).toBe(true);
  });

  it('draws the new scenery even while the animation is paused', async () => {
    const scene = await journey();
    scene.pause();
    redraw.mockClear();
    scene.setScene('castle');
    expect(state.sceneId).toBe('castle');
    expect(redraw).toHaveBeenCalled();
  });
});

describe('area size', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('measures and draws again when the canvas changes size', async () => {
    let changed = (): void => undefined;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          changed = callback;
        }
        observe = vi.fn();
      },
    );
    await journey();
    resize.mockClear();
    redraw.mockClear();
    changed();
    expect(resize).toHaveBeenCalled();
    expect(redraw).toHaveBeenCalled();
  });

  it('ignores the change while the banner is hidden', async () => {
    let changed = (): void => undefined;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          changed = callback;
        }
        observe = vi.fn();
      },
    );
    const scene = await journey();
    scene.hide();
    resize.mockClear();
    changed();
    expect(resize).not.toHaveBeenCalled();
  });
});

describe('journey position', () => {
  beforeEach(() => {
    state.stop = 0;
    state.rush = false;
    placeHero.mockClear();
  });

  it('the first position places the character without running', async () => {
    const scene = createQgScene(document.createElement('div'));
    scene.setJourney(true);
    scene.setScene('beach');
    scene.syncProgress(0.5);
    scene.show();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(placeHero).toHaveBeenLastCalledWith(stopFor(0.5));
  });

  it('a profile reload with more EXP makes the character run, with no jump', async () => {
    const scene = await journey();
    scene.syncProgress(0.9);
    expect(state.stop).toBe(stopFor(0.9));
    expect(placeHero).not.toHaveBeenCalled();
  });

  it('jumps when the position goes back or the scenery changes', async () => {
    const scene = await journey();
    scene.syncProgress(0);
    expect(placeHero).toHaveBeenLastCalledWith(0);
    placeHero.mockClear();
    scene.setScene('castle');
    scene.syncProgress(0.5);
    expect(placeHero).toHaveBeenLastCalledWith(stopFor(0.5));
  });

  it('a late celebration does not pull the character back', async () => {
    const scene = await journey();
    scene.celebrate(0.9);
    scene.celebrate(0.2);
    expect(state.stop).toBe(stopFor(0.9));
  });

  it('during a portal crossing, position messages wait', async () => {
    const scene = await journey();
    const done = vi.fn();
    scene.crossPortal(done);
    expect(state).toMatchObject({ stop: 6, rush: true });
    expect(portal.crossing()).toBe(true);
    scene.syncProgress(0.1);
    scene.celebrate(0.1);
    expect(state.stop).toBe(6);
    portal.onCrossed();
    expect(state).toMatchObject({ stop: 0, rush: false });
    expect(done).not.toHaveBeenCalled();
    portal.onLanded();
    expect(done).toHaveBeenCalledTimes(1);
    scene.syncProgress(0.5);
    expect(state.stop).toBe(stopFor(0.5));
  });

  it('a repeated request during the crossing is ignored', async () => {
    const scene = await journey();
    const first = vi.fn();
    const second = vi.fn();
    scene.crossPortal(first);
    scene.crossPortal(second);
    portal.onLanded();
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
  });

  it('another story in the middle of a crossing drops it', async () => {
    const scene = await journey();
    const done = vi.fn();
    scene.crossPortal(done);
    scene.setScene('castle');
    expect(portal.crossing()).toBe(false);
    expect(state.rush).toBe(false);
    scene.syncProgress(0.5);
    expect(state.stop).toBe(stopFor(0.5));
    expect(done).not.toHaveBeenCalled();
  });
});
