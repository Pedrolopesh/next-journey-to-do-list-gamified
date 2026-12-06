import type { AudioTrack } from '@nextjourney/contracts';

/** In the browser the track is streamed; the browser's own cache keeps it. */
export const trackAddress = (track: AudioTrack): Promise<string | null> =>
  Promise.resolve(track.url);
