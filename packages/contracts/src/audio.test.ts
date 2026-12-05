import { describe, expect, it } from 'vitest';

import { AUDIO_TRACK_MAX_BYTES, audioManifestSchema } from './audio';

const track = {
  slug: 'castle',
  url: 'https://cdn.example.com/audio/castle-1.m4a',
  bytes: 2_000_000,
  sha256: 'a'.repeat(64),
};
const accepts = (change: object): boolean =>
  audioManifestSchema.safeParse({ v: 1, tracks: [{ ...track, ...change }] }).success;

describe('audio manifest contract', () => {
  it('accepts a valid track', () => {
    expect(accepts({})).toBe(true);
  });

  it('refuses plain http and other protocols', () => {
    expect(accepts({ url: 'http://cdn.example.com/a.m4a' })).toBe(false);
    expect(accepts({ url: 'file:///etc/hosts' })).toBe(false);
  });

  it('refuses a slug that could escape the audio folder', () => {
    expect(accepts({ slug: '../castle' })).toBe(false);
    expect(accepts({ slug: 'a/b' })).toBe(false);
  });

  it('refuses a missing or malformed hash and an oversized file', () => {
    expect(accepts({ sha256: 'abc' })).toBe(false);
    expect(accepts({ bytes: AUDIO_TRACK_MAX_BYTES + 1 })).toBe(false);
  });
});
