import { describe, expect, it } from 'vitest';

import { pickSource } from './pick-source';

const theme = 1;
const steps = 2;
const scene = 'file:///story.m4a';
const signedOut = (intro: 'waiting' | 'playing' | 'outro' | 'ended') =>
  pickSource({ signedOut: true, intro, sceneSource: theme, steps });

describe('pickSource', () => {
  it('keeps silent until the entry video starts', () => {
    expect(signedOut('waiting')).toBeNull();
  });

  it('plays the footsteps with the video', () => {
    expect(signedOut('playing')).toBe(steps);
  });

  it('moves to the app music in the last moments of the video and after it', () => {
    expect(signedOut('outro')).toBe(theme);
    expect(signedOut('ended')).toBe(theme);
  });

  it('plays the scenery track once signed in', () => {
    expect(pickSource({ signedOut: false, intro: 'playing', sceneSource: scene, steps })).toBe(
      scene,
    );
  });
});
