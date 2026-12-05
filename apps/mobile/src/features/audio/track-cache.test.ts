import { describe, expect, it, vi } from 'vitest';

import { cachedTrack, type TrackStorage } from './track-cache';

const track = {
  slug: 'castle',
  url: 'https://cdn.example.com/castle.m4a',
  bytes: 10,
  sha256: 'a'.repeat(64),
};

const storage = (over: Partial<TrackStorage> = {}): TrackStorage => ({
  find: vi.fn(() => null),
  download: vi.fn(async () => ({ bytes: 10, sha256: 'a'.repeat(64) })),
  keep: vi.fn(async (name: string) => `file:///audio/${name}`),
  discard: vi.fn(),
  ...over,
});

describe('cachedTrack', () => {
  it('reuses the file already on the device', async () => {
    const device = storage({ find: () => 'file:///audio/castle-aaaaaaaaaaaa.m4a' });
    expect(await cachedTrack(track, device)).toBe('file:///audio/castle-aaaaaaaaaaaa.m4a');
    expect(device.download).not.toHaveBeenCalled();
  });

  it('downloads, checks and keeps a new version', async () => {
    const device = storage();
    expect(await cachedTrack(track, device)).toBe('file:///audio/castle-aaaaaaaaaaaa.m4a');
    expect(device.download).toHaveBeenCalledWith(track.url, 'castle-aaaaaaaaaaaa.m4a');
  });

  it('throws away a file whose hash or size does not match', async () => {
    for (const got of [
      { bytes: 10, sha256: 'b'.repeat(64) },
      { bytes: 9, sha256: 'a'.repeat(64) },
    ]) {
      const device = storage({ download: async () => got });
      expect(await cachedTrack(track, device)).toBeNull();
      expect(device.discard).toHaveBeenCalledWith('castle-aaaaaaaaaaaa.m4a');
      expect(device.keep).not.toHaveBeenCalled();
    }
  });

  it('downloads once when the same track is asked twice at the same time', async () => {
    const device = storage();
    const [first, second] = await Promise.all([
      cachedTrack(track, device),
      cachedTrack(track, device),
    ]);
    expect(first).toBe(second);
    expect(device.download).toHaveBeenCalledTimes(1);
  });

  it('stays silent without network', async () => {
    const device = storage({
      download: async () => {
        throw new Error('offline');
      },
    });
    expect(await cachedTrack(track, device)).toBeNull();
  });
});
