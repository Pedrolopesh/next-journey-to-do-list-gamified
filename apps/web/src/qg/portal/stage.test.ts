import { describe, expect, it, vi } from 'vitest';

import type { SceneEnv } from '../scenes/types';
import { archTheme } from './arch';
import { createArchStage } from './stage';
import { CROSSING_SECONDS, OPEN_AT, TIMING } from './timeline';

const ctx = {
  save: vi.fn(),
  restore: vi.fn(),
  fillRect: vi.fn(),
  beginPath: vi.fn(),
  arc: vi.fn(),
  fill: vi.fn(),
};

function setup() {
  const state = { crossing: false };
  const onCrossed = vi.fn();
  const onLanded = vi.fn();
  const stage = createArchStage({
    theme: () => archTheme('beach'),
    crossing: () => state.crossing,
    onCrossed,
    onLanded,
  });
  /** One frame of the engine; `arrivedFor` is `null` while the character is walking. */
  const frame = (t: number, arrivedFor: number | null) => {
    const env = { ctx, t, arrivedFor } as unknown as SceneEnv;
    stage.items(env, 170);
    const pose = stage.hero(env);
    stage.overlay?.(env, 170);
    return pose;
  };
  return { state, stage, frame, onCrossed, onLanded };
}

describe('arch at the end of the journey', () => {
  it('opens and waits until the chapter ends', () => {
    const { stage, frame, onCrossed } = setup();
    expect(frame(60, 60)).toBeNull();
    expect(stage.walking?.()).toBe(false);
    expect(onCrossed).not.toHaveBeenCalled();
  });

  it('a crossing asked after a long wait still shows the walk into the arch', () => {
    const { state, stage, frame, onCrossed } = setup();
    frame(60, 60);
    state.crossing = true;
    frame(60.1, 60.1);
    expect(frame(60.6, 60.6)?.alpha).toBeGreaterThan(0);
    expect(stage.walking?.()).toBe(true);
    expect(onCrossed).not.toHaveBeenCalled();
  });

  it('covers the screen once and reports the end after the cover fades', () => {
    const { state, frame, onCrossed, onLanded } = setup();
    state.crossing = true;
    frame(1, 0);
    const end = 1 + CROSSING_SECONDS;
    frame(end, CROSSING_SECONDS);
    frame(end + 0.03, CROSSING_SECONDS + 0.03);
    expect(onCrossed).toHaveBeenCalledTimes(1);
    // The new chapter is in place: the character is walking again
    frame(end + TIMING.flash / 2, null);
    expect(onLanded).not.toHaveBeenCalled();
    frame(end + TIMING.flash, null);
    frame(end + TIMING.flash + 1, null);
    expect(onLanded).toHaveBeenCalledTimes(1);
  });

  it('opens at the usual pace when the crossing is asked before the arrival', () => {
    const { state, frame } = setup();
    state.crossing = true;
    expect(frame(1, 0)).toBeNull();
    expect(frame(1 + OPEN_AT, OPEN_AT)).toBeNull();
    expect(frame(1 + OPEN_AT + 0.2, OPEN_AT + 0.2)).not.toBeNull();
  });
});
