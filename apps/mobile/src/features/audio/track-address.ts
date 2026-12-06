import type { AudioTrack } from '@nextjourney/contracts';

import { cachedTrack } from './track-cache';
import { deviceTrackStorage } from './track-storage';

/** Where to play a track from: the checked copy kept on the device. */
export const trackAddress = (track: AudioTrack): Promise<string | null> =>
  cachedTrack(track, deviceTrackStorage);
