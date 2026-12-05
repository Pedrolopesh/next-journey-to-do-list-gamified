import type { AudioTrack } from '@nextjourney/contracts';

/** What the cache needs from the device; injected so the rules can be tested without it. */
export type TrackStorage = {
  /** Local address of a kept file, or null when there is none. */
  find: (name: string) => string | null;
  /** Downloads to a temporary file and returns its size and hash. */
  download: (url: string, name: string) => Promise<{ bytes: number; sha256: string }>;
  /** Keeps the temporary file, drops older versions of the track and returns the local address. */
  keep: (name: string, slug: string) => Promise<string>;
  discard: (name: string) => void;
};

/** The content is part of the name: a replaced track is a new file. */
export const trackFileName = (track: Pick<AudioTrack, 'slug' | 'sha256'>): string =>
  `${track.slug}-${track.sha256.slice(0, 12)}.m4a`;

const inFlight = new Map<string, Promise<string | null>>();

/**
 * Local address of a track, downloading it once. A file is only kept after size and hash match the
 * manifest. Any failure returns null: the app goes on without music, never with an error screen.
 */
export function cachedTrack(track: AudioTrack, storage: TrackStorage): Promise<string | null> {
  const name = trackFileName(track);
  // Requests that overlap share one download: they would write over the same temporary file
  let pending = inFlight.get(name);
  if (!pending) {
    pending = fetchTrack(track, name, storage).finally(() => inFlight.delete(name));
    inFlight.set(name, pending);
  }
  return pending;
}

async function fetchTrack(
  track: AudioTrack,
  name: string,
  storage: TrackStorage,
): Promise<string | null> {
  try {
    const kept = storage.find(name);
    if (kept) return kept;
    const got = await storage.download(track.url, name);
    if (got.bytes !== track.bytes || got.sha256 !== track.sha256) {
      storage.discard(name);
      return null;
    }
    return await storage.keep(name, track.slug);
  } catch {
    storage.discard(name);
    return null;
  }
}
