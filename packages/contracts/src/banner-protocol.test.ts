import { describe, expect, it } from 'vitest';

import {
  BANNER_PROTOCOL_VERSION,
  createErrorMessage,
  lpcLookSchema,
  parseAppToBannerMessage,
  parseBannerToAppMessage,
} from './banner-protocol';

const character = { skin: 'light', hair: 'short-brown', outfit: 'tunic-purple' };

describe('protocolo app -> banner', () => {
  it('accepts a valid INIT (object or JSON string)', () => {
    const msg = {
      v: 1,
      type: 'INIT',
      payload: {
        scene: 'map',
        character,
        sceneKey: 'forest-1',
        progress: 0.25,
        timeOfDay: 'night',
      },
    };
    expect(parseAppToBannerMessage(msg).ok).toBe(true);
    expect(parseAppToBannerMessage(JSON.stringify(msg)).ok).toBe(true);
  });

  it('accepts PAUSE and RESUME with no payload', () => {
    expect(parseAppToBannerMessage({ v: 1, type: 'PAUSE' }).ok).toBe(true);
    expect(parseAppToBannerMessage({ v: 1, type: 'RESUME' }).ok).toBe(true);
  });

  it('rejects progress outside 0..1', () => {
    expect(
      parseAppToBannerMessage({ v: 1, type: 'ITEM_CHECKED', payload: { progress: 1.2 } }).ok,
    ).toBe(false);
    expect(
      parseAppToBannerMessage({ v: 1, type: 'ITEM_CHECKED', payload: { progress: -0.1 } }).ok,
    ).toBe(false);
  });

  it('rejects an unknown version, an unknown type and garbage', () => {
    expect(parseAppToBannerMessage({ v: 2, type: 'PAUSE' }).ok).toBe(false);
    expect(parseAppToBannerMessage({ v: 1, type: 'FOO' }).ok).toBe(false);
    expect(parseAppToBannerMessage('not json').ok).toBe(false);
    expect(parseAppToBannerMessage(undefined).ok).toBe(false);
  });
});

describe('detailed LPC look', () => {
  const look = {
    bodyType: 'female',
    skin: 'amber',
    hair: 'hair-bob',
    hairColor: 'dark_brown',
    torso: 'torso-tshirt',
    torsoColor: 'blue',
    legs: 'legs-pants',
    legsColor: 'navy',
    feet: null,
    feetColor: 'brown',
  };

  it('INIT accepts the journey scene and rejects an unknown scene', () => {
    const init = (scene: string) => ({
      v: 1,
      type: 'INIT',
      payload: { scene, sceneKey: 'beach', progress: 0, timeOfDay: 'night', character },
    });
    expect(parseAppToBannerMessage(init('journey')).ok).toBe(true);
    expect(parseAppToBannerMessage(init('espaco')).ok).toBe(false);
  });

  it('INIT accepts the character with and without a look', () => {
    const base = {
      v: 1,
      type: 'INIT',
      payload: { scene: 'qg', sceneKey: 'castle', progress: 0, timeOfDay: 'night' },
    };
    expect(parseAppToBannerMessage({ ...base, payload: { ...base.payload, character } }).ok).toBe(
      true,
    );
    expect(
      parseAppToBannerMessage({
        ...base,
        payload: { ...base.payload, character: { ...character, look } },
      }).ok,
    ).toBe(true);
  });

  it('INIT accepts the side the character faces and rejects an unknown side', () => {
    const init = (direction?: string) => ({
      v: 1,
      type: 'INIT',
      payload: {
        scene: 'qg',
        sceneKey: 'beach',
        progress: 0,
        timeOfDay: 'afternoon',
        character,
        ...(direction ? { direction } : {}),
      },
    });
    expect(parseAppToBannerMessage(init()).ok).toBe(true);
    for (const side of ['down', 'left', 'up', 'right']) {
      expect(parseAppToBannerMessage(init(side)).ok).toBe(true);
    }
    expect(parseAppToBannerMessage(init('diagonal')).ok).toBe(false);
  });

  it('rejects a look with a key outside the pattern (no path or free text)', () => {
    expect(lpcLookSchema.safeParse({ ...look, hair: '../etc/passwd' }).success).toBe(false);
    expect(lpcLookSchema.safeParse({ ...look, skin: 'A B' }).success).toBe(false);
    expect(lpcLookSchema.safeParse({ ...look, bodyType: 'robot' }).success).toBe(false);
    expect(lpcLookSchema.safeParse({ ...look, hairColor: 'x'.repeat(41) }).success).toBe(false);
  });
});

describe('protocolo banner -> app', () => {
  it('accepts READY, CHAPTER_TRANSITION_DONE and ERROR', () => {
    expect(
      parseBannerToAppMessage({ v: 1, type: 'READY', payload: { bannerVersion: '0.0.0' } }).ok,
    ).toBe(true);
    expect(parseBannerToAppMessage({ v: 1, type: 'CHAPTER_TRANSITION_DONE' }).ok).toBe(true);
    expect(parseBannerToAppMessage(createErrorMessage('INVALID_MESSAGE', 'x')).ok).toBe(true);
  });

  it('createErrorMessage uses the protocol version', () => {
    expect(createErrorMessage('X', 'y').v).toBe(BANNER_PROTOCOL_VERSION);
  });
});
