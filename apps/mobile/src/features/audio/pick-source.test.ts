import { describe, expect, it } from 'vitest';

import { pickSource } from './pick-source';

const entry = 1;
const scene = 'file:///story.m4a';

describe('pickSource', () => {
  it('keeps silent while the entry video plays its own sound', () => {
    expect(
      pickSource({ signedOut: true, introEnded: false, sceneSource: scene, entry }),
    ).toBeNull();
  });

  it('loops the entry ambience once the video ends', () => {
    expect(pickSource({ signedOut: true, introEnded: true, sceneSource: scene, entry })).toBe(
      entry,
    );
  });

  it('plays the scenery track once signed in', () => {
    expect(pickSource({ signedOut: false, introEnded: false, sceneSource: scene, entry })).toBe(
      scene,
    );
  });
});
