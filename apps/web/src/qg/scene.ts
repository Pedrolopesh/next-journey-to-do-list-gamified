import './qg.css';

import type { CharacterLayers } from '@nextjourney/contracts';

import { catalog, loadTiles, sheetSrc } from './assets';
import { selectionFromLayers } from './character-map';
import type { Direction } from './compose';
import { createQgEngine, JOURNEY_STOPS, type QgEngine } from './engine';
import { archTheme } from './portal/arch';
import { createArchStage } from './portal/stage';
import { SCENES } from './scenes';
import type { TimeOfDay } from './scenes/types';

const QG_DEFAULT_SCENE = 'cabin';
const CELEBRATE_MS = 1500;

export type QgScene = {
  /** Shows the HQ (hides the Map) and starts animating. */
  show: () => void;
  /** Hides the HQ and stops the animation loop. */
  hide: () => void;
  setScene: (sceneId: string) => void;
  /** Journey: the character walks left and the scenery scrolls (item tabs). */
  setJourney: (journey: boolean) => void;
  setTime: (time: TimeOfDay) => void;
  setCharacter: (layers: CharacterLayers) => void;
  /** Camera close to the character, or the whole scenery. */
  setCloseUp: (closeUp: boolean) => void;
  /** The side the character faces (outside the journey, where they always walk to the right). */
  setDirection: (direction: Direction) => void;
  /** Chapter progress (0 to 1): on the journey it becomes the character's stop. */
  setProgress: (progress: number, options?: { animate?: boolean }) => void;
  /**
   * Position reported by the app: the character runs forward and only jumps when it goes back or the
   * scenery changes. Ignored in the middle of a portal crossing.
   */
  syncProgress: (progress: number) => void;
  /** Check done: the character celebrates; on the journey, runs to the stop of the new progress. */
  celebrate: (progress: number) => void;
  /**
   * Chapter completed: the character dashes to the portal, walks in and starts the new chapter.
   * `onDone` is called when the crossing is over; a repeated request in the middle of it is ignored.
   */
  crossPortal: (onDone: () => void) => void;
  pause: () => void;
  resume: () => void;
  fadeOut: () => void;
  fadeIn: () => void;
};

/** Journey stop (0 to `JOURNEY_STOPS`) for the chapter progress. */
export function stopFor(progress: number): number {
  if (progress >= 1) return JOURNEY_STOPS;
  return Math.max(0, Math.floor(progress * JOURNEY_STOPS));
}

function isQgSceneId(id: string): boolean {
  return SCENES.some((scene) => scene.id === id);
}

/**
 * HQ (Home) scene: canvas scenery with the LPC character. The engine is only created (and the art only
 * decoded) the first time the HQ is shown, so the Map tabs do not pay for it.
 */
export function createQgScene(root: HTMLElement): QgScene {
  const host = document.createElement('div');
  host.className = 'qg';
  const canvas = document.createElement('canvas');
  canvas.className = 'qg-canvas';
  const fade = document.createElement('div');
  fade.className = 'qg-fade';
  host.append(canvas, fade);
  root.append(host);

  // The area can change size at any moment (window, monitor, late layout): the engine has to
  // measure it again, or the old picture is stretched to fit. Resizing clears the canvas.
  if (typeof ResizeObserver !== 'undefined')
    new ResizeObserver(() => {
      // Hidden, the canvas reports no size: the next show() measures it again
      if (!visible) return;
      engine?.resize();
      engine?.redraw();
    }).observe(canvas);

  let engine: QgEngine | null = null;
  let loading: Promise<void> | null = null;
  let visible = false;
  let paused = false;
  let celebrateTimer: ReturnType<typeof setTimeout> | undefined;
  /** Set while the character is crossing the portal. */
  let crossingDone: (() => void) | null = null;
  /** Scenery the character was last positioned on. */
  let placedScene: string | null = null;

  /** Scenery on screen, to play the transition only when it really changes. */
  let drawnScene: string | null = null;

  /** Same change of scene as the presentation page: the new picture opens under a flash. */
  const playSwap = (sceneId: string): void => {
    const changed = drawnScene !== null && drawnScene !== sceneId;
    drawnScene = sceneId;
    if (!changed || !visible) return;
    host.classList.remove('swap');
    // reading the size makes the browser forget the finished animation
    void host.offsetWidth;
    host.classList.add('swap');
  };

  const pending = {
    sceneId: QG_DEFAULT_SCENE,
    time: 'afternoon' as TimeOfDay,
    journey: false,
    stop: 0,
    snap: true,
    layers: null as CharacterLayers | null,
    closeUp: false,
    direction: 'down' as Direction,
  };

  const apply = (): void => {
    if (!engine) return;
    engine.state.sceneId = isQgSceneId(pending.sceneId) ? pending.sceneId : QG_DEFAULT_SCENE;
    playSwap(engine.state.sceneId);
    engine.state.time = pending.time;
    engine.state.journey = pending.journey;
    engine.state.closeUp = pending.closeUp;
    engine.state.direction = pending.direction;
    if (pending.snap) engine.placeHero(pending.stop);
    else engine.state.stop = pending.stop;
    pending.snap = false;
    if (!pending.journey && engine.state.anim === 'walk') engine.state.anim = 'idle';
    if (pending.journey && engine.state.anim === 'idle') engine.state.anim = 'walk';
    if (pending.layers) engine.state.selection = selectionFromLayers(pending.layers);
    // Paused (reduced motion, screen out of focus): the loop would not show the change
    if (visible && paused) engine.redraw();
  };

  /** Behind the flash: the character goes back to the start of the new chapter. */
  const startNewChapter = (): void => {
    if (engine) engine.state.rush = false;
    pending.stop = 0;
    pending.snap = true;
    apply();
  };

  const endCrossing = (): void => {
    const done = crossingDone;
    crossingDone = null;
    done?.();
  };

  /** The banner moved elsewhere: that journey is no longer drawn, so the crossing cannot finish. */
  const dropCrossing = (): void => {
    crossingDone = null;
    if (engine) engine.state.rush = false;
  };

  const ensureEngine = (): void => {
    if (engine || loading) return;
    loading = loadTiles()
      .then(async (tiles) => {
        const created = createQgEngine({
          canvas,
          catalog,
          tiles,
          sheetSrc,
          initial: {
            selection: selectionFromLayers(
              pending.layers ?? { skin: 'light', hair: 'short-brown', outfit: 'tunic-purple' },
            ),
            anim: 'idle',
            direction: 'down',
            sceneId: QG_DEFAULT_SCENE,
            time: 'afternoon',
            journey: false,
            stop: 0,
            level: 1,
          },
          maxFps: 30,
          maxScale: 3,
          portal: createArchStage({
            theme: () => archTheme(engine?.state.sceneId ?? pending.sceneId),
            crossing: () => crossingDone !== null,
            onCrossed: startNewChapter,
            onLanded: endCrossing,
          }),
        });
        engine = created;
        // A crossing may have been asked while the art was loading
        created.state.rush = crossingDone !== null;
        apply();
        await created.ready();
        if (visible && !paused) created.start();
        else if (visible) created.redraw();
      })
      .catch(() => {
        // Without the art the HQ stays blank; release it to try again on the next INIT
        loading = null;
      });
  };

  return {
    show() {
      visible = true;
      root.dataset.scene = 'qg';
      ensureEngine();
      engine?.resize();
      if (!paused) engine?.start();
    },
    hide() {
      visible = false;
      engine?.pause();
    },
    setScene(sceneId) {
      if (sceneId !== pending.sceneId) dropCrossing();
      pending.sceneId = sceneId;
      apply();
    },
    setJourney(journey) {
      if (!journey) dropCrossing();
      pending.journey = journey;
      apply();
    },
    setTime(time) {
      pending.time = time;
      apply();
    },
    setCharacter(layers) {
      pending.layers = layers;
      apply();
    },
    setCloseUp(closeUp) {
      pending.closeUp = closeUp;
      apply();
    },
    setDirection(direction) {
      pending.direction = direction;
      apply();
    },
    setProgress(progress, options) {
      pending.stop = stopFor(progress);
      pending.snap = !(options?.animate ?? true);
      placedScene = pending.sceneId;
      apply();
    },
    syncProgress(progress) {
      if (crossingDone) return;
      const stop = stopFor(progress);
      // The app repeats INIT every time the profile reloads: that must not teleport the character
      const jump = placedScene !== pending.sceneId || stop < pending.stop;
      // Before the engine exists the position is still to be placed
      pending.snap = jump || pending.snap;
      pending.stop = stop;
      placedScene = pending.sceneId;
      apply();
    },
    crossPortal(onDone) {
      if (crossingDone) return;
      crossingDone = onDone;
      clearTimeout(celebrateTimer);
      // `snap` stays as it is: a banner that has just opened places the character right at the portal
      pending.stop = JOURNEY_STOPS;
      if (engine) {
        engine.state.rush = true;
        engine.state.anim = 'walk';
      }
      apply();
    },
    celebrate(progress) {
      if (crossingDone) return;
      // The EXP of a chapter never goes down: an older answer arriving late does not pull the character back
      pending.stop = Math.max(pending.stop, stopFor(progress));
      pending.snap = false;
      apply();
      if (!engine) return;
      engine.state.anim = 'run';
      clearTimeout(celebrateTimer);
      celebrateTimer = setTimeout(() => {
        if (engine) engine.state.anim = pending.journey ? 'walk' : 'idle';
      }, CELEBRATE_MS);
    },
    pause() {
      paused = true;
      engine?.pause();
    },
    resume() {
      paused = false;
      if (visible) engine?.start();
    },
    fadeOut() {
      fade.classList.add('visible');
    },
    fadeIn() {
      fade.classList.remove('visible');
    },
  };
}
