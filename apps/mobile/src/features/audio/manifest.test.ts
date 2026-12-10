import { describe, expect, it, vi } from 'vitest';

import { loadManifest, type ManifestIo } from './manifest';

const manifest = { v: 1, tracks: [] };
const url = 'https://cdn.example.com/manifest.json';
const io = (over: Partial<ManifestIo> = {}): ManifestIo => ({
  fetchJson: vi.fn(async () => manifest),
  read: vi.fn(async () => null),
  save: vi.fn(async () => undefined),
  ...over,
});
const offline = async (): Promise<never> => {
  throw new Error('offline');
};

describe('loadManifest', () => {
  it('does nothing without an https address', async () => {
    const device = io();
    expect(await loadManifest(undefined, device)).toBeNull();
    expect(await loadManifest('http://cdn.example.com/m.json', device)).toBeNull();
    expect(device.fetchJson).not.toHaveBeenCalled();
  });

  it('accepts a same-origin path, as the web app uses', async () => {
    const device = io();
    expect(await loadManifest('/audio/manifest.json', device)).toEqual(manifest);
    expect(device.fetchJson).toHaveBeenCalledWith('/audio/manifest.json');
  });

  it('keeps the fresh list', async () => {
    const device = io();
    expect(await loadManifest(url, device)).toEqual(manifest);
    expect(device.save).toHaveBeenCalledWith(JSON.stringify(manifest));
  });

  it('uses the saved list offline or when the answer is invalid', async () => {
    const read = async () => JSON.stringify(manifest);
    expect(await loadManifest(url, io({ fetchJson: offline, read }))).toEqual(manifest);
    expect(await loadManifest(url, io({ fetchJson: async () => 'nope', read }))).toEqual(manifest);
  });

  it('returns nothing when there is no usable list', async () => {
    expect(await loadManifest(url, io({ fetchJson: offline }))).toBeNull();
    expect(await loadManifest(url, io({ fetchJson: offline, read: async () => '{' }))).toBeNull();
  });
});
