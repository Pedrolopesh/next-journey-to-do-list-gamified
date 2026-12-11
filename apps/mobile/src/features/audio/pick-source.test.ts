import { describe, expect, it } from 'vitest';

import { pickSource } from './pick-source';

const theme = 1;
const scene = 'file:///story.m4a';

describe('pickSource', () => {
  it('keeps silent while the entry video plays its own sound', () => {
    expect(pickSource({ signedOut: true, introEnded: false, sceneSource: theme })).toBeNull();
  });

  it('moves to the app music once the video ends', () => {
    expect(pickSource({ signedOut: true, introEnded: true, sceneSource: theme })).toBe(theme);
  });

  it('plays the scenery track once signed in', () => {
    expect(pickSource({ signedOut: false, introEnded: false, sceneSource: scene })).toBe(scene);
  });
});
