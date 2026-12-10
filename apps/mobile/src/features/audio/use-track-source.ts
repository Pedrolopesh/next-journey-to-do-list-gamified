import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import { log } from '@/logging';

import { loadManifest } from './manifest';
import { trackAddress } from './track-address';
import { THEME } from './tracks';

const MANIFEST_KEY = 'audio-manifest';
const TIMEOUT_MS = 8000;

const manifestIo = {
  fetchJson: async (url: string): Promise<unknown> => {
    const abort = new AbortController();
    const timer = setTimeout(() => {
      abort.abort();
    }, TIMEOUT_MS);
    try {
      const response = await fetch(url, { signal: abort.signal });
      if (!response.ok) throw new Error(`manifest ${response.status}`);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  },
  read: () => AsyncStorage.getItem(MANIFEST_KEY),
  save: (value: string) => AsyncStorage.setItem(MANIFEST_KEY, value),
};

let manifest: ReturnType<typeof loadManifest> | undefined;
/** Addresses already resolved: going back to a scenery does not pass through the theme. */
const resolved = new Map<string, string>();

async function localTrack(slug: string): Promise<string | null> {
  manifest ??= loadManifest(process.env.EXPO_PUBLIC_AUDIO_MANIFEST_URL, manifestIo);
  const list = await manifest;
  // Nothing usable now (offline on first use): ask again next time
  if (!list) manifest = undefined;
  const track = list?.tracks.find((item) => item.slug === slug);
  return track ? trackAddress(track) : null;
}

/**
 * What to play for a scenery. Only the scenery in use is downloaded, once, and only while the music
 * is on. The theme is for when there is no scenery (`null`); with a scenery, or while it is not yet
 * known (`undefined`), nothing is returned until its own track is there.
 */
export function useTrackSource(
  scene: string | null | undefined,
  enabled: boolean,
): number | string | null {
  const [ready, setReady] = useState<{ scene: string; uri: string } | null>(null);

  useEffect(() => {
    if (!scene || !enabled) return;
    let stale = false;
    localTrack(scene)
      .then((uri) => {
        if (!uri) return;
        resolved.set(scene, uri);
        if (!stale) setReady({ scene, uri });
      })
      .catch((cause: unknown) => {
        log.warn('audio.track_failed', { scene, message: String(cause) });
      });
    return () => {
      stale = true;
    };
  }, [scene, enabled]);

  if (scene === undefined) return null;
  if (scene === null) return THEME;
  return ready?.scene === scene ? ready.uri : (resolved.get(scene) ?? null);
}
