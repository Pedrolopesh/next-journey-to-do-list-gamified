import { CryptoDigestAlgorithm, digest } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';

import type { TrackStorage } from './track-cache';

const folder = (): Directory => {
  // The cache folder: the system may reclaim it, and the track is simply downloaded again
  const directory = new Directory(Paths.cache, 'audio');
  directory.create({ idempotent: true, intermediates: true });
  return directory;
};
const kept = (name: string): File => new File(folder(), name);
const partial = (name: string): File => new File(folder(), `${name}.part`);

const hex = (buffer: ArrayBuffer): string =>
  Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');

export const deviceTrackStorage: TrackStorage = {
  find: (name) => {
    const file = kept(name);
    return file.exists ? file.uri : null;
  },
  download: async (url, name) => {
    const file = await File.downloadFileAsync(url, partial(name), { idempotent: true });
    const data = await file.bytes();
    return { bytes: data.length, sha256: hex(await digest(CryptoDigestAlgorithm.SHA256, data)) };
  },
  keep: async (name, slug) => {
    for (const entry of folder().list()) {
      if (
        entry instanceof File &&
        entry.name.startsWith(`${slug}-`) &&
        !entry.name.endsWith('.part')
      )
        entry.delete();
    }
    const target = kept(name);
    await partial(name).move(target);
    return target.uri;
  },
  discard: (name) => {
    const file = partial(name);
    if (file.exists) file.delete();
  },
};
